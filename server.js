/* ============================================================================
 * Highrise Bot Builder — خادم التشغيل المباشر + تسجيل الدخول + الاستضافة شبه الدائمة
 * Node 22+ بلا مكتبات خارجية (للإصدارات الأقدم: npm install لتثبيت ws)
 * ============================================================================ */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const createHighriseBot = require('./bot-runtime.js');

const PORT = Number(process.env.PORT || 3000);
const DIR = __dirname;
const ACCOUNTS_DIR = path.join(DIR, 'accounts');
const SECRET_PATH = path.join(DIR, '.session-secret');
const CLOUDFLARED = path.join(DIR, 'cloudflared.exe');
const CF_URL = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

const DEFAULT_USER = process.env.BOT_USER || 'AmjedKd';
const DEFAULT_PASS = process.env.BOT_PASS || 'bab2001dz555';
const USERS_PATH = path.join(ACCOUNTS_DIR, '_users.json');

// جلسة ثابتة عبر إعادة النشر (الاستضافة السحابية لا تحفظ الملفات)
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256')
  .update('highrise-bot-builder:' + DEFAULT_USER + ':' + DEFAULT_PASS).digest('hex');
try { fs.writeFileSync(SECRET_PATH, SECRET, { mode: 0o600 }); } catch (e) {}

global.window = global;
require('./config-default.js');
const DEFAULT_CONFIG = global.DEFAULT_CONFIG;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.zip': 'application/zip',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });

function hashPass(pass, salt) { return crypto.scryptSync(String(pass || ''), salt, 32).toString('hex'); }
function safeEq(a, b) { const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b)); return aa.length === bb.length && crypto.timingSafeEqual(aa, bb); }

function loadUsers() {
  try {
    if (fs.existsSync(USERS_PATH)) return JSON.parse(fs.readFileSync(USERS_PATH, 'utf8'));
  } catch (e) {}
  const salt = crypto.randomBytes(16).toString('hex');
  const db = { owner: { username: DEFAULT_USER, salt: salt, hash: hashPass(DEFAULT_PASS, salt) }, users: {}, pending: [] };
  fs.writeFileSync(USERS_PATH, JSON.stringify(db, null, 2), 'utf8');
  return db;
}
function saveUsers(db) { fs.writeFileSync(USERS_PATH, JSON.stringify(db, null, 2), 'utf8'); }
let usersDb = loadUsers();
// ensure owner exists
if (!usersDb.owner || usersDb.owner.username !== DEFAULT_USER) {
  const salt = crypto.randomBytes(16).toString('hex');
  usersDb.owner = { username: DEFAULT_USER, salt: salt, hash: hashPass(DEFAULT_PASS, salt) };
  saveUsers(usersDb);
}

let currentOwner = null;
let config = null;
let bot = null;
let running = false;
let status = { connected: false, botUserId: null, startedAt: null, error: null };
const logs = [];
const commandLog = [];
const sseClients = new Set();

let tunnelProc = null;
let tunnelUrl = null;
let tunnelStartedAt = null;
let tunnelRestarts = 0;
let autoTunnel = process.platform === 'win32';
let watchdogEnabled = true;
let lastHeartbeat = 0;

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function safeName(u) { return String(u || '').replace(/[^a-zA-Z0-9_-]/g, '_'); }
function accountPath(u) { return path.join(ACCOUNTS_DIR, safeName(u) + '.json'); }

function defaultConfigFor(user) {
  const c = clone(DEFAULT_CONFIG);
  c.bot.ownerUsername = user;
  return c;
}

function loadAccount(user) {
  const p = accountPath(user);
  try {
    if (fs.existsSync(p)) {
      const saved = JSON.parse(fs.readFileSync(p, 'utf8'));
      const merged = defaultConfigFor(user);
      ['bot', 'settings', 'movement'].forEach(function (k) {
        if (saved[k] && typeof saved[k] === 'object') Object.assign(merged[k], saved[k]);
      });
      ['dances', 'destinations', 'customCommands'].forEach(function (k) {
        if (Array.isArray(saved[k])) merged[k] = saved[k];
      });
      if (Array.isArray(saved.userPermissions)) merged.settings.userPermissions = saved.userPermissions;
      if (saved.settings && Array.isArray(saved.settings.userPermissions)) merged.settings.userPermissions = saved.settings.userPermissions;
      return merged;
    }
  } catch (e) { console.error('[Server] خطأ قراءة إعدادات الحساب:', e.message); }
  return defaultConfigFor(user);
}

function saveAccount(user, cfg) {
  fs.writeFileSync(accountPath(user), JSON.stringify(cfg, null, 2), 'utf8');
}

function applyLiveConfig(user) {
  if (bot && running && typeof bot.updateConfig === 'function' && currentOwner === user) {
    try { bot.updateConfig(config); pushLog('⚡ الأوامر والإعدادات طُبّقت مباشرة على البوت دون إعادة اتصال', 'info'); return true; }
    catch (e) { pushLog('⚠️ تعذّر التحديث المباشر: ' + e.message, 'error'); }
  }
  return false;
}

