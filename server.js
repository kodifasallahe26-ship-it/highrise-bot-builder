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
const zlib = require('zlib');
const { spawn } = require('child_process');
const createHighriseBot = require('./bot-runtime.js');
const FREE = require('./free-emotes.js');
const CMD_GEN = require('./command-gen.js');
const SMART = require('./smart-builder.js');

const PORT = Number(process.env.PORT || 3000);
const DIR = __dirname;
const ACCOUNTS_DIR = path.join(DIR, 'accounts');
const SECRET_PATH = path.join(DIR, '.session-secret');
const CLOUDFLARED = path.join(DIR, 'cloudflared.exe');
const CF_URL = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

const DEFAULT_USER = process.env.BOT_USER || 'AmjedKd';
const DEFAULT_PASS = process.env.BOT_PASS || 'bab2001dz555';
const USERS_PATH = path.join(ACCOUNTS_DIR, '_users.json');

/* ============ إعدادات النسخ الاحتياطي السحابي التلقائي ============
 * كل تعديل من اللوحة (بوتات إضافية، رقصات مسماة، إعدادات، حسابات) يُحفظ تلقائياً في متغير بيئة
 * على Render عبر Render API، ويُسترجَع تلقائياً عند أي إعادة نشر/تشغيل — بلا أي خطوات إضافية.
 * التخزين مضغوط (gzip + base64) ليكون صغيراً (حوالي 8KB فقط). */
const CLOUD_KEY = String(process.env.RENDER_API_KEY || process.env.HR_CLOUD_KEY || '').trim();
const CLOUD_SERVICE = String(process.env.RENDER_SERVICE_ID || process.env.HR_CLOUD_SERVICE || '').trim();
const CLOUD_VAR = String(process.env.HR_CLOUD_VAR || 'HR_CLOUD_STATE').trim() || 'HR_CLOUD_STATE';
const CLOUD_ENABLED = !!(CLOUD_KEY && CLOUD_SERVICE) && process.env.HR_CLOUD_DISABLE !== 'true';
let cloudReady = false;
let cloudDirty = false;
let cloudSaving = false;
let cloudTimer = null;
let cloudLastHash = '';
let cloudLastSyncAt = null;
let cloudError = null;
let cloudFilesCount = 0;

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
function saveUsers(db) { fs.writeFileSync(USERS_PATH, JSON.stringify(db, null, 2), 'utf8'); cloudSchedule(); }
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
const BOTS_FILE = path.join(ACCOUNTS_DIR, 'bots.json');
let extraBotDefs = [];
const extraRuntimes = new Map();

let tunnelProc = null;
let tunnelUrl = null;
let tunnelStartedAt = null;
let tunnelRestarts = 0;
const IS_RENDER = process.platform !== 'win32' || process.env.RENDER === 'true' || !!process.env.RENDER_EXTERNAL_URL;
let autoTunnel = process.platform === 'win32' && !IS_RENDER && process.env.AUTO_TUNNEL !== 'false';
let watchdogEnabled = true;
let manualStopped = false;
let lastHeartbeat = 0;

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function safeName(u) { return String(u || '').replace(/[^a-zA-Z0-9_-]/g, '_'); }
function accountPath(u) { return path.join(ACCOUNTS_DIR, safeName(u) + '.json'); }

function defaultConfigFor(user) {
  const c = clone(DEFAULT_CONFIG);
  c.bot.ownerUsername = user;
  return c;
}

// ترحيل لمرة واحدة إلى تخطيط V3:
// - كتالوج موحّد كامل (417 رقصة فريدة بلا أي تكرار في الإيموت أو الاسم) من emotes.js + رقصات الملف + EDX + المدَد الحقيقية، بلا أي استبدال مسبق
// - الحفاظ على الأرقام المهمة: 5=جلوس متقدم، 14/15=نوم (استلقاء)، 255/256/257=داب/تاب/سوبر رن
// - الحفاظ على رقصات المستخدم المخصصة (namedCustom/repeat) وإعداداته (تفعيل/تعطيل، ردود) بلا تكرار
function migrateDanceLayout(cfg) {
  if (!cfg || !cfg.settings) return false;
  if (cfg.settings._danceLayoutV3 === true) return sanitizeFreeConfig(cfg);
  const prev = Array.isArray(cfg.dances) ? cfg.dances : [];
  const defDances = clone(DEFAULT_CONFIG.dances);
  const defWords = new Set();
  const defIds = new Set();
  defDances.forEach(function (d) {
    defIds.add(String(d.id));
    CMD_GEN.splitWords(d.words).forEach(function (w) { defWords.add(CMD_GEN.normLoose(w)); });
  });
  // إعدادات المستخدم القديمة مرتبطة برقم الرقصة (وليس بمعرّفها الداخلي)
  const prevByNum = new Map();
  prev.forEach(function (d) {
    if (!d) return;
    const first = CMD_GEN.splitWords(d.words)[0];
    if (first && /^\d+$/.test(first)) prevByNum.set(Number(first), d);
  });
  const KEY_NUMS = { 5: 1, 14: 1, 15: 1, 255: 1, 256: 1, 257: 1 };
  const merged = defDances.map(function (d) {
    const first = CMD_GEN.splitWords(d.words)[0];
    const num = first && /^\d+$/.test(first) ? Number(first) : 0;
    const old = num ? prevByNum.get(num) : null;
    if (!old) return d;
    const copy = Object.assign({}, d);
    if (old.enabled === false && !KEY_NUMS[num]) copy.enabled = false;
    if (old.reply && num > 156) copy.reply = old.reply;
    if (old.sensitive === true && num > 156) copy.sensitive = true;
    if (old.access === 'vip' || old.access === 'owner') copy.access = old.access;
    return copy;
  });
  // رقصات المستخدم المخصصة فقط (ليست أرقام التخطيط القديم وليست مكررة لكلمات الكتالوج)
  const extras = [];
  prev.forEach(function (d) {
    if (!d || !d.emoteId) return;
    const ws = CMD_GEN.splitWords(d.words);
    if (!ws.length) return;
    const isNamed = d.namedCustom === true || d.repeat === true;
    if (!isNamed) {
      if (/^d\d+$/.test(String(d.id || ''))) return;
      if (defIds.has(String(d.id))) return;
      if (ws.every(function (w) { return /^\d+$/.test(String(w).trim()); })) return;
      if (ws.every(function (w) { return defWords.has(CMD_GEN.normLoose(w)); })) return;
    }
    extras.push(Object.assign({}, d, { enabled: d.enabled !== false, emoteId: String(d.emoteId) }));
  });
  cfg.dances = merged.concat(extras);
  cfg.settings._danceLayoutV3 = true;
  cfg.settings._danceLayoutV2 = true;
  if (cfg.settings.welcomeWhisper === undefined) cfg.settings.welcomeWhisper = false;
  return sanitizeFreeConfig(cfg) || true;
}

// مفتاح موحّد للإيموت (يتجاهل حالة الأحرف والشرطات) ولمفتاح اسم الرقصة
function danceEmoteKey(e) { return String(e || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''); }
function danceNameKey(n) { return String(n || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' '); }

// إزالة الرقصات الأساسية المكررة (نفس الإيموت أو نفس الاسم): تُبقى الرقصة الأصلية مرة واحدة فقط
// ويُضاف رقم الرقصة المكررة كمرادف على الرقصة الأصلية حتى كتابة الرقم القديم تشغّل نفس الرقصة بلا تكرار في القائمة.
// رقصات المستخدم المخصصة (namedCustom/repeat) لا تُحذف أبداً.
function dedupeBaseDances(cfg) {
  if (!cfg || !Array.isArray(cfg.dances)) return false;
  const seenE = new Map(), seenN = new Map();
  const out = [];
  let changed = false;
  cfg.dances.forEach(function (d) {
    if (!d || typeof d !== 'object') { changed = true; return; }
    if (d.namedCustom === true || d.repeat === true) { out.push(d); return; }
    const ek = danceEmoteKey(d.emoteId), nk = danceNameKey(d.name);
    const dup = (ek && seenE.get(ek)) || (nk && seenN.get(nk)) || null;
    if (dup) {
      const num = String(d.words || '').split(/[،,]/)[0].trim();
      if (/^\d+$/.test(num)) {
        const words = String(dup.words || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
        if (words.indexOf(num) === -1) dup.words = words.concat([num]).join('، ');
      }
      changed = true;
      return;
    }
    if (ek) seenE.set(ek, d);
    if (nk) seenN.set(nk, d);
    out.push(d);
  });
  if (out.length !== cfg.dances.length) cfg.dances = out;
  return changed;
}

// فلتر دائم خفيف (V3): لا يستبدل أي إيموت حقيقي؛ يضمن علامة التخطيط، كلمات قائمة الرقصات، وإزالة التكرار
function sanitizeFreeConfig(cfg) {
  if (!cfg) return false;
  let changed = false;
  if (cfg.settings) {
    if (cfg.settings._danceLayoutV3 !== true) { cfg.settings._danceLayoutV3 = true; changed = true; }
    if (cfg.settings._danceLayoutV2 !== true) { cfg.settings._danceLayoutV2 = true; changed = true; }
    if (!cfg.settings.danceListWords) { cfg.settings.danceListWords = DEFAULT_CONFIG.settings.danceListWords; changed = true; }
    if (!Array.isArray(cfg.settings.managers)) { cfg.settings.managers = []; changed = true; }
    if (!Array.isArray(cfg.settings.customFields)) { cfg.settings.customFields = []; changed = true; }
    if (!cfg.settings.managerPerms || typeof cfg.settings.managerPerms !== 'object') { cfg.settings.managerPerms = { all: true, perms: [] }; changed = true; }
    if (!cfg.settings.actionCommands || typeof cfg.settings.actionCommands !== 'object') { cfg.settings.actionCommands = {}; changed = true; }
    Object.keys(DEFAULT_CONFIG.settings.actionCommands || {}).forEach(function (ak) {
      if (!cfg.settings.actionCommands[ak]) { cfg.settings.actionCommands[ak] = JSON.parse(JSON.stringify(DEFAULT_CONFIG.settings.actionCommands[ak])); changed = true; }
    });
  }
  if (dedupeBaseDances(cfg)) changed = true;
  return changed;
}

// رقصات مخصصة (مثل «جوست» من رقم رقصة) تُحفظ أيضاً في متغير بيئة HIGHRISE_CUSTOM_DANCES
// لأن Render المجاني يمسح القرص عند كل إعادة تشغيل — بهذا لا تضيع رقصاتك أبداً
function mergeEnvDances(cfg) {
  if (!cfg || !Array.isArray(cfg.dances)) return 0;
  let added = 0;
  let list = null;
  try { list = JSON.parse(process.env.HIGHRISE_CUSTOM_DANCES || 'null'); } catch (e) { list = null; }
  if (!Array.isArray(list)) return 0;
  list.forEach(function (ed) {
    if (!ed || typeof ed !== 'object') return;
    const emoteId = String(ed.emoteId || '').trim();
    if (!emoteId) return;
    const word = String(ed.word || ed.words || '').split(/[،,]/)[0].trim();
    if (!word) return;
    const exists = cfg.dances.some(function (d) {
      return String(d.words || '').split(/[،,]/)[0].trim() === word || (d.namedCustom === true && String(d.name || '') === String(ed.name || word));
    });
    if (exists) return;
    const num = String(ed.number || ed.newNumber || '');
    let words = word;
    const used = new Set(cfg.dances.map(function (d) { return String(d.words || '').split(/[،,]/)[0].trim(); }));
    if (/^\d+$/.test(num)) {
      if (!used.has(num)) words = word + '، ' + num;
    } else {
      let next = 1;
      while (used.has(String(next))) next++;
      words = word + '، ' + next;
    }
    cfg.dances.push({
      id: 'env_' + word,
      name: String(ed.name || word),
      emoteId: emoteId,
      sourceNumber: String(ed.sourceNumber || ed.baseNumber || ''),
      words: words,
      reply: '', sensitive: false, enabled: true, repeat: true, namedCustom: true,
      access: ed.access === 'vip' || ed.access === 'owner' ? ed.access : 'public'
    });
    added++;
  });
  return added;
}

function loadAccount(user) {
  const p = accountPath(user);
  let migrated = false;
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
      if (saved.settings && saved.settings.actionCommands && merged.settings.actionCommands) {
        Object.keys(merged.settings.actionCommands).forEach(function (ak) {
          merged.settings.actionCommands[ak] = Object.assign({}, merged.settings.actionCommands[ak], saved.settings.actionCommands[ak] || {});
        });
      }
      if (!saved.movement || saved.movement.teleportEmote === undefined) merged.movement.teleportEmote = false;
      if (Array.isArray(saved.userPermissions)) merged.settings.userPermissions = saved.userPermissions;
      if (saved.settings && Array.isArray(saved.settings.userPermissions)) merged.settings.userPermissions = saved.settings.userPermissions;
      if (String(user) === DEFAULT_USER) {
        if (process.env.HIGHRISE_TOKEN && !String(merged.bot.token || '').trim()) merged.bot.token = String(process.env.HIGHRISE_TOKEN).trim();
        if (process.env.HIGHRISE_ROOM && !String(merged.bot.roomId || '').trim()) merged.bot.roomId = String(process.env.HIGHRISE_ROOM).trim();
        mergeEnvDances(merged);
      }
      // مهم: DEFAULT_CONFIG الجديد يحمل _danceLayoutV3=true — إن كان الحساب المحفوظ قديماً (بلا V3)
      // يجب ألا ترث علامة V3 من الافتراضي حتى يعمل الترحيل فعلاً على تخطيطه القديم
      if (saved.settings && saved.settings._danceLayoutV3 !== true) {
        delete merged.settings._danceLayoutV3;
        delete merged.settings._danceLayoutV2;
      }
      migrated = migrateDanceLayout(merged);
      if (migrated) {
        try { saveAccount(user, merged); } catch (e) {}
        console.log('[Server] ✅ تم ترحيل تخطيط الرقصات المجاني (_danceLayoutV3) للحساب', user);
      }
      return merged;
    }
  } catch (e) { console.error('[Server] خطأ قراءة إعدادات الحساب:', e.message); }
  const def = defaultConfigFor(user);
  if (String(user) === DEFAULT_USER) {
    if (process.env.HIGHRISE_TOKEN) def.bot.token = String(process.env.HIGHRISE_TOKEN).trim();
    if (process.env.HIGHRISE_ROOM) def.bot.roomId = String(process.env.HIGHRISE_ROOM).trim();
    mergeEnvDances(def);
  }
  migrateDanceLayout(def);
  return def;
}

