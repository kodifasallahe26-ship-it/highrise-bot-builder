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
    const lastEmotes = new Map();
    const nonLoopEmotes = new Map();
    const lastStopAt = new Map();
    const pendingActionTimers = new Map();
    const pendingTeleport = new Map();
    const runtimeSwap = new Map(); // origEmoteId -> free fallback picked at runtime after server rejection
    let replyCapture = null;       // used by panel command runner to show bot replies
    let loopGeneration = 1;
    let lastWarnAt = 0;  // targetUserId -> {emoteId, at}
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
      'من فضلك', 'لو سمحت', 'بليز', 'please', 'يا بوت', 'الرجاء', 'اريد', 'ابي', 'بدي'
    ];
    function stripFiller(norm) { return String(norm || '').trim().replace(/\s+/g, ' '); }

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
      return matchWhole(text, [word]);
    }

    function wordList(value) {
      if (Array.isArray(value)) return value.filter(Boolean).map(normalize).filter(Boolean);
      return String(value || '').split(/[،,؛;\n|/]+/).map(function (s) { return normalize(s); }).filter(Boolean);
    }

    function hasName(list, user) {
      const arr = Array.isArray(list) ? list : wordList(list || '');
      const uname = normalize(user && (user.username || user));
      return arr.some(function (n) { return normalize(n) === uname && uname !== ''; });
    }
    function isOwnerUser(user) {
      const ownerName = normalize(botCfg.ownerUsername || '');
      if (ownerName && normalize(user && user.username) === ownerName) return true;
      if (roomOwnerId && user && user.id === roomOwnerId && settings.ownerAlwaysAllowed !== false) return true;
      return false;
    }

    function isBotAdmin(user) {
      if (!user) return false;
      if (user._panel || isOwnerUser(user)) return true;
      const admins = settings.botAdmins || [];
      if (hasName(admins, user)) return true;
      return false;
    }
    function isVipUser(user) {
      if (!user) return false;
      if (isOwnerUser(user) || isBotAdmin(user)) return true;
      const vips = settings.vipUsers || [];
      return hasName(vips, user);
    }
    function canUseDestination(user, dest) {
      if (!dest) return false;
      const access = dest.access || 'public';
      if (access === 'owner') return isOwnerUser(user);
      if (access === 'vip') return isVipUser(user);
      return true;
    }
    function persistConfig() {
      if (typeof config.onConfigChange === 'function') {
        try { config.onConfigChange({ bot: botCfg, settings: settings, movement: moveCfg, dances: dances, destinations: destinations, customCommands: customCommands }); } catch (e) {}
      }
    }
    function addUniqueName(list, name) {
      const n = String(name || '').trim().replace(/^[@#]/, '');
      if (!n || !Array.isArray(list)) return false;
      if (hasName(list, n)) return false;
      list.push(n);
      return true;
    }
    function removeName(list, name) {
      const n = normalize(String(name || '').replace(/^[@#]/, ''));
      if (!n || !Array.isArray(list)) return false;
      const i = list.findIndex(function (x) { return normalize(x) === n; });
      if (i === -1) return false;
      list.splice(i, 1);
      return true;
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
      try { ws.send(JSON.stringify(msg)); } catch (e) { return false; }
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
        }, timeoutMs || 8000);
        pending.set(rid, { resolve: resolve, reject: reject, timer: timer });
        try { ws.send(JSON.stringify(msg)); } catch (e) {
          clearTimeout(timer); pending.delete(rid); reject(e);
        }
      });
    }
    let nextChatSlotAt = 0;
    function sendChat(text, userId) {
      if (!text) return;
      splitMessage(String(text), 245).forEach(function (chunk) {
        const payload = { _type: 'ChatRequest', message: chunk };
        if (userId) payload.whisper_target_id = String(userId);
        const now = Date.now();
        const when = Math.max(now, nextChatSlotAt);
        nextChatSlotAt = when + 180;
        const delay = Math.max(0, when - now);
        if (delay === 0) send(payload);
        else setTimeout(function () { send(payload); }, delay);
      });
    }
    // إرسال فوري بلا طابور انتظار (يُستخدم لرد «توقف» حتى لا يتأخر خلف الرسائل المجدولة)
    function sendChatNow(text, userId) {
      if (!text) return;
      splitMessage(String(text), 245).forEach(function (chunk) {
        const payload = { _type: 'ChatRequest', message: chunk };
        if (userId) payload.whisper_target_id = String(userId);
        send(payload);
      });
      nextChatSlotAt = Math.max(nextChatSlotAt, Date.now() + 200);
    }
    // مدد الإيموتات الحقيقية من كتالوج Highrise لضمان تكرار الرقصة دون قطعها في منتصفها
    const EMOTE_DURATIONS = (function () {
      const map = Object.create(null);
      try {
        if (typeof require === 'function') {
          const list = require('./emotes.js');
          if (Array.isArray(list)) list.forEach(function (e) { if (e && e.id && e.duration) map[e.id] = Number(e.duration); });
        }
      } catch (e) {}
      try {
        if (typeof require === 'function') {
          const free = require('./free-emotes.js');
          if (free && Array.isArray(free.FREE_EMOTES)) free.FREE_EMOTES.forEach(function (e) { if (e && e.id && e.duration) map[e.id] = Number(e.duration); });
        }
      } catch (e) {}
      // مدد إضافية من الكتالوج الموحّد (417 رقصة) المرفق بالإعدادات
      try {
        if (cfg && cfg.emoteDurations && typeof cfg.emoteDurations === 'object') {
          Object.keys(cfg.emoteDurations).forEach(function (id) { const v = Number(cfg.emoteDurations[id]); if (v > 0) map[id] = v; });
        }
      } catch (e) {}
      try {
        dances.forEach(function (d) { if (d && d.emoteId && d.duration && !map[d.emoteId]) map[d.emoteId] = Number(d.duration); });
      } catch (e) {}
      return map;
    })();

    // القائمة البيضاء للإيموتات المجانية 100% (مُتحقّق منها من webapi.highrise.game)
    const FREE_API = (function () {
      try {
        if (typeof require === 'function') return require('./free-emotes.js');
      } catch (e) {}
      if (root && root.FREE_EMOTES_API) return root.FREE_EMOTES_API;
      return {
        isFreeEmote: function () { return false; },
        isKnownNonFree: function () { return false; },
        guardFreeEmote: function (id) { return id; },
        pickFreeReplacement: function (seed) { return seed; }
      };
    })();
    function guardDanceEmote(emoteId) {
      // لا نستبدل أي إيموت حقيقي مسبقاً: كل الرقصات الحقيقية تُرسل كما هي،
      // وإن رفضها السيرفر (not free / owned by target) نستبدلها وقت التشغيل فقط بحركة مجانية دون إيقاف الحلقة.
      return String(emoteId || '');
    }

    // مقارنة الأمر كاملاً فقط (لا مطابقة داخل جملة!) مع دعم الأشكال المقلوبة وكلمة «ال»
    function canonStr(s) {
      const n = normalize(s);
      if (!n) return '';
      return n.split(' ').filter(Boolean).map(function (w) { return (w.length >= 4 && w.indexOf('ال') === 0) ? w.slice(2) : w; }).join(' ');
    }

    function aliasSet(list) {
      const arr = Array.isArray(list) ? list : String(list || '').split(/[،,؛;\n|/]+/);
      const out = [];
      arr.forEach(function (w) {
        const n = normalize(w);
        if (!n) return;
        if (out.indexOf(n) === -1) out.push(n);
        const c = canonStr(n);
        if (c && out.indexOf(c) === -1) out.push(c);
      });
      return out;
    }

    // فقط جملة الأمر كاملة = صيغة من قائمة الكلمات
    function matchWhole(text, wordsList) {
      const variants = allNorm(text);
      if (!variants.length) return false;
      const aliases = aliasSet(wordsList);
      if (!aliases.length) return false;
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const cv = canonStr(v);
        for (let j = 0; j < aliases.length; j++) {
          const a = aliases[j];
          if (v === a || (cv && cv === a)) return true;
        }
      }
      return false;
    }

    function stripPrefix(raw) {
      const prefix = String(settings.prefix || '');
      if (!prefix) return String(raw || '').trim();
      const clean = cleanRaw(raw).trim();
      const np = normalize(prefix);
      const variants = arabicVariants(clean);
      for (let i = 0; i < variants.length; i++) {
        const n = normalize(variants[i]);
        if (n.indexOf(np) === 0) return n.slice(np.length).trim();
      }
      return null;
    }

    const DEFAULT_FETCH_WORDS = 'جلب, اجلب, جيب, اجيب, جلب لاعب, هات, هاته, fetch, bring';
    const DEFAULT_RETURN_WORDS = 'ارجاع, ارجع, رجع, رجعه, رجوع, return, back';
    const DEFAULT_HIT_WORDS = 'ضرب, اضرب, صفعة, صفعه, اصفعه, اضربه, slap, hit, punch';
    const ACTION_META = {
      fetch:  { defaults: DEFAULT_FETCH_WORDS, label: 'جلب لاعب', actor: '', victim: '' },
      return: { defaults: DEFAULT_RETURN_WORDS, label: 'إرجاع اللاعب', actor: '', victim: '' },
      hit:    { defaults: DEFAULT_HIT_WORDS, label: 'ضرب', actor: 'emote-slap', victim: 'emote-deathdrop' }
    };

    function getAction(key) {
      const meta = ACTION_META[key] || { defaults: '', label: key, actor: '', victim: '' };
      const ac = (settings.actionCommands && settings.actionCommands[key]) || {};
      return {
        key: key,
        words: ac.words != null && String(ac.words).trim() ? ac.words : meta.defaults,
        access: ac.access || 'public',
        enabled: ac.enabled !== false,
        actorEmoteId: ac.actorEmoteId || meta.actor,
        victimEmoteId: ac.victimEmoteId || meta.victim,
        label: meta.label
      };
    }

    // مطابقة <كلمة الأمر> <بقية الجملة> (مثل: جلب امجد، ضرب احمد)
    function splitActionCommand(text) {
      const c = splitActionCandidates(text);
      return c.length ? c[0] : null;
    }

    // اسم اللاعب في Highrise كلمة واحدة بلا مسافات (قد تحتوي _ أو - أو .)
    const NON_NAME_WORDS = ['في', 'من', 'الي', 'الى', 'على', 'عن', 'مع', 'ثم', 'هنا', 'هناك', 'الان', 'فورا', 'يا', 'ان', 'اذا', 'لم', 'لن', 'ما', 'لا'];
    function isPlausibleUsernameToken(rawTok) {
      if (!rawTok || /\s/.test(rawTok)) return false;
      const clean = String(rawTok).replace(/^[@#]/, '');
      if (!clean || clean.length > 32) return false;
      const n = normalize(clean);
      if (!n || n.indexOf(' ') !== -1) {
        // اسم مثل Ritaj_19_dz يصبح بعد normalize: ritaj 19 dz — نقبله فقط لأن الرمز الخام كلمة واحدة بلا مسافات
        if (!/^[\p{L}\p{N}_.-]+$/u.test(clean)) return false;
      }
      if (NON_NAME_WORDS.indexOf(n) !== -1) return false;
      return true;
    }

    function splitActionCandidates(text) {
      const clean = cleanRaw(text).trim();
      if (!clean) return [];
      const allV = arabicVariants(clean);
      const order = [0, 4, 6, 3, 2, 5, 1];
      const entries = [];
      ['fetch', 'return', 'hit'].forEach(function (k) {
        const ac = getAction(k);
        if (!ac.enabled) return;
        aliasSet(ac.words).forEach(function (a) { entries.push({ key: k, alias: a, alNo: canonStr(a), ac: ac }); });
      });
      entries.sort(function (a, b) { return b.alias.length - a.alias.length; });

      function matchFirstWord(rawFirst) {
        const nf = normalize(rawFirst);
        const cf = canonStr(nf);
        for (let ei = 0; ei < entries.length; ei++) {
          const e = entries[ei];
          if (e.alias === nf || (cf && (e.alNo === cf || e.alias === cf))) return e;
        }
        return null;
      }

      const out = [], seen = {};
      function push(key, arg, ac) {
        const id = key + '|' + arg;
        if (!seen[id]) { seen[id] = true; out.push({ key: key, arg: arg, ac: ac }); }
      }

      order.forEach(function (vi) {
        const src = allV[vi];
        if (!src) return;
        const toks = src.trim().split(/\s+/).filter(Boolean);
        if (!toks.length || toks.length > 6) return; // أكثر من 6 كلمات = جملة كلام، لا أمر أبداً

        // كلمة واحدة: الأمر وحده
        if (toks.length === 1) {
          const e1 = matchFirstWord(toks[0]);
          if (e1) push(e1.key, '', e1.ac);
          return;
        }

        // كلمتان أو أكثر: <الأمر> <اسم اللاعب/البوت>
        // يدعم الأسماء متعددة الكلمات مثل «بوت الروم» أو «جلب لاعب امجد»؛
        // وإن لم يوجد لاعب بهذا الاسم المتعدد تُتجاهل الرسالة بصمت لاحقاً (ليست أمراً)
        const eN = matchFirstWord(toks[0]);
        if (!eN) return;
        let rest = toks.slice(1);
        if (rest.length >= 2 && normalize(rest[0]) === 'لاعب') rest = rest.slice(1);
        if (!rest.length || rest.length > 4) return;
        if (!rest.every(function (t) { return isPlausibleUsernameToken(t); })) return;
        const argRaw = rest.join(' ').replace(/^[@#]/, '');
        // الاسم المفرد أولاً ثم الاسم المتعدد (لبقة الترتيب في resolveTargetFromCmd)
        if (rest.length === 1) push(eN.key, argRaw, eN.ac);
        else {
          // جرّب الكلمة الأولى كاسم مفرد أولاً (سلوك قديم: «ضرب امجد شكرا» → امجد)، ثم الاسم الكامل
          push(eN.key, rest[0].replace(/^[@#]/, ''), eN.ac);
          push(eN.key, argRaw, eN.ac);
        }
      });
      return out;
    }

    function findDanceByNumber(numStr) {
      const danceList = commands.filter(function (c) { return c.kind === 'dance'; });
      const target = String(Number(numStr));
      for (let i = 0; i < danceList.length; i++) {
        const ws = wordList(danceList[i].ref.words);
        for (let j = 0; j < ws.length; j++) {
          if (/^\d+$/.test(ws[j]) && String(Number(ws[j])) === target) return danceList[i];
        }
      }
      return null; // لا نختار بالموقع في القائمة — الرقم يطابق الكلمة الرقمية المكتوبة فقط
    }

    function dancePoolWords() {
      const out = [];
      commands.forEach(function (c) {
        if (c.kind !== 'dance') return;
        wordList(c.ref.words).forEach(function (w) { out.push({ w: w, cmd: c }); });
        const nm = normalize(c.ref.name);
        if (nm) out.push({ w: nm, cmd: c });
      });
      return out;
    }

    function findDanceStrict(argNorm) {
      const variants = allNorm(argNorm);
      const pool = dancePoolWords();
      for (let vi = 0; vi < variants.length; vi++) {
        const v = variants[vi];
        if (!v) continue;
        if (/^\d{1,3}$/.test(v)) return findDanceByNumber(v);
        const cv = canonStr(v);
        for (let i = 0; i < pool.length; i++) {
          if (pool[i].w === v || (cv && canonStr(pool[i].w) === cv)) return pool[i].cmd;
        }
      }
      return null;

    }

    function findDestStrict(argNorm) {
      const variants = allNorm(argNorm);
      for (let vi = 0; vi < variants.length; vi++) {
        const v = variants[vi];
        if (!v) continue;
        const cv = canonStr(v);
        for (let i = 0; i < destinations.length; i++) {
          const d = destinations[i];
          const ws = wordList(d.words);
          if (normalize(d.name)) ws.push(normalize(d.name));
          for (let j = 0; j < ws.length; j++) {
            if (ws[j] === v || (cv && canonStr(ws[j]) === cv)) return d;
          }
        }
      }
      return null;
    }

    function stopWordsList() {
      const base = wordList(settings.stopWords || '');
      ['توقف', 'فقوت', 'stop', '0', 'وقف', 'اوقف', 'ايقاف', 'إيقاف', 'كفو', 'خلاص', 'halt', 'cancel'].forEach(function (w) {
        if (base.indexOf(w) === -1) base.push(w);
      });
      return base;
    }
    function helpWordsList() {
      const base = wordList(settings.helpWords || '');
      ['اوامر', 'رماوا', 'أوامر', 'مساعدة', 'help', 'commands', 'قائمة الاوامر', 'menu'].forEach(function (w) {
        if (base.indexOf(normalize(w)) === -1) base.push(normalize(w));
      });
      return base;
    }
    function danceListWordsList() {
      const base = wordList(settings.danceListWords || '');
      ['قائمة الرقصات', 'قائمة رقصات', 'قائمه الرقصات', 'قائمة الرقصه', 'رقصات', 'قائمة الرقصات المتواجدة', 'dance list', 'dances list', 'dances'].forEach(function (w) {
        if (base.indexOf(normalize(w)) === -1) base.push(normalize(w));
      });
      return base;
    }

    // أفعال الحركة المدمجة تعمل فقط عند كتابة الأمر وحده
    function matchBuiltins(text) {
      // 0) توقف — أعلى أولوية، فقط كأمر مستقل
      if (matchWhole(text, stopWordsList())) return { kind: 'stop', sensitive: false };
      if (matchWhole(text, helpWordsList())) return { kind: 'help', sensitive: false };
      if (matchWhole(text, danceListWordsList())) return { kind: 'danceList', sensitive: false };

      // 1) جلب / ارجاع / ضرب — ككلمة أمر وحدة أو متبوعة باسم اللاعب فقط
      const actCands = splitActionCandidates(text);
      if (actCands.length) {
        const act = actCands[0];
        return { kind: act.key, arg: act.arg, candidates: actCands, sensitive: act.ac.access !== 'public', access: act.ac.access, ref: act.ac };
      }

      // 2) فوق / تحت — كأمر مستقل فقط
      const upW = wordList(moveCfg.upWords || 'فوق، up، طلعني').concat(['فوق', 'قوف', 'اطلع', 'ارفعني', 'up', 'rise', 'subir', 'monte']);
      const downW = wordList(moveCfg.downWords || 'تحت، down، نزلني').concat(['تحت', 'ثت', 'انزلني', 'down', 'lower', 'bajar']);
      const upHit = matchWhole(text, upW) || matchWhole(text, ['فوق', 'قوف', 'up', 'subir']);
      const downHit = !upHit && (matchWhole(text, downW) || matchWhole(text, ['تحت', 'down', 'bajar']));
      if ((upHit || downHit) && moveCfg.enabled !== false) {
        return { kind: upHit ? 'up' : 'down', words: upHit ? upW : downW, sensitive: moveCfg.sensitive === true, access: moveCfg.access || 'public' };
      }
      return null;
    }

    function matchCommand(text) {
      const rawStripped = stripPrefix(text);
      if (rawStripped === null) return null;
      if (rawStripped !== normalize(cleanRaw(text).trim())) {
        // استخدم النص بعد حذف البادئة فقط
        text = rawStripped;
      }

      const built = matchBuiltins(text);
      if (built) return built;

      // أوامر إضافية (customCommands): مطابقة كاملة لكلماتها فقط
      for (let i = 0; i < customCommands.length; i++) {
        const c = customCommands[i];
        if (!c || c.enabled === false) continue;
        if (matchWhole(text, wordList(c.words))) {
          return { kind: 'custom', words: wordList(c.words), ref: c, sensitive: c.sensitive === true, access: c.access || 'public' };
        }
      }

      const variants = allNorm(text);
      // أرقام الرقصات فقط: «1» أو «رقصة 5» أو «dance 12»
      for (let v = 0; v < variants.length; v++) {
        const exact = variants[v];
        if (/^\d{1,3}$/.test(exact)) {
          const dc = findDanceByNumber(exact);
          if (dc) return dc;
        }
        const mD = exact.match(/^(\S+)\s+(\d{1,3})$/);
        if (mD) {
          const dAlias = aliasSet(settings.danceAliases || 'رقصة، رقص، dance').concat(aliasSet('رقصة رقص dance'));
          if (dAlias.indexOf(mD[1]) !== -1 || dAlias.indexOf(canonStr(mD[1])) !== -1) {
            const dc = findDanceByNumber(mD[2]);
            if (dc) return dc;
          }
        }
      }

      // «رقصة <اسم>» أو «انتقل <مكان>» — يجب أن تكون الجملة مقتصرة على هذا الأمر فقط
      for (let v = 0; v < variants.length; v++) {
        const exact = variants[v];
        const sp = exact.split(' ');
        if (sp.length < 2) continue;
        const first = sp[0];
        const rest = exact.slice(first.length + 1).trim();
        const dAliases = aliasSet(settings.danceAliases || 'رقصة، رقص، dance').concat(aliasSet('رقصة'));
        if (dAliases.indexOf(first) !== -1 || (canonStr(first) && dAliases.indexOf(canonStr(first)) !== -1)) {
          const dc = findDanceStrict(rest);
          if (dc) return dc;
        }
        const tAliases = aliasSet(settings.teleportAliases || 'انتقال، انتقل، اذهب، tp، go').concat(aliasSet('روح انتقل اذهب'));
        if (tAliases.indexOf(first) !== -1 || (canonStr(first) && tAliases.indexOf(canonStr(first)) !== -1)) {
          const dest = findDestStrict(rest);
          if (dest) return { kind: 'teleport', words: wordList(dest.words), ref: dest, sensitive: dest.sensitive === true, access: dest.access || 'public' };
        }
      }

      // تطابق كامل على كلمات الأوامر (رقصات أو وجهات)
      for (let v = 0; v < variants.length; v++) {
        const exact = variants[v];
        if (!exact) continue;
        let best = null, bestLen = 0;
        for (let i = 0; i < commands.length; i++) {
          const cmd = commands[i];
          if (cmd.kind !== 'dance' && cmd.kind !== 'teleport') continue;
          const ws = wordList(cmd.words);
          for (let j = 0; j < ws.length; j++) {
            const w = ws[j];
            if (!w) continue;
            if (w === exact || canonStr(w) === canonStr(exact)) {
              if (w.length > bestLen) { best = cmd; bestLen = w.length; }
            }
          }
        }
        if (best) return best;
        // أسماء الرقصات بالإنجليزية الكاملة (كلمة أو عبارة تساوي الاسم كاملاً)
        for (let i = 0; i < commands.length; i++) {
          const cmd = commands[i];
          if (cmd.kind !== 'dance') continue;
          const nm = normalize(cmd.ref.name);
          if (nm && (nm === exact || canonStr(nm) === canonStr(exact))) return cmd;
        }
      }

      return null;
    }

    function canUseAccess(user, access) {
      const a = access || 'public';
      if (a === 'owner') return isOwnerUser(user);
      if (a === 'vip') return isVipUser(user) || isBotAdmin(user);
      if (a === 'admin') return isBotAdmin(user);
      return true;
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
      const lines = [String(botCfg.helpTitle || '📋 أوامر البوت') + ' — رتبتك: ' + roleLabel(role)];
      const pubDests = destinations.filter(function (d) { return d.enabled !== false && (d.access || 'public') !== 'vip' && (d.access || 'public') !== 'owner'; });
      const vipDests = destinations.filter(function (d) { return d.enabled !== false && d.access === 'vip'; });
      lines.push('⏹ توقف (أو 0) لإيقاف الرقصة');
      if (moveCfg.enabled !== false) lines.push('↕ فوق · تحت');
      lines.push('💃 الرقص: اكتب الرقم أو اسم الرقصة مباشرة، واكتب «قائمة الرقصات» لعرض جميع الرقصات بأرقامها');
      if (pubDests.length) lines.push('📍 الأماكن: ' + pubDests.map(function (d) { return wordList(d.words)[0] || d.name; }).join(' · '));
      const actionBits = [];
      [['fetch', '<الاسم>'], ['return', '[الاسم]'], ['hit', '<الاسم>']].forEach(function (pair) {
        const ac = getAction(pair[0]);
        if (!ac.enabled) return;
        if (!canUseAccess(user, ac.access)) return;
        const firstW = wordList(ac.words)[0] || ac.label;
        actionBits.push(firstW + ' ' + pair[1]);
      });
      if (actionBits.length) lines.push('🎯 أوامر اللاعبين: ' + actionBits.join(' · '));
      if (vipDests.length && role !== 'member') lines.push('⭐ VIP: ' + vipDests.map(function (d) { return wordList(d.words)[0] || d.name; }).join(' · '));
      if (role === 'admin' || role === 'owner') {
        lines.push('🛠 مشرف: اضف مميز <اسم> (add vip) · ازل مميز <اسم> (remove vip) · قائمة مميزين (vips) · اضف انتقال <اسم> هنا');
      }
      if (role === 'owner') lines.push('👑 مالك: اضف ادمن <اسم> (add admin) · ازل ادمن <اسم> · قائمة ادمن');
      return lines.join('\n');
    }

    // تقسيم الرسائل الطويلة إلى أجزاء متتالية بدل قطعها عند 250 حرفاً
    function splitMessage(text, maxLen) {
      const limit = maxLen || 245;
      const s = String(text || '').trim();
      if (s.length <= limit) return s ? [s] : [];
      const out = [];
      let rest = s;
      while (rest.length > limit) {
        let cut = rest.lastIndexOf('\n', limit);
        if (cut < Math.floor(limit * 0.4)) cut = rest.lastIndexOf(' ', limit);
        if (cut <= 0) cut = limit;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) out.push(rest);
      return out;
    }

    function allowedUser(user, cmd) {
      const a = cmd.access || 'public';
      if (a === 'owner') return isOwnerUser(user);
      if (a === 'vip') return isVipUser(user);
      if (a === 'admin') return isBotAdmin(user);
      return true;
    }

    function reply(text, user, sensitive) {
      if (!text) return;
      if (replyCapture) { try { replyCapture.push(String(text)); } catch (e) {} }
      if (settings.replyMode === 'off') return;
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

    // ===== حل توقف الرقصة فوراً وبدون نقل اللاعب وبدون رقصة إضافية =====
    function playEmote(emoteId, userId) {
      if (!emoteId || !userId) return;
      lastEmotes.set(String(userId), { emoteId: String(emoteId), at: Date.now() });
      nonLoopEmotes.set(String(userId) + ':' + String(emoteId), Date.now());
      return send({
        _type: 'EmoteRequest',
        emote_id: String(emoteId),
        target_user_id: userId
      });
    }

    function stopDanceLoop(userId) {
      const loop = danceLoops.get(userId);
      if (loop && loop.timer) { clearTimeout(loop.timer); clearInterval(loop.timer); }
      danceLoops.delete(userId);
    }

    function emoteDurationMs(emoteId) {
      const custom = Number(settings.danceRepeatMs);
      if (Number.isFinite(custom) && custom >= 1000) return Math.round(custom);
      let sec = Number(EMOTE_DURATIONS[emoteId]) || 0;
      if (!sec) { const defD = dances.find(function (d) { return d && d.emoteId === emoteId && Number(d.duration) > 0; }); if (defD) sec = Number(defD.duration); }
      // مدة الحركة الحقيقية بالكامل + هامش 150ms حتى لا تقطع الإيموت في منتصفها ولا تتوقف أبداً
      if (sec >= 0.8) return Math.max(1100, Math.round(sec * 1000) + 150);
      return 3200;
    }

    function startDanceLoop(emoteId, userId, opts) {
      if (!emoteId || !userId) return;
      const o = (typeof opts === 'string') ? { danceId: opts } : (opts || {});
      const seed = o.seed || o.danceId || String(emoteId);
      const origId = String(emoteId);
      // لو رفض السيرفر هذا الإيموت سابقاً (not free / owned) نستخدم البديل المجاني المسجّل دون تغيير الإعدادات
      const send0 = runtimeSwap.get(origId) || origId;
      stopDanceLoop(userId);
      playEmote(send0, userId);
      const period = emoteDurationMs(send0);
      const gen = (loopGeneration++);
      danceLoops.set(userId, { timer: null, emoteId: send0, origEmoteId: origId, seed: seed, danceId: o.danceId || '', custom: !!o.custom, gen: gen, period: period });
      function tick() {
        const cur = danceLoops.get(userId);
        if (!cur || cur.gen !== gen) return;
        if (stopped) { danceLoops.delete(userId); return; }
        if (!ws || ws.readyState !== 1) { cur.timer = setTimeout(tick, 2000); return; }
        if (!cur.custom && cur.danceId) {
          const def = dances.find(function (d) { return (d.id || '') === cur.danceId; });
          if (def && def.enabled === false) { danceLoops.delete(userId); return; }
        }
        const mapped = runtimeSwap.get(cur.origEmoteId) || cur.origEmoteId;
        if (mapped !== cur.emoteId) { cur.emoteId = mapped; cur.period = emoteDurationMs(mapped); }
        playEmote(mapped, userId);
        cur.timer = setTimeout(tick, cur.period);
      }
      const rec = danceLoops.get(userId);
      if (rec) rec.timer = setTimeout(tick, period);
    }

    // لا يوجد طلب رسمي لإلغاء الإيموت: نوقف المؤقت فوراً ونلغي أي عمليات انتقال/رقصة مؤجلة دون أي Teleport
    function stopDanceForUser(userId) {
      stopDanceLoop(userId);
      const q = pendingActionTimers.get(userId);
      if (q) { q.forEach(function (t) { clearTimeout(t); }); pendingActionTimers.delete(userId); }
      lastStopAt.set(String(userId), Date.now());
      return true;
    }

    function scheduleActionTimer(userId, fn, ms) {
      const arr = pendingActionTimers.get(userId) || [];
      const t = setTimeout(function () {
        const cur = pendingActionTimers.get(userId) || [];
        pendingActionTimers.set(userId, cur.filter(function (x) { return x !== t; }));
        // إذا وصل توقف بعد جدولة الحركة، ألغِ الحركة القديمة
        const stopAt = lastStopAt.get(String(userId)) || 0;
        if (fn._createdAt && stopAt >= fn._createdAt) return;
        fn();
      }, ms);
      fn._createdAt = Date.now();
      arr.push(t);
      pendingActionTimers.set(userId, arr);
    }

    function teleport(userId, dest) {
      if (!userId || !dest) return false;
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
    // انتقال فوري مباشر: حزمة TeleportRequest واحدة فقط إلى نفس الإحداثيات المحفوظة بلا أي حركة تدريجية
    function directTeleport(userId, dest) {
      if (!userId || !dest) return null;
      const d = { x: validCoord(dest.x), y: validCoord(dest.y), z: validCoord(dest.z), facing: cleanFacing(dest.facing) };
      stopDanceForUser(userId);
      teleport(userId, d);
      positions.set(userId, d);
      return d;
    }

    const VALID_REACTIONS = ['clap', 'heart', 'thumbs', 'wave', 'wink'];
    function react(userId, reaction) {
      if (!userId || !reaction) return false;
      let r = String(reaction || '').trim().toLowerCase();
      if (VALID_REACTIONS.indexOf(r) === -1) r = 'wave';
      return send({ _type: 'ReactionRequest', target_user_id: String(userId), reaction: r });
    }

    // ===== جلب مواقع اللاعبين بدون مهلة مزعجة وبدون إغراق Highrise بالطلبات =====
    let positionsInFlight = null;
    let positionsBackoffUntil = 0;
    function refreshPositions(force) {
      if (!ws || ws.readyState !== 1) return Promise.resolve(positions);
      if (positionsInFlight) return positionsInFlight;
      if (!force && Date.now() < positionsBackoffUntil) return Promise.resolve(positions);
      positionsInFlight = request({ _type: 'GetRoomUsersRequest' }, 4500).then(function (data) {
        const content = Array.isArray(data && data.content) ? data.content : [];
        let updated = 0;
        content.forEach(function (entry) {
          if (!Array.isArray(entry) || entry.length < 2) return;
          const u = entry[0], p = entry[1];
          if (!u || !u.id) return;
          userNames.set(u.id, u.username || '');
          if (p && typeof p.x === 'number' && Number.isFinite(p.x) && typeof p.y === 'number' && typeof p.z === 'number') {
            positions.set(u.id, { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) });
            updated++;
          }
        });
        positionsBackoffUntil = Date.now() + (updated ? 12000 : 45000);
        return positions;
      }).catch(function (err) {
        positionsBackoffUntil = Date.now() + 30000;
        log('تعذّر جلب مواقع اللاعبين مؤقتاً (سيُعاد تلقائياً):', err.message);
        return positions;
      }).then(function (r) { positionsInFlight = null; return r; }, function (e) { positionsInFlight = null; return positions; });
      return positionsInFlight;
    }

    function getRoomUsers() {
      return refreshPositions(true).then(function () {
        const list = [];
        positions.forEach(function (pos, id) {
          list.push({ id: id, username: userNames.get(id) || '', position: pos });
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
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) return;
      positions.set(data.user.id, { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) });
    }

    async function ensurePosition(userId) {
      const cached = positions.get(userId);
      if (cached) return cached;
      await refreshPositions(true);
      return positions.get(userId) || null;
    }

    function cleanUsernameQuery(arg) {
      let s = cleanRaw(arg || '').trim();
      s = s.replace(/^[@#]+/, '').replace(/["'«»]/g, '').trim();
      return s;
    }

    async function resolveRoomUser(arg, allowRefresh) {
      const qRaw = cleanUsernameQuery(arg);
      const q = normalize(qRaw);
      if (!q) return null;
      const matchIn = function (entries) {
        // تطابق تام أولاً (حروف صغيرة/كبيرة أو عربي)
        for (const e of entries) {
          if (e.username && (e.username.toLowerCase() === qRaw.toLowerCase() || normalize(e.username) === q)) return e;
        }
        // تطابق بادئة وحيد (مثل: امجد → AmjedKd) فقط إن كان واضحاً وبلا لبس
        if (qRaw.length >= 3) {
          const pref = entries.filter(function (e) { return e.username && e.username.toLowerCase().indexOf(qRaw.toLowerCase()) === 0; });
          if (pref.length === 1) return pref[0];
        }
        return null;
      };
      const fromCache = function () {
        const map = new Map();
        userNames.forEach(function (uname, id) { if (uname) map.set(id, { id: id, username: uname, position: positions.get(id) || null }); });
        positions.forEach(function (pos, id) { if (!map.has(id)) map.set(id, { id: id, username: userNames.get(id) || (id === botUserId ? String(botCfg.name || 'Bot') : ''), position: pos }); });
        // البوت نفسه موجود دائماً في الروم باسمه حتى لو لم يُرجع list الروم اسمه
        if (botUserId && !map.has(botUserId)) map.set(botUserId, { id: botUserId, username: userNames.get(botUserId) || String(botCfg.name || 'Bot'), position: positions.get(botUserId) || null });
        else if (botUserId && map.has(botUserId) && !map.get(botUserId).username) map.get(botUserId).username = userNames.get(botUserId) || String(botCfg.name || 'Bot');
        return map;
      };
      let found = matchIn(Array.from(fromCache().values()));
      if (!found && allowRefresh !== false) {
        await refreshPositions(true);
        found = matchIn(Array.from(fromCache().values()));
      }
      return found;
    }

    async function resolveTargetFromCmd(caller, cmd, rawArg) {
      const list = (cmd && Array.isArray(cmd.candidates) && cmd.candidates.length) ? cmd.candidates : [{ arg: rawArg }];
      const args = [];
      list.forEach(function (c) {
        const a = cleanUsernameQuery(c.arg || '');
        if (args.indexOf(a) === -1) args.push(a);
      });
      // ترتيب المحاولات: الأسماء الكاملة (التي تحتوي مسافة) أولاً لأنها أدق، ثم المفردة
      const order = args.map(function (a, i) { return { a: a, i: i }; }).sort(function (x, y) {
        const xm = /\s/.test(x.a) ? 0 : 1, ym = /\s/.test(y.a) ? 0 : 1;
        return xm !== ym ? xm - ym : x.i - y.i;
      });
      let refreshed = false;
      for (let k = 0; k < order.length; k++) {
        const a = order[k].a;
        if (!a) continue;
        const u = await resolveRoomUser(a, !refreshed);
        if (!refreshed) refreshed = true;
        if (u) return { target: u, argUsed: a };
      }
      // غير موجود: نُعيد آخر مرشح متعدد الكلمات إن وُجد (ليُتجاهل بصمت)، وإلا المفرد
      const multi = args.find(function (a) { return /\s/.test(a); });
      return { target: null, argUsed: multi || args[0] || '' };
    }

    // مواقع اللاعبين قبل جلبهم (لأمر «ارجاع»)
    const savedSpots = new Map(); // targetUserId -> {x,y,z,facing, by, byName, targetName, at}
    const lastFetchByCaller = new Map(); // callerId -> targetUserId

    function spotBeside(basePos, dist) {
      const d = dist || 1.4;
      const f = cleanFacing(basePos.facing);
      let dx = 0, dz = -d;
      if (f === 'FrontRight') { dx = d; dz = -d; }
      else if (f === 'FrontLeft') { dx = -d; dz = -d; }
      else if (f === 'BackRight') { dx = d; dz = d; }
      else if (f === 'BackLeft') { dx = -d; dz = d; }
      return { x: Math.max(0, validCoord(basePos.x + dx)), y: validCoord(basePos.y), z: Math.max(0, validCoord(basePos.z + dz)), facing: f };
    }

    async function executeFetch(caller, arg, rawText, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      if (!argClean) {
        reply('اكتب اسم الشخص الذي تريد جلبه مثل: جلب AmjedKd', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'fetch', name: '', ok: false });
        return;
      }
      const target = picked.target;
      if (!target) {
        // اسم متعدد الكلمات غير موجود (جملة عادية تبدأ بفعل مثل «جلب انتباهي...»): تجاهل بصمت
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم حالياً. تأكد من الاسم تماماً.', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'fetch', name: argClean, ok: false });
        return;
      }
      if (target.id === caller.id) {
        reply('أنت هنا أصلاً 😄 اكتب اسم شخص آخر لأجلبه إليك.', caller, false);
        return;
      }
      const callerPos = await ensurePosition(caller.id);
      if (!callerPos) {
        reply('⚠️ لم ألتقط موقعك بعد — تحرّك خطوة بسيطة ثم أعد كتابة «جلب ' + target.username + '».', caller, false);
        return;
      }
      let targetPos = positions.get(target.id) || target.position || callerPos;
      if (!positions.get(target.id)) await refreshPositions(true);
      targetPos = positions.get(target.id) || targetPos;

      // نحفظ موقع اللاعب الأصلي قبل نقله
      savedSpots.set(target.id, { x: targetPos.x, y: targetPos.y, z: targetPos.z, facing: targetPos.facing, by: caller.id, byName: caller.username, targetName: target.username, at: Date.now() });
      lastFetchByCaller.set(caller.id, target.id);
      if (savedSpots.size > 80) {
        const oldestKey = savedSpots.keys().next().value;
        savedSpots.delete(oldestKey);
      }

      stopDanceLoop(target.id);
      const dest = spotBeside(callerPos, 1.4);
      teleport(target.id, dest);
      positions.set(target.id, dest);
      log('📥 جلب ' + (target.username || target.id) + ' إلى ' + caller.username);
      sendChat('📥 جلبت ' + target.username + ' عندك ✅', caller.id);
      sendChat('📥 ' + caller.username + ' أحضرك إلى مكانه — اكتب «ارجاع» للعودة إلى مكانك السابق', target.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'fetch', name: target.username, ok: true });
    }

    async function executeReturn(caller, arg, rawText, cmdObj) {
      let entry = null, targetId = null, targetName = '';
      const argClean = cleanUsernameQuery(arg);
      if (argClean) {
        const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
        const target = picked.target;
        if (!target) {
          if (/\s/.test(argClean)) return;
          reply('❌ اللاعب «' + argClean.slice(0, 40) + '» غير موجود في الروم الآن.', caller, false);
          emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'return', name: argClean, ok: false });
          return;
        }
        targetId = target.id; targetName = target.username;
        entry = savedSpots.get(target.id) || null;
      } else {
        // بدون اسم: آخر شخص جلبه هذا اللاعب، وإلا آخر شخص تم جلبه عموماً
        const lastForCaller = lastFetchByCaller.get(caller.id);
        if (lastForCaller && savedSpots.has(lastForCaller)) {
          targetId = lastForCaller; entry = savedSpots.get(lastForCaller); targetName = entry.targetName;
        } else {
          let bestAt = 0;
          savedSpots.forEach(function (v, k) { if (v.at >= bestAt) { bestAt = v.at; entry = v; targetId = k; targetName = v.targetName || userNames.get(k) || ''; } });
        }
      }
      if (!entry || !targetId) {
        reply(argClean ? ('لا يوجد موقع سابق محفوظ للاعب «' + argClean.slice(0, 30) + '». استخدم «ارجاع <الاسم>» بعد «جلب».') : 'لا يوجد لاعب تم جلبه مؤخراً لإرجاعه. اكتب: ارجاع <الاسم>.', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'return', name: targetName || argClean || '', ok: false });
        return;
      }
      const dest = { x: entry.x, y: entry.y, z: entry.z, facing: cleanFacing(entry.facing) };
      stopDanceLoop(targetId);
      teleport(targetId, dest);
      positions.set(targetId, dest);
      savedSpots.delete(targetId);
      log('↩️ إرجاع ' + targetName + ' إلى موقعه السابق (' + dest.x + ',' + dest.y + ',' + dest.z + ')');
      sendChat('↩️ رجّعت ' + (targetName || 'اللاعب') + ' إلى مكانه السابق ✅', caller.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'return', name: targetName, ok: true });
    }

    async function executeHit(caller, arg, rawText, ac, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      if (!argClean) {
        reply('اكتب اسم الشخص الذي تريد ضربه مثل: ضرب AmjedKd 👊', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'hit', name: '', ok: false });
        return;
      }
      const target = picked.target;
      if (!target) {
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم لأضربه. تأكد من الاسم.', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'hit', name: argClean, ok: false });
        return;
      }
      // ملاحظة: الضرب بلا انتقال — الضارب يبقى في مكانه تماماً
      // نوقف أي رقصة متكررة لدى الطرفين حتى تظهر رقصة الضرب والسقوط بوضوح
      stopDanceLoop(caller.id);
      stopDanceLoop(target.id);

      const actorEmote = ac.actorEmoteId || 'emote-slap';
      const victimEmote = ac.victimEmoteId || 'emote-deathdrop';
      // رقصة الضرب للاعب الذي كتب الأمر، ورقصة السقوط للاعب الذي كُتب اسمه
      playEmote(actorEmote, caller.id);
      playEmote(victimEmote, target.id);
      log('👊 ضرب: ' + caller.username + ' ضرب ' + target.username);
      sendChat('💥 ' + caller.username + ' ضرب ' + target.username + ' 👊', caller.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'hit', name: target.username, ok: true });
    }

    function buildCommands() {
      const list = [];
      dances.forEach(function (d, i) {
        if (!d.emoteId) return;
        list.push({ id: d.id || ('dance_' + i), kind: 'dance', words: wordList(d.words), ref: d, enabled: d.enabled !== false, sensitive: d.sensitive === true, access: d.access || 'public' });
      });
      destinations.forEach(function (d, i) {
        list.push({ id: d.id || ('dest_' + i), kind: 'teleport', words: wordList(d.words), ref: d, enabled: d.enabled !== false, sensitive: d.sensitive === true, access: d.access || 'public' });
      });
      return list;
    }

    let commands = buildCommands();
    function refreshCommands() { commands = buildCommands(); }

    function updateConfig(newCfg, opts) {
      if (!newCfg || typeof newCfg !== 'object') return;
      const keep = !!(opts && opts.keepConnection);
      cfg = Object.assign({}, cfg, newCfg);
      const prevCred = { token: token, roomId: roomId };
      if (newCfg.bot) Object.keys(botCfg).forEach(function(k){ delete botCfg[k]; });
      if (newCfg.bot) Object.assign(botCfg, newCfg.bot);
      if (keep) {
        // البوت الإضافي يبقى في غرفته وتوكنه — لا يُستبدلان بإعدادات البوت الرئيسي أبداً
        botCfg.token = prevCred.token;
        botCfg.roomId = prevCred.roomId;
      }
      if (newCfg.settings) { Object.keys(settings).forEach(function(k){ delete settings[k]; }); Object.assign(settings, newCfg.settings); }
      if (newCfg.movement) { Object.keys(moveCfg).forEach(function(k){ delete moveCfg[k]; }); Object.assign(moveCfg, newCfg.movement); }
      if (Array.isArray(newCfg.dances)) { dances.length = 0; newCfg.dances.forEach(function (d) { dances.push(d); }); }
      if (Array.isArray(newCfg.destinations)) { destinations.length = 0; newCfg.destinations.forEach(function (d) { destinations.push(d); }); }
      if (Array.isArray(newCfg.customCommands)) { customCommands.length = 0; newCfg.customCommands.forEach(function (c) { customCommands.push(c); }); }
      if (newCfg.emoteDurations && typeof newCfg.emoteDurations === 'object') {
        Object.keys(newCfg.emoteDurations).forEach(function (id) { const v = Number(newCfg.emoteDurations[id]); if (v > 0) EMOTE_DURATIONS[id] = v; });
      }
      refreshCommands();
      log('🔄 تم تطبيق الإعدادات والأوامر مباشرة دون إعادة اتصال');
    }

    function parseAdminCommand(user, text) {
      if (!isBotAdmin(user)) return null;
      const clean = cleanRaw(text).trim();
      const variants = arabicVariants(clean);
      for (let vi = 0; vi < variants.length; vi++) {
        const res = parseAdminCommandOnce(user, variants[vi]);
        if (res) return res;
      }
      return null;
    }

    function parseAdminCommandOnce(user, text) {
      const low = normalize(String(text || '').trim());
      if (!low) return null;
      const m = function (re) { return low.match(re); };
      const mOrig = function (re) { return String(text || '').match(re); };
      const VIP_WORDS = '(?:vip|في\\s*اي\\s*بي|مميزين|مميز|تميز|premium)';
      const ADD_WORDS = '(?:اضف|ضيف|اضافه|اضاف|تغيير|عين|بدل|add|give|make)';
      const DEL_WORDS = '(?:ازل|احذف|حذف|شيل|ازاله|remove|del|delete|unvip)';
      const ADM_WORDS = '(?:مشرفين|مشرف|ادمن|ادمنيه|مدير|admin|administrator|mod)';

      // cancel
      if (low === normalize('الغاء') || low === 'cancel') {
        if (pendingTeleport.has(user.id)) { pendingTeleport.delete(user.id); return { reply: 'تم الإلغاء ✅', sensitive: true }; }
      }

      // complete pending teleport
      const pending = pendingTeleport.get(user.id);
      if (pending && pending.ts && Date.now() - pending.ts > 60000) { pendingTeleport.delete(user.id); }
      if (pending && !(pending.ts && Date.now() - pending.ts > 60000)) {
        if (/^(عام|public|عادي)$/i.test(low)) {
          const dest = { id: 't' + Date.now().toString(36), name: pending.name, words: pending.name, x: pending.x, y: pending.y, z: pending.z, facing: pending.facing || 'FrontRight', reply: 'تم نقلك إلى ' + pending.name + ' ✅', access: 'public', enabled: true };
          destinations.push(dest); persistConfig(); pendingTeleport.delete(user.id);
          return { reply: '✅ تم حفظ انتقال عام "' + pending.name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') - أي شخص يكتب اسمه ينتقل', sensitive: true };
        }
        if (/^(vip|خاص|في\s*اي\s*بي|مميز)$/i.test(low)) {
          const dest = { id: 't' + Date.now().toString(36), name: pending.name, words: pending.name, x: pending.x, y: pending.y, z: pending.z, facing: pending.facing || 'FrontRight', reply: 'تم نقلك إلى ' + pending.name + ' ⭐', access: 'vip', enabled: true };
          destinations.push(dest); persistConfig(); pendingTeleport.delete(user.id);
          return { reply: '✅ تم حفظ انتقال VIP "' + pending.name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') - VIP + المشرفين + المالك فقط', sensitive: true };
        }
      }

      // ===== حفظ الانتقال مباشرة: «حفظ موقع الانتقال» أو «حفظ <اسم>» أو «حفظ انتقال <اسم>» =====
      // يُحفظ فوراً في نفس إحداثيات اللاعب، وأي كتابة للاسم أو «اذهب <اسم>» أو «الانتقال» تنقل مباشرة بحزمة واحدة
      const saveDestNow = function (rawName, rawAccess) {
        let name = String(rawName || '').trim().replace(/^[@#«"']+|[»"']+$/g, '');
        if (!name) return null;
        if (name.length > 40) name = name.slice(0, 40);
        const pos = positions.get(user.id);
        if (!pos) { refreshPositions(true).catch(function () {}); return { reply: 'ما لقيت موقعك الآن. تحرك خطوة ثم أعد المحاولة.', sensitive: true }; }
        const acc = /^(?:vip|خاص|مميز)$/i.test(String(rawAccess || '')) ? 'vip' : 'public';
        const nName = normalize(name);
        let dest = destinations.find(function (d) { return normalize(d.name) === nName || wordList(d.words).some(function (w) { return w === nName || canonStr(w) === canonStr(nName); }); });
        if (!dest) {
          dest = { id: 't' + Date.now().toString(36), name: name, words: name, x: 0, y: 0, z: 0, facing: 'FrontRight', reply: 'تم نقلك إلى ' + name + ' ✅', access: acc, enabled: true };
          destinations.push(dest);
        }
        dest.x = validCoord(pos.x); dest.y = validCoord(pos.y); dest.z = validCoord(pos.z); dest.facing = cleanFacing(pos.facing);
        dest.access = acc; dest.enabled = true;
        if (!dest.words) dest.words = name;
        pendingTeleport.delete(user.id);
        refreshCommands();
        persistConfig();
        const how = name === 'الانتقال' ? 'اكتب «الانتقال»' : ('اكتب «' + name + '» أو «اذهب ' + name + '»');
        return { reply: '✅ تم حفظ الانتقال "' + name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') — ' + how + ' للانتقال المباشر الفوري' + (acc === 'vip' ? ' (VIP فقط ⭐)' : ''), sensitive: true };
      };
      const ACCESS_SUFFIX = '(?:\\s+(vip|خاص|مميز|عام|public|عادي))?';
      let r = null;
      // (أ) بدون اسم: حفظ موقع الانتقال / احفظ موقع الانتقال هنا / حفظ الانتقال
      if (/^(?:حفظ|احفظ|سجل|سجل|save)\s+(?:موقع\s+|مكان\s+|نقطه\s+|نقط\s+)?الانتقال(?:\s+هنا)?$/i.test(low)) {
        return saveDestNow('الانتقال', 'public');
      }
      // (ب) مع اسم صريح بعد انتقال/نقطة/مكان/موقع: حفظ انتقال ط3، اضف انتقال ط3 هنا vip
      r = low.match(new RegExp('^(?:ضع|سجل|حفظ|احفظ|اضف|ضيف|اضافه|add|save|set)\\s+(?:انتقال|نقطه|نقط|مكان|موقع|tp|teleport|spot|point)\\s+(\\S+)(?:\\s+هنا)?' + ACCESS_SUFFIX + '$', 'i'));
      if (r) {
        let nm = r[1], acc = r[2] || '';
        if (/^(?:vip|خاص|مميز|عام|public|عادي)$/i.test(nm)) { acc = nm; nm = ''; }
        if (nm && nm !== 'هنا') return saveDestNow(nm, acc);
      }
      // (ج) صيغة قصيرة: حفظ <اسم> [vip] — نتجنب التقاط «حفظ مميز/مشرف ...» الخاصة بأوامر أخرى
      r = low.match(new RegExp('^(?:حفظ|احفظ|سجل|سجل|save)\\s+(\\S+)' + ACCESS_SUFFIX + '$', 'i'));
      if (r) {
        const nm = r[1];
        if (!/^(?:مميز|مميزين|vip|مشرف|مشرفين|ادمن|ادمنيه|اداريين|admin|admins)$/i.test(nm)) {
          return saveDestNow(nm, r[2] || '');
        }
      }

      // VIP management — عربي بدون همزات + مرادفات «مميز» + إنجليزي، والاسم توكن واحد فقط (\S+)
      r = m(new RegExp('^' + ADD_WORDS + '\\s+' + VIP_WORDS + '\\s+(\\S+)$', 'i'));
      if (r) {
        const name = ((mOrig(new RegExp(VIP_WORDS + '\\s+(\\S+)$', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.vipUsers = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        const ok = addUniqueName(settings.vipUsers, name); persistConfig();
        return { reply: ok ? ('⭐ تمت إضافة ' + name + ' إلى VIP (انتقالات VIP فقط)') : (name + ' موجود بالفعل في VIP'), sensitive: true };
      }
      r = m(new RegExp('^' + DEL_WORDS + '\\s+' + VIP_WORDS + '\\s+(\\S+)$', 'i'));
      if (r) {
        const name = ((mOrig(new RegExp(VIP_WORDS + '\\s+(\\S+)$', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.vipUsers = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        const ok = removeName(settings.vipUsers, name); persistConfig();
        return { reply: ok ? ('🗑️ تمت إزالة ' + name + ' من VIP') : (name + ' غير موجود في VIP'), sensitive: true };
      }
      if (/^(?:قائمة|عرض|اعرض|list|show)?\s*(?:vip|في\s*اي\s*بي|مميزين|مميز|vips)(?:\s+list)?$/.test(low)) {
        const list = Array.isArray(settings.vipUsers) ? settings.vipUsers : [];
        return { reply: list.length ? ('⭐ VIP (' + list.length + '): ' + list.join('، ')) : 'قائمة VIP فارغة', sensitive: true };
      }

      // bot admins management (owner only)
      r = m(new RegExp('^' + ADD_WORDS + '\\s+' + ADM_WORDS + '\\s+(\\S+)$', 'i'));
      if (r) {
        if (!isOwnerUser(user) && !user._panel) return { reply: 'فقط المالك يقدر يضيف مشرفين', sensitive: true };
        const name = ((mOrig(new RegExp(ADM_WORDS + '\\s+(\\S+)$', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.botAdmins = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        const ok = addUniqueName(settings.botAdmins, name); persistConfig();
        return { reply: ok ? ('🛡️ تمت إضافة ' + name + ' كمشرف تحكم بالبوت') : (name + ' موجود بالفعل'), sensitive: true };
      }
      r = m(new RegExp('^' + DEL_WORDS + '\\s+' + ADM_WORDS + '\\s+(\\S+)$', 'i'));
      if (r) {
        if (!isOwnerUser(user) && !user._panel) return { reply: 'فقط المالك يقدر يحذف مشرفين', sensitive: true };
        const name = ((mOrig(new RegExp(ADM_WORDS + '\\s+(\\S+)$', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.botAdmins = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        const ok = removeName(settings.botAdmins, name); persistConfig();
        return { reply: ok ? ('🗑️ تمت إزالة ' + name + ' من المشرفين') : (name + ' غير موجود'), sensitive: true };
      }
      if (/^(?:قائمة|list|show)?\s*(?:المشرفين|الادمن|الادمنيه|المديرين|admins?|mods?)(?:\s+list)?$/.test(low)) {
        const list = Array.isArray(settings.botAdmins) ? settings.botAdmins : [];
        return { reply: list.length ? ('🛡️ المشرفين (' + list.length + '): ' + list.join('، ')) : 'لا يوجد مشرفون (المالك فقط)', sensitive: true };
      }

      // delete teleport
      r = m(/^(?:حذف|ازل|احذف|remove|del|delete)\s+(?:انتقال|مكان|نقطة|نقطه|tp|teleport)\s+(\S+)$/i);
      if (r) {
        const name = normalize(r[1].trim());
        const i = destinations.findIndex(function (d) { return normalize(d.name) === name || wordList(d.words).indexOf(name) !== -1; });
        if (i === -1) return { reply: 'ما لقيت انتقال باسم "' + r[1].trim() + '"', sensitive: true };
        const removed = destinations.splice(i, 1)[0]; persistConfig();
        return { reply: '🗑️ تم حذف انتقال "' + (removed.name || name) + '"', sensitive: true };
      }

      // list teleports
      if (/^(?:قائمة|list|show)?\s*(?:الانتقالات|الاماكن|المواقع|teleports?|tps?|spots?)(?:\s+list)?$/.test(low)) {
        const pubs = destinations.filter(function(d){return d.enabled!==false && (d.access||'public')!=='vip';}).map(function(d){return d.name;});
        const vips = destinations.filter(function(d){return d.enabled!==false && d.access==='vip';}).map(function(d){return d.name;});
        return { reply: ('📍 عام: ' + (pubs.join('، ')||'—') + ' | ⭐ VIP: ' + (vips.join('، ')||'—')).slice(0,240), sensitive: true };
      }

      return null;
    }

    // ===== الترحيب عند الدخول والوداع عند الخروج حسب الفئة =====
    const WELCOME_KEY_BY_ROLE = { owner: 'welcomeOwner', roomOwner: 'welcomeRoomOwner', admin: 'welcomeAdmin', vip: 'welcomeVip', 'public': 'welcomePublic' };
    const FAREWELL_KEY_BY_ROLE = { owner: 'farewellOwner', roomOwner: 'farewellRoomOwner', admin: 'farewellAdmin', vip: 'farewellVip', 'public': 'farewellPublic' };
    const recentJoins = new Map();

    function memberRole(user) {
      if (!user) return 'public';
      const ownerName = normalize(botCfg.ownerUsername || '');
      if (ownerName && normalize(user.username || '') === ownerName) return 'owner';
      if (roomOwnerId && user.id && user.id === roomOwnerId) return 'roomOwner';
      if (hasName(settings.botAdmins || [], user)) return 'admin';
      if (hasName(settings.vipUsers || [], user)) return 'vip';
      return 'public';
    }
    function pickMessageLine(pool) {
      const lines = String(pool || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!lines.length) return '';
      return lines[Math.floor(Math.random() * lines.length)];
    }
    function greetingFor(kind, user) {
      const role = memberRole(user);
      const map = kind === 'farewell' ? FAREWELL_KEY_BY_ROLE : WELCOME_KEY_BY_ROLE;
      let pool = settings[map[role]];
      // لو رسالة الفئة فارغة نرجع لرسائل العامة ثم لرسالة الترحيب القديمة
      if ((!pool || !String(pool).trim()) && role !== 'public') pool = settings[map['public']];
      if (!pool || !String(pool).trim()) pool = kind === 'farewell' ? '👋 مع السلامة {name}!' : String(botCfg.welcomeMessage || 'أهلاً بك يا {name} 👋');
      let msg = pickMessageLine(pool);
      if (!msg) msg = kind === 'farewell' ? '👋 مع السلامة {name}!' : 'أهلاً بك يا {name} 👋';
      const uname = String((user && (user.username || user.name)) || 'لاعب');
      if (msg.indexOf('{name}') === -1 && msg.indexOf('%name%') === -1) msg += (kind === 'farewell' ? ' — مع السلامة ' : ' — أهلاً بك ') + uname;
      return msg.replace(/\{name\}|%name%/g, uname);
    }
    function sendGreeting(kind, user, opts) {
      if (!user || !user.id) return null;
      if (kind === 'welcome' && user.id === botUserId) return null;
      const o = opts || {};
      const msg = greetingFor(kind, user);
      if (!msg) return null;
      const whisper = !!o.whisper;
      const chunks = splitMessage(msg, 245);
      chunks.forEach(function (chunk, i) {
        const target = whisper ? user.id : null;
        if (i === 0) sendChat(chunk, target);
        else setTimeout(function () { sendChat(chunk, target); }, i * 400);
      });
      return msg;
    }
    function handleUserJoined(data) {
      if (!data || !data.user || !data.user.id) return;
      const uid = data.user.id;
      if (uid === botUserId) return;
      if (data.user.username) userNames.set(uid, data.user.username);
      const now = Date.now();
      if (recentJoins.get(uid) && now - recentJoins.get(uid) < 4000) return; // منع تكرار الترحيب لو تكرر الحدث
      recentJoins.set(uid, now);
      if (recentJoins.size > 300) { const k = recentJoins.keys().next().value; recentJoins.delete(k); }
      if (settings.welcomeOnJoin === false) return;
      sendGreeting('welcome', data.user, { whisper: settings.welcomeWhisper === true });
      log('👋 ترحيب باللاعب:', data.user.username || uid, '(' + memberRole(data.user) + ')');
    }
    function handleUserLeft(data) {
      if (!data || !data.user || !data.user.id) return;
      const uid = data.user.id;
      const uname = data.user.username || userNames.get(uid) || '';
      stopDanceForUser(uid);
      positions.delete(uid);
      recentJoins.delete(uid);
      if (uid === botUserId) return;
      if (settings.farewellOnLeave === false) return;
      sendGreeting('farewell', { id: uid, username: uname || data.user.username || '' }, { whisper: false });
      log('👋 وداع اللاعب:', uname || uid, '(' + memberRole({ id: uid, username: uname }) + ')');
    }

    async function handleChat(user, message, isWhisper) {
      if (!user || !user.id) return;
      const isPanel = user.id === 'owner_panel' || user._panel === true;
      if (!isPanel && user.id === botUserId) return; // من داخل الروم لا نستجيب لكلام البوت نفسه
      if (isPanel) {
        // من لوحة التحكم: معرّف البوت هدف صالح للحركات/التفاعلات، ولا نسجّله أبداً في خريطة أسماء اللاعبين
        user = { id: botUserId || 'owner_panel', username: user.username || botCfg.ownerUsername || 'Owner', _panel: true };
      } else if (user.username && user.id !== botUserId) {
        userNames.set(user.id, user.username);
      }
      if (settings.ignoreWhispers && isWhisper && !isPanel) return;

      const rawText = String(message == null ? '' : message);
      const text = cleanRaw(rawText).trim();
      if (!text) return;
      if (user.id && !user._panel) lastEmotes.delete('__never__');

      // أوقف أي رقصة فور استلام كلمة توقف — قبل التبريد الزمني وقبل أي أمر آخر
      const strictStop = matchWhole(text, stopWordsList());

      // أوامر الإدارة داخل اللعبة أو من اللوحة (للمالك/المشرفين فقط)
      if (!strictStop && isBotAdmin(user) && !matchWhole(text, helpWordsList()) && !matchWhole(text, danceListWordsList())) {
        const adminRes = parseAdminCommand(user, text);
        if (adminRes) {
          log('🛠 أمر إدارة من ' + (user.username || user.id) + ': ' + text);
          emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: 'admin', name: text.slice(0, 30), ok: true });
          if (adminRes.reply) reply(adminRes.reply, user, adminRes.sensitive !== false);
          return;
        }
      }

      // التبريد الزمني القصير فقط (لا يؤخر التوقف ولا «قائمة الرقصات» ولا لوحة التحكم)
      if (!strictStop && !isPanel && !matchWhole(text, danceListWordsList())) {
        const cooldownMs = Math.max(0, Math.min(1500, Number(settings.cooldownMs != null ? settings.cooldownMs : 250)));
        const now = Date.now();
        const last = cooldowns.get(user.id) || 0;
        if (now - last < cooldownMs) return;
        cooldowns.set(user.id, now);
      }

      const cmd = matchCommand(text);
      if (!cmd) {
        if (isPanel) emitCommand({ user: 'owner_panel', userId: user.id, text: text, kind: 'unknown', name: '', ok: false });
        return;
      }

      // فحص الصلاحيات (لكل أوامر النظام وحركة والرقصات والوجهات والجلب والضرب)
      const access = cmd.access || 'public';
      const allowed = access === 'owner' ? isOwnerUser(user) : access === 'vip' ? (isVipUser(user) || isBotAdmin(user)) : access === 'admin' ? isBotAdmin(user) : true;
      if (cmd.kind !== 'stop' && cmd.kind !== 'help' && !allowed) {
        log('🔒 رفض أمر ' + cmd.kind + ' لغير المصرّح له: ' + (user.username || user.id));
        return;
      }

      if (cmd.kind === 'dance' && cmd.ref && cmd.ref.enabled === false) return;
      if (cmd.kind === 'teleport' && cmd.ref && cmd.ref.enabled === false) return;

      log('أمر من ' + (user.username || user.id) + ': ' + text + ' → ' + cmd.kind);
      if (['fetch', 'return', 'hit'].indexOf(cmd.kind) === -1) {
        emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: cmd.kind, name: (cmd.ref && (cmd.ref.name || cmd.ref.emoteId)) || cmd.kind, ok: true });
      }

      try {
        if (cmd.kind === 'stop') {
          if (isPanel) {
            // توقف من اللوحة يوقف جميع حلقات الرقص النشطة فوراً — بلا أي Teleport ولا أي Emote
            Array.from(danceLoops.keys()).forEach(function (uid) { stopDanceForUser(uid); });
          } else {
            stopDanceForUser(user.id);
            sendChatNow('⏹️ توقفت الرقصة ✅', user.id); // إشعار فوري بلا أي انتظار في الطابور
          }
          return;
        }

        if (cmd.kind === 'help') {
          const txt = helpText(user);
          sendChat(txt, null); // في شات الروم عبر قائمة الإرسال المنتظمة دون قص
          return;
        }

        if (cmd.kind === 'danceList') {
          const canSee = function (d) {
            if (d.enabled === false) return false;
            if (isPanel || isVipUser(user)) return true;
            return (d.access || 'public') !== 'vip' && (d.access || 'public') !== 'owner';
          };
          const active = dances.filter(canSee);
          const lines = ['💃 قائمة الرقصات المتاحة (' + active.length + ') — اكتب الرقم أو الاسم وحدَه للتكرار، واكتب «توقف» للإيقاف:'];
          active.forEach(function (d) {
            const n = String(d.words || '').split(/[،,]/)[0].trim();
            const label = n ? ('#' + n) : (String(d.words || '').split(/[،,]/)[0].trim() || wordList(d.words)[0] || d.name || '');
            const tag = (d.access === 'vip' || d.access === 'owner') ? ' ⭐' : '';
            lines.push(label + ' ' + (d.name || d.emoteId || '') + tag);
          });
          const txt = lines.join('\n');
          // للاعب تُرسل القائمة في الخاص (Whisper) كي لا تُغرق شات الروم، ولوحة التحكم تراها في شات الروم والسجل
          sendChat(txt, isPanel ? null : user.id);
          log('📋 أُرسلت قائمة الرقصات (' + active.length + ' رقصة) إلى ' + (user.username || user.id));
          return;
        }

        if (cmd.kind === 'dance') {
          const seed = cmd.ref.id || String(cmd.ref.words || '').split(/[،,]/)[0].trim() || cmd.ref.emoteId;
          startDanceLoop(cmd.ref.emoteId, user.id, { danceId: seed, seed: seed });
          if (cmd.ref.reply) reply(cmd.ref.reply, user, cmd.ref.sensitive === true);
          return;
        }

        if (cmd.kind === 'teleport') {
          const dest = {
            x: validCoord(cmd.ref.x),
            y: validCoord(cmd.ref.y),
            z: validCoord(cmd.ref.z),
            facing: cleanFacing(cmd.ref.facing)
          };
          // انتقال مباشر فوري: حزمة TeleportRequest واحدة إلى نفس الإحداثيات المحفوظة بلا أي صعود/هبوط تدريجي
          directTeleport(user.id, dest);
          // إيموت الانتقال اختياري فقط عند تفعيله صراحة (لا نشغّل رقصة 11 ثانية تلقائياً)
          if (moveCfg.teleportEmote === true && moveCfg.teleportEmoteId) { stopDanceLoop(user.id); playEmote(moveCfg.teleportEmoteId, user.id); }
          if (cmd.ref.reply && settings.teleportReply !== false) reply(cmd.ref.reply, user, false);
          return;
        }

        if (cmd.kind === 'up' || cmd.kind === 'down') {
          const isUp = cmd.kind === 'up';
          const doMove = function () {
            ensurePosition(user.id).then(function (pos) {
              const current = pos || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
              const dest = computeUpDown(current, isUp);
              stopDanceLoop(user.id);
              teleport(user.id, dest);
              positions.set(user.id, dest);
            }).catch(function () {});
          };
          doMove();
          return;
        }

        if (cmd.kind === 'fetch') { await executeFetch(user, cmd.arg, text, cmd); return; }
        if (cmd.kind === 'return') { await executeReturn(user, cmd.arg, text, cmd); return; }
        if (cmd.kind === 'hit') { await executeHit(user, cmd.arg, text, cmd.ref || getAction('hit'), cmd); return; }

        if (cmd.kind === 'custom') {
          const c = cmd.ref;
          // الرقصات المسماة المخصصة تتكرر باستمرار حتى «توقف» (ما لم يُحدّد loop:false صراحةً)
          if (c.emoteId) {
            if (c.loop === false) { stopDanceLoop(user.id); playEmote(guardDanceEmote(c.emoteId, c.id || c.words), user.id); }
            else startDanceLoop(c.emoteId, user.id, { custom: true, seed: c.id || c.words || c.emoteId });
          }
          if (c.reaction) react(user.id, c.reaction);
          if (c.roomId) send({ _type: 'MoveUserToRoomRequest', user_id: user.id, room_id: c.roomId });
          if (c.x !== undefined && c.x !== '' && c.y !== undefined && c.y !== '' && c.z !== undefined && c.z !== '') {
            const dest = { x: validCoord(c.x), y: validCoord(c.y), z: validCoord(c.z), facing: cleanFacing(c.facing) };
            teleport(user.id, dest);
            positions.set(user.id, dest);
          }
          if (c.reply) reply(c.reply, user, c.sensitive === true);
        }
      } catch (err) {
        log('خطأ أثناء تنفيذ الأمر:', err && err.message ? err.message : err);
      }
    }

    const FATAL_MESSAGES = ['API token not found', 'Room not found', 'Invalid room id'];

    function onMessage(raw) {
      lastFrameAt = Date.now();
      let data;
      try { data = JSON.parse(typeof raw === 'string' ? raw : String(raw)); } catch (e) { return; }

      if (data.rid && pending.has(data.rid)) {
        const p = pending.get(data.rid);
        pending.delete(data.rid);
        clearTimeout(p.timer);
        if (data._type === 'Error' || data.error) p.reject(new Error(data.message || data.error || 'خطأ من السيرفر'));
        else p.resolve(data);
        return;
      }

      if (data._type === 'KeepaliveResponse') return;

      switch (data._type) {
        case 'SessionMetadata':
          botUserId = data.user_id || data.bot_id || null;
          roomOwnerId = (data.room_info && data.room_info.owner_id) || data.owner_id || null;
          retry = 0;
          if (data.rate_limits) {
            try { log('📊 حدود Highrise المعلنة:', JSON.stringify(data.rate_limits).slice(0, 400)); } catch (e) {}
          }
          log('تم الاتصال بنجاح ✅ bot_id =', botUserId, '| room =', (data.room_info && (data.room_info.room_name || data.room_info.display_name)) || roomId);
          notifyStatus();
          refreshPositions(true);
          break;
        case 'ChatEvent':
          Promise.resolve(handleChat(data.user, data.message, !!(data.whisper || data.whisper_target_id))).catch(function (e) { log('خطأ في معالجة رسالة:', e && e.message ? e.message : e); });
          break;
        case 'UserJoinedEvent':
          rememberPosition(data);
          handleUserJoined(data);
          break;
        case 'UserMovedEvent':
          rememberPosition(data);
          break;
        case 'UserLeftEvent':
          handleUserLeft(data);
          break;
        case 'Error': {
          const errText = String(data.message || data.error || '');
          log('رسالة خطأ من Highrise:', (errText || JSON.stringify(data).slice(0, 200)) + (data.rid ? ' [rid=' + data.rid + ']' : ' [بدون rid — السيرفر يغلق الجلسة]'));
          if (/not free|owned by target/i.test(errText)) {
            // رقصة مدفوعة/غير مملوكة للاعب: لا نوقف الحلقة ولا نعطّل الرقصة أبداً — نستبدلها بمجانية فوراً
            let badId = data.emote_id || '';
            let targetUser = null;
            if (!badId) {
              const now = Date.now();
              let bestAt = 0;
              lastEmotes.forEach(function (rec, uid) {
                if (rec && now - rec.at < 12000 && rec.at >= bestAt) { bestAt = rec.at; badId = rec.emoteId; targetUser = uid; }
              });
            }
            if (badId) {
              // لا نغيّر الإعدادات المحفوظة: نبدّل الحركة وقت التشغيل فقط ونكمل نفس الحلقة دون توقف
              const bad = dances.find(function (d) { return (d.emoteId === badId || d.id === badId); }) || null;
              const origId = bad ? String(bad.emoteId || badId) : String(badId);
              const replaceId = FREE_API.pickFreeReplacement((bad && bad.id) || origId, origId);
              runtimeSwap.set(origId, replaceId);
              let anyLoop = false;
              danceLoops.forEach(function (l, uid) {
                const lOrig = l.origEmoteId || l.emoteId;
                if (lOrig === origId || l.emoteId === origId) {
                  l.emoteId = replaceId;
                  l.origEmoteId = origId;
                  l.seed = (bad && bad.id) || l.seed || origId;
                  l.period = emoteDurationMs(replaceId);
                  anyLoop = true;
                  playEmote(replaceId, uid); // نرسل البديل فوراً بدل الانتظار لنهاية الحلقة
                  clearTimeout(l.timer);
                  const gen = l.gen;
                  l.timer = setTimeout(function tickSwap() {
                    const cur2 = danceLoops.get(uid);
                    if (!cur2 || cur2.gen !== gen) return;
                    if (stopped) { danceLoops.delete(uid); return; }
                    if (!ws || ws.readyState !== 1) { cur2.timer = setTimeout(tickSwap, 2000); return; }
                    if (!cur2.custom && cur2.danceId) {
                      const def2 = dances.find(function (d) { return (d.id || '') === cur2.danceId; });
                      if (def2 && def2.enabled === false) { danceLoops.delete(uid); return; }
                    }
                    const mapped2 = runtimeSwap.get(cur2.origEmoteId) || cur2.origEmoteId;
                    cur2.emoteId = mapped2;
                    playEmote(mapped2, uid);
                    cur2.timer = setTimeout(tickSwap, cur2.period);
                  }, l.period);
                }
              });
              log('⛔→✅ رقصة غير متاحة (' + badId + ') — استُبدلت وقت التشغيل بمجانية: ' + replaceId + (anyLoop ? ' واستمرت الحلقة' : ''));
            }
          }
          const isFatal = FATAL_MESSAGES.some(function (m) { return errText.indexOf(m) !== -1; });
          if (isFatal) {
            stopped = true;
            cleanup();
            log('⛔ خطأ قاتل في التوكن أو الروم: ' + errText + ' — توقف الاتصال حتى يتم تصحيح البيانات');
            notifyStatus();
            break;
          }
          // أخطاء عامة بدون rid أو أوامر إنهاء جلسة من Highrise: السيرفر يغلق الاتصال -> إعادة اتصال مضمونة ولا نبقى ميتين أبداً
          if (data.do_not_reconnect === true) {
            const isMulti = /multilogin|multiple|already connected/i.test(errText);
            cleanup();
            notifyStatus();
            if (isMulti) {
              log('⚠️ دخول من جهاز آخر بنفس التوكن (Multilogin) — سأحاول العودة بعد 20 ثانية');
              scheduleReconnect(20000);
            } else {
              log('⚠️ Highrise أنهت الجلسة (' + errText + ') — إعادة اتصال تلقائية خلال 4 ثوانٍ');
              scheduleReconnect(4000);
            }
          } else if (!data.rid) {
            // خطأ غير مرتبط بطلب محدد (مثل Error while reading) — Highrise تقطع الاتصال بعده، نعيد الاتصال فوراً
            cleanup();
            notifyStatus();
            scheduleReconnect(2000);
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
      pending.forEach(function (p) { clearTimeout(p.timer); try { p.reject(new Error('انقطع الاتصال')); } catch (e) {} });
      pending.clear();
      positionsInFlight = null;
      const sock = ws;
      ws = null;
      if (sock) {
        try { sock.onmessage = null; sock.onclose = null; sock.onerror = null; } catch (e) {}
        try { sock.close(); } catch (e) {}
      }
    }

    let connGeneration = 0;
    let lastPongAt = Date.now();

    function connect() {
      if (stopped) return;
      cleanup(); // لا نبقي أي مقبس قديم مفتوح أبداً (منع تعدد الاتصالات و Multilogin)
      const gen = ++connGeneration;
      log('جاري الاتصال بـ Highrise...');
      try {
        const wsOpts = {
          headers: { 'api-token': token, 'room-id': roomId },
          perMessageDeflate: false, // مطابق للـ SDK الرسمي — يمنع تلف إطارات WebSocket وفقدان ردود Highrise
          handshakeTimeout: 15000,
          maxPayload: 16 * 1024 * 1024
        };
        ws = new WebSocketImpl(WS_URL, wsOpts);
        const sock = ws;
        lastFrameAt = Date.now();
        lastPongAt = Date.now();

        if (typeof sock.on === 'function') {
          sock.on('pong', function () { lastPongAt = Date.now(); lastFrameAt = Date.now(); });
          sock.on('ping', function () { lastFrameAt = Date.now(); });
        }

        sock.onopen = function () {
          if (gen !== connGeneration || stopped) return;
          lastFrameAt = Date.now();
          retry = 0;
          notifyStatus();
          // نبضة Highrise كل 12 ثانية (مطابق للـ SDK الرسمي بدون rid)
          keepAliveTimer = setInterval(function () {
            if (ws === sock && sock.readyState === 1) {
              try { sock.send(JSON.stringify({ _type: 'KeepaliveRequest' })); } catch (e) {}
            }
          }, 12000);

          // فحص حياة الاتصال عبر ping/pong ومؤشر الإطارات — لا نفصل اتصالاً حياً بسبب هدوء الشات
          watchdogTimer = setInterval(function () {
            if (gen !== connGeneration || stopped) return;
            if (!ws || sock.readyState !== 1) return;
            const now = Date.now();
            if (now - lastFrameAt < 35000) return; // وصلت أي بيانات منذ أقل من 35 ثانية — الاتصال سليم
            // لا بيانات تطبيقية لأكثر من 35 ثانية: أرسل ping وطلب حياة وانتظر رداً
            try { if (typeof sock.ping === 'function') sock.ping(); } catch (e) {}
            try { sock.send(JSON.stringify({ _type: 'KeepaliveRequest', rid: makeRid() })); } catch (e) {}
            if (now - lastFrameAt > 55000) {
              log('⏳ لا توجد استجابة من Highrise منذ 55 ثانية — إعادة اتصال سريعة تلقائية...');
              cleanup();
              notifyStatus();
              scheduleReconnect(1000);
            }
          }, 15000);

          // تحديث خفيف لقائمة اللاعبين كل 60 ثانية فقط (مع حماية ضد المهلات المتكررة)
          positionsTimer = setInterval(function () {
            if (ws === sock && sock.readyState === 1 && !positionsInFlight && Date.now() >= positionsBackoffUntil) {
              refreshPositions(false);
            }
          }, 60000);
        };

        sock.onmessage = function (evt) {
          if (gen !== connGeneration) return;
          lastFrameAt = Date.now();
          onMessage(evt.data);
        };

        sock.onerror = function (evt) {
          if (gen !== connGeneration) return;
          log('خطأ WebSocket:', (evt && (evt.message || (evt.error && evt.error.message))) || 'فشل مؤقت في الاتصال');
        };

        sock.onclose = function (evt) {
          if (gen !== connGeneration) return; // تجاهل أحداث إغلاق مقابس قديمة بالكامل
          log('أُغلق الاتصال (' + ((evt && evt.code) || '') + ') — سيُعاد الاتصال تلقائياً');
          cleanup();
          notifyStatus();
          scheduleReconnect();
        };
      } catch (err) {
        log('فشل إنشاء اتصال WebSocket:', err.message);
        scheduleReconnect();
      }
    }

    function scheduleReconnect(customDelay) {
      if (stopped || reconnectTimer) return;
      retry += 1;
      const delay = customDelay || Math.min(12000, 1000 + (retry - 1) * 1200);
      log('إعادة الاتصال خلال ' + Math.round(delay / 1000) + ' ثانية...');
      notifyStatus();
      reconnectTimer = setTimeout(function () {
        reconnectTimer = null;
        connect();
      }, delay);
    }

    function stop() {
      stopped = true;
      connGeneration++;
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      danceLoops.forEach(function (l) { if (l.timer) { clearTimeout(l.timer); clearInterval(l.timer); } });
      danceLoops.clear();
      pendingActionTimers.forEach(function (arr) { arr.forEach(function (t) { clearTimeout(t); }); });
      pendingActionTimers.clear();
      cleanup();
      if (typeof process !== 'undefined' && process.removeListener) {
        try { process.removeListener('SIGINT', onSigInt); process.removeListener('SIGTERM', onSigTerm); } catch (e) {}
      }
      log('تم إيقاف البوت.');
      notifyStatus();
    }

    log('البوت جاهز — الأوامر المحمّلة: ' + commands.filter(function(c){return c.enabled!==false;}).length + ' | الرقصات: ' + dances.filter(function(d){return d.enabled!==false;}).length + ' | الوجهات: ' + destinations.length);
    connect();

    const onSigInt = function () { stop(); if (process.exit) process.exit(0); };
    const onSigTerm = function () { stop(); if (process.exit) process.exit(0); };
    if (typeof process !== 'undefined' && process.on) {
      process.on('SIGINT', onSigInt);
      process.on('SIGTERM', onSigTerm);
    }

    return {
      stop: stop,
      updateConfig: updateConfig,
      getDiagnostics: function () {
        return {
          connected: !!(ws && ws.readyState === 1),
          reconnecting: !!reconnectTimer,
          lastFrameAgeMs: Date.now() - lastFrameAt,
          botUserId: botUserId,
          roomId: roomId,
          commands: commands.filter(function(c){return c.enabled!==false;}).length,
          dances: dances.length,
          activeDances: dances.filter(function (d) { return d.enabled !== false; }).length,
          destinations: destinations.length,
          activeLoops: danceLoops.size,
          positions: positions.size,
          savedSpots: savedSpots.size
        };
      },
      sendChat: sendChat,
      playEmote: playEmote,
      startDanceLoop: startDanceLoop,
      stopDanceForUser: stopDanceForUser,
      teleport: teleport,
      getRoomUsers: getRoomUsers,
      refreshPositions: refreshPositions,
      runCommandText: async function (text, username, userId) {
        const name = String(username || botCfg.ownerUsername || 'Owner');
        let id = String(userId || '');
        if (id === botUserId || id === 'owner_panel') id = '';
        if (!id) {
          const lowName = normalize(name);
          for (const [uid, uname] of userNames.entries()) {
            if (uid !== botUserId && uid !== 'owner_panel' && uname && normalize(uname) === lowName) { id = uid; break; }
          }
        }
        const captured = [];
        replyCapture = captured;
        try {
          // تنفيذ من لوحة التحكم: يحمل _panel ليعمل دائماً بلا تلويث لخريطة الأسماء ولا تعارض مع معرّف البوت
          await handleChat({ id: id || 'owner_panel', username: name, _panel: true }, String(text || ''), false);
        } finally {
          replyCapture = null;
        }
        return captured;
      },
      state: {
        get botUserId() { return botUserId; },
        get positions() { return positions; },
        get connected() { return !!(ws && ws.readyState === 1); },
        get commands() { return commands; }
      }
    };
  }

  root.createHighriseBot = createHighriseBot;
  if (typeof module !== 'undefined' && module.exports) module.exports = createHighriseBot;
})(typeof globalThis !== 'undefined' ? globalThis : this);
