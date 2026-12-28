/* ============================================================================
 * Highrise Room Bot Runtime
 * محرك البوت الحقيقي الذي يتصل بـ Highrise Bot API (WebSocket)
 * يُستخدم داخل الموقع لتوليد ملف bot.js جاهز للتشغيل بلا أي مكتبات خارجية
 * (Node 22+ يدعم WebSocket مدمجاً؛ للإصدارات الأقدم ثبّت حزمة ws)
 * ============================================================================ */
(function (root) {
  'use strict';

  function createHighriseBot(config) {
    'use strict';

    const WS_EVENTS = ['SessionMetadata', 'ChatEvent', 'UserMovedEvent', 'UserJoinedEvent', 'UserLeftEvent', 'EmoteEvent', 'ReactionEvent'];
    const WS_URL = 'wss://highrise.game/web/botapi?events=' + WS_EVENTS.join(',');
    let cfg = config || {};
    const botCfg = cfg.bot || {};
    const settings = cfg.settings || {};
    const moveCfg = cfg.movement || {};
    const dances = Array.isArray(cfg.dances) ? cfg.dances : [];
    const destinations = Array.isArray(cfg.destinations) ? cfg.destinations : [];
    const customCommands = Array.isArray(cfg.customCommands) ? cfg.customCommands : [];

    const env = typeof process !== 'undefined' && process.env ? process.env : {};
    const token = String(botCfg.token || env.HIGHRISE_TOKEN || '').trim();
    const roomId = String(botCfg.roomId || env.HIGHRISE_ROOM || '').trim();

    if (!token || !roomId) {
      const msg = 'ناقص API Token أو Room ID. ضعهم في لوحة التحكم أو عبر HIGHRISE_TOKEN و HIGHRISE_ROOM.';
      if (typeof config.onLog === 'function') config.onLog(msg, 'error');
      console.error('[Highrise Bot]', msg);
      if (!config.noExit && typeof process !== 'undefined' && process.exit) process.exit(1);
      return { stop: function () {}, state: {}, error: msg };
    }

    // في Node يجب استخدام حزمة ws لأن WebSocket المدمج يتجاهل الترويسات المخصصة (api-token / room-id)
    let WebSocketImpl = null;
    if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) {
      try { WebSocketImpl = require('ws'); } catch (e) { WebSocketImpl = null; }
    }
    if (!WebSocketImpl && typeof WebSocket !== 'undefined') WebSocketImpl = WebSocket;
    if (!WebSocketImpl) {
      const msg = 'حزمة ws غير مثبّتة؛ نفّذ npm install لدعم ترويسات Highrise.';
      if (typeof config.onLog === 'function') config.onLog(msg, 'error');
      console.error('[Highrise Bot]', msg);
      if (!config.noExit && typeof process !== 'undefined' && process.exit) process.exit(1);
      return { stop: function () {}, state: {}, error: msg };
    }
    const FACINGS = ['FrontRight', 'FrontLeft', 'BackRight', 'BackLeft'];

    const positions = new Map();   // userId -> {x,y,z,facing}
    const userNames = new Map();   // userId -> username
    const lastEmotes = new Map();  // targetUserId -> {emoteId, at}
    const pending = new Map();     // rid -> {resolve, reject, timer}
    const cooldowns = new Map();   // userId -> timestamp
    const danceLoops = new Map();  // userId -> {timer, emoteId}

    let ws = null;
    let botUserId = null;
    let roomOwnerId = null;
    let lastFrameAt = Date.now();
    let keepAliveTimer = null;
    let positionsTimer = null;
    let watchdogTimer = null;
    let reconnectTimer = null;
    let stopped = false;
    let retry = 0;

    function log() {
      const args = Array.prototype.slice.call(arguments);
      const text = args.map(function (a) {
        return typeof a === 'string' ? a : (typeof a === 'object' ? JSON.stringify(a) : String(a));
      }).join(' ');
      if (typeof config.onLog === 'function') config.onLog(text, 'info');
      if (!config.noConsole) console.log('[Highrise Bot ' + new Date().toLocaleTimeString('ar') + ']', text);
    }
    function emitCommand(ev) {
      if (typeof config.onCommand === 'function') {
        try { config.onCommand(ev); } catch (e) {}
      }
    }

    function notifyStatus() {
      if (typeof config.onStatus === 'function') {
        config.onStatus({
          connected: !!(ws && ws.readyState === 1),
          botUserId: botUserId,
          roomId: roomId
        });
      }
    }

    function makeRid() {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
      const r = function () { return Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0'); };
      return r() + r() + '-' + r() + '-4' + r().slice(1) + '-a' + r().slice(1) + '-' + r() + r() + r();
    }

    const CP1252_MAP = (function () {
      const m = Object.create(null);
      try {
        const dec = new TextDecoder('windows-1252');
        for (let b = 0x80; b <= 0x9F; b++) {
          const ch = dec.decode(Buffer.from([b]));
          if (ch && ch.codePointAt(0) > 0xFF) m[ch.codePointAt(0)] = b;
        }
      } catch (e) {}
      return m;
    })();
    function repairMojibake(str) {
      // Highrise أحياناً يرسل النص العربي UTF-8 مقروءاً كـ Windows-1252 (ØªÙˆÙ‚Ù)
      const s = String(str == null ? '' : str);
      if (!/[ØÙøùØ§Ø¥Ø£]/u.test(s)) return s;
      const bytes = [];
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code <= 0xFF) bytes.push(code);
        else if (CP1252_MAP[code] != null) bytes.push(CP1252_MAP[code]);
        else return s;
      }
      try {
        const fixed = Buffer.from(bytes).toString('utf8');
        if (/[\u0600-\u06FF]/.test(fixed) && !/[\uFFFD]/.test(fixed)) return fixed;
      } catch (e) {}
      return s;
    }

    function decodeEntities(str) {
      return String(str == null ? '' : str)
        .replace(/&#(x[0-9a-f]+|\d+);?/gi, function (m, code) {
          const n = code[0] === 'x' || code[0] === 'X' ? parseInt(code.slice(1), 16) : parseInt(code, 10);
          return Number.isFinite(n) && n > 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : m;
        })
        .replace(/&(amp|lt|gt|quot|apos);/gi, function (m, e) {
          return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e.toLowerCase()] || m;
        });
    }

    function cleanRaw(str) {
      let raw = decodeEntities(repairMojibake(String(str == null ? '' : str)));
      if (/\\u[0-9a-fA-F]{4}/.test(raw)) {
        try { raw = raw.replace(/\\u([0-9a-fA-F]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }); } catch (e) {}
      }
      if (/%[0-9A-Fa-f]{2}/.test(raw)) {
        try { const d = decodeURIComponent(raw); if (/[\u0600-\u06FF]/.test(d)) raw = d; } catch (e) {}
      }
      if (/^[A-Za-z0-9+/=]+$/.test(raw) && raw.length >= 8 && raw.length % 4 === 0) {
        try {
          const d = Buffer.from(raw, 'base64').toString('utf8');
          if (/[\u0600-\u06FF]/.test(d) && !/[\uFFFD]/.test(d)) raw = d;
        } catch (e) {}
      }
      // إزالة محارف الاتجاه والربط غير المرئية التي ترسلها الألعاب مع العربية
      raw = raw.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\u061C\uFEFF]/g, '');
      // تحويل أشكال العرض العربية (ﺗﻮﻗﻒ) والحروف الكاملة إلى صيغة Unicode القياسية
      try { raw = raw.normalize('NFKC'); } catch (e) {}
      return raw;
    }

    function normalize(text) {
      const raw = cleanRaw(text);
      return raw
        .replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036F]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي')
        .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
        .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim().toLowerCase();
    }

    function reverseChars(str) { return Array.from(String(str || '')).reverse().join(''); }

    function arabicVariants(text) {
      const base = cleanRaw(text).trim();
      const out = [base];
      const add = function (v) { const t = String(v || '').trim(); if (t && out.indexOf(t) === -1) out.push(t); };
      add(reverseChars(base));
      add(base.split(/\s+/).reverse().join(' '));
      add(reverseChars(base.split(/\s+/).reverse().join(' ')));
      add(base.replace(/[\u0600-\u06FF]+/g, function (m) { return reverseChars(m); }));
      add(base.split(/\s+/).map(function (w) { return /[\u0600-\u06FF]/.test(w) ? reverseChars(w) : w; }).reverse().join(' '));
      add(base.split(/\s+/).map(function (w) { return /[\u0600-\u06FF]/.test(w) ? reverseChars(w) : w; }).join(' '));
      return out;
    }

    function allNorm(text) {
      const out = [];
      arabicVariants(text).forEach(function (v) {
        const n = normalize(v);
        if (n && out.indexOf(n) === -1) out.push(n);
      });
      return out;
    }

    const FILLER = [
      'من فضلك', 'لو سمحت', 'بليز', 'please', 'يا بوت', ' ya bot', 'الرجاء', 'اريد', 'أريد', 'ابي', 'بدي',
      'سوي', 'اعمل', 'نفذ', 'دير', 'خليني', 'خليني اروح', 'نقلني', 'وصلني', 'روحني', 'روحني الي',
      'رقصة', 'رقص', 'دance', 'dance', 'انتقال', 'انتقل', 'اذهب', 'اذهبي', 'روح', 'روحي', 'tp', 'go', 'to',
      'الي', 'الی', 'عند', 'في', 'بـ', 'على', 'مكان', 'المكان', 'وجهة', 'الوجهة', 'الان', 'الحين', 'الآن',
      'الروم', 'هنا', 'هناك', 'ممكن', 'ممكن تسوي', 'تقدر', 'تقدر تسوي', 'شو', 'وش', 'اي', 'أي',
      'hey bot', 'hi bot', 'bot', 'do', 'make', 'want', 'i want', 'please do', 'move me', 'send me',
      'take me', 'give me', 'me to', 'por favor', 'svp', 'bitte', 'lütfen', 'lütfen bot'
    ];

    function stripFiller(norm) {
      let out = ' ' + norm + ' ';
      FILLER.forEach(function (w) {
        const nw = normalize(w);
        if (nw.length >= 2) out = out.split(nw).join(' ');
      });
      return out.trim().replace(/\s+/g, ' ');
    }

    function levenshtein(a, b) {
      if (a === b) return 0;
      const m = a.length, n = b.length;
      if (Math.abs(m - n) > 3) return 99;
      const dp = new Array(n + 1);
      for (let j = 0; j <= n; j++) dp[j] = j;
      for (let i = 1; i <= m; i++) {
        let prev = dp[0]; dp[0] = i;
        for (let j = 1; j <= n; j++) {
          const tmp = dp[j];
          dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
          prev = tmp;
        }
      }
      return dp[n];
    }

    function wordMatches(text, word) {
      const t = normalize(text), w = normalize(word);
      if (!t || !w) return false;
      if (t === w) return true;
      const tokens = t.split(' ');
      if (tokens.indexOf(w) !== -1) return true;
      const ft = stripFiller(t), fw = stripFiller(w);
      if (ft === fw && ft) return true;
      const tClean = t.replace(/\s+/g, ''), wClean = w.replace(/\s+/g, '');
      if (tClean === wClean || (ft && fw && ft.replace(/\s+/g, '') === fw.replace(/\s+/g, ''))) return true;
      // تجاوز الأخطاء الإملائية البسيطة أو الزيادة في الكلمات
      if (w.length >= 4 && (t.indexOf(w) !== -1 || (fw.length >= 4 && ft.indexOf(fw) !== -1))) return true;
      if (w.length >= 4 && tokens.some(function (tk) { return tk.length >= 4 && levenshtein(tk, w) <= (w.length >= 7 ? 2 : 1); })) return true;
      if (fw.length >= 4 && levenshtein(ft, fw) <= (fw.length >= 8 ? 2 : 1)) return true;
      if (tClean.length >= 4 && wClean.length >= 4 && levenshtein(tClean, wClean) <= (wClean.length >= 8 ? 3 : 1)) return true;
      return false;
    }

    function wordList(value) {
      if (Array.isArray(value)) return value.filter(Boolean).map(normalize);
      return String(value || '').split(/[،,؛;\n|/]+/).map(function (s) { return normalize(s); }).filter(Boolean);
    }

    function hasName(list, user) {
      const arr = Array.isArray(list) ? list : wordList(list || '');
      const uname = normalize(user && (user.username || ''));
      const uid = normalize(user && (user.id || ''));
      return arr.some(function (x) { const n = normalize(x); return n && (n === uname || n === uid); });
    }
    function isOwnerUser(user) {
      const ownerName = normalize(botCfg.ownerUsername || '');
      if (ownerName && normalize(user && user.username) === ownerName) return true;
      if (roomOwnerId && user && user.id === roomOwnerId && settings.ownerAlwaysAllowed !== false) return true;
      return false;
    }
    function isBotAdmin(user) { return isOwnerUser(user) || hasName(settings.botAdmins, user); }
    function isVipUser(user) { return hasName(settings.vipUsers, user); }
    function canUseDestination(user, dest) {
      const access = (dest && dest.access) || 'public';
      if (access === 'vip') return isVipUser(user) || isBotAdmin(user);
      return true;
    }
    function persistConfig() {
      refreshCommands();
      if (typeof config.onConfigChange === 'function') {
      try { config.onConfigChange(cfg); } catch (e) { log('تعذّر حفظ الإعداد:', e.message); }
      }
    }
    function addUniqueName(list, name) {
      const n = String(name || '').trim(); if (!n) return false;
      if (!Array.isArray(list)) return false;
      if (list.map(normalize).indexOf(normalize(n)) !== -1) return false;
      list.push(n); return true;
    }
    function removeName(list, name) {
      const n = normalize(name); if (!n || !Array.isArray(list)) return false;
      const i = list.findIndex(function (x) { return normalize(x) === n; });
      if (i === -1) return false; list.splice(i,1); return true;
    }

    function validCoord(v) {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
    }

    function cleanFacing(f) {
      return FACINGS.indexOf(f) !== -1 ? f : 'FrontRight';
    }

    function send(payload) {
      if (!ws || ws.readyState !== 1) return false;
      const msg = Object.assign({ rid: makeRid() }, payload);
      if (settings.logPayloads) log('→', JSON.stringify(msg));
      ws.send(JSON.stringify(msg));
      return msg.rid;
    }

    function request(payload, timeoutMs) {
      return new Promise(function (resolve, reject) {
        if (!ws || ws.readyState !== 1) {
          reject(new Error('الاتصال غير مفتوح'));
          return;
        }
        const rid = makeRid();
        const msg = Object.assign({ rid: rid }, payload);
        const timer = setTimeout(function () {
          pending.delete(rid);
          reject(new Error('انتهت مهلة الطلب: ' + payload._type));
        }, timeoutMs || 10000);
        pending.set(rid, { resolve: resolve, reject: reject, timer: timer });
        if (settings.logPayloads) log('→', JSON.stringify(msg));
        ws.send(JSON.stringify(msg));
      });
    }

    function sendChat(text, userId) {
      if (!text) return;
      const payload = { _type: 'ChatRequest', message: String(text).slice(0, 250) };
      if (userId) payload.whisper_target_id = userId;
      return send(payload);
    }

    function playEmote(emoteId, userId) {
      if (!emoteId) return;
      const target = userId || botUserId;
      if (target) lastEmotes.set(String(target), { emoteId: String(emoteId), at: Date.now() });
      return send({
        _type: 'EmoteRequest',
        emote_id: String(emoteId),
        target_user_id: userId || botUserId
      });
    }

    function stopDanceLoop(userId) {
      const loop = danceLoops.get(userId);
      if (loop && loop.timer) clearInterval(loop.timer);
      danceLoops.delete(userId);
    }

    function startDanceLoop(emoteId, userId) {
      if (!emoteId || !userId) return;
      stopDanceLoop(userId);
      playEmote(emoteId, userId);
      const timer = setInterval(function () {
        if (!ws || ws.readyState !== 1) { stopDanceLoop(userId); return; }
        // لا نعيد إرسال رقصة عطّلها Highrise أو عطّلها المالك
        const def = dances.find(function (d) { return d.emoteId === emoteId; });
        if (def && def.enabled === false) { stopDanceLoop(userId); return; }
        playEmote(emoteId, userId);
      }, 8000);
      danceLoops.set(userId, { timer: timer, emoteId: String(emoteId) });
    }

    function stopDanceForUser(userId) {
      stopDanceLoop(userId);
      // Highrise ?? ???? ??? ????? ????? ????? ????? ????? ?????? ?????? ???? ???? ?????
      const pos = positions.get(userId);
      if (pos) {
        try { teleport(userId, pos); } catch (e) {}
      } else {
        // ???? ??????? ?? ???? ??????
        refreshPositions().then(function () {
          const p2 = positions.get(userId);
          if (p2) teleport(userId, p2);
        }).catch(function () {});
      }
    }

    function teleport(userId, dest) {
      if (!userId) return;
      return send({
        _type: 'TeleportRequest',
        user_id: userId,
        destination: {
          x: validCoord(dest.x),
          y: validCoord(dest.y),
          z: validCoord(dest.z),
          facing: cleanFacing(dest.facing)
        }
      });
    }

    function react(userId, reaction) {
      if (!userId || !reaction) return;
      return send({
        _type: 'ReactionRequest',
        target_user_id: userId,
        reaction: String(reaction)
      });
    }

    function refreshPositions() {
      return request({ _type: 'GetRoomUsersRequest' }, 8000).then(function (data) {
        const content = Array.isArray(data && data.content) ? data.content : [];
        content.forEach(function (entry) {
          if (!Array.isArray(entry) || entry.length < 2) return;
          const u = entry[0], p = entry[1];
          if (u && u.id) userNames.set(u.id, u.username || '');
          if (u && u.id && p && typeof p.x === 'number') {
            positions.set(u.id, { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) });
          }
        });
        return positions;
      }).catch(function (err) {
        log('تعذّر جلب مواقع اللاعبين:', err.message);
        return positions;
      });
    }

    function getRoomUsers() {
      return request({ _type: 'GetRoomUsersRequest' }, 8000).then(function (data) {
        const content = Array.isArray(data && data.content) ? data.content : [];
        const list = [];
        content.forEach(function (entry) {
          if (!Array.isArray(entry) || entry.length < 2) return;
          const u = entry[0], p = entry[1];
          if (!u || !u.id) return;
          userNames.set(u.id, u.username || '');
          const pos = (p && typeof p.x === 'number') ? {
            x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing)
          } : null;
          if (pos) positions.set(u.id, pos);
          list.push({ id: u.id, username: u.username || '', position: pos });
        });
        return list;
      });
    }

    function rememberPosition(data) {
      if (!data || !data.user || !data.user.id) return;
      if (data.user.username) userNames.set(data.user.id, data.user.username);
      if (!data.position) return;
      const p = data.position;
      if (typeof p.x !== 'number' || typeof p.y !== 'number' || typeof p.z !== 'number') return;
      positions.set(data.user.id, { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) });
    }

    function buildCommands() {
      const list = [];
      dances.forEach(function (d, i) {
        if (d.enabled === false || !d.emoteId) return;
        list.push({ id: d.id || ('dance_' + i), kind: 'dance', words: wordList(d.words), ref: d, sensitive: d.sensitive === true, access: d.access || 'public' });
      });
      destinations.forEach(function (d, i) {
        if (d.enabled === false) return;
        list.push({ id: d.id || ('dest_' + i), kind: 'teleport', words: wordList(d.words), ref: d, sensitive: d.sensitive === true, access: d.access || 'public' });
      });
      if (moveCfg.enabled !== false) {
        const mAccess = moveCfg.access || 'public';
        const mSensitive = moveCfg.sensitive === true; // افتراضي عام (غير حساس)
        list.push({ id: 'move_up', kind: 'up', words: wordList(moveCfg.upWords || ['فوق', 'up', '↑']), ref: moveCfg, sensitive: mSensitive, access: mAccess });
        list.push({ id: 'move_down', kind: 'down', words: wordList(moveCfg.downWords || ['تحت', 'down', '↓']), ref: moveCfg, sensitive: mSensitive, access: mAccess });
      }
      customCommands.forEach(function (c, i) {
        if (c.enabled === false) return;
        list.push({ id: c.id || ('custom_' + i), kind: 'custom', words: wordList(c.words), ref: c, sensitive: c.sensitive === true, access: c.access || 'public' });
      });
      return list;
    }

    let commands = buildCommands();
    function refreshCommands(){ commands = buildCommands(); }

    function updateConfig(newCfg) {
      if (!newCfg || typeof newCfg !== 'object') return;
      cfg = Object.assign(cfg, newCfg);
      if (newCfg.bot) Object.assign(botCfg, newCfg.bot);
      if (newCfg.settings) Object.assign(settings, newCfg.settings);
      if (newCfg.movement) Object.assign(moveCfg, newCfg.movement);
      if (Array.isArray(newCfg.dances)) { dances.length = 0; newCfg.dances.forEach(function (d) { dances.push(d); }); }
      if (Array.isArray(newCfg.destinations)) { destinations.length = 0; newCfg.destinations.forEach(function (d) { destinations.push(d); }); }
      if (Array.isArray(newCfg.customCommands)) { customCommands.length = 0; newCfg.customCommands.forEach(function (c) { customCommands.push(c); }); }
      refreshCommands();
      log('🔄 تم تطبيق الإعدادات والأوامر مباشرة دون إعادة اتصال');
    }

    const STOP_HINTS = ['توقف', 'اوقف', 'وقف', 'كفو', 'كفى', 'خلاص', 'استراح', 'استراحة', 'بلا رقص', 'لا رقص', 'انهاء الرقص', 'الغاء الرقص', 'لا ترقص', '停止', 'stop', 'halt', 'cancel', 'freeze', 'idle', 'enough', 'arrete', 'arrête', 'parar', 'alto', 'basta', 'dur', 'yeter', 'стоп', 'хватит'];
    const HELP_HINTS = ['اوامر', 'الاوامر', 'مساعدة', 'ساعد', 'ساعدني', 'قائمة الاوامر', 'الاوامر المتاحة', 'ماذا تقدر', 'شو تقدر', 'وش تقدر', 'ايشي تقدر', 'وش عندك', 'دليل', 'help', 'commands', 'command list', 'list', 'menu', 'ayuda', 'comandos', 'aide', 'commande', 'hilfe', 'befehle', 'komutlar', '-yardim', 'помощь', 'команды'];

    function stopWordsCache() {
      return wordList(settings.stopWords || ['توقف', 'stop', '0', 'وقف', 'ايقاف', 'إيقاف']);
    }
    function helpWordsCache() {
      return wordList(settings.helpWords || ['مساعدة', 'help', 'أوامر']);
    }

    function detectIntent(text) {
      const variants = allNorm(text);
      if (!variants.length) return null;
      for (let v = 0; v < variants.length; v++) {
        const n = variants[v];
        const clean = stripFiller(n);
        const compact = n.replace(/\s+/g, '');

        // 1) إيقاف الرقصة بأي صيغة (حتى مقلوبة)
        if (stopWordsCache().some(function (w) { return wordMatches(n, w); }) ||
            STOP_HINTS.some(function (h) { return compact.indexOf(normalize(h).replace(/\s+/g, '')) !== -1; })) {
          return { kind: 'stop', name: 'إيقاف الرقصة' };
        }
        // 2) طلب الأوامر بأي صيغة
        if (helpWordsCache().some(function (w) { return wordMatches(n, w); }) ||
            HELP_HINTS.some(function (h) {
              const hh = normalize(h).replace(/\s+/g, '');
              return hh && (compact.indexOf(hh) !== -1 || clean.indexOf(normalize(h)) !== -1);
            })) {
          return { kind: 'help', name: 'قائمة الأوامر' };
        }
        // 3) تحريك فوق / تحت بأي صيغة
        if (moveCfg.enabled !== false) {
          const upW = wordList(moveCfg.upWords || ['فوق']).concat(['فوق', 'اطلع', 'ارفعني', 'ارفع', 'صعدني', 'صعد', 'عالي', 'فوق خطوه', 'up', 'upstairs', 'rise', 'subir', 'monte', 'arriba', 'hoch', 'yukari', 'вверх']);
          const downW = wordList(moveCfg.downWords || ['تحت']).concat(['تحت', 'انزلني', 'انزل', 'نزلني', 'نزل', 'هابط', 'تحت خطوه', 'down', 'downstairs', 'lower', 'bajar', 'descend', 'abajo', 'runter', 'asagi', 'вниз']);
          if (upW.some(function (w) { return wordMatches(clean || n, w); }) && !downW.some(function (w) { return wordMatches(clean || n, w); })) {
            return { kind: 'up', words: upW, sensitive: moveCfg.sensitive === true, access: moveCfg.access || 'public' };
          }
          if (downW.some(function (w) { return wordMatches(clean || n, w); })) {
            return { kind: 'down', words: downW, sensitive: moveCfg.sensitive === true, access: moveCfg.access || 'public' };
          }
        }
      }
      // 4) مطابقة الأوامر المسجّلة بأي صيغة ومع قلب الحروف/الكلمات
      return matchCommand(text);
    }

    function matchCommand(text) {
      const prefix = String(settings.prefix || '');
      const variants = allNorm(text);
      if (!variants.length) return null;
      const first = variants[0];
      if (prefix && first.indexOf(normalize(prefix)) !== 0) return null;

      const danceList = commands.filter(function (c) { return c.kind === 'dance' && c.enabled !== false; });

      for (let v = 0; v < variants.length; v++) {
        const exact = variants[v];
        const numExact = exact.match(/^\d{1,3}$/);
        if (numExact) {
          const dc = danceList[Number(numExact[0]) - 1];
          if (dc) return dc;
        }
        const numAny = exact.match(/\d{1,3}/);
        if (numAny && /رقص|dance/.test(exact)) {
          const dc = danceList[Number(numAny[0]) - 1];
          if (dc) return dc;
        }
      }

      let best = null, bestScore = 0;
      for (let v = 0; v < variants.length; v++) {
        const exact = variants[v];
        const strippedAll = stripFiller(exact);
        for (let i = 0; i < commands.length; i++) {
          const cmd = commands[i];
          if (cmd.enabled === false) continue;
          let score = 0;
          for (let j = 0; j < cmd.words.length; j++) {
            if (cmd.words[j] === exact || cmd.words[j] === strippedAll) { score = 4; break; }
          }
          if (!score) {
            for (let j = 0; j < cmd.words.length; j++) {
              if (wordMatches(exact, cmd.words[j])) { score = Math.max(score, 3); break; }
            }
          }
          if (!score && strippedAll) {
            for (let j = 0; j < cmd.words.length; j++) {
              if (wordMatches(strippedAll, cmd.words[j])) { score = Math.max(score, 2); break; }
            }
          }
          if (!score && (cmd.kind === 'dance' || cmd.kind === 'custom')) {
            const nm = normalize(cmd.ref && cmd.ref.name);
            if (nm && (wordMatches(exact, nm) || (strippedAll && wordMatches(strippedAll, nm)))) score = 1;
          }
          if (score > bestScore) { bestScore = score; best = cmd; }
        }
        if (bestScore >= 4) break;
      }
      return best;
    }

    function roleOf(user) {
      if (isOwnerUser(user)) return 'owner';
      if (isBotAdmin(user)) return 'admin';
      if (isVipUser(user)) return 'vip';
      return 'member';
    }
    function roleLabel(role) {
      return role === 'owner' ? '👑 المالك' : role === 'admin' ? '🛡️ مشرف' : role === 'vip' ? '⭐ VIP' : '👤 لاعب';
    }

    function helpText(user) {
      const role = roleOf(user);
      const lines = [String(botCfg.helpTitle || 'أوامر البوت 🎮') + ' — رتبتك: ' + roleLabel(role)];
      lines.push('⏹️ إيقاف الرقصة: توقف / 0 / stop / اوقف (أي صيغة)');
      const moveWords = (wordList(moveCfg.upWords || ['فوق']).concat(wordList(moveCfg.downWords || ['تحت']))).join(' / ');
      if (moveCfg.enabled !== false) lines.push('↕ ' + moveWords);
      const pubDests = destinations.filter(function (d) { return d.enabled !== false && (d.access || 'public') !== 'vip'; });
      const vipDests = destinations.filter(function (d) { return d.enabled !== false && (d.access || 'public') === 'vip'; });
      if (pubDests.length) lines.push('📍 عام: ' + pubDests.map(function(d){ return wordList(d.words).join('/'); }).join(' • '));
      if (vipDests.length && (role === 'vip' || role === 'admin' || role === 'owner')) lines.push('⭐ VIP: ' + vipDests.map(function(d){ return wordList(d.words).join('/'); }).join(' • '));
      const activeDances = dances.filter(function (d) { return d.enabled !== false; });
      lines.push('💃 الرقصات: 1-' + activeDances.length + ' أو اسم الرقصة (مثال: رقصة 5 / ماكارينا)');
      if (role === 'admin' || role === 'owner') {
        lines.push('🛠️ إدارة: ضع انتقال <اسم> هنا ← عام/VIP • اضف/ازل vip <اسم> • قائمة vip • حذف انتقال <اسم> • قائمة الانتقالات');
      }
      if (role === 'owner') lines.push('👑 مالك: اضف/ازل مشرف <اسم> • قائمة المشرفين');
      return lines.join('\n').slice(0, 480);
    }

    function allowedUser(user, cmd) {
      const commandId = typeof cmd === 'string' ? cmd : (cmd && cmd.id);
      const access = (cmd && cmd.access) || 'public';
      const isAdminCmd = access === 'admin';

      // أوامر الإدارة الحساسة: المالك + المشرفون الذين يحددهم المالك فقط (وليس VIP)
      if (isAdminCmd) return isBotAdmin(user);

      // VIP للانتقالات فقط (لا يخضع لقائمة صلاحيات الأوامر)
      if (access === 'vip') {
        return isVipUser(user) || isBotAdmin(user);
      }

      // الانتقالات/الأوامر العامة تبقى عامة مثل فوق/تحت
      if (access === 'public') return true;

      // fallback لوضع byUser
      const mode = settings.permissionsMode || 'everyone';
      if (mode === 'byUser') {
        const perms = Array.isArray(settings.userPermissions) ? settings.userPermissions : [];
        const entry = perms.find(function (p) {
          return normalize(p.username) === normalize(user.username) || normalize(p.username) === normalize(user.id);
        });
        if (!entry) return access === 'public';
        if (entry.allCommands) return true;
        return Array.isArray(entry.commandIds) && entry.commandIds.indexOf(commandId) !== -1;
      }
      return true;
    }

    function reply(text, user, sensitive) {
      if (!text || settings.replyMode === 'off') return;
      const mode = settings.replyMode || 'smart';
      const asWhisper = !user || !user._panel ? (mode === 'smart' ? !!sensitive : mode === 'whisper') : false;
      sendChat(String(text), asWhisper && user ? user.id : null);
    }

    function computeUpDown(current, isUp) {
      const step = Math.max(0, Number(moveCfg.stepY != null ? moveCfg.stepY : 2));
      const minY = Math.max(0, Number(moveCfg.minY != null ? moveCfg.minY : 0));
      const maxY = Math.max(minY, Number(moveCfg.maxY != null ? moveCfg.maxY : 100));
      if (moveCfg.relative === false) {
        const fixed = isUp ? (moveCfg.upTarget || {}) : (moveCfg.downTarget || {});
        return {
          x: validCoord(fixed.x != null ? fixed.x : current.x),
          y: Math.min(maxY, Math.max(minY, validCoord(fixed.y != null ? fixed.y : current.y))),
          z: validCoord(fixed.z != null ? fixed.z : current.z),
          facing: cleanFacing(fixed.facing || current.facing)
        };
      }
      const nextY = isUp ? current.y + step : current.y - step;
      return {
        x: validCoord(current.x),
        y: Math.min(maxY, Math.max(minY, validCoord(nextY))),
        z: validCoord(current.z),
        facing: cleanFacing(current.facing)
      };
    }

    const pendingTeleport = new Map(); // userId -> {name,x,y,z,facing}

    function parseAdminCommand(user, text) {
      if (!isBotAdmin(user)) return null;
      const variants = arabicVariants(text);
      for (let vi = 0; vi < variants.length; vi++) {
        const res = parseAdminCommandOnce(user, variants[vi]);
        if (res) return res;
      }
      return null;
    }

    function parseAdminCommandOnce(user, text) {
      const raw = String(text || '').trim();
      const low = normalize(raw);
      const m = function(re){ return raw.match(re); };

      // cancel
      if (low === normalize('الغاء') || low === 'cancel') {
        if (pendingTeleport.has(user.id)) { pendingTeleport.delete(user.id); return { reply: 'تم الإلغاء ✅', sensitive: true }; }
      }

      // complete pending teleport
      const pending = pendingTeleport.get(user.id);
      if (pending) {
        if (/^(عام|public|عادي)$/i.test(low)) {
          const dest = { id: 't' + Date.now().toString(36), name: pending.name, words: pending.name, x: pending.x, y: pending.y, z: pending.z, facing: pending.facing || 'FrontRight', reply: 'تم نقلك إلى ' + pending.name + ' ✅', access: 'public', enabled: true };
          destinations.push(dest); persistConfig(); pendingTeleport.delete(user.id);
          return { reply: '✅ تم حفظ انتقال عام "' + pending.name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') - أي شخص يكتب اسمه ينتقل', sensitive: true };
        }
        if (/^(vip|خاص|في\s*اي\s*بي)$/i.test(low)) {
          const dest = { id: 't' + Date.now().toString(36), name: pending.name, words: pending.name, x: pending.x, y: pending.y, z: pending.z, facing: pending.facing || 'FrontRight', reply: 'تم نقلك إلى ' + pending.name + ' ⭐', access: 'vip', enabled: true };
          destinations.push(dest); persistConfig(); pendingTeleport.delete(user.id);
          return { reply: '✅ تم حفظ انتقال VIP "' + pending.name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') - VIP + المشرفين + المالك فقط', sensitive: true };
        }
      }

      // save teleport at current player position
      let r = m(/^(?:ضع|سجل|حفظ|اضف|أضف)\s+(?:انتقال|نقطة|مكان)\s+(.+?)(?:\s+هنا)?\s*$/i);
      if (r) {
        const name = r[1].trim().replace(/\s+هنا$/,'').trim();
        if (!name) return { reply: 'اكتب اسم المكان. مثال: ضع انتقال المسرح هنا', sensitive: true };
        const pos = positions.get(user.id);
        if (!pos) { refreshPositions(); return { reply: 'ما لقيت موقعك الآن. تحرك خطوة ثم أعد المحاولة.', sensitive: true }; }
        pendingTeleport.set(user.id, { name: name, x: pos.x, y: pos.y, z: pos.z, facing: pos.facing });
        return { reply: '📍 تم التقاط موقع "' + name + '" (' + pos.x + ',' + pos.y + ',' + pos.z + '). هل تريده عام أم VIP؟ اكتب: عام أو VIP (أو الغاء)', sensitive: true };
      }

      // VIP management
      r = m(/^(?:اضف|أضف|ضيف)\s+(?:vip|في\s*اي\s*بي)\s+(.+)$/i);
      if (r) {
        const name = r[1].trim().replace(/^[@#]/,'');
        settings.vipUsers = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        const ok = addUniqueName(settings.vipUsers, name); persistConfig();
        return { reply: ok ? ('⭐ تمت إضافة ' + name + ' إلى VIP (انتقالات VIP فقط)') : (name + ' موجود بالفعل في VIP'), sensitive: true };
      }
      r = m(/^(?:ازل|احذف|حذف|شيل|remove)\s+(?:vip|في\s*اي\s*بي)\s+(.+)$/i);
      if (r) {
        const name = r[1].trim().replace(/^[@#]/,'');
        settings.vipUsers = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        const ok = removeName(settings.vipUsers, name); persistConfig();
        return { reply: ok ? ('🗑️ تمت إزالة ' + name + ' من VIP') : (name + ' غير موجود في VIP'), sensitive: true };
      }
      if (/^(?:قائمة\s+)?vip$|^(?:عرض|اعرض)\s+vip$/i.test(low)) {
        const list = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        return { reply: list.length ? ('⭐ VIP (' + list.length + '): ' + list.join('، ')) : 'قائمة VIP فارغة', sensitive: true };
      }

      // bot admins management (owner only)
      r = m(/^(?:اضف|أضف|ضيف)\s+(?:مشرف|ادمن|admin)\s+(.+)$/i);
      if (r) {
        if (!isOwnerUser(user)) return { reply: 'فقط المالك يقدر يضيف مشرفين', sensitive: true };
        const name = r[1].trim().replace(/^[@#]/,'');
        settings.botAdmins = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        const ok = addUniqueName(settings.botAdmins, name); persistConfig();
        return { reply: ok ? ('🛡️ تمت إضافة ' + name + ' كمشرف تحكم بالبوت') : (name + ' موجود بالفعل'), sensitive: true };
      }
      r = m(/^(?:ازل|احذف|حذف|شيل|remove)\s+(?:مشرف|ادمن|admin)\s+(.+)$/i);
      if (r) {
        if (!isOwnerUser(user)) return { reply: 'فقط المالك يقدر يحذف مشرفين', sensitive: true };
        const name = r[1].trim().replace(/^[@#]/,'');
        settings.botAdmins = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        const ok = removeName(settings.botAdmins, name); persistConfig();
        return { reply: ok ? ('🗑️ تمت إزالة ' + name + ' من المشرفين') : (name + ' غير موجود'), sensitive: true };
      }
      if (/^(?:قائمة\s+)?(?:المشرفين|admins?)$/i.test(low)) {
        const list = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        return { reply: list.length ? ('🛡️ المشرفين (' + list.length + '): ' + list.join('، ')) : 'لا يوجد مشرفون (المالك فقط)', sensitive: true };
      }

      // delete teleport
      r = m(/^(?:حذف|ازل|احذف)\s+(?:انتقال|مكان)\s+(.+)$/i);
      if (r) {
        const name = normalize(r[1].trim());
        const i = destinations.findIndex(function (d) { return normalize(d.name) === name || wordList(d.words).indexOf(name) !== -1; });
        if (i === -1) return { reply: 'ما لقيت انتقال باسم "' + r[1].trim() + '"', sensitive: true };
        const removed = destinations.splice(i, 1)[0]; persistConfig();
        return { reply: '🗑️ تم حذف انتقال "' + (removed.name || name) + '"', sensitive: true };
      }

      // list teleports
      if (/^(?:قائمة\s+)?(?:الانتقالات|الاماكن|المواقع)$/i.test(low)) {
        const pubs = destinations.filter(function(d){return d.enabled!==false && (d.access||'public')!=='vip';}).map(function(d){return d.name;});
        const vips = destinations.filter(function(d){return d.enabled!==false && d.access==='vip';}).map(function(d){return d.name;});
        return { reply: ('📍 عام: ' + (pubs.join('، ')||'—') + ' | ⭐ VIP: ' + (vips.join('، ')||'—')).slice(0,240), sensitive: true };
      }

      return null;
    }

    function handleChat(user, message, isWhisper) {
      if (!user || !user.id || user.id === botUserId) return;
      const isPanel = user.id === 'owner_panel';
      if (isPanel) user = Object.assign({}, user, { id: botUserId || user.id, _panel: true });
      if (settings.ignoreWhispers && isWhisper) return;
      const text = repairMojibake(String(message || '')).trim();
      if (!text) return;

      // أوامر الإدارة داخل اللعبة (للمالك/المشرفين فقط) - وليست VIP
      const adminRes = parseAdminCommand(user, text);
      if (adminRes) {
        if (adminRes.reply) reply(adminRes.reply, user, adminRes.sensitive !== false);
        return;
      }

      const prefix = String(settings.prefix || '');
      let check = normalize(text);
      if (prefix && check.indexOf(normalize(prefix)) === 0) check = normalize(text.slice(prefix.length));
      const intent = detectIntent(text);
      if (intent && intent.kind === 'help') {
        if (!allowedUser(user, { id: 'help', access: 'public' })) return;
        emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: 'help', name: 'قائمة الأوامر', ok: true });
        reply(helpText(user), user, settings.helpWhisper === true);
        return;
      }
      if (intent && intent.kind === 'stop') {
        stopDanceForUser(user.id);
        emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: 'stop', name: 'إيقاف الرقصة', ok: true });
        reply('⏹️ تم إيقاف الرقصة', user, true);
        return;
      }

      const cmd = intent;
      if (!cmd) {
        // رد مختصر فقط إذا بدا أن اللاعب يكتب أمراً (حتى لا نزعج المحادثة العادية)
        const looksLikeCommand = (prefix && check.indexOf(normalize(prefix)) === 0) ||
          /^\d{1,3}$/.test(check) ||
          wordList(settings.danceAliases || []).some(function (a) { return check === a || check.indexOf(a + ' ') === 0; }) ||
          wordList(settings.teleportAliases || []).some(function (a) { return check === a || check.indexOf(a + ' ') === 0; });
        if (looksLikeCommand) {
          emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: 'unknown', name: 'أمر غير معروف', ok: false });
          reply('❓ ما وجدت هذا الأمر. اكتب «اوامر» ليهمس لك البوت بالأوامر المتاحة', user, true);
        }
        return;
      }
      if (!allowedUser(user, cmd)) {
        emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: cmd.kind, name: (cmd.ref && (cmd.ref.name || cmd.ref.emoteId)) || cmd.id, ok: false });
        if (cmd.access === 'vip') reply('هذا الانتقال للـ VIP فقط ⭐', user, true);
        else reply('ليس لديك صلاحية هذا الأمر', user, true);
        return;
      }

      const cooldownMs = Math.max(0, Number(settings.cooldownMs != null ? settings.cooldownMs : 600));
      const now = Date.now();
      const last = cooldowns.get(user.id) || 0;
      if (now - last < cooldownMs) return;
      cooldowns.set(user.id, now);

      log('أمر من', user.username + ':', text, '→', cmd.kind);
      emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: cmd.kind, name: (cmd.ref && (cmd.ref.name || cmd.ref.emoteId)) || cmd.id, ok: true });

      try {
        if (cmd.kind === 'dance') {
          startDanceLoop(cmd.ref.emoteId, user.id);
          if (cmd.ref.reply) reply(cmd.ref.reply, user, cmd.sensitive);
          return;
        }

        if (cmd.kind === 'teleport') {
          const dest = {
            x: validCoord(cmd.ref.x),
            y: validCoord(cmd.ref.y),
            z: validCoord(cmd.ref.z),
            facing: cleanFacing(cmd.ref.facing)
          };
          log('تنفيذ انتقال:', cmd.ref.name, '→', JSON.stringify(dest));
          teleport(user.id, dest);
          positions.set(user.id, dest);
          if (moveCfg.teleportEmoteId) playEmote(moveCfg.teleportEmoteId, user.id);
          reply(cmd.ref.reply || ('✅ تم نقلك إلى ' + (cmd.ref.name || 'المكان')), user, cmd.sensitive);
          return;
        }

        if (cmd.kind === 'up' || cmd.kind === 'down') {
          const isUp = cmd.kind === 'up';
          const current = positions.get(user.id) || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
          const dest = computeUpDown(current, isUp);
          teleport(user.id, dest);
          positions.set(user.id, dest);
          if (moveCfg.teleportEmoteId) playEmote(moveCfg.teleportEmoteId, user.id);
          reply(isUp ? moveCfg.upReply : moveCfg.downReply, user, cmd.sensitive);
          // حدّث الموقع الفعلي من السيرفر بعد التنفيذ لضمان الدقة
          refreshPositions();
          return;
        }

        if (cmd.kind === 'custom') {
          const c = cmd.ref;
          if (c.emoteId) playEmote(c.emoteId, user.id);
          if (c.reaction) react(user.id, c.reaction);
          if (c.roomId) send({ _type: 'MoveUserToRoomRequest', user_id: user.id, room_id: c.roomId });
          if (c.x !== undefined && c.x !== '' && c.y !== undefined && c.y !== '' && c.z !== undefined && c.z !== '') {
            const dest = { x: validCoord(c.x), y: validCoord(c.y), z: validCoord(c.z), facing: cleanFacing(c.facing) };
            teleport(user.id, dest);
            positions.set(user.id, dest);
          }
          if (c.reply) reply(c.reply, user, cmd.sensitive);
        }
      } catch (err) {
        log('خطأ أثناء تنفيذ الأمر:', err && err.message ? err.message : err);
      }
    }

    function onMessage(raw) {
      lastFrameAt = Date.now();
      let data;
      try { data = JSON.parse(raw); } catch (e) { return; }
      if (settings.logPayloads) log('←', JSON.stringify(data));

      if (data.rid && pending.has(data.rid)) {
        const p = pending.get(data.rid);
        pending.delete(data.rid);
        clearTimeout(p.timer);
        if (data._type === 'Error' || data.error) p.reject(new Error(data.message || data.error || 'خطأ من السيرفر'));
        else p.resolve(data);
        return;
      }

      switch (data._type) {
        case 'SessionMetadata':
          botUserId = data.user_id || data.bot_id || null;
          roomOwnerId = (data.room_info && data.room_info.owner_id) || data.owner_id || null;
          retry = 0;
          log('تم الاتصال بنجاح ✅ bot_id =', botUserId, '| room =', (data.room_info && (data.room_info.room_name || data.room_info.display_name)) || roomId);
          notifyStatus();
          refreshPositions();
          break;
        case 'ChatEvent':
          if (settings.logChatRaw !== false) {
            const rawMsg = String(data && data.message || '');
            const cps = Array.from(rawMsg).slice(0, 40).map(function (ch) { return ch.codePointAt(0).toString(16); }).join(' ');
            log('📥 رسالة واردة من ' + ((data && data.user && data.user.username) || '?') + ': ' + rawMsg + ' [' + cps + ']');
          }
          handleChat(data.user, data.message, !!data.whisper);
          break;
        case 'UserJoinedEvent':
          rememberPosition(data);
          if (settings.welcomeOnJoin !== false && data.user && data.user.id !== botUserId) {
            const uname = data.user.username || 'لاعب';
            let w = String(botCfg.welcomeMessage || ('أهلاً بك يا {name} 👋 اكتب «اوامر» لمعرفة أوامر الروم 🎉'));
            if (w.indexOf('{name}') === -1 && w.indexOf('%name%') === -1) w = w + ' — أهلاً بك يا ' + uname + ' 👋';
            w = w.replace(/\{name\}|%name%/g, uname).slice(0, 250);
            sendChat(w, settings.welcomeWhisper === true ? data.user.id : null);
            log('👋 ترحيب باللاعب:', uname);
          }
          break;
        case 'UserMovedEvent':
          rememberPosition(data);
          break;
        case 'UserLeftEvent':
          if (data.user && data.user.id) { positions.delete(data.user.id); stopDanceLoop(data.user.id); }
          break;
        case 'Error': {
          const errText = String(data.message || data.error || JSON.stringify(data));
          log('رسالة خطأ من Highrise:', errText);
          if (/not free|owned by target/i.test(errText)) {
            let badId = data.emote_id || '';
            let targetUser = null;
            if (!badId) {
              const now = Date.now();
              for (const [uid, rec] of lastEmotes.entries()) {
                if (now - rec.at < 30000) { badId = rec.emoteId; targetUser = uid; break; }
              }
            }
            if (badId) {
              // أوقف كل الحلقات التي ترسل هذا الإيموت فوراً
              danceLoops.forEach(function (l, uid) { if (l.emoteId === badId) stopDanceLoop(uid); });
              const bad = dances.find(function (d) { return d.emoteId === badId; });
              if (bad && bad.enabled !== false) {
                bad.enabled = false;
                refreshCommands();
                persistConfig();
                log('⛔ تعطيل رقصة غير متاحة:', bad.name || badId, badId);
              }
              if (targetUser) sendChat('⚠️ هذه الرقصة غير متاحة مجاناً في Highrise، جرّب رقصة أخرى ✨', targetUser);
            }
          }
          // أخطاء مثل "Emote is not free..." لا تستدعي إعادة اتصال
          if (data.do_not_reconnect || data.fatal) {
            stopped = true;
            cleanup();
          }
          break;
        }
        default:
          break;
      }
    }

    function cleanup() {
      if (keepAliveTimer) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
      if (positionsTimer) { clearInterval(positionsTimer); positionsTimer = null; }
      if (watchdogTimer) { clearInterval(watchdogTimer); watchdogTimer = null; }
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      pending.forEach(function (p) { clearTimeout(p.timer); p.reject(new Error('انقطع الاتصال')); });
      pending.clear();
      if (ws) {
        try { ws.onclose = null; ws.onerror = null; ws.onmessage = null; ws.close(); } catch (e) {}
        ws = null;
      }
    }

    function connect() {
      if (stopped) return;
      log('جاري الاتصال بـ Highrise...');
      try {
        ws = new WebSocketImpl(WS_URL, { headers: { 'room-id': roomId, 'api-token': token } });
      } catch (err) {
        scheduleReconnect();
        return;
      }

      ws.onopen = function () {
        lastFrameAt = Date.now();
        send({ _type: 'KeepaliveRequest' });
        keepAliveTimer = setInterval(function () {
          if (ws && ws.readyState === 1) ws.send(JSON.stringify({ _type: 'KeepaliveRequest' }));
        }, 14000);
        positionsTimer = setInterval(function () {
          if (ws && ws.readyState === 1) refreshPositions();
        }, 20000);
        watchdogTimer = setInterval(function () {
          if (Date.now() - lastFrameAt > 38000) {
            log('انقطع صمت السيرفر، إعادة الاتصال...');
            cleanup();
            scheduleReconnect();
          }
        }, 10000);
      };

      ws.onmessage = function (evt) { onMessage(evt.data); };

      ws.onerror = function (evt) {
        log('خطأ WebSocket:', (evt && evt.message) || 'تحقق من التوكن و Room ID');
      };

      ws.onclose = function (evt) {
        log('أُغلق الاتصال:', evt && evt.code ? evt.code : '');
        cleanup();
        notifyStatus();
        scheduleReconnect();
      };
    }

    function scheduleReconnect() {
      if (stopped || reconnectTimer) return;
      retry += 1;
      const delay = Math.min(60000, 2000 * Math.pow(1.6, Math.min(retry, 6)));
      log('إعادة المحاولة خلال ' + Math.round(delay / 1000) + ' ثانية...');
      reconnectTimer = setTimeout(function () {
        reconnectTimer = null;
        connect();
      }, delay);
    }

    function stop() {
      stopped = true;
      danceLoops.forEach(function (l) { if (l.timer) clearInterval(l.timer); });
      danceLoops.clear();
      cleanup();
      log('تم إيقاف البوت.');
      notifyStatus();
    }

    log('البوت جاهز — الأوامر المحمّلة: ' + commands.length + ' | الرقصات: ' + dances.length + ' | الوجهات: ' + destinations.length);
    connect();

    if (typeof process !== 'undefined' && process.on) {
      process.on('SIGINT', function () { stop(); if (process.exit) process.exit(0); });
      process.on('SIGTERM', function () { stop(); if (process.exit) process.exit(0); });
    }

    return {
      stop: stop,
      updateConfig: updateConfig,
      getDiagnostics: function () {
        return {
          connected: !!(ws && ws.readyState === 1),
          botUserId: botUserId,
          roomId: roomId,
          commands: commands.length,
          dances: dances.length,
          activeDances: dances.filter(function (d) { return d.enabled !== false; }).length,
          destinations: destinations.length,
          activeLoops: danceLoops.size,
          positions: positions.size
        };
      },
      sendChat: sendChat,
      playEmote: playEmote,
      teleport: teleport,
      getRoomUsers: getRoomUsers,
      refreshPositions: refreshPositions,
      runCommandText: function (text, username, userId) {
        let name = String(username || botCfg.ownerUsername || 'Owner');
        let id = String(userId || '');
        if (!id) {
          const lowName = normalize(name);
          for (const [uid, uname] of userNames.entries()) {
            if (normalize(uname) === lowName) { id = uid; break; }
          }
        }
        if (!id) id = 'owner_panel';
        handleChat({ id: id, username: name }, String(text || ''), false);
      },
      state: {
        get botUserId() { return botUserId; },
        get positions() { return positions; },
        get connected() { return !!(ws && ws.readyState === 1); },
        commands: commands
      }
    };
  }

  root.createHighriseBot = createHighriseBot;
  if (typeof module !== 'undefined' && module.exports) module.exports = createHighriseBot;
})(typeof globalThis !== 'undefined' ? globalThis : this);