function saveAccount(user, cfg) {
  cfg.__savedAt = Date.now();
  fs.writeFileSync(accountPath(user), JSON.stringify(cfg, null, 2), 'utf8');
  cloudSchedule();
}

function applyLiveConfig(user) {
  syncExtraBotsConfig();
  if (bot && running && typeof bot.updateConfig === 'function' && currentOwner === user) {
    try { bot.updateConfig(config); pushLog('⚡ الأوامر والإعدادات طُبّقت مباشرة على البوت دون إعادة اتصال', 'info'); return true; }
    catch (e) { pushLog('⚠️ تعذّر التحديث المباشر: ' + e.message, 'error'); }
  }
  return false;
}

function wordArr(v) {
  return String(v || '').split(/[،,؛;\n|\/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
}

/* ===== نظام الرتب المتعدد (نفس منطق bot-runtime.js): owner / manager / moderator / vip / public ===== */
function normalizeRolesInput(roles) {
  const out = [];
  const list = Array.isArray(roles) ? roles : (typeof roles === 'string' ? roles.split(/[،,\s+]+/) : []);
  list.forEach(function (r) {
    const s = String(r == null ? '' : r).trim().toLowerCase();
    let id = '';
    if (s === 'owner' || s === 'المالك') id = 'owner';
    else if (s === 'manager' || s === 'اداري' || s === 'الإداري') id = 'manager';
    else if (s === 'moderator' || s === 'admin' || s === 'مشرف' || s === 'المشرفين' || s === 'مشرفين') id = 'moderator';
    else if (s === 'vip' || s === 'مميز') id = 'vip';
    else if (s === 'public' || s === 'عام' || s === 'عامة' || s === 'everyone' || s === 'all') id = 'public';
    if (id && out.indexOf(id) === -1) out.push(id);
  });
  if (out.indexOf('public') !== -1) return ['public'];
  return out;
}
const ROLES_LABELS_SRV = { owner: 'المالك', manager: 'اداري', moderator: 'المشرفين', vip: 'VIP', public: 'العامين' };
function accessFromRolesServer(roles) {
  const r = normalizeRolesInput(roles);
  if (!r.length || r.indexOf('public') !== -1) return 'public';
  if (r.length === 1) {
    if (r[0] === 'owner') return 'owner';
    if (r[0] === 'vip') return 'vip';
    if (r[0] === 'moderator') return 'admin';
  }
  return 'vip';
}
function rolesOfItem(x) {
  if (!x) return ['public'];
  const ex = normalizeRolesInput(x.roles);
  if (ex.length) return ex;
  return normalizeRolesInput([x.access || 'public']);
}

function catalogOf(cfg) {
  const st = cfg.settings || {}, mv = cfg.movement || {}, bt = cfg.bot || {};
  const ac = st.actionCommands || {};
  const list = [];
  const ROLES_LABEL = { owner: 'المالك', manager: 'اداري', moderator: 'المشرفين', vip: 'VIP', public: 'العامين' };
  function rolesText(roles) {
    const r = normalizeRolesInput(roles);
    return r.map(function (x) { return ROLES_LABEL[x] || x; }).join(' + ');
  }
  function pushAction(key, fallbackWords, description) {
    const a = ac[key] || {};
    const roles = rolesOfItem({ roles: a.roles, access: a.access || 'public' });
    list.push({
      kind: 'system', id: 'action_' + key, category: 'أوامر خاصة', name: ACTION_LABELS[key] || key,
      words: a.words != null && String(a.words).trim() ? a.words : fallbackWords,
      access: a.access || 'public', roles: roles, rolesLabel: rolesText(roles),
      enabled: a.enabled !== false, description: description + ' — لمن: ' + rolesText(roles),
      settingsKey: 'settings.actionCommands.' + key
    });
  }
  list.push({ kind: 'system', id: 'stopWords', category: 'أساسية', name: 'إيقاف الرقصة', words: st.stopWords || '', access: 'public', roles: ['public'], enabled: true, description: 'توقف / 0 / stop / اوقف — يوقف الرقصة والحركة الجارية فوراً (EmoteRequest idle) بلا انتظار انتهاء المدة وبلا Teleport (للجميع دائماً)', settingsKey: 'stopWords' });
  list.push({ kind: 'system', id: 'helpWords', category: 'أساسية', name: 'قائمة الأوامر', words: st.helpWords || '', access: 'public', roles: ['public'], enabled: true, description: 'اوامر / مساعدة / help — يرسل الأوامر حسب رتبة اللاعب', settingsKey: 'helpWords' });
  list.push({ kind: 'system', id: 'danceListWords', category: 'أساسية', name: 'قائمة الرقصات', words: st.danceListWords || '', access: 'public', roles: ['public'], enabled: true, description: 'قائمة الرقصات / الرقصات / dances — يعرض كل الرقصات بأرقامها في الخاص', settingsKey: 'danceListWords' });
  const mvRoles = rolesOfItem({ roles: mv.roles, access: mv.access || 'public' });
  list.push({ kind: 'system', id: 'upWords', category: 'حركة', name: 'تحريك لأعلى', words: mv.upWords || '', access: mv.access || 'public', roles: mvRoles, rolesLabel: rolesText(mvRoles), enabled: mv.enabled !== false, description: 'يرفع اللاعب خطوة لأعلى', settingsKey: 'movement.upWords' });
  pushAction('fetch', 'جلب، اجلب، جيب', 'جلب <الاسم> — ينقل الشخص إلى مكانك بالضبط (نفس الإحداثيات والاتجاه)');
  pushAction('return', 'ارجاع، ارجع، رجع', 'ارجاع أو ارجاع <الاسم> — يرجع اللاعب إلى موقعه الأصلي قبل الجلب');
  pushAction('hit', 'ضرب، اضرب، صفعة', 'ضرب <الاسم> — أنت تسوي رقصة الضرب واللاعب المذكور تسوي رقصة السقوط');
  pushAction('take', 'خذ، خذوا، ودي، اودي، نقل، انقل، take, move', 'خذ <اسم1> إلى <اسم2> — ينقل الأول إلى مكان الثاني بالضبط');
  pushAction('freeze', 'تثبيت، ثبت، اثبت، فريز، freeze, fix', 'تثبيت <الاسم> — يجمّد اللاعب في مكانه تماماً فلا يتحرك ولا يرقص حتى يُكتب «فك <الاسم>»');
  pushAction('unfreeze', 'فك، فك التثبيت، فك تثبيت، فك السجن، فك سجن، حرر، unfreeze, unfix, release', 'فك <الاسم> — يفك التثبيت أو السجن ويعيد للاعب قدرته على الحركة (والمسجون يعود لمكانه قبل السجن)');
  pushAction('jail', 'سجن، احبس، اسجن، حبس، سجنه، jail, prison', 'سجن <الاسم> — ينقل اللاعب إلى نقطة سجن معزولة ويمنعه من الحركة حتى يُكتب «فك <الاسم>»');
  list.push({ kind: 'system', id: 'downWords', category: 'حركة', name: 'تحريك لأسفل', words: mv.downWords || '', access: mv.access || 'public', roles: mvRoles, rolesLabel: rolesText(mvRoles), enabled: mv.enabled !== false, description: 'ينزل اللاعب خطوة لأسفل', settingsKey: 'movement.downWords' });
  list.push({ kind: 'system', id: 'danceAliases', category: 'رقصات', name: 'بادئات الرقص', words: st.danceAliases || '', access: 'public', roles: ['public'], enabled: true, description: 'رقصة / رقص / dance', settingsKey: 'danceAliases' });
  list.push({ kind: 'system', id: 'teleportAliases', category: 'انتقال', name: 'بادئات الانتقال', words: st.teleportAliases || '', access: 'public', roles: ['public'], enabled: true, description: 'روح / انتقل / اذهب / tp / go', settingsKey: 'teleportAliases' });
  list.push({ kind: 'system', id: 'welcomeMessage', category: 'ترحيب', name: 'رسالة الترحيب بالداخل', words: bt.welcomeMessage || '', access: 'public', roles: ['public'], enabled: st.welcomeOnJoin !== false, description: 'تُرسل في شات الروم عند دخول أي لاعب، مع {name} لاسمه', settingsKey: 'bot.welcomeMessage' });
  (cfg.dances || []).forEach(function (d, i) {
    const roles = rolesOfItem(d);
    list.push({ kind: 'dance', id: d.id || ('d' + (i + 1)), category: 'رقصة', name: d.name || d.emoteId || 'رقصة', words: d.words || '', emoteId: d.emoteId || '', access: d.access || 'public', roles: roles, rolesLabel: rolesText(roles), enabled: d.enabled !== false, description: 'إيموت: ' + (d.emoteId || '') + ' — لمن: ' + rolesText(roles) });
  });
  (cfg.destinations || []).forEach(function (d, i) {
    const roles = rolesOfItem(d);
    list.push({ kind: 'destination', id: d.id || ('t' + (i + 1)), category: 'انتقال', name: d.name || 'وجهة', words: d.words || '', coords: [d.x, d.y, d.z], access: d.access || 'public', roles: roles, rolesLabel: rolesText(roles), enabled: d.enabled !== false, description: 'إحداثيات (' + [d.x, d.y, d.z].join(', ') + ') — لمن: ' + rolesText(roles) });
  });
  (cfg.customCommands || []).forEach(function (c, i) {
    const roles = rolesOfItem(c);
    list.push({ kind: 'custom', id: c.id || ('c' + (i + 1)), category: 'أمر إضافي', name: c.name || '', words: c.words || '', access: c.access || 'public', roles: roles, rolesLabel: rolesText(roles), enabled: c.enabled !== false, description: 'أمر مخصص — لمن: ' + rolesText(roles) });
  });
  return list;
}
const ACTION_LABELS = { fetch: 'جلب لاعب', return: 'إرجاع لاعب', hit: 'ضرب لاعب', take: 'خذ (نقل لاعب إلى لاعب)', freeze: 'تثبيت لاعب', unfreeze: 'فك التثبيت/السجن', jail: 'سجن لاعب' };

function smartEnv() {
  return {
    getConfig: function () { return clone(config || loadAccount(currentOwner || DEFAULT_USER)); },
    setConfig: function (cfg) { config = cfg; },
    saveConfig: function (user, cfg) { saveAccount(user, cfg); },
    applyLive: function (user) { syncExtraBotsConfig(); if (bot && currentOwner === user) applyLiveConfig(user); },
    broadcast: broadcast,
    getState: getState,
    pushLog: pushLog,
    emotes: (function () { try { return require('./emotes.js'); } catch (e) { return []; } })()
  };
}

function runDoctor(user, problem) {
  const smartRes = SMART.applySmartIdea(user, problem, smartEnv());
  if (smartRes && smartRes.smart) return smartRes;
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
    if (Number(st.cooldownMs) > 250 || Number(st.cooldownMs) < 0) { st.cooldownMs = 250; changed = true; note('ضبط زمن الانتظار إلى 250ms', 'استجابة أسرع'); }
    if (!st.actionCommands) st.actionCommands = {};
    if (!st.actionCommands.fetch) { st.actionCommands.fetch = { words: 'جلب، اجلب، جيب', access: 'public', enabled: true }; changed = true; }
    if (!st.actionCommands.return) { st.actionCommands.return = { words: 'ارجاع، ارجع، رجع', access: 'public', enabled: true }; changed = true; }
    if (!st.actionCommands.hit) { st.actionCommands.hit = { words: 'ضرب، اضرب، صفعة', access: 'public', enabled: true, actorEmoteId: 'emote-slap', victimEmoteId: 'emote-deathdrop' }; changed = true; }
    if (!st.actionCommands.take) { st.actionCommands.take = { words: 'خذ، خذوا، ودي، اودي، نقل، انقل، take, move', access: 'public', enabled: true }; changed = true; }
    if (!Array.isArray(st.managers)) { st.managers = []; changed = true; }
    if (!st.managerPerms || typeof st.managerPerms !== 'object') { st.managerPerms = { all: true, perms: [] }; changed = true; }
    if (cfg.movement && cfg.movement.teleportEmote !== false) { cfg.movement.teleportEmote = false; changed = true; note('تعطيل رقصة 11.5 ثانية بعد الانتقال', 'الآن الانتقال لا يسبب أي رقصة إضافية'); }
    if (st.replyMode === 'off') { st.replyMode = 'smart'; changed = true; note('تفعيل ردود البوت'); }
  }

  // 1.5) أوامر جلب / ارجاع / ضرب
  if (wants(['جلب', 'اجلب', 'جيب', 'ارجاع', 'ارجع', 'ضرب', 'اضرب', 'صفعه', 'صفعة', 'تثبيت', 'فك', 'سجن', 'اسم', 'لاعب'])) {
    const st = cfg.settings || {};
    if (!st.actionCommands) st.actionCommands = {};
    ['fetch', 'return', 'hit', 'take', 'freeze', 'unfreeze', 'jail'].forEach(function (k) {
      const def = (DEFAULT_CONFIG.settings.actionCommands || {})[k] || {};
      st.actionCommands[k] = Object.assign({ access: def.access || ((k === 'freeze' || k === 'unfreeze' || k === 'jail') ? 'vip' : 'public'), roles: def.roles || undefined, enabled: true }, st.actionCommands[k] || {});
      if (!st.actionCommands[k].words) { st.actionCommands[k].words = def.words || ''; changed = true; }
    });
    info('أوامر الأسماء فعّالة: جلب <الاسم> (إلى مكانك بالضبط) · ارجاع · ضرب <الاسم> · خذ <اسم> إلى <اسم> · تثبيت <اسم> · فك <اسم> · سجن <اسم>');
  }

  // 2) الترحيب باللاعبين
  if (wants(['ترحيب', 'دخول', 'لاعب', 'اسم', 'welcome'])) {
    const bt = cfg.bot || {}, st = cfg.settings || {};
    if (st.welcomeOnJoin === false) { st.welcomeOnJoin = true; changed = true; note('تفعيل الترحيب عند الدخول'); }
    if (!/{name}|%name%/.test(String(bt.welcomeMessage || ''))) {
      bt.welcomeMessage = 'أهلاً بك يا {name} 👋 مرحباً في الروم! اكتب «اوامر» لمعرفة أوامر البوت 🎉';
      changed = true; note('تحديث رسالة الترحيب لتذكر اسم اللاعب');
    }
    if (st.farewellOnLeave === false) { st.farewellOnLeave = true; changed = true; note('تفعيل الوداع عند الخروج'); }
    const defSt = (DEFAULT_CONFIG && DEFAULT_CONFIG.settings) || {};
    const msgKeys = ['welcomeOwner', 'welcomeRoomOwner', 'welcomeAdmin', 'welcomeManager', 'welcomeVip', 'welcomePublic', 'farewellOwner', 'farewellRoomOwner', 'farewellAdmin', 'farewellManager', 'farewellVip', 'farewellPublic'];
    let filled = 0;
    msgKeys.forEach(function (k) { if (!st[k] || !String(st[k]).trim()) { st[k] = defSt[k] || ''; filled++; } });
    if (filled) { changed = true; note('استكمال رسائل الترحيب/الوداع لكل فئة (' + filled + ')'); }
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
    info('لا يقوم الطبيب بإيقاف رقصاتك تلقائياً من سجلات قديمة — لا تُعطَّل رقصة إلا بضغطك أنت أو رفضها الحي من Highrise عند تكرارها');
    const activeDancesCount = (cfg.dances || []).filter(function (d) { return d.enabled !== false; }).length;
    info('الرقصات النشطة حالياً: ' + activeDancesCount + ' — كل رقصة تتجدد تلقائياً بلا نهاية (تُعاد قبل انتهاء مدتها بـ 250ms) حتى تُكتب «توقف» فتتوقف الحركة الجارية فوراً · والأوامر تعمل فقط عند كتابتها وحدها');
  }

  // 5) حفظ وتطبيق مباشر دون فصل الاتصال أو إعادة تشغيل البوت أبداً
  if (changed) {
    saveAccount(user, cfg);
    if (user === (currentOwner || DEFAULT_USER)) config = cfg;
    if (bot && currentOwner === user) applyLiveConfig(currentOwner || user);
  }
  const diag = (bot && bot.getDiagnostics) ? bot.getDiagnostics() : null;
  const isConnected = diag ? diag.connected : status.connected;
  info('حالة البوت: ' + (isConnected ? 'متصل الآن ✅' : (manualStopped ? 'متوقف بإيقاف يدوي منك — لن يُشغَّل تلقائياً حتى تضغط تشغيل' : 'جاري اتصاله تلقائياً 🔄')) + ' · الأوامر: ' + ((diag && diag.commands) || catalogOf(cfg).length) + ' · الرقصات النشطة: ' + ((diag && diag.activeDances) || (cfg.dances || []).filter(function (d) { return d.enabled !== false; }).length));
  return { ok: true, fixes: fixes, report: report, connected: !!status.connected };
}


function liveConnected() {
  if (bot && typeof bot.getDiagnostics === 'function') {
    try { return !!bot.getDiagnostics().connected; } catch (e) {}
  }
  return false;
}
function getState() {
  status.connected = liveConnected();
  if (status.connected) status.error = null;
  return { running: !!bot, status: status, config: config, owner: currentOwner, tunnel: getTunnelState(), watchdog: watchdogEnabled, commandLog: commandLog.slice(-120), bots: getBotList(), cloudBackup: { enabled: CLOUD_ENABLED, ready: cloudReady, saving: cloudSaving, lastSyncAt: cloudLastSyncAt, files: cloudFilesCount, error: cloudError } };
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
function startBot(owner, fromWatchdog) {
  if (manualStopped && fromWatchdog) return false;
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
    onLog: function (text, level) { pushLog(text, level, true); },
    onStatus: function (s) {
      status = Object.assign(status, s);
      if (s.connected) status.error = null;
      broadcast('status', getState(), true);
    },
    onCommand: function (ev) {
      const entry = Object.assign({ time: new Date().toLocaleTimeString('ar') }, ev || {});
      commandLog.push(entry);
      if (commandLog.length > 300) commandLog.shift();
      broadcast('command', entry, true);
    },
    onConfigChange: function (newCfg) {
      try {
        config = Object.assign({}, config || loadAccount(DEFAULT_USER), newCfg);
        saveAccount(DEFAULT_USER, config);
        pushLog('✅ تم حفظ إعدادات الحساب تلقائيًا من داخل اللعبة', 'info', true);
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
  startEnabledExtraBots();
  broadcast('status', getState(), true);
  return true;
}

function stopBot(silent) {
  stopAllExtraBots(true);
  if (bot && typeof bot.stop === 'function') { try { bot.stop(); } catch (e) {} }
  bot = null;
  running = false;
  status.connected = false;
  status.startedAt = null;
  if (!silent) pushLog('■ تم إيقاف البوت من لوحة التحكم', 'info');
  broadcast('status', getState(), true);
}

/* ============ إدارة عدة بوتات في نفس الموقع (للمالك فقط) ============ */
function botSlug(s) {
  const raw = String(s || '').trim().toLowerCase();
  if (!raw) return '';
  const ascii = raw.replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  if (!/[^\x00-\x7F]/.test(raw) && ascii) return ascii.slice(0, 32);
  // الأسماء العربية/غير اللاتينية: معرّف ثابت قصير من بصمة الاسم (يمنع التعارض ويسمح بأي اسم)
  const h = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 8);
  return ((ascii ? ascii.slice(0, 20) + '_' : 'bot_') + h).slice(0, 32);
}
function maskToken(t) {
  const s = String(t || '');
  return s ? (s.length <= 12 ? '••••••' : s.slice(0, 5) + '••••' + s.slice(-4)) : '';
}
function loadExtraBotDefs() {
  let fromEnv = [];
  try {
    if (process.env.HIGHRISE_BOTS) {
      const parsed = JSON.parse(process.env.HIGHRISE_BOTS);
      if (Array.isArray(parsed)) fromEnv = parsed;
    }
  } catch (e) { console.error('[Server] HIGHRISE_BOTS غير صالح:', e.message); }
  let fromFile = [];
  try { if (fs.existsSync(BOTS_FILE)) { const p = JSON.parse(fs.readFileSync(BOTS_FILE, 'utf8')); if (Array.isArray(p)) fromFile = p; } } catch (e) {}
  const map = new Map();
  fromFile.concat(fromEnv).forEach(function (d) {
    if (!d || typeof d !== 'object') return;
    const id = botSlug(d.id || d.name);
    if (!id || id === 'main') return;
    const rec = map.get(id) || { id: id, name: String(d.name || id).slice(0, 40), token: '', roomId: '', autoStart: true, overrides: {} };
    if (d.name) rec.name = String(d.name).slice(0, 40);
    if (d.token) rec.token = String(d.token).trim();
    if (d.roomId) rec.roomId = String(d.roomId).trim();
    if (d.autoStart !== undefined) rec.autoStart = d.autoStart !== false;
    if (d.overrides && typeof d.overrides === 'object' && !Array.isArray(d.overrides)) rec.overrides = clone(d.overrides);
    map.set(id, rec);
  });
  extraBotDefs = Array.from(map.values()).slice(0, 50);
  return extraBotDefs;
}
function saveExtraBotDefs() {
  try { fs.mkdirSync(ACCOUNTS_DIR, { recursive: true }); fs.writeFileSync(BOTS_FILE, JSON.stringify(extraBotDefs, null, 2), 'utf8'); } catch (e) {}
  cloudSchedule();
}

/* ============ إعدادات مستقلة لكل بوت إضافي (فروقات عن إعدادات البوت الرئيسي) ============ */
// نخزّن فقط ما غيّره المالك لهذا البوت تحديداً (بدل نسخة كاملة 417 رقصة لكل بوت)
// حتى تبقى النسخة السحابية HR_CLOUD_STATE صغيرة وتُحفظ كل البوتات بسهولة، وأي تعديل على الرئيسي يرثه الباقون تلقائياً.
function ownerBaseCfg() {
  const base = config ? clone(config) : loadAccount(DEFAULT_USER);
  base.bot = base.bot || {};
  const envTok = String(process.env.HIGHRISE_TOKEN || '').trim();
  const envRoom = String(process.env.HIGHRISE_ROOM || '').trim();
  if (!String(base.bot.token || '').trim() && envTok) base.bot.token = envTok;
  if (!String(base.bot.roomId || '').trim() && envRoom) base.bot.roomId = envRoom;
  return base;
}
function diffPlain(baseObj, nextObj, skip) {
  const out = {};
  const b = baseObj && typeof baseObj === 'object' ? baseObj : {};
  const n = nextObj && typeof nextObj === 'object' ? nextObj : {};
  Object.keys(n).forEach(function (k) {
    if (skip && skip.indexOf(k) !== -1) return;
    const nv = n[k], bv = b[k];
    if (nv && typeof nv === 'object' && !Array.isArray(nv) && bv && typeof bv === 'object' && !Array.isArray(bv)) {
      const sub = diffPlain(bv, nv, null);
      if (Object.keys(sub).length) out[k] = sub;
    } else if (JSON.stringify(nv) !== JSON.stringify(bv)) {
      out[k] = clone(nv);
    }
  });
  return out;
}
function stableList(list, prefix) {
  return (Array.isArray(list) ? list : []).map(function (item, i) {
    const o = clone(item && typeof item === 'object' ? item : {});
    if (!o.id) o.id = prefix + '_' + crypto.createHash('sha1').update(String(i) + '|' + JSON.stringify(item)).digest('hex').slice(0, 10);
    return o;
  });
}
function computeBotOverrides(base, next) {
  const b = base || {}, n = next || {};
  const ov = {};
  const bBot = Object.assign({}, b.bot || {});
  const nBot = Object.assign({}, n.bot || {});
  delete bBot.token; delete bBot.roomId; delete bBot.ownerUsername;
  delete nBot.token; delete nBot.roomId; delete nBot.ownerUsername;
  const botDiff = diffPlain(bBot, nBot, ['__savedAt']);
  if (Object.keys(botDiff).length) ov.bot = botDiff;
  const sDiff = diffPlain(b.settings || {}, n.settings || {}, ['_danceLayoutV3', '__savedAt']);
  if (Object.keys(sDiff).length) ov.settings = sDiff;
  const mDiff = diffPlain(b.movement || {}, n.movement || {}, ['__savedAt']);
  if (Object.keys(mDiff).length) ov.movement = mDiff;
  [['dances', 'd_'], ['destinations', 't_'], ['customCommands', 'c_']].forEach(function (pair) {
    const name = pair[0], prefix = pair[1];
    const baseList = stableList(b[name], prefix);
    const nextList = stableList(n[name], prefix);
    const baseMap = new Map(); baseList.forEach(function (x) { baseMap.set(String(x.id), x); });
    const nextIds = new Set(nextList.map(function (x) { return String(x.id); }));
    const changed = [], removed = [];
    nextList.forEach(function (x) {
      const old = baseMap.get(String(x.id));
      if (!old || JSON.stringify(old) !== JSON.stringify(x)) changed.push(x);
    });
    baseList.forEach(function (x) { if (!nextIds.has(String(x.id))) removed.push(String(x.id)); });
    if (changed.length) ov[name] = changed;
    if (removed.length) ov[name + 'Removed'] = removed;
  });
  return ov;
}
function applyBotOverrides(base, ov) {
  const out = clone(base || {});
  out.bot = Object.assign({}, out.bot || {});
  out.settings = Object.assign({}, out.settings || {});
  out.movement = Object.assign({}, out.movement || {});
  ['dances', 'destinations', 'customCommands'].forEach(function (name) {
    out[name] = Array.isArray(out[name]) ? out[name].slice() : [];
  });
  ov = ov && typeof ov === 'object' ? ov : {};
  if (ov.bot && typeof ov.bot === 'object') Object.assign(out.bot, clone(ov.bot));
  if (ov.settings && typeof ov.settings === 'object') {
    Object.keys(ov.settings).forEach(function (k) {
      const v = ov.settings[k];
      if (k === 'actionCommands' && v && typeof v === 'object') {
        out.settings.actionCommands = Object.assign({}, out.settings.actionCommands || {});
        Object.keys(v).forEach(function (ak) {
          out.settings.actionCommands[ak] = Object.assign({}, out.settings.actionCommands[ak] || {}, clone(v[ak] || {}));
        });
      } else if (v !== undefined) out.settings[k] = clone(v);
    });
  }
  if (ov.movement && typeof ov.movement === 'object') Object.assign(out.movement, clone(ov.movement));
  [['dances', 'd_'], ['destinations', 't_'], ['customCommands', 'c_']].forEach(function (pair) {
    const name = pair[0], prefix = pair[1];
    const cur = stableList(out[name], prefix);
    const curMap = new Map(); cur.forEach(function (x) { curMap.set(String(x.id), x); });
    const removed = new Set((Array.isArray(ov[name + 'Removed']) ? ov[name + 'Removed'] : []).map(String));
    removed.forEach(function (id) { curMap.delete(id); });
    (Array.isArray(ov[name]) ? ov[name] : []).forEach(function (item) {
      const id = String(item && item.id || '');
      if (!id) { curMap.set('new_' + curMap.size + '_' + JSON.stringify(item).length, clone(item)); return; }
      const old = curMap.get(id);
      curMap.set(id, old ? Object.assign({}, old, clone(item)) : clone(item));
    });
    out[name] = Array.from(curMap.values());
  });
  out.settings._danceLayoutV3 = true;
  return out;
}
function extraBotConfig(def) {
  return applyBotOverrides(ownerBaseCfg(), (def && def.overrides) || {});
}
function extraRuntimeOf(id) {
  return extraRuntimes.get(String(id)) || null;
}
function extraBotInfo(def) {
  const rec = extraRuntimeOf(def.id);
  const st = rec ? rec.status : { connected: false, error: null, startedAt: null, botUserId: null };
  let connected = !!st.connected;
  if (rec && rec.runtime && typeof rec.runtime.getDiagnostics === 'function') {
    try { connected = !!rec.runtime.getDiagnostics().connected; } catch (e) {}
  }
  return {
    id: def.id, name: def.name, roomId: def.roomId || '',
    tokenSet: !!String(def.token || '').trim(),
    tokenPreview: maskToken(def.token),
    autoStart: def.autoStart !== false,
    running: !!rec, connected: connected,
    startedAt: st.startedAt || null, error: st.error || null,
    botUserId: st.botUserId || null,
    customConfig: !!(def.overrides && Object.keys(def.overrides).length)
  };
}
function getBotList() {
  const base = config || loadAccount(DEFAULT_USER);
  const main = {
    id: 'main', name: (base.bot && base.bot.name) || DEFAULT_USER,
    roomId: (base.bot && base.bot.roomId) || '',
    tokenSet: !!String((base.bot && base.bot.token) || process.env.HIGHRISE_TOKEN || '').trim(),
    tokenPreview: maskToken((base.bot && base.bot.token) || process.env.HIGHRISE_TOKEN),
    autoStart: true, running: !!bot, connected: liveConnected(),
    startedAt: status.startedAt || null, error: status.error || null,
    botUserId: status.botUserId || null, isMain: true
  };
  return [main].concat(extraBotDefs.map(extraBotInfo));
}
function getBotSender(botId) {
  const id = String(botId || 'main');
  if (id === 'main') {
    if (!bot || !liveConnected()) return { ok: false, error: 'البوت الرئيسي غير متصل بالروم' };
    return { ok: true, runtime: bot, botId: 'main', botName: (config && config.bot && config.bot.name) || 'البوت الرئيسي' };
  }
  const rec = extraRuntimeOf(id);
  const def = extraBotDefs.find(function (d) { return d.id === id; });
  if (!def) return { ok: false, error: 'البوت المطلوب غير موجود' };
  if (!rec || !rec.runtime) return { ok: false, error: 'البوت «' + def.name + '» غير مشغّل حالياً' };
  let connected = !!rec.status.connected;
  try { if (typeof rec.runtime.getDiagnostics === 'function') connected = !!rec.runtime.getDiagnostics().connected; } catch (e) {}
  if (!connected) return { ok: false, error: 'البوت «' + def.name + '» غير متصل بالروم' };
  return { ok: true, runtime: rec.runtime, botId: id, botName: def.name };
}
function startExtraBot(def) {
  const id = String(def.id || '');
  if (!id || id === 'main') return false;
  stopExtraBot(id, true);
  // كل بوت إضافي له توكنه الخاص فقط — لا نستخدم توكن البوت الرئيسي أبداً
  const token = String(def.token || '').trim();
  const roomId = String(def.roomId || '').trim();
  if (!token || !roomId) {
    pushLog('⚠️ البوت «' + def.name + '» يحتاج API Token و Room ID خاصين به', 'error', true);
    return false;
  }
  // إعدادات هذا البوت = إعدادات الرئيسي + فروقاته الخاصة (أوامره، رقصاته، ترحيباته، انتقالاته...)
  const base = extraBotConfig(def);
  base.bot = Object.assign({}, base.bot, { name: def.name, token: token, roomId: roomId });
  const rec = { status: { connected: false, botUserId: null, startedAt: Date.now(), error: null }, runtime: null, token: token, roomId: roomId, name: def.name };
  extraRuntimes.set(id, rec);
  const runCfg = Object.assign(base, {
    noExit: true, noConsole: true,
    onLog: function (text, level) { pushLog('🤖[' + def.name + '] ' + text, level, true); },
    onStatus: function (s) {
      rec.status = Object.assign(rec.status, s);
      if (s.connected) rec.status.error = null;
      broadcast('status', getState(), true);
    },
    onCommand: function (ev) {
      const entry = Object.assign({ time: new Date().toLocaleTimeString('ar'), botId: id, botName: def.name }, ev || {});
      commandLog.push(entry);
      if (commandLog.length > 300) commandLog.shift();
      broadcast('command', entry, true);
    },
    onConfigChange: function (newCfg) {
      try {
        const baseCfg = ownerBaseCfg();
        const eff = Object.assign({}, baseCfg, newCfg || {});
        const cur = extraBotDefs.find(function (d) { return d.id === id; });
        if (!cur) return;
        cur.overrides = computeBotOverrides(baseCfg, eff);
        saveExtraBotDefs();
        const rt = extraRuntimeOf(id);
        const next = extraBotConfig(cur);
        next.bot = Object.assign({}, next.bot, { name: cur.name, token: token, roomId: roomId });
        if (rt && typeof rt.runtime.updateConfig === 'function') rt.runtime.updateConfig(next, { keepConnection: true });
        pushLog('✅ حفظ تلقائي من داخل اللعبة للبوت «' + def.name + '»', 'info', true);
      } catch (e) {}
    }
  });
  try {
    rec.lastConfig = JSON.parse(JSON.stringify(extraBotConfig(def)));
    rec.runtime = createHighriseBot(runCfg);
    if (rec.runtime && rec.runtime.error) {
      rec.status.error = rec.runtime.error;
      extraRuntimes.delete(id);
      pushLog('❌ فشل تشغيل البوت «' + def.name + '»: ' + rec.runtime.error, 'error', true);
      return false;
    }
    pushLog('🚀 شغّلنا البوت الإضافي «' + def.name + '» بنجاح', 'info', true);
    broadcast('status', getState(), true);
    return true;
  } catch (e) {
    rec.status.error = e.message;
    extraRuntimes.delete(id);
    pushLog('❌ خطأ تشغيل البوت «' + def.name + '»: ' + e.message, 'error', true);
    broadcast('status', getState(), true);
    return false;
  }
}
function stopExtraBot(id, silent) {
  const rec = extraRuntimes.get(String(id));
  if (!rec) return false;
  if (rec.runtime && typeof rec.runtime.stop === 'function') { try { rec.runtime.stop(); } catch (e) {} }
  extraRuntimes.delete(String(id));
  if (!silent) pushLog('■ تم إيقاف البوت «' + String(id) + '»', 'info', true);
  broadcast('status', getState(), true);
  return true;
}
function stopAllExtraBots(silent) {
  Array.from(extraRuntimes.keys()).forEach(function (id) { stopExtraBot(id, true); });
  if (!silent && extraBotDefs.length) pushLog('■ تم إيقاف كل البوتات الإضافية', 'info', true);
}
function startEnabledExtraBots() {
  extraBotDefs.forEach(function (d) { if (d.autoStart !== false) startExtraBot(d); });
}
function syncExtraBotsConfig() {
  if (!config) return;
  extraBotDefs.forEach(function (def) {
    const rec = extraRuntimeOf(def.id);
    if (!rec || !rec.runtime || typeof rec.runtime.updateConfig !== 'function') return;
    // لا نمرّر أبداً غرفة البوت الرئيسي أو توكنه لبوت إضافي: كل بوت مستقل بغرفته
    const ownToken = rec.token || def.token || '';
    const ownRoom = rec.roomId || def.roomId || '';
    if (!ownToken || !ownRoom) return;
    try {
      // إعدادات خاصة بكل بوت (فروقاته فوق إعدادات الرئيسي) بدل نسخ إعدادات الرئيسي فوقها
      const c = extraBotConfig(def);
      c.bot = Object.assign({}, c.bot, { name: def.name, token: ownToken, roomId: ownRoom });
      rec.runtime.updateConfig(c, { keepConnection: true });
    } catch (e) {}
  });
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
  if (process.platform !== 'win32' || IS_RENDER) {
    autoTunnel = false;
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
let lastAutoRestartAt = 0;
setInterval(function () {
  if (!watchdogEnabled) return;
  const now = Date.now();
  if (IS_RENDER && autoTunnel) autoTunnel = false;
  if (process.platform === 'win32' && !IS_RENDER && autoTunnel && !tunnelUrl && !tunnelProc) {
    startTunnel();
  }
  const cfg = config || loadAccount(DEFAULT_USER);
  const hasCreds = !!(cfg && String(cfg.bot.token || process.env.HIGHRISE_TOKEN || '').trim() && String(cfg.bot.roomId || process.env.HIGHRISE_ROOM || '').trim());
  const diag = (bot && typeof bot.getDiagnostics === 'function') ? bot.getDiagnostics() : null;
  if (diag) status.connected = !!diag.connected;

  if (hasCreds && !manualStopped) {
    if (!bot) {
      if (now - lastAutoRestartAt > 15000) {
        lastAutoRestartAt = now;
        pushLog('🔄 مراقب البوت: إعادة تشغيل البوت تلقائياً...', 'info', true);
        startBot(currentOwner || DEFAULT_USER, true);
      }
    } else if (diag && !diag.connected && !diag.reconnecting && now - (status.startedAt || 0) > 25000) {
      if (now - lastAutoRestartAt > 25000) {
        lastAutoRestartAt = now;
        pushLog('🔄 مراقب البوت: كشف انقطاع غير نشط — إعادة بناء اتصال البوت تلقائياً...', 'info', true);
        startBot(currentOwner || DEFAULT_USER, true);
      }
    }
  }
  if (now - lastHeartbeat > 5 * 60 * 1000) {
    lastHeartbeat = now;
    pushLog('💓 فحص دوري: الموقع يعمل · ' + (diag && diag.connected ? 'البوت متصل فعلياً ✅' : (manualStopped ? 'البوت متوقف يدوياً ⏹️' : 'البوت يُعيد الاتصال 🔄')), 'info', true);
  }
}, 20000);

// نبضة خارجية حقيقية كل 4 دقائق عبر رابط Render العام — تمنع السبات حتى بدون تشغيل جهاز المستخدم
function selfPingExternal() {
  try {
    const base = String(process.env.RENDER_EXTERNAL_URL || 'https://highrise-bot-builder.onrender.com').replace(/\/+$/, '');
    const mod = base.indexOf('https:') === 0 ? require('https') : require('http');
    const req = mod.get(base + '/login?keepalive=' + Date.now(), { headers: { 'User-Agent': 'HighriseKeepAlive/1.0' } }, function (r) { r.resume(); });
    req.setTimeout(15000, function () { req.destroy(); });
    req.on('error', function () {});
  } catch (e) {}
}
setInterval(selfPingExternal, 4 * 60 * 1000);
setTimeout(selfPingExternal, 15000);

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

  // فحص صحة عام (بدون تسجيل دخول) — يستخدمه المنبّه الخارجي لإبقاء الخدمة المجانية مستيقظة
  if ((p === '/health' || p === '/ping' || p === '/api/health') && (req.method === 'GET' || req.method === 'HEAD')) {
    json(res, 200, {
      ok: true,
      running: !!running,
      connected: !!(status && status.connected),
      bots: (typeof getBotList === 'function' ? getBotList().length : 0),
      uptimeSec: Math.round(process.uptime()),
      time: Date.now()
    });
    return;
  }

  // صفحة الدخول
  if (p === '/login' && (req.method === 'GET' || req.method === 'HEAD')) {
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

  // إعدادات البوت العامة تخص حساب المالك فقط — لا نغيّرها عند زيارة أي مستخدم آخر
  if (!config) {
    currentOwner = DEFAULT_USER;
    config = loadAccount(DEFAULT_USER);
  }

  if (p === '/api/state' && req.method === 'GET') {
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

  if (p === '/api/bots' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذا الإجراء للمالك فقط' }); return; }
    json(res, 200, { ok: true, bots: getBotList(), envHint: JSON.stringify(extraBotDefs.map(function (d) { return { id: d.id, name: d.name, token: d.token, roomId: d.roomId, autoStart: d.autoStart !== false }; })) });
    return;
  }

  // قراءة إعدادات بوت معيّن (الرئيسي أو أي بوت إضافي) لعرضها وتعديلها في لوحة البوت
  if (p === '/api/bots/config' && req.method === 'GET') {
    if (!isOwner(user)) { json(res, 403, { ok: false, error: 'هذا الإجراء للمالك فقط' }); return; }
    const id = String(url.searchParams.get('id') || 'main');
    if (id === 'main') {
      const cfg = ownerBaseCfg();
      json(res, 200, { ok: true, id: 'main', name: (cfg.bot && cfg.bot.name) || DEFAULT_USER, isMain: true, customConfig: false, autoStart: true, roomId: (cfg.bot && cfg.bot.roomId) || '', tokenPreview: maskToken((cfg.bot && cfg.bot.token) || process.env.HIGHRISE_TOKEN), config: cfg });
      return;
    }
    const def = extraBotDefs.find(function (d) { return d.id === id; });
    if (!def) { json(res, 404, { ok: false, error: 'البوت غير موجود' }); return; }
    const cfg = extraBotConfig(def);
    cfg.bot = Object.assign({}, cfg.bot, { name: def.name, token: '', roomId: def.roomId || '' });
    json(res, 200, { ok: true, id: def.id, name: def.name, isMain: false, customConfig: !!(def.overrides && Object.keys(def.overrides).length), autoStart: def.autoStart !== false, roomId: def.roomId || '', tokenPreview: maskToken(def.token), config: cfg });
    return;
  }

  if (p.startsWith('/api/') && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const ownerOnly = ['/api/start','/api/stop','/api/broadcast','/api/tunnel/start','/api/watchdog','/api/autodeploy','/api/exec','/api/doctor','/api/commands/update','/api/commands/smart','/api/commands/delete','/api/dances/named','/api/dances/fix-paid','/api/bots','/api/bots/add','/api/bots/update','/api/bots/control','/api/bots/config'];
      if (ownerOnly.indexOf(p) !== -1 && !isOwner(user)) {
        json(res, 403, { ok: false, error: 'هذا الإجراء للمالك فقط' }); return;
      }

      if (p !== '/api/bots/config' && body && body.config && typeof body.config === 'object') {
  // ملفات الموقع (محمية بجلسة الدخول)
        if (!isOwner(user)) {
          const prev = loadAccount(user);
          body.config.bot = Object.assign({}, prev.bot, body.config.bot, { ownerUsername: user, token: prev.bot.token, roomId: prev.bot.roomId });
          body.config.settings = Object.assign({}, prev.settings, body.config.settings, { botAdmins: prev.settings.botAdmins || [] });
        } else {
          body.config.bot = body.config.bot || {};
          body.config.bot.ownerUsername = user;
        }
        if (!isOwner(user)) {
          body.config.bot = body.config.bot || {};
          body.config.bot.token = '';
          body.config.bot.roomId = '';
          sanitizeFreeConfig(body.config);
          saveAccount(user, body.config);
          pushLog('💾 حفظ إعدادات خاصة بالحساب «' + user + '» (بدون المساس ببوت المالك)', 'info', true);
          json(res, 200, { ok: true, saved: true, applied: false, state: getState() });
          return;
        }
        const prevOwnerCfg = loadAccount(user);
        body.config.settings = Object.assign({}, prevOwnerCfg.settings || {}, body.config.settings || {});
        // مكان عودة البوت يُدار من داخل اللعبة فقط — لا تدعه لقطة لوحة قديمة تمسحه
        body.config.settings.stickySpots = Object.assign({}, (prevOwnerCfg.settings && prevOwnerCfg.settings.stickySpots) || {});
        body.config.movement = Object.assign({}, prevOwnerCfg.movement || {}, body.config.movement || {});
        body.config.settings.actionCommands = Object.assign({}, (prevOwnerCfg.settings && prevOwnerCfg.settings.actionCommands) || {}, (body.config.settings && body.config.settings.actionCommands) || {});
        if (body.config.movement.teleportEmote === undefined) body.config.movement.teleportEmote = false;
        const prevBot = (prevOwnerCfg && prevOwnerCfg.bot) || {};
        if (!String(body.config.bot.token || '').trim() && prevBot.token) body.config.bot.token = prevBot.token;
        if (!String(body.config.bot.roomId || '').trim() && prevBot.roomId) body.config.bot.roomId = prevBot.roomId;
        const credChanged = running && isOwner(user) &&
          ((prevBot.token && String(prevBot.token).trim() !== String(body.config.bot.token).trim()) ||
           (prevBot.roomId && String(prevBot.roomId).trim() !== String(body.config.bot.roomId).trim()));
        sanitizeFreeConfig(body.config);
        saveAccount(user, body.config);
        config = body.config;
        currentOwner = user;
        pushLog('💾 تم حفظ إعدادات الحساب «' + user + '»', 'info', true);
        if (running) {
          if (credChanged) {
            pushLog('🔑 تغيّر التوكن أو Room ID — إعادة اتصال واحدة لازمة لتطبيقه', 'info', true);
            manualStopped = false;
            startBot(user);
          } else if (applyLiveConfig(user)) {
            // تم التطبيق مباشرة دون أي قطع للاتصال
          } else {
            pushLog('ℹ️ حُفظت الإعدادات — البوت غير متصل حالياً وسيطبّقها عند اتصاله التلقائي', 'info', true);
          }
        }
      }
      if (p === '/api/start') { manualStopped = false; startBot(user); }
      else if (p === '/api/stop') { manualStopped = true; stopBot(false); }
      else if (p === '/api/broadcast') {
        const text = String(body.text || '').trim();
        if (!text) { json(res, 400, { ok: false, error: 'اكتب رسالة أولاً' }); return; }
        const sender = getBotSender(body.botId || 'main');
        if (!sender.ok) { json(res, 400, { ok: false, error: sender.error || 'البوت غير متصل بالروم' }); return; }
        const target = body.targetUserId ? String(body.targetUserId) : null;
        let result;
        try {
          if (typeof sender.runtime.sendChatAsync === 'function') result = await sender.runtime.sendChatAsync(text, target);
          else if (typeof sender.runtime.sendChat === 'function') { sender.runtime.sendChat(text, target); result = { ok: true, estimated: true }; }
          else result = { ok: false, error: 'هذا البوت لا يدعم الإرسال (حدّث الصفحة وأعد المحاولة)' };
        } catch (e) { result = { ok: false, error: e.message || 'فشل الإرسال' }; }
        if (!result || !result.ok) {
          const errMsg = (result && result.error) || 'لم يتم إرسال الرسالة — تحقق من اتصال البوت';
          pushLog('⚠️ فشل إرسال رسالة عبر «' + sender.botName + '»: ' + errMsg, 'error', true);
          json(res, 502, { ok: false, error: errMsg, botId: sender.botId, botName: sender.botName });
          return;
        }
        const entry = { time: new Date().toLocaleTimeString('ar'), type: 'manual_chat', botId: sender.botId, botName: sender.botName, user: 'المالك', text: text.slice(0, 120), ok: true };
        commandLog.push(entry); if (commandLog.length > 300) commandLog.shift(); broadcast('command', entry, true);
        pushLog('📢 [' + sender.botName + '] ' + (target ? 'همس للاعب: ' : 'رسالة للروم: ') + text.slice(0, 120), 'info', true);
        json(res, 200, { ok: true, botId: sender.botId, botName: sender.botName, parts: result.parts || 1, sent: result.sent || 1, estimated: !!result.estimated, state: getState() });
        return;
      }
      else if (p === '/api/exec') {
        if (!bot || !status.connected) { json(res, 400, { ok: false, error: 'البوت غير متصل بالروم' }); return; }
        const action = String(body.action || '');
        let execReplies = null;
        if (action === 'chat') {
          const text = String(body.text || '').trim(); if (!text) { json(res, 400, { ok:false, error:'اكتب رسالة' }); return; }
          bot.sendChat(text, body.targetUserId || null);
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
          if (typeof bot.runCommandText === 'function') {
            const rr = await bot.runCommandText(text, body.username || currentOwner || DEFAULT_USER);
            if (Array.isArray(rr)) execReplies = rr;
          }
          else { json(res, 400, { ok:false, error:'هذه الميزة تحتاج إعادة تشغيل البوت بعد التحديث' }); return; }
        } else {
          json(res, 400, { ok:false, error:'إجراء غير معروف' }); return;
        }
        const entry = { time: new Date().toLocaleTimeString('ar'), type: 'manual_' + action, user: 'المالك', text: String(body.text || body.emoteId || action).slice(0,120), ok: true };
        commandLog.push(entry); if (commandLog.length > 300) commandLog.shift(); broadcast('command', entry, true);
        json(res, 200, { ok: true, action: action, replies: execReplies, state: getState() });
        return;
      }
      else if (p === '/api/doctor') {
        const out = runDoctor(user, body.problem || '');
        json(res, 200, out);
        return;
      }
      else if (p === '/api/commands/smart') {
        const out = SMART.applySmartIdea(user, body.idea || body.problem || '', smartEnv());
        json(res, out.ok ? 200 : 400, out);
        return;
      }
      else if (p === '/api/dances/named') {
        const out = SMART.addNamedDance(user, body || {}, smartEnv());
        json(res, out.ok ? 200 : 400, out);
        return;
      }
      else if (p === '/api/dances/fix-paid') {
        const out = SMART.fixPaidDances(user, smartEnv());
        json(res, 200, out);
        return;
      }
      else if (p === '/api/commands/delete') {
        const out = SMART.deleteCommand(user, body || {}, smartEnv());
        json(res, out.ok ? 200 : 400, out);
        return;
      }
      else if (p === '/api/bots/add' && req.method === 'POST') {
        const name = String(body.name || '').trim().slice(0, 40);
        const token = String(body.token || '').trim();
        const roomId = String(body.roomId || '').trim();
        if (!name) { json(res, 400, { ok: false, error: 'اكتب اسماً للبوت' }); return; }
        if (!token || !roomId) { json(res, 400, { ok: false, error: 'أدخل API Token و Room ID للبوت الجديد' }); return; }
        const id = botSlug(body.id || name);
        if (!id || id === 'main') { json(res, 400, { ok: false, error: 'الاسم غير صالح أو محجوز للبوت الرئيسي' }); return; }
        const existing = extraBotDefs.find(function (d) { return d.id === id; });
        if (existing) { json(res, 400, { ok: false, error: 'يوجد بوت بنفس الاسم (' + id + ') — احذفه أولاً أو حدّثه' }); return; }
        if (extraBotDefs.length >= 50) { json(res, 400, { ok: false, error: 'الحد الأقصى 50 بوتاً إضافياً في نفس الموقع' }); return; }
        const def = { id: id, name: name, token: token, roomId: roomId, autoStart: body.autoStart !== false, overrides: {} };
        extraBotDefs.push(def);
        saveExtraBotDefs();
        const started = def.autoStart === false ? false : startExtraBot(def);
        pushLog('🤖 أُضيف بوت جديد «' + name + '»' + (started ? ' وهو يعمل الآن ✅' : ' (أدخل بيانات صحيحة ثم شغّله)'), 'info', true);
        json(res, 200, { ok: true, started: started, bots: getBotList(), state: getState() });
        return;
      }
      else if (p === '/api/bots/update' && req.method === 'POST') {
        const id = String(body.id || '');
        const def = extraBotDefs.find(function (d) { return d.id === id; });
        if (!def) { json(res, 404, { ok: false, error: 'البوت غير موجود' }); return; }
        const credChanged = (body.token && String(body.token).trim() !== String(def.token || '').trim()) ||
          (body.roomId && String(body.roomId).trim() !== String(def.roomId || '').trim());
        const wasAutoStart = def.autoStart !== false;
        if (body.name) def.name = String(body.name).trim().slice(0, 40);
        if (body.token) def.token = String(body.token).trim();
        if (body.roomId) def.roomId = String(body.roomId).trim();
        if (body.autoStart !== undefined) def.autoStart = body.autoStart !== false;
        saveExtraBotDefs();
        const rec = extraRuntimeOf(id);
        if (def.autoStart === false) stopExtraBot(id, true);
        else if (rec && credChanged) startExtraBot(def);
        else if (!rec && !wasAutoStart && def.autoStart !== false) startExtraBot(def);
        else if (rec) {
          try {
            const c = extraBotConfig(def);
            c.bot = Object.assign({}, c.bot, { name: def.name, token: def.token, roomId: def.roomId });
            rec.runtime.updateConfig(c, { keepConnection: true });
            rec.name = def.name;
          } catch (e) {}
        }
        pushLog('✏️ حدّثت بيانات البوت «' + def.name + '»', 'info', true);
        json(res, 200, { ok: true, bots: getBotList(), state: getState() });
        return;
      }
      else if (p === '/api/bots/config' && req.method === 'POST') {
        const id = String(body.id || 'main');
        const incoming = body.config;
        if (!incoming || typeof incoming !== 'object') { json(res, 400, { ok: false, error: 'الإعدادات غير صالحة' }); return; }
        if (id === 'main') {
          const prev = loadAccount(user);
          const next = clone(incoming);
          next.bot = Object.assign({}, prev.bot || {}, next.bot || {}, { ownerUsername: user });
          next.bot.token = String((incoming.bot && incoming.bot.token) || '').trim() || prev.bot.token || '';
          next.bot.roomId = String((incoming.bot && incoming.bot.roomId) || '').trim() || prev.bot.roomId || '';
          next.settings = Object.assign({}, prev.settings || {}, next.settings || {});
          next.settings.stickySpots = Object.assign({}, (prev.settings && prev.settings.stickySpots) || {});
          next.settings.actionCommands = Object.assign({}, (prev.settings && prev.settings.actionCommands) || {}, (next.settings && next.settings.actionCommands) || {});
          next.movement = Object.assign({}, prev.movement || {}, next.movement || {});
          if (next.movement.teleportEmote === undefined) next.movement.teleportEmote = false;
          const credChanged = running && ((prev.bot && prev.bot.token && String(prev.bot.token).trim() !== String(next.bot.token).trim()) ||
            (prev.bot && prev.bot.roomId && String(prev.bot.roomId).trim() !== String(next.bot.roomId).trim()));
          sanitizeFreeConfig(next);
          saveAccount(user, next);
          config = next;
          currentOwner = user;
          if (running) {
            if (credChanged) { manualStopped = false; startBot(user); }
            else applyLiveConfig(user);
          }
          pushLog('💾 حُفظت إعدادات البوت الرئيسي «' + (next.bot.name || DEFAULT_USER) + '»', 'info', true);
          broadcast('status', getState(), true);
          json(res, 200, { ok: true, id: 'main', saved: true, config: next, bots: getBotList(), state: getState() });
          return;
        }
        const def = extraBotDefs.find(function (d) { return d.id === id; });
        if (!def) { json(res, 404, { ok: false, error: 'البوت غير موجود' }); return; }
        if (body.name) def.name = String(body.name).trim().slice(0, 40);
        const base = ownerBaseCfg();
        const next = clone(incoming);
        next.bot = Object.assign({}, base.bot || {}, next.bot || {}, { name: def.name, ownerUsername: base.bot && base.bot.ownerUsername });
        delete next.bot.token; delete next.bot.roomId;
        next.settings = Object.assign({}, base.settings || {}, next.settings || {});
        // مكان عودة هذا البوت يُدار من داخل اللعبة فقط — لا تدعه لقطة لوحة قديمة تمسحه
        next.settings.stickySpots = Object.assign({}, (def.overrides && def.overrides.settings && def.overrides.settings.stickySpots) || {});
        next.movement = Object.assign({}, base.movement || {}, next.movement || {});
        def.overrides = computeBotOverrides(base, next);
        saveExtraBotDefs();
        const rec = extraRuntimeOf(id);
        let applied = false;
        if (rec && rec.runtime) {
          try {
            const eff = extraBotConfig(def);
            eff.bot = Object.assign({}, eff.bot, { name: def.name, token: def.token, roomId: def.roomId });
            rec.runtime.updateConfig(eff, { keepConnection: true });
            rec.name = def.name;
            applied = true;
          } catch (e) {}
        }
        pushLog('💾 حُفظت إعدادات البوت «' + def.name + '»' + (applied ? ' وطُبّقت فوراً ✅' : ''), 'info', true);
        broadcast('status', getState(), true);
        const outCfg = extraBotConfig(def);
        outCfg.bot = Object.assign({}, outCfg.bot, { name: def.name });
        json(res, 200, { ok: true, id: def.id, name: def.name, saved: true, applied: applied, config: outCfg, bots: getBotList(), state: getState() });
        return;
      }
      else if (p === '/api/bots/control' && req.method === 'POST') {
        const id = String(body.id || '');
        const action = String(body.action || '');
        if (id === 'main') {
          if (action === 'start') { const ok = startBot(DEFAULT_USER); json(res, 200, { ok: ok, bots: getBotList(), state: getState() }); return; }
          if (action === 'stop' || action === 'delete') { stopBot(false); json(res, 200, { ok: true, bots: getBotList(), state: getState() }); return; }
          if (action === 'restart') { stopBot(true); const ok = startBot(DEFAULT_USER); json(res, 200, { ok: ok, bots: getBotList(), state: getState() }); return; }
          json(res, 400, { ok: false, error: 'إجراء غير معروف' }); return;
        }
        const def = extraBotDefs.find(function (d) { return d.id === id; });
        if (!def) { json(res, 404, { ok: false, error: 'البوت غير موجود' }); return; }
        if (action === 'start' || action === 'restart') { const ok = startExtraBot(def); json(res, 200, { ok: ok, bots: getBotList(), state: getState() }); return; }
        if (action === 'stop') { stopExtraBot(id, false); json(res, 200, { ok: true, bots: getBotList(), state: getState() }); return; }
        if (action === 'delete') {
          stopExtraBot(id, true);
          extraBotDefs = extraBotDefs.filter(function (d) { return d.id !== id; });
          saveExtraBotDefs();
          pushLog('🗑️ حذفت البوت «' + def.name + '»', 'info', true);
          json(res, 200, { ok: true, bots: getBotList(), state: getState() });
          return;
        }
        json(res, 400, { ok: false, error: 'إجراء غير معروف' }); return;
      }
      else if (p === '/api/commands/update') {
        const cfg = config || loadAccount(user);
        const kind = String(body.kind || '');
        const id = String(body.id || '');
        let target = null;
        if (kind === 'system') {
          const rawKey = String(body.settingsKey || id);
          let parts;
          if (rawKey.indexOf('settings.') === 0) parts = ['settings'].concat(rawKey.slice(9).split('.'));
          else if (rawKey.indexOf('movement.') === 0 || rawKey.indexOf('bot.') === 0) parts = rawKey.split('.');
          else if (rawKey.indexOf('actionCommands.') === 0) parts = ['settings'].concat(rawKey.split('.'));
          else parts = ['settings', rawKey];

          let obj = cfg;
          for (let i = 0; i < parts.length - 1; i++) {
            if (!obj[parts[i]] || typeof obj[parts[i]] !== 'object') obj[parts[i]] = {};
            obj = obj[parts[i]];
          }
          const lastKey = parts[parts.length - 1];
          const fullPath = parts.join('.');
          if (parts[1] === 'actionCommands' && parts[0] === 'settings') {
            const prevObj = (obj[lastKey] && typeof obj[lastKey] === 'object') ? obj[lastKey] : {};
            let roles = rolesOfItem({ roles: prevObj.roles, access: prevObj.access || 'public' });
            if (body.roles != null) { const rr = normalizeRolesInput(body.roles); if (rr.length) roles = rr; }
            else if (body.access != null) { const rr = normalizeRolesInput([body.access]); if (rr.length) roles = rr; }
            const nextObj = {
              words: body.words != null ? String(body.words).slice(0, 500) : (prevObj.words || ''),
              access: accessFromRolesServer(roles),
              roles: roles,
              enabled: body.enabled != null ? body.enabled !== false : prevObj.enabled !== false
            };
            if (prevObj.actorEmoteId) nextObj.actorEmoteId = prevObj.actorEmoteId;
            if (prevObj.victimEmoteId) nextObj.victimEmoteId = prevObj.victimEmoteId;
            obj[lastKey] = nextObj;
            target = Object.assign({ key: fullPath, rolesLabel: roles.map(function (r) { return ROLES_LABELS_SRV[r] || r; }).join(' + ') }, nextObj);
          } else {
            obj[lastKey] = String(body.words != null ? body.words : '').slice(0, 500);
            if (fullPath === 'bot.welcomeMessage') cfg.settings.welcomeOnJoin = body.enabled !== false;
            if (fullPath === 'movement.upWords' || fullPath === 'movement.downWords') {
              cfg.movement.enabled = body.enabled !== false;
              if (body.roles != null) {
                const rr = normalizeRolesInput(body.roles);
                if (rr.length) { cfg.movement.roles = rr; cfg.movement.access = accessFromRolesServer(rr); }
              }
            }
            target = { key: fullPath, words: obj[lastKey], enabled: body.enabled !== false, access: body.access || 'public' };
          }
        } else {
          const arrName = kind === 'dance' ? 'dances' : kind === 'destination' ? 'destinations' : 'customCommands';
          const arr = cfg[arrName] || [];
          target = arr.find(function (x, i) { return String(x.id || ('x' + i)) === id; });
          if (!target) { json(res, 404, { ok: false, error: 'الأمر غير موجود' }); return; }
          if (body.name != null) target.name = String(body.name).slice(0, 80);
          if (body.words != null) target.words = String(body.words).slice(0, 300);
          if (body.reply != null && arrName === 'customCommands') target.reply = String(body.reply).slice(0, 500);
          if (body.emoteId != null && (arrName === 'dances' || arrName === 'customCommands')) {
            const eid = String(body.emoteId || '').trim();
            target.emoteId = eid ? FREE.guardFreeEmote(eid, id || target.words) : '';
          }
          if (body.enabled != null) target.enabled = body.enabled !== false;
          if (body.roles != null) {
            const rr = normalizeRolesInput(body.roles);
            if (rr.length) { target.roles = rr; target.access = accessFromRolesServer(rr); }
          } else if (body.access != null) {
            const rr = normalizeRolesInput([body.access]);
            if (rr.length) { target.roles = rr; target.access = accessFromRolesServer(rr); }
          }
        }
        sanitizeFreeConfig(cfg);
        saveAccount(user, cfg);
        config = cfg;
        applyLiveConfig(user);
        pushLog('✏️ تعديل أمر: ' + (body.name || id) + ' ← ' + (body.words || ''), 'info');
        broadcast('status', getState(), true);
        json(res, 200, { ok: true, command: kind === 'system' ? target : { id: target.id, name: target.name, words: target.words, enabled: target.enabled, roles: target.roles || rolesOfItem(target), access: target.access || 'public' } });
        return;
      }
      else if (p === '/api/tunnel/start') { await startTunnel(); }
      else if (p === '/api/watchdog') {
        watchdogEnabled = body.enabled !== false;
        autoTunnel = (process.platform === 'win32' && !IS_RENDER && body.autoTunnel !== false);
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

/* ============ النسخ الاحتياطي السحابي التلقائي (حفظ دائم بلا أي خطوات إضافية) ============ */
function cloudApi(method, apiPath, body) {
  return new Promise(function (resolve, reject) {
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const base = String(process.env.HR_CLOUD_API_BASE || 'https://api.render.com/v1').replace(/\/+$/, '');
    const u = new URL(base + apiPath);
    const lib = u.protocol === 'http:' ? http : https;
    const req = lib.request({
      hostname: u.hostname, port: u.port || (u.protocol === 'http:' ? 80 : 443), path: u.pathname + u.search, method: method,
      headers: Object.assign({ 'Authorization': 'Bearer ' + CLOUD_KEY, 'Accept': 'application/json' },
        payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {})
    }, function (res) {
      let b = '';
      res.setEncoding('utf8');
      res.on('data', function (d) { b += d; });
      res.on('end', function () {
        let j = null; try { j = b ? JSON.parse(b) : null; } catch (e) {}
        resolve({ status: res.statusCode, json: j, body: b });
      });
    });
    req.on('error', reject);
    req.setTimeout(20000, function () { try { req.destroy(new Error('timeout')); } catch (e) {} });
    if (payload) req.write(payload);
    req.end();
  });
}

function cloudCollectFiles() {
  const files = {};
  try {
    // ترتيب أبجدي ثابت حتى لا تختلف البصمة بين تشغيل وآخر (نفس الملفات = نفس البصمة)
    const names = fs.readdirSync(ACCOUNTS_DIR).filter(function (name) { return /^[A-Za-z0-9_.-]+\.json$/.test(name); }).sort();
    names.forEach(function (name) {
      const raw = fs.readFileSync(path.join(ACCOUNTS_DIR, name), 'utf8');
      if (!raw || raw.length > 4000000) return;
      let min = raw;
      try { min = JSON.stringify(JSON.parse(raw)); } catch (e) { return; }
      files['accounts/' + name] = min;
    });
  } catch (e) {}
  return files;
}

function cloudHash(files) {
  const canon = {};
  Object.keys(files || {}).sort().forEach(function (k) { canon[k] = files[k]; });
  return crypto.createHash('sha256').update(JSON.stringify(canon)).digest('hex');
}

function cloudSchedule(delay) {
  if (!CLOUD_ENABLED || !cloudReady) return;
  cloudDirty = true;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(function () { cloudFlush(false); }, typeof delay === 'number' ? delay : 1200);
  if (cloudTimer.unref) cloudTimer.unref();
}

async function cloudFlush(force) {
  if (!CLOUD_ENABLED || !cloudReady || cloudSaving) return;
  cloudSaving = true;
  let again = false;
  try {
    const files = cloudCollectFiles();
    const h = cloudHash(files);
    if (!force && h === cloudLastHash) { cloudDirty = false; cloudError = null; return; }
    cloudDirty = false;
    const state = { v: 1, updatedAt: Date.now(), files: files };
    const packed = 'HRS1:' + zlib.gzipSync(Buffer.from(JSON.stringify(state), 'utf8')).toString('base64');
    const r = await cloudApi('PUT', '/services/' + encodeURIComponent(CLOUD_SERVICE) + '/env-vars/' + encodeURIComponent(CLOUD_VAR), { value: packed });
    if (r.status !== 200 && r.status !== 201) {
      const msg = (r.json && (r.json.message || r.json.error)) || ('HTTP ' + r.status);
      throw new Error(String(msg).slice(0, 200));
    }
    cloudLastHash = h;
    cloudLastSyncAt = state.updatedAt;
    cloudFilesCount = Object.keys(files).length;
    cloudError = null;
    console.log('[CloudBackup] ☁️ حُفظت نسخة سحابية تلقائية (' + cloudFilesCount + ' ملفات · ' + packed.length + ' حرف)');
  } catch (e) {
    cloudError = e.message;
    console.log('[CloudBackup] ⚠️ تعذّر الحفظ السحابي: ' + e.message);
    again = true;
  } finally {
    cloudSaving = false;
    if (cloudDirty || again) {
      clearTimeout(cloudTimer);
      cloudTimer = setTimeout(function () { cloudFlush(false); }, again ? 5000 : 1500);
      if (cloudTimer.unref) cloudTimer.unref();
    }
  }
}

function cloudDecode(value) {
  const str = String(value || '').trim();
  if (!str) return null;
  let json = '';
  if (str.indexOf('HRS1:') === 0) json = zlib.gunzipSync(Buffer.from(str.slice(5), 'base64')).toString('utf8');
  else json = str;
  return JSON.parse(json);
}

function cloudApply(state) {
  let n = 0;
  if (!state || typeof state !== 'object' || !state.files || typeof state.files !== 'object') return 0;
  try { fs.mkdirSync(ACCOUNTS_DIR, { recursive: true }); } catch (e) {}
  // ملفات الحسابات: تُستعاد فقط إذا لم تكن موجودة محلياً (القرص الجديد) — لا نستبدل ملفاً محلياً أحدث
  Object.keys(state.files).forEach(function (rel) {
    if (!/^accounts\/[A-Za-z0-9_.-]+\.json$/.test(rel)) return;
    const name = path.basename(rel);
    if (name === '_users.json' || name === 'bots.json') return;
    const target = path.join(ACCOUNTS_DIR, name);
    if (fs.existsSync(target)) return;
    try {
      const raw = String(state.files[rel] || '');
      if (!raw || raw.length > 4000000) return;
      JSON.parse(raw);
      fs.writeFileSync(target, raw, 'utf8');
      n++;
    } catch (e) {}
  });
  // المستخدمون (حسابات معتمدة + طلبات انتظار) — النسخة السحابية هي المرجع (حتى لا تتغيّر البصمة كل إقلاع)
  try {
    const uraw = state.files['accounts/_users.json'];
    if (uraw) {
      const ud = JSON.parse(String(uraw));
      if (ud && ud.users && typeof ud.users === 'object') {
        const local = usersDb || {};
        // نبدأ من السحابة ونضيف أي مستخدم/طلب محلي غير موجود فيها
        const mergedUsers = Object.assign({}, local.users || {}, ud.users);
        const mergedPending = Array.isArray(ud.pending) ? ud.pending.slice() : [];
        (Array.isArray(local.pending) ? local.pending : []).forEach(function (p) {
          if (p && p.username && !mergedUsers[p.username] && !mergedPending.some(function (x) { return x.username === p.username; })) mergedPending.push(p);
        });
        if (local.owner && !ud.owner) ud.owner = local.owner;
        if (!ud.owner) ud.owner = local.owner;
        usersDb = { owner: ud.owner, users: mergedUsers, pending: mergedPending };
        fs.writeFileSync(USERS_PATH, JSON.stringify(usersDb, null, 2), 'utf8');
        n++;
      }
    }
  } catch (e) {}
  // تعريفات البوتات الإضافية (لا تُستبدل إن كان الملف المحلي موجوداً)
  try {
    const braw = state.files['accounts/bots.json'];
    if (braw && !fs.existsSync(BOTS_FILE)) {
      const arr = JSON.parse(String(braw));
      if (Array.isArray(arr) && arr.length) { fs.writeFileSync(BOTS_FILE, JSON.stringify(arr, null, 2), 'utf8'); n++; }
    }
  } catch (e) {}
  return n;
}

async function bootCloudBackup() {
  if (!CLOUD_ENABLED) return;
  console.log('[CloudBackup] النسخ الاحتياطي السحابي مفعّل — كل تعديل من اللوحة يُحفظ تلقائياً');
  const apiPath = '/services/' + encodeURIComponent(CLOUD_SERVICE) + '/env-vars/' + encodeURIComponent(CLOUD_VAR);
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const r = await cloudApi('GET', apiPath);
      if (r.status === 200 && r.json && r.json.value) {
        const state = cloudDecode(r.json.value);
        const n = cloudApply(state);
        cloudLastHash = cloudHash(state.files || {});
        cloudLastSyncAt = state.updatedAt || null;
        cloudFilesCount = Object.keys(state.files || {}).length;
        cloudError = null;
        cloudReady = true;
        console.log('[CloudBackup] ✅ استُرجعت الإعدادات تلقائياً (' + n + ' ملف · آخر حفظ: ' + (state.updatedAt ? new Date(state.updatedAt).toLocaleTimeString('ar') : '—') + ')');
        cloudSchedule(3000);
        return;
      }
      if (r.status === 404) {
        cloudReady = true;
        cloudLastHash = '';
        cloudError = null;
        console.log('[CloudBackup] لا توجد نسخة سحابية بعد — تُنشأ أول نسخة تلقائياً الآن');
        cloudSchedule(800);
        return;
      }
      if (r.status === 401 || r.status === 403) {
        cloudError = 'HTTP ' + r.status;
        console.log('[CloudBackup] ⚠️ مفتاح Render API غير مصرّح له (HTTP ' + r.status + ') — النسخ السحابي متوقف');
        return;
      }
      cloudError = 'HTTP ' + r.status;
      console.log('[CloudBackup] ⚠️ قراءة النسخة السحابية فشلت (HTTP ' + r.status + ') — محاولة ' + attempt + '/6');
    } catch (e) {
      cloudError = e.message;
      console.log('[CloudBackup] ⚠️ قراءة النسخة السحابية فشلت: ' + e.message + ' — محاولة ' + attempt + '/6');
    }
    await new Promise(function (res) { const t = setTimeout(res, 1500 * attempt); if (t.unref) t.unref(); });
  }
  console.log('[CloudBackup] ⚠️ تعذّر الاتصال بخدمة النسخ السحابي — سيعمل الموقع لكن بدون حفظ دائم حتى إعادة التشغيل القادمة');
}

/* ============ إيقاظ ذاتي على Render: يمنع نوم الخدمة المجانية بعد 15 دقيقة خمول ============ */
function startSelfKeepAlive() {
  if (process.env.SELF_KEEPALIVE === 'false') return;
  const base = String(
    process.env.SELF_KEEPALIVE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    (process.env.RENDER === 'true' ? 'https://highrise-bot-builder.onrender.com' : '')
  ).trim();
  if (!base || !/^https?:\/\//i.test(base)) return;
  const target = base.replace(/\/+$/, '') + '/login';
  const firstMs = Math.max(500, Number(process.env.SELF_KEEPALIVE_FIRST_MS || 60000) || 60000);
  const everyMs = Math.max(1000, Number(process.env.SELF_KEEPALIVE_MS || 9 * 60 * 1000) || 9 * 60 * 1000);
  const ping = function () {
    try {
      const lib = target.indexOf('https:') === 0 ? require('https') : require('http');
      const req = lib.get(target, { timeout: 25000, headers: { 'User-Agent': 'highrise-bot-builder-self-keepalive' } }, function (res) { res.resume(); });
      req.on('timeout', function () { try { req.destroy(); } catch (e) {} });
      req.on('error', function () {});
    } catch (e) {}
  };
  const t0 = setTimeout(ping, firstMs);
  if (t0.unref) t0.unref();
  const timer = setInterval(ping, everyMs);
  if (timer.unref) timer.unref();
  console.log('[KeepAlive] إيقاظ ذاتي مفعّل كل ' + Math.round(everyMs / 60000) + ' دقيقة → ' + target);
}

function startHttpServer() {
  loadExtraBotDefs();
  server.listen(PORT, '0.0.0.0', function () {
    console.log('\n=====================================================');
    console.log('  Highrise Bot Builder — لوحة التحكم جاهزة');
    console.log('  محلياً: http://localhost:' + PORT);
    console.log('  حساب المالك: ' + DEFAULT_USER);
    console.log('=====================================================\n');
    if (autoTunnel) startTunnel();
    startSelfKeepAlive();
    const shouldAutoStart = process.env.AUTO_START_BOT === 'true' ||
      (process.env.AUTO_START_BOT !== 'false' && process.env.RENDER === 'true');
    if (shouldAutoStart) {
      manualStopped = false;
      startBot(DEFAULT_USER);
    }
  });
}

// أولاً: استرجاع النسخة السحابية (إن وُجدت) ثم تشغيل الخادم والبوتات — كل شيء تلقائي
bootCloudBackup().catch(function (e) {
  console.error('[CloudBackup] خطأ في بدء النسخ السحابي:', e && e.message);
}).then(startHttpServer);