function wordArr(v) {
  return String(v || '').split(/[،,؛;\n|\/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
}

function catalogOf(cfg) {
  const st = cfg.settings || {}, mv = cfg.movement || {}, bt = cfg.bot || {};
  const list = [];
  list.push({ kind: 'system', id: 'stopWords', category: 'أساسية', name: 'إيقاف الرقصة', words: st.stopWords || '', access: 'public', enabled: true, description: 'توقف / 0 / stop / اوقف — يوقف أي رقصة فوراً', settingsKey: 'stopWords' });
  list.push({ kind: 'system', id: 'helpWords', category: 'أساسية', name: 'قائمة الأوامر', words: st.helpWords || '', access: 'public', enabled: true, description: 'اوامر / مساعدة / help — يرسل الأوامر حسب رتبة اللاعب', settingsKey: 'helpWords' });
  list.push({ kind: 'system', id: 'upWords', category: 'حركة', name: 'تحريك لأعلى', words: mv.upWords || '', access: mv.access || 'public', enabled: mv.enabled !== false, description: 'يرفع اللاعب خطوة لأعلى', settingsKey: 'movement.upWords' });
  list.push({ kind: 'system', id: 'downWords', category: 'حركة', name: 'تحريك لأسفل', words: mv.downWords || '', access: mv.access || 'public', enabled: mv.enabled !== false, description: 'ينزل اللاعب خطوة لأسفل', settingsKey: 'movement.downWords' });
  list.push({ kind: 'system', id: 'danceAliases', category: 'رقصات', name: 'بادئات الرقص', words: st.danceAliases || '', access: 'public', enabled: true, description: 'رقصة / رقص / dance', settingsKey: 'danceAliases' });
  list.push({ kind: 'system', id: 'teleportAliases', category: 'انتقال', name: 'بادئات الانتقال', words: st.teleportAliases || '', access: 'public', enabled: true, description: 'روح / انتقل / اذهب / tp / go', settingsKey: 'teleportAliases' });
  list.push({ kind: 'system', id: 'welcomeMessage', category: 'ترحيب', name: 'رسالة الترحيب بالداخل', words: bt.welcomeMessage || '', access: 'public', enabled: st.welcomeOnJoin !== false, description: 'تُرسل في شات الروم عند دخول أي لاعب، مع {name} لاسمه', settingsKey: 'bot.welcomeMessage' });
  (cfg.dances || []).forEach(function (d, i) {
    list.push({ kind: 'dance', id: d.id || ('d' + (i + 1)), category: 'رقصة', name: d.name || d.emoteId || 'رقصة', words: d.words || '', emoteId: d.emoteId || '', access: d.access || 'public', enabled: d.enabled !== false, description: 'إيموت: ' + (d.emoteId || '') + (d.access === 'vip' ? ' (VIP)' : '') });
  });
  (cfg.destinations || []).forEach(function (d, i) {
    list.push({ kind: 'destination', id: d.id || ('t' + (i + 1)), category: 'انتقال', name: d.name || 'وجهة', words: d.words || '', coords: [d.x, d.y, d.z], access: d.access || 'public', enabled: d.enabled !== false, description: 'إحداثيات (' + [d.x, d.y, d.z].join(', ') + ')' });
  });
  (cfg.customCommands || []).forEach(function (c, i) {
    list.push({ kind: 'custom', id: c.id || ('c' + (i + 1)), category: 'أمر إضافي', name: c.name || '', words: c.words || '', access: c.access || 'public', enabled: c.enabled !== false, description: 'أمر مخصص' });
  });
  return list;
}

function runDoctor(user, problem) {
  const cfg = config || loadAccount(user);
  const report = [];
  const fixes = [];
  const text = String(problem || '').toLowerCase();
  const full = !text.trim() || /فحص|شامل|كل|صلح|اصلح|عطل|مشاكل|لا يشتغل|لا يتفاعل|fix|all|check/i.test(text);
  const wants = function (words) { return full || words.some(function (w) { return text.indexOf(w) !== -1; }); };
  let changed = false;

  function note(fix, detail) { fixes.push(fix); report.push('✅ ' + fix + (detail ? ' — ' + detail : '')); }
  function info(msg) { report.push('ℹ️ ' + msg); }

  // 1) فحص العربية المقلوبة / أي صيغة / الأوامر الأساسية
  if (wants(['توقف', 'رقص', 'اوامر', 'امر', 'عربي', 'مقلوب', 'حروف', 'تفاعل', ' stop', 'help', 'command'])) {
    const st = cfg.settings || {};
    const defaultStop = 'توقف، stop، 0، وقف، ايقاف، إيقاف، كفو، خلاص، اوقف، اوقف الرقصة';
    const defaultHelp = 'مساعدة، help، أوامر، اوامر، قائمة الاوامر، ساعدني';
    const sw = wordArr(st.stopWords), hw = wordArr(st.helpWords);
    ['توقف', '0', 'stop', 'اوقف', 'كفو', 'خلاص'].forEach(function (w) { if (sw.indexOf(w) === -1) sw.push(w); });
    ['اوامر', 'أوامر', 'مساعدة', 'help', 'قائمة الاوامر'].forEach(function (w) { if (hw.indexOf(w) === -1) hw.push(w); });
    const stopStr = sw.join('، '), helpStr = hw.join('، ');
    if (stopStr !== st.stopWords || helpStr !== st.helpWords) {
      st.stopWords = stopStr; st.helpWords = helpStr; changed = true;
      note('توسيع كلمات الإيقاف والأوامر لكل الصيغ (ومع قلب الحروف)', 'يعمل الآن أي: توقف / فقوت / 0 / stop / اوقف / كفو / اوامر / رمواا');
    }
    if (st.helpWhisper === true) { st.helpWhisper = false; changed = true; note('إظهار قائمة الأوامر في شات الروم', 'حتى لا تفوتك الهمسة'); }
    if (st.ignoreWhispers) { st.ignoreWhispers = false; changed = true; note('تفعيل استقبال الهمسات'); }
    if (Number(st.cooldownMs) > 600) { st.cooldownMs = 600; changed = true; note('ضبط زمن الانتظار إلى 600ms', 'استجابة أسرع'); }
    if (st.replyMode === 'off') { st.replyMode = 'smart'; changed = true; note('تفعيل ردود البوت'); }
  }

  // 2) الترحيب باللاعبين
  if (wants(['ترحيب', 'دخول', 'لاعب', 'اسم', 'welcome'])) {
    const bt = cfg.bot || {}, st = cfg.settings || {};
    if (st.welcomeOnJoin === false) { st.welcomeOnJoin = true; changed = true; note('تفعيل الترحيب عند الدخول'); }
    if (!/{name}|%name%/.test(String(bt.welcomeMessage || ''))) {
      bt.welcomeMessage = 'أهلاً بك يا {name} 👋 مرحباً في الروم! اكتب «اوامر» لمعرفة أوامر البوت 🎉';
      changed = true; note('تحديث رسالة الترحيب لتذكر اسم اللاعب');
    }
  }

  // 3) الانتقالات والإحداثيات الوهمية
  if (wants(['انتقال', 'احداثيات', 'روح', 'مكان', 'نقل', 'tp', 'coordinates'])) {
    const before = (cfg.destinations || []).length;
    cfg.destinations = (cfg.destinations || []).filter(function (d) {
      const zero = Number(d.x || 0) === 0 && Number(d.y || 0) === 0 && Number(d.z || 0) === 0;
      return !(zero && (d.name === 'ط' || d.name === 'طائ'));
    });
    if (cfg.destinations.length !== before) { changed = true; note('حذف وجهات وهمية بإحداثيات صفر'); }
    let entrance = cfg.destinations.find(function (d) { return d.name === 'المدخل'; });
    if (!entrance) {
      entrance = { id: 't_entrance', name: 'المدخل', words: 'مدخل، روح', x: 0, y: 0, z: 0, facing: 'FrontRight', access: 'public', enabled: true };
      cfg.destinations.unshift(entrance); changed = true; note('إضافة انتقال «المدخل» / «روح»');
    } else {
      const ws = wordArr(entrance.words);
      if (ws.indexOf('روح') === -1) { ws.push('روح'); entrance.words = ws.join('، '); changed = true; note('ربط كلمة «روح» بالمدخل'); }
    }
  }

  // 4) الرقصات غير المتاحة / المعطلة
  if (wants(['رقص', 'ايموت', 'emote', 'not free', 'خاص', 'مجاني', 'تكرار'])) {
    const badIds = [];
    logs.slice(-150).forEach(function (l) {
      const m = String(l.text || '').match(/تعطيل رقصة غير متاحة:s*S+s+(S+)/);
      if (m) badIds.push(m[1]);
      else if (/Emote is not free/i.test(l.text || '')) badIds.push('__unknown__');
    });
    let disabled = 0;
    (cfg.dances || []).forEach(function (d) {
      if (badIds.indexOf(d.emoteId) !== -1 && d.enabled !== false) { d.enabled = false; disabled++; }
    });
    if (disabled) { changed = true; note('تعطيل ' + disabled + ' رقصة غير مجانية رفضها Highrise'); }
    const active = (cfg.dances || []).filter(function (d) { return d.enabled !== false; }).length;
    info('الرقصات النشطة حالياً: ' + active + ' — تُكرَّر تلقائياً كل 8 ثوانٍ حتى تكتب «توقف»');
  }

  // 5) حفظ وتطبيق + إعادة تشغيل عند انقطاع الاتصال
  if (changed) {
    saveAccount(user, cfg);
    config = cfg;
    if (!applyLiveConfig(user) && !running) startBot(user);
    pushLog('🛠️ الطبيب الذكي: تم تطبيق ' + fixes.length + ' إصلاح(ات)', 'info');
    broadcast('status', getState(), true);
  }
  const diag = bot && typeof bot.getDiagnostics === 'function' ? bot.getDiagnostics() : {};
  if (diag.connected === false && running) {
    startBot(user);
    note('إعادة تشغيل اتصال البوت', 'كان غير متصل');
  }
  info('حالة البوت: ' + (status.connected ? 'متصل ✅' : 'غير متصل ⚠️') + ' · الأوامر: ' + (diag.commands || catalogOf(cfg).length) + ' · الرقصات النشطة: ' + (diag.activeDances || (cfg.dances || []).filter(function (d) { return d.enabled !== false; }).length));
  info('نصيغة: Highrise قد يقلب الحروف العربية — البوت الآن يفهم النص الطبيعي والمقلوب بأي صيغة.');
  return { ok: true, fixes: fixes, report: report, connected: !!status.connected };
}


function getState() {
  return { running: running, status: status, config: config, owner: currentOwner, tunnel: getTunnelState(), watchdog: watchdogEnabled, commandLog: commandLog.slice(-120) };
}

function getTunnelState() {
  return { active: !!(tunnelProc && tunnelUrl), url: tunnelUrl, startedAt: tunnelStartedAt, restarts: tunnelRestarts, auto: autoTunnel };
}

function broadcast(event, data, ownerOnly) {
  const payload = 'event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n';
  sseClients.forEach(function (res) {
    if (ownerOnly && res._hrUser !== DEFAULT_USER) return;
    try { res.write(payload); } catch (e) { sseClients.delete(res); }
  });
}

function pushLog(text, level, ownerOnly) {
  const entry = { time: new Date().toLocaleTimeString('ar'), level: level || 'info', text: String(text), ownerOnly: !!ownerOnly };
  logs.push(entry);
  if (logs.length > 250) logs.shift();
  broadcast('log', entry, ownerOnly);
  console.log('[' + entry.time + '] ' + entry.text);
}

/* ============ المصادقة ============ */
function signSession(user) {
  const exp = Date.now() + 30 * 24 * 3600 * 1000;
  const payload = user + '|' + exp;
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('hex');
  return Buffer.from(payload + '|' + sig).toString('base64url');
}

function verifySession(token) {
  try {
    const raw = Buffer.from(String(token || ''), 'base64url').toString('utf8');
    const parts = raw.split('|');
    if (parts.length !== 3) return null;
    const user = parts[0], exp = Number(parts[1]), sig = parts[2];
    if (Date.now() > exp || safeName(user) !== user) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(user + '|' + exp).digest('hex');
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return user;
  } catch (e) { return null; }
}

function getSessionUser(req) {
  const cookie = String(req.headers.cookie || '');
  const m = cookie.match(/(?:^|;\s*)hr_session=([^;]+)/);
  return m ? verifySession(decodeURIComponent(m[1])) : null;
}

function checkPassword(user, pass) {
  user = String(user || '').trim();
  pass = String(pass || '');
  if (!user || !pass) return false;
  if (usersDb.owner && user === usersDb.owner.username) {
    return safeEq(hashPass(pass, usersDb.owner.salt), usersDb.owner.hash);
  }
  const rec = usersDb.users && usersDb.users[user];
  if (rec && rec.approved) return safeEq(hashPass(pass, rec.salt), rec.hash);
  return false;
}

function isOwner(user) { return String(user || '') === DEFAULT_USER; }

/* ============ إدارة البوت ============ */
function startBot(owner) {
  stopBot(true);
  currentOwner = owner || currentOwner || DEFAULT_USER;
  config = loadAccount(currentOwner);
  if (process.env.HIGHRISE_TOKEN && !String(config.bot.token || '').trim()) config.bot.token = String(process.env.HIGHRISE_TOKEN).trim();
  if (process.env.HIGHRISE_ROOM && !String(config.bot.roomId || '').trim()) config.bot.roomId = String(process.env.HIGHRISE_ROOM).trim();
  if (!String(config.bot.token || '').trim() || !String(config.bot.roomId || '').trim()) {
    status.error = 'أدخل API Token و Room ID من «الإعدادات العامة» ثم اضغط تشغيل';
    pushLog('⚠️ ' + status.error, 'error');
    broadcast('status', getState(), true);
    return false;
  }
  const runCfg = Object.assign(clone(config), {
    noExit: true,
    noConsole: true,
    onLog: pushLog,
    onStatus: function (s) {
      status = Object.assign(status, s);
      if (s.connected) status.error = null;
      broadcast('status', getState(), true);
    },
    onCommand: function (ev) {
      const entry = Object.assign({ time: new Date().toLocaleTimeString('ar') }, ev || {});
      commandLog.push(entry);
      if (commandLog.length > 300) commandLog.shift();
      broadcast('command', entry, false);
    },
    onConfigChange: function (newCfg) {
      try {
        config = newCfg;
        saveAccount(currentOwner || DEFAULT_USER, config);
        pushLog('✅ تم حفظ إعدادات الحساب تلقائيًا من داخل اللعبة', 'info');
        broadcast('status', getState(), true);
      } catch (e) { pushLog('⚠️ تعذّر حفظ إعدادات اللعبة: ' + e.message, 'error'); }
    }
  });
  status = { connected: false, botUserId: null, startedAt: Date.now(), error: null };
  running = true;
  pushLog('🚀 جاري تشغيل بوت «' + (config.bot.name || 'الروم') + '»...', 'info');
  try {
    bot = createHighriseBot(runCfg);
    if (bot && bot.error) { running = false; status.error = bot.error; broadcast('status', getState(), true); return false; }
  } catch (err) {
    running = false;
    status.error = err.message;
    pushLog('❌ خطأ أثناء بدء البوت: ' + err.message, 'error');
    broadcast('status', getState(), true);
    return false;
  }
  broadcast('status', getState(), true);
  return true;
}

function stopBot(silent) {
  if (bot && typeof bot.stop === 'function') { try { bot.stop(); } catch (e) {} }
  bot = null;
  running = false;
  status.connected = false;
  status.startedAt = null;
  if (!silent) pushLog('■ تم إيقاف البوت من لوحة التحكم', 'info');
  broadcast('status', getState(), true);
}

/* ============ النفق السحابي (رابط عام) ============ */
function downloadFile(url, dest, redirects) {
  return new Promise(function (resolve, reject) {
    const n = redirects || 0;
    if (n > 6) { reject(new Error('كثرت إعادة التوجيه أثناء التحميل')); return; }
    const req = https.get(url, { timeout: 45000 }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        downloadFile(res.headers.location, dest, n + 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const tmp = dest + '.part';
      const out = fs.createWriteStream(tmp);
      res.pipe(out);
      out.on('finish', function () { out.close(); fs.renameSync(tmp, dest); resolve(); });
      out.on('error', reject);
    });
    req.on('error', reject);
    req.on('timeout', function () { req.destroy(new Error('انتهت مهلة التحميل')); });
  });
}

function startTunnel() {
  if (process.platform !== 'win32') {
    return Promise.resolve({ ok: false, error: 'النفق التلقائي يتطلب Windows' });
  }
  if (tunnelProc && tunnelUrl) return Promise.resolve({ ok: true, url: tunnelUrl });
  if (!fs.existsSync(CLOUDFLARED)) {
    pushLog('⬇️ جاري تنزيل أداة النفق Cloudflared تلقائياً...');
    return downloadFile(CF_URL, CLOUDFLARED).then(function () {
      pushLog('✅ تم تنزيل Cloudflared بنجاح');
      return launchTunnel();
    }).catch(function (err) {
      pushLog('❌ فشل تنزيل الأداة: ' + err.message, 'error');
      return { ok: false, error: err.message };
    });
  }
  return launchTunnel();
}

function launchTunnel() {
  return new Promise(function (resolve) {
    tunnelUrl = null;
    let settled = false;
    try {
      tunnelProc = spawn(CLOUDFLARED, ['tunnel', '--url', 'http://localhost:' + PORT, '--no-autoupdate'], {
        cwd: DIR, windowsHide: true
      });
    } catch (err) {
      resolve({ ok: false, error: err.message });
      return;
    }
    tunnelStartedAt = Date.now();
    function scan(chunk) {
      const s = chunk.toString();
      const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (m && !tunnelUrl) {
        tunnelUrl = m[0];
        pushLog('🌐 الرابط العام جاهز: ' + tunnelUrl, 'info');
        broadcast('tunnel', getTunnelState(), true);
        if (!settled) { settled = true; resolve({ ok: true, url: tunnelUrl }); }
      }
    }
    tunnelProc.stdout.on('data', scan);
    tunnelProc.stderr.on('data', scan);
    tunnelProc.on('error', function (err) {
      pushLog('❌ خطأ تشغيل النفق: ' + err.message, 'error');
      if (!settled) { settled = true; resolve({ ok: false, error: err.message }); }
    });
    tunnelProc.on('close', function () {
      tunnelProc = null;
      tunnelUrl = null;
      broadcast('tunnel', getTunnelState(), true);
      if (!settled) { settled = true; resolve({ ok: false, error: 'انتهى النفق فجأة' }); }
      else if (autoTunnel) {
        tunnelRestarts += 1;
        pushLog('🔄 النفق أُغلق — إعادة تشغيل تلقائية خلال 5 ثوانٍ...', 'error');
        setTimeout(function () { if (autoTunnel) startTunnel(); }, 5000);
      }
    });
    setTimeout(function () {
      if (!settled) { settled = true; resolve({ ok: !!(tunnelProc && tunnelUrl), url: tunnelUrl, error: tunnelUrl ? null : 'لم يصدر الرابط خلال 20 ثانية' }); }
    }, 20000);
  });
}

/* ============ التشغيل شبه الدائم (خطوات آلية + تقرير) ============ */
function deployEvent(step, total, title, statusText, detail) {
  const ev = { step: step, total: total, title: title, status: statusText, detail: detail || '' };
  broadcast('deploy', ev, true);
  pushLog('[' + step + '/' + total + '] ' + title + ' — ' + statusText + (detail ? ': ' + detail : ''));
}

const MANUAL_STEPS = [
  { title: 'افتح حساباً مجانياً في GitHub', url: 'https://github.com/signup', detail: 'سجّل بالبريد الإلكتروني فقط (لا يحتاج أي أوامر).' },
  { title: 'ارفع ملفات الموقع بالسحب والإفلات', url: 'https://github.com/new', detail: 'أنشئ مستودعاً جديداً ثم اسحب محتويات host-bundle.zip إلى صفحة الرفع.' },
  { title: 'انشر على Render بنقرة واحدة', url: 'https://dashboard.render.com/select-repo?type=blueprint', detail: 'اربط المستودع؛ ملف render.yaml يضبط الخادم تلقائياً خلال دقيقة.' },
  { title: 'افتح لوحة Render الثابتة وشغّل البوت', url: 'https://dashboard.render.com/', detail: 'بعد النشر سجّل الدخول واضع التوكنوشغّل البوت' },
];

async function autoDeploy() {
  const total = 5;
  deployEvent(1, total, 'فحص ملفات الموقع والخادم', 'جارٍ الفحص');
  const required = ['server.js', 'bot-runtime.js', 'app.js', 'index.html', 'login.html', 'styles.css'];
  const missing = required.filter(function (f) { return !fs.existsSync(path.join(DIR, f)); });
  if (missing.length) {
    deployEvent(1, total, 'فحص الملفات', 'فشل', 'ناقص: ' + missing.join(', '));
    return { ok: false, manualSteps: MANUAL_STEPS };
  }
  deployEvent(1, total, 'فحص الملفات', 'مكتمل ✅', required.length + ' ملفات جاهزة');

  deployEvent(2, total, 'تجهيز أداة الربط السحابي (Cloudflared)', 'جارٍ التحقق');
  if (!fs.existsSync(CLOUDFLARED)) {
    try {
      await downloadFile(CF_URL, CLOUDFLARED);
      deployEvent(2, total, 'تنزيل Cloudflared', 'مكتمل ✅', 'تم التنزيل تلقائياً');
    } catch (e) {
      deployEvent(2, total, 'تنزيل Cloudflared', 'فشل', e.message);
      return { ok: false, error: e.message, manualSteps: MANUAL_STEPS };
    }
  } else deployEvent(2, total, 'أداة Cloudflared', 'مكتمل ✅', 'موجودة وجاهزة');

  deployEvent(3, total, 'إنشاء رابط عام للموقع', 'جارٍ الاتصال');
  const t = await startTunnel();
  if (!t.ok) {
    deployEvent(3, total, 'الرابط العام', 'فشل', t.error || 'تعذّر إنشاء النفق');
    return { ok: false, error: t.error, manualSteps: MANUAL_STEPS };
  }
  deployEvent(3, total, 'الرابط العام', 'مكتمل ✅', t.url);

  deployEvent(4, total, 'تفعيل المراقبة وإعادة التشغيل التلقائية', 'جارٍ التفعيل');
  autoTunnel = true;
  watchdogEnabled = true;
  broadcast('status', getState(), true);
  deployEvent(4, total, 'المراقبة التلقائية', 'مكتمل ✅', 'كل 30 ثانية: فحص البوت والنفق وإعادة تشغيلهما عند الانقطاع');

  deployEvent(5, total, 'فحص اتصال البوت', 'جارٍ الفحص');
  const cfg = config || loadAccount(currentOwner || DEFAULT_USER);
  if (String(cfg.bot.token || '').trim() && String(cfg.bot.roomId || '').trim()) {
    const ok = startBot(currentOwner || DEFAULT_USER);
    deployEvent(5, total, 'تشغيل البوت', ok ? 'مكتمل ✅' : 'يحتاج مراجعة', ok ? 'البوت قيد الاتصال بالروم' : (status.error || ''));
  } else {
    deployEvent(5, total, 'تشغيل البوت', 'بانتظار بياناتك', 'الصق API Token و Room ID ثم اضغط «تشغيل البوت الآن»');
  }
  return { ok: true, url: t.url, tunnel: getTunnelState(), manualSteps: MANUAL_STEPS };
}

/* ============ المراقبة الدائمة ============ */
setInterval(function () {
  if (!watchdogEnabled) return;
  const now = Date.now();
  if (autoTunnel && !tunnelUrl && !tunnelProc) {
    pushLog('🔄 مراقب النفق: إعادة تفعيل الرابط العام...');
    startTunnel();
  }
  const cfg = config || loadAccount(currentOwner || DEFAULT_USER);
  if (!running && cfg && String(cfg.bot.token || '').trim() && String(cfg.bot.roomId || '').trim()) {
    pushLog('🔄 مراقب البوت: إعادة تشغيل البوت تلقائياً...');
    startBot(currentOwner || DEFAULT_USER);
  }
  if (now - lastHeartbeat > 5 * 60 * 1000) {
    lastHeartbeat = now;
    pushLog('💓 فحص دوري: الموقع يعمل · ' + (running ? (status.connected ? 'البوت متصل ✅' : 'البوت يعيد الاتصال') : 'البوت متوقف') + ' · ' + (tunnelUrl ? 'الرابط العام نشط 🌐' : 'بدون رابط عام'));
  }
}, 30000);

// نبضة ذاتية كل 4 دقائق لإبقاء الاستضافة المجانية مستيقظة باستمرار
setInterval(function () {
  const http = require('http');
  const req = http.get('http://127.0.0.1:' + PORT + '/login', function (r) { r.resume(); });
  req.setTimeout(10000, function () { req.destroy(); });
  req.on('error', function () {});
}, 4 * 60 * 1000);

/* ============ الخادم ============ */
function readBody(req) {
  return new Promise(function (resolve, reject) {
    let raw = '';
    req.on('data', function (c) {
      raw += c;
      if (raw.length > 4 * 1024 * 1024) { reject(new Error('الطلب كبير جداً')); req.destroy(); }
    });
    req.on('end', function () {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(new Error('JSON غير صالح')); }
    });
    req.on('error', reject);
  });
}

function json(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extraHeaders || {}));
  res.end(body);
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  // صفحة الدخول
  if (p === '/login' && req.method === 'GET') {
    if (getSessionUser(req)) { res.writeHead(302, { Location: '/' }); res.end(); return; }
    serveFile(res, path.join(DIR, 'login.html')); return;
  }
  if (p === '/api/login' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const username = String(body.username || '').trim();
      if (checkPassword(username, body.password)) {
        json(res, 200, { ok: true, username: username }, {
          'Set-Cookie': 'hr_session=' + encodeURIComponent(signSession(username)) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + (body.remember === false ? 0 : 31536000)
        });
      } else {
        const pending = (usersDb.pending || []).find(function (u) { return u.username === username; });
        if (pending) json(res, 403, { ok: false, error: 'طلبك قيد المراجعة بانتظار موافقة المالك' });
        else json(res, 401, { ok: false, error: 'الاسم أو كلمة السر غير صحيحة (أو الحساب غير مُفعّل بعد)' });
      }
    } catch (e) { json(res, 400, { ok: false, error: e.message }); }
    return;
  }

  // طلب إنشاء حساب جديد (يحتاج موافقة المالك)
  if (p === '/api/signup' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const username = String(body.username || '').trim();
      const pass = String(body.password || '');
      if (!/^[A-Za-z0-9_\u0600-\u06FF ]{3,24}$/.test(username)) { json(res, 400, { ok: false, error: 'اسم المستخدم يجب أن يكون 3-24 حرفاً (حروف/أرقام/_ )' }); return; }
      if (pass.length < 4 || pass.length > 64) { json(res, 400, { ok: false, error: 'كلمة السر يجب أن تكون 4 أحرف على الأقل' }); return; }
      if (username === DEFAULT_USER || (usersDb.users && usersDb.users[username])) { json(res, 400, { ok: false, error: 'هذا الاسم مستخدم بالفعل' }); return; }
      usersDb.pending = Array.isArray(usersDb.pending) ? usersDb.pending : [];
      if (usersDb.pending.find(function (u) { return u.username === username; })) { json(res, 200, { ok: true, pending: true, message: 'طلبك موجود بالفعل وبانتظار موافقة المالك' }); return; }
      const salt = crypto.randomBytes(16).toString('hex');
      usersDb.pending.push({ username: username, salt: salt, hash: hashPass(pass, salt), createdAt: Date.now() });
      saveUsers(usersDb);
      pushLog('🆕 طلب حساب جديد بانتظار الموافقة: ' + username, 'info', true);
      broadcast('signup', { username: username, pending: usersDb.pending.length }, true);
      broadcast('status', getState(), true);
      json(res, 200, { ok: true, pending: true, message: 'تم إرسال طلبك للمالك. لن تستطيع الدخول إلا بعد الموافقة.' });
    } catch (e) { json(res, 400, { ok: false, error: e.message }); }
    return;
  }

  // إدارة طلبات الحسابات (للمالك فقط)
  if (req.method === 'GET' && (p === '/styles.css' || p === '/favicon.ico')) {
    serveFile(res, path.join(DIR, p === '/styles.css' ? 'styles.css' : 'favicon.ico'));
    return;
  }

  const user = getSessionUser(req);
  if (!user) {
    if (p.startsWith('/api/')) { json(res, 401, { error: 'يجب تسجيل الدخول أولاً', loginRequired: true }); return; }
    res.writeHead(302, { Location: '/login' }); res.end(); return;
  }

  if (p === '/api/logout' && req.method === 'POST') {
    json(res, 200, { ok: true }, { 'Set-Cookie': 'hr_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
    return;
  }
  if (p === '/api/me' && req.method === 'GET') {
    json(res, 200, { username: user, isOwner: isOwner(user), pendingCount: isOwner(user) ? (usersDb.pending || []).length : 0 });
    return;
  }

  // إدارة مشرفي البوت / قائمة الانتقالات
  if (p === '/api/admin/requests' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذه الصفحة للمالك فقط' }); return; }
    const pending = (usersDb.pending || []).map(function (u) { return { username: u.username, createdAt: u.createdAt }; });
    const approved = Object.keys(usersDb.users || {}).filter(function (k) { return usersDb.users[k].approved; });
    json(res, 200, { ok: true, pending: pending, approved: approved });
    return;
  }
  if (p === '/api/admin/approve' && req.method === 'POST') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذه الصفحة للمالك فقط' }); return; }
    const body = await readBody(req);
    const name = String(body.username || '').trim();
    usersDb.pending = Array.isArray(usersDb.pending) ? usersDb.pending : [];
    const idxP = usersDb.pending.findIndex(function (u) { return u.username === name; });
    if (idxP === -1) { json(res, 404, { ok: false, error: 'الطلب غير موجود' }); return; }
    const rec = usersDb.pending.splice(idxP, 1)[0];
    usersDb.users = usersDb.users || {};
    usersDb.users[name] = { salt: rec.salt, hash: rec.hash, approved: true, createdAt: rec.createdAt, approvedAt: Date.now() };
    saveUsers(usersDb);
    pushLog('✅ تمت الموافقة على حساب: ' + name, 'info', true);
    json(res, 200, { ok: true, pending: usersDb.pending.map(function(u){return {username:u.username,createdAt:u.createdAt};}), approved: Object.keys(usersDb.users).filter(function(k){return usersDb.users[k].approved;}) });
    return;
  }
  if (p === '/api/admin/reject' && req.method === 'POST') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذه الصفحة للمالك فقط' }); return; }
    const body = await readBody(req);
    const name = String(body.username || '').trim();
    usersDb.pending = (usersDb.pending || []).filter(function (u) { return u.username !== name; });
    saveUsers(usersDb);
    pushLog('❌ تم رفض طلب الحساب: ' + name, 'info', true);
    json(res, 200, { ok: true, pending: usersDb.pending.map(function(u){return {username:u.username,createdAt:u.createdAt};}), approved: Object.keys(usersDb.users || {}).filter(function(k){return usersDb.users[k].approved;}) });
    return;
  }
  if (p === '/api/admin/remove-user' && req.method === 'POST') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذه الصفحة للمالك فقط' }); return; }
    const body = await readBody(req);
    const name = String(body.username || '').trim();
    if (usersDb.users && usersDb.users[name]) { delete usersDb.users[name]; saveUsers(usersDb); }
    pushLog('🗑️ تم حذف حساب: ' + name, 'info', true);
    json(res, 200, { ok: true, pending: (usersDb.pending||[]).map(function(u){return {username:u.username,createdAt:u.createdAt};}), approved: Object.keys(usersDb.users || {}).filter(function(k){return usersDb.users[k].approved;}) });
    return;
  }

  // تهيئة حساب المستخدم عند أول طلب
  if (!config && currentOwner !== user) {
    currentOwner = user;
    config = loadAccount(user);
  }

  if (p === '/api/state' && req.method === 'GET') {
    if (currentOwner !== user) { currentOwner = user; config = loadAccount(user); }
    json(res, 200, Object.assign({ logs: logs.filter(function (e) { return isOwner(user) || !e.ownerOnly; }).slice(-80), manualSteps: MANUAL_STEPS }, isOwner(user) ? getState() : { running: false, status: { connected: false }, tunnel: getTunnelState() }));
    return;
  }

  if (p === '/api/commands' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'للأسف هذه الصفحة للمالك فقط' }); return; }
    json(res, 200, { ok: true, commands: commandLog.slice(-120) });
    return;
  }

  if (p === '/api/logs' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no'
    });
    res.write('retry: 2000\n\n');
    logs.slice(-50).forEach(function (e) { if (!e.ownerOnly || isOwner(user)) res.write('event: log\ndata: ' + JSON.stringify(e) + '\n\n'); });
    res.write('event: status\ndata: ' + JSON.stringify(isOwner(user) ? getState() : { running: false, status: { connected: false }, tunnel: getTunnelState() }) + '\n\n');
    res.write('event: tunnel\ndata: ' + JSON.stringify(isOwner(user) ? getTunnelState() : { active: false }) + '\n\n');
    if (isOwner(user)) res.write('event: commands\ndata: ' + JSON.stringify(commandLog.slice(-80)) + '\n\n');
    res._hrUser = user;
    sseClients.add(res);
    const hb = setInterval(function () { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
    req.on('close', function () { clearInterval(hb); sseClients.delete(res); });
    return;
  }

  if (p === '/api/players' && req.method === 'GET') {
    if (!bot || !bot.getRoomUsers || !status.connected) {
      json(res, 200, { ok: false, players: [], error: 'البوت غير متصل بالروم حالياً — شغّله أولاً لجلب أسماء اللاعبين وإحداثياتهم' });
      return;
    }
    bot.getRoomUsers().then(function (players) {
      json(res, 200, { ok: true, players: players });
    }).catch(function (err) {
      json(res, 200, { ok: false, players: [], error: err.message });
    });
    return;
  }

  if (p === '/api/doctor' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'للمالك فقط' }); return; }
    json(res, 200, { ok: true, status: status.connected, commands: (config ? catalogOf(config) : []).length });
    return;
  }

  if (p === '/api/commands/catalog' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'للمالك فقط' }); return; }
    const cfg = config || loadAccount(user);
    json(res, 200, { ok: true, commands: catalogOf(cfg) });
    return;
  }

  if (p.startsWith('/api/') && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const ownerOnly = ['/api/start','/api/stop','/api/broadcast','/api/tunnel/start','/api/watchdog','/api/autodeploy','/api/exec','/api/doctor','/api/commands/update'];
      if (ownerOnly.indexOf(p) !== -1 && !isOwner(user)) {
        json(res, 403, { ok: false, error: 'هذا الإجراء للمالك فقط' }); return;
      }

      if (body && body.config && typeof body.config === 'object') {
  // ملفات الموقع (محمية بجلسة الدخول)
        if (!isOwner(user)) {
          const prev = loadAccount(user);
          body.config.bot = Object.assign({}, prev.bot, body.config.bot, { ownerUsername: user, token: prev.bot.token, roomId: prev.bot.roomId });
          body.config.settings = Object.assign({}, prev.settings, body.config.settings, { botAdmins: prev.settings.botAdmins || [] });
        } else {
          body.config.bot = body.config.bot || {};
          body.config.bot.ownerUsername = user;
        }
        saveAccount(user, body.config);
        config = body.config;
        if (currentOwner !== user) currentOwner = user;
        pushLog('💾 تم حفظ إعدادات الحساب «' + user + '»', 'info');
        if (running && currentOwner === user && isOwner(user)) {
          if (!String(config.bot.token || '').trim() || !String(config.bot.roomId || '').trim()) {
            stopBot(true);
            status.error = 'تم مسح التوكن أو Room ID — أعد إخدالهما للتشغيل';
            broadcast('status', getState(), true);
          } else if (!applyLiveConfig(user)) startBot(user);
        }
      }
      if (p === '/api/start') startBot(user);
      else if (p === '/api/stop') stopBot(false);
      else if (p === '/api/broadcast') {
        const text = String(body.text || '').trim();
        if (!text) { json(res, 400, { ok: false, error: 'اكتب رسالة أولاً' }); return; }
        if (!bot || !status.connected) { json(res, 400, { ok: false, error: 'البوت غير متصل بالروم' }); return; }
        bot.sendChat(text.slice(0, 250), body.targetUserId || null);
        const entry = { time: new Date().toLocaleTimeString('ar'), type: 'manual_chat', user: 'المالك', text: text.slice(0, 120), ok: true };
        commandLog.push(entry); if (commandLog.length > 300) commandLog.shift(); broadcast('command', entry, false);
        pushLog('📢 ' + (body.targetUserId ? 'همس للاعب: ' : 'رسالة للروم: ') + text.slice(0, 120));
      }
      else if (p === '/api/exec') {
        if (!bot || !status.connected) { json(res, 400, { ok: false, error: 'البوت غير متصل بالروم' }); return; }
        const action = String(body.action || '');
        if (action === 'chat') {
          const text = String(body.text || '').trim(); if (!text) { json(res, 400, { ok:false, error:'اكتب رسالة' }); return; }
          bot.sendChat(text.slice(0,250), body.targetUserId || null);
        } else if (action === 'emote') {
          const emoteId = String(body.emoteId || '').trim(); const target = String(body.targetUserId || '').trim();
          if (!emoteId) { json(res, 400, { ok:false, error:'اختر رقصة/إيموت' }); return; }
          bot.playEmote(emoteId, target || (bot.state && bot.state.botUserId) || null);
        } else if (action === 'teleport') {
          const target = String(body.targetUserId || '').trim();
          if (!target) { json(res, 400, { ok:false, error:'اختر لاعباً' }); return; }
          bot.teleport(target, { x: body.x, y: body.y, z: body.z, facing: body.facing || 'FrontRight' });
        } else if (action === 'run') {
          const text = String(body.text || '').trim(); if (!text) { json(res, 400, { ok:false, error:'اكتب الأمر' }); return; }
          if (typeof bot.runCommandText === 'function') bot.runCommandText(text, body.username || currentOwner || DEFAULT_USER);
          else { json(res, 400, { ok:false, error:'هذه الميزة تحتاج إعادة تشغيل البوت بعد التحديث' }); return; }
        } else {
          json(res, 400, { ok:false, error:'إجراء غير معروف' }); return;
        }
        const entry = { time: new Date().toLocaleTimeString('ar'), type: 'manual_' + action, user: 'المالك', text: String(body.text || body.emoteId || action).slice(0,120), ok: true };
        commandLog.push(entry); if (commandLog.length > 300) commandLog.shift(); broadcast('command', entry, false);
      }
      else if (p === '/api/doctor') {
        const out = runDoctor(user, body.problem || '');
        json(res, 200, out);
        return;
      }
      else if (p === '/api/commands/update') {
        const cfg = config || loadAccount(user);
        const kind = String(body.kind || '');
        const id = String(body.id || '');
        let target = null;
        if (kind === 'system') {
          const key = String(body.settingsKey || id);
          const parts = key.split('.');
          let obj = cfg;
          for (let i = 0; i < parts.length - 1; i++) { obj = obj[parts[i]] = obj[parts[i]] || {}; }
          obj[parts[parts.length - 1]] = String(body.words || '').slice(0, 500);
          if (key === 'bot.welcomeMessage') cfg.settings.welcomeOnJoin = body.enabled !== false;
          if (key === 'movement.upWords' || key === 'movement.downWords') cfg.movement.enabled = body.enabled !== false;
          target = { key: key };
        } else {
          const arrName = kind === 'dance' ? 'dances' : kind === 'destination' ? 'destinations' : 'customCommands';
          const arr = cfg[arrName] || [];
          target = arr.find(function (x, i) { return String(x.id || ('x' + i)) === id; });
          if (!target) { json(res, 404, { ok: false, error: 'الأمر غير موجود' }); return; }
          if (body.name != null) target.name = String(body.name).slice(0, 80);
          if (body.words != null) target.words = String(body.words).slice(0, 300);
          if (body.enabled != null) target.enabled = body.enabled !== false;
          if (body.access != null) target.access = body.access === 'vip' ? 'vip' : 'public';
        }
        saveAccount(user, cfg);
        config = cfg;
        applyLiveConfig(user);
        pushLog('✏️ تعديل أمر: ' + (body.name || id) + ' ← ' + (body.words || ''), 'info');
        broadcast('status', getState(), true);
        json(res, 200, { ok: true, command: kind === 'system' ? target : { id: target.id, name: target.name, words: target.words, enabled: target.enabled } });
        return;
      }
      else if (p === '/api/tunnel/start') { await startTunnel(); }
      else if (p === '/api/watchdog') {
        watchdogEnabled = body.enabled !== false;
        autoTunnel = body.autoTunnel !== false;
        pushLog('⚙️ المراقبة التلقائية: ' + (watchdogEnabled ? 'مفعّلة ✅' : 'متوقفة'));
        broadcast('status', getState(), true);
      }
      else if (p === '/api/autodeploy') {
        const result = await autoDeploy();
        json(res, 200, Object.assign({ ok: !!result.ok }, result, { state: getState() }));
        return;
      }
      json(res, 200, { ok: true, state: getState(), tunnel: getTunnelState() });
    } catch (err) {
      json(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  // ملفات الموقع (محمية بجلسة الدخول)
  if (p.split('/').some(function (seg) { return seg.charAt(0) === '.' || seg === 'accounts'; })) {
    res.writeHead(403); res.end(); return;
  }
  let filePath = path.join(DIR, p === '/' ? 'index.html' : p.replace(/^\/+/, ''));
  if (!path.resolve(filePath).startsWith(path.resolve(DIR))) { res.writeHead(403); res.end(); return; }
  serveFile(res, filePath);
});

server.listen(PORT, '0.0.0.0', function () {
  console.log('\n=====================================================');
  console.log('  Highrise Bot Builder — لوحة التحكم جاهزة');
  console.log('  محلياً: http://localhost:' + PORT);
  console.log('  حساب المالك: ' + DEFAULT_USER);
  console.log('=====================================================\n');
  if (autoTunnel) startTunnel();
  const shouldAutoStart = process.env.AUTO_START_BOT === 'true' ||
    (process.env.AUTO_START_BOT !== 'false' && process.env.RENDER === 'true');
  if (shouldAutoStart && (fs.existsSync(accountPath(DEFAULT_USER)) || (process.env.HIGHRISE_TOKEN && process.env.HIGHRISE_ROOM))) {
    startBot(DEFAULT_USER);
  }
});
