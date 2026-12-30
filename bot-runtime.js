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
    const sentEmotesByRid = new Map(); // rid -> {emoteId, userId, reset, at} لمعرفة الإيموت المرفوض بدقة من رد السيرفر
    let replyCapture = null;       // used by panel command runner to show bot replies
    let loopGeneration = 1;
    let lastWarnAt = 0;  // targetUserId -> {emoteId, at}
    const pending = new Map();     // rid -> {resolve, reject, timer}
    const cooldowns = new Map();   // userId -> timestamp
    const danceLoops = new Map();  // userId -> {timer, ackTimer, emoteId, gen, ticks, ...}
    // ===== التثبيت / السجن / تثبيت مكان العودة بعد الخروج =====
    const frozenUsers = new Map();   // userId -> {x,y,z,facing,by,byName,at}
    const jailedUsers = new Map();   // userId -> {x,y,z,facing,back:{x,y,z,facing},by,byName,at}
    const stickySpots = new Map();   // userId -> {x,y,z,facing,by,byName,at} (يعود لها اللاعب كلما خرج ودخل)
    const lastFreezePullAt = new Map();
    const roomHumanIds = new Set();  // اللاعبون الموجودون حالياً في الروم (غير البوت)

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
    let stickySaveTimer = null;
    let botStickyRestoreUntil = 0; // أثناء استعادة مكان البوت بعد الاتصال لا نحفظ أحداث الحركة المؤقتة

    // استعادة أماكن العودة المحفوظة (تثبيت مكان الرجوع بعد الخروج) من الإعدادات
    try {
      const savedSticky = settings.stickySpots;
      if (savedSticky && typeof savedSticky === 'object') {
        Object.keys(savedSticky).forEach(function (uid) {
          const sp = savedSticky[uid];
          if (!sp || uid === 'owner_panel') return;
          if (!Number.isFinite(Number(sp.x)) || !Number.isFinite(Number(sp.y)) || !Number.isFinite(Number(sp.z))) return;
          stickySpots.set(String(uid), {
            x: validCoord(sp.x), y: validCoord(sp.y), z: validCoord(sp.z), facing: cleanFacing(sp.facing),
            by: sp.by || '', byName: sp.byName || '', at: Number(sp.at) || Date.now()
          });
        });
      }
    } catch (e) {}
    // استعادة/تهيئة إعداد مكان السجن (افتراضياً بعيد جداً عن الروم في الفراغ)
    function jailSpotCfg() {
      const js = (settings && settings.jailSpot && typeof settings.jailSpot === 'object') ? settings.jailSpot : {};
      return {
        x: validCoord(js.x != null ? js.x : 800),
        y: validCoord(js.y != null ? js.y : 0),
        z: validCoord(js.z != null ? js.z : 800),
        facing: cleanFacing(js.facing || 'FrontRight')
      };
    }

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
        let activeLoops = 0, loopTicks = 0;
        try {
          activeLoops = danceLoops.size;
          danceLoops.forEach(function (l) { loopTicks += (l && l.ticks) || 0; });
        } catch (e) {}
        config.onStatus({
          connected: !!(ws && ws.readyState === 1),
          botUserId: botUserId,
          roomId: roomId,
          activeLoops: activeLoops,
          loopTicks: loopTicks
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
    function isManagerUser(user) {
      if (!user) return false;
      if (isOwnerUser(user)) return true;
      return hasName(settings.managers || [], user);
    }

    /* ===== نظام الرتب المتعدد: مالك / إداري / مشرفين / VIP / لاعبين عاديين ===== */
    const ROLE_IDS = ['owner', 'manager', 'moderator', 'vip', 'public'];
    const ROLE_LABELS = {
      owner: '👑 المالك', manager: '🧑‍💼 إداري', moderator: '🛡️ المشرفين', vip: '⭐ VIP', public: '👤 اللاعبين العاديين'
    };
    function normalizeRoleId(r) {
      const s = normalize(r);
      if (!s) return '';
      if (s === 'owner' || s === 'المالك' || s === 'مالك' || s === 'صاحب الروم') return 'owner';
      if (s === 'manager' || s === 'اداري' || s === 'الاداري' || s === 'مدير' || s === 'المدير' || s === 'اداره' || s === 'management') return 'manager';
      if (s === 'moderator' || s === 'مشرف' || s === 'مشرفين' || s === 'المشرفين' || s === 'مشرفون' || s === 'ادمن' || s === 'الادمن' || s === 'ادمنيه' || s === 'admin' || s === 'mod') return 'moderator';
      if (s === 'vip' || s === 'في اي بي' || s === 'مميز' || s === 'مميزين' || s === 'المميزين' || s === 'premium') return 'vip';
      if (s === 'public' || s === 'عام' || s === 'عامه' || s === 'العام' || s === 'عادي' || s === 'عاديين' || s === 'اللاعبين' || s === 'لاعبين' || s === 'لاعب' || s === 'الكل' || s === 'كل' || s === 'all' || s === 'everyone' || s === 'member' || s === 'members' || s === 'users') return 'public';
      return '';
    }
    function normalizeRoleList(list) {
      const out = [];
      (Array.isArray(list) ? list : [list]).forEach(function (r) {
        const id = normalizeRoleId(r);
        if (id && out.indexOf(id) === -1) out.push(id);
      });
      if (out.indexOf('public') !== -1) return ['public'];
      return out;
    }
    function rolesFromAccess(access, roles) {
      if (Array.isArray(roles) && roles.length) {
        const r = normalizeRoleList(roles);
        if (r.length) return r;
      }
      if (Array.isArray(access) && access.length) {
        const r = normalizeRoleList(access);
        if (r.length) return r;
      }
      const a = normalize(access || 'public');
      if (a === 'owner') return ['owner'];
      if (a === 'vip') return ['vip'];
      if (a === 'admin' || a === 'moderator') return ['moderator'];
      if (a === 'manager' || a === 'اداري') return ['manager'];
      return ['public'];
    }
    function rolesLabel(list) {
      const r = normalizeRoleList(list);
      return r.map(function (x) { return ROLE_LABELS[x] || x; }).join(' + ');
    }
    // يفهم رد اللاعب/المالك على سؤال «لمن هذا الانتقال؟» بأي صيغة: «المشرفين + vip» أو «اداري و vip» أو «الكل» أو «المالك فقط»...
    function parseRolesFromText(text) {
      const out = [];
      const add = function (id) { if (id && out.indexOf(id) === -1) out.push(id); };
      const toks = normalize(text).split(/\s+/).filter(Boolean);
      toks.forEach(function (tok) {
        if (!tok) return;
        let id = normalizeRoleId(tok);
        if (!id && tok.length > 2 && tok.charAt(0) === 'و') id = normalizeRoleId(tok.slice(1));
        if (!id && tok.length > 2 && tok.charAt(0) === 'ب') id = normalizeRoleId(tok.slice(1));
        if (id) add(id);
        else if (tok === 'مع' || tok === 'و' || tok === 'زائد' || tok === 'plus' || tok === 'and' || tok === 'فقط' || tok === 'only') { /* كلمات ربط */ }
      });
      if (!out.length) return null;
      if (out.indexOf('public') !== -1) return ['public'];
      return out;
    }
    function accessFromRoles(roles) {
      const r = normalizeRoleList(roles);
      if (r.indexOf('public') !== -1) return 'public';
      if (r.length === 1) {
        if (r[0] === 'owner') return 'owner';
        if (r[0] === 'vip') return 'vip';
        if (r[0] === 'moderator') return 'admin';
      }
      return 'vip';
    }
    function rolesSummaryShort(roles) {
      const r = normalizeRoleList(roles);
      return r.map(function (x) {
        return x === 'owner' ? 'المالك' : x === 'manager' ? 'اداري' : x === 'moderator' ? 'المشرفين' : x === 'vip' ? 'VIP' : 'العامين';
      }).join(' + ');
    }
    function roleSetOf(user) {
      const set = new Set(['public']);
      if (!user) return set;
      if (user._panel || isOwnerUser(user)) {
        ['owner', 'manager', 'moderator', 'vip'].forEach(function (r) { set.add(r); });
        return set;
      }
      if (hasName(settings.managers || [], user)) { set.add('manager'); set.add('vip'); }
      if (hasName(settings.botAdmins || [], user)) { set.add('moderator'); set.add('vip'); }
      if (hasName(settings.vipUsers || [], user)) set.add('vip');
      return set;
    }
    // صلاحيات رتبة «إداري»: يحدّدها المالك (كل الصلاحيات أو أوامر محددة)
    function managerAllowsKind(kind) {
      if (kind === 'stop' || kind === 'help') return true;
      const mp = settings.managerPerms;
      if (!mp || typeof mp !== 'object') return true;
      if (mp.all !== false) return true;
      const perms = Array.isArray(mp.perms) ? mp.perms.map(String) : [];
      if (perms.indexOf('all') !== -1) return true;
      const map = {
        dance: 'dances', teleport: 'teleports', custom: 'custom', up: 'movement', down: 'movement',
        fetch: 'fetch', return: 'return', hit: 'hit', take: 'take', admin: 'admin', danceList: 'danceList',
        freeze: 'freeze', unfreeze: 'freeze', jail: 'jail'
      };
      const need = map[kind];
      return !!need && perms.indexOf(need) !== -1;
    }
    // إداري مقيّد: المالك حدّد له صلاحيات محددة (managerPerms.all === false) — يُسمح له فقط بما اختاره المالك
    // (المشرف المضاف في botAdmins لا يُقيَّد بصلاحيات الإداري، والمالك غير مقيّد أبداً)
    function isRestrictedManager(user) {
      if (!user || user._panel || isOwnerUser(user)) return false;
      if (!hasName(settings.managers || [], user)) return false;
      if (hasName(settings.botAdmins || [], user)) return false;
      const mp = settings.managerPerms;
      if (!mp || typeof mp !== 'object' || mp.all !== false) return false;
      const perms = Array.isArray(mp.perms) ? mp.perms : [];
      return perms.indexOf('all') === -1;
    }
    function isCommandAllowed(user, cmd) {
      if (!user || !cmd) return false;
      if (cmd.kind === 'stop' || cmd.kind === 'help') return true;
      if (user._panel || isOwnerUser(user)) return true;
      if (isRestrictedManager(user)) return managerAllowsKind(cmd.kind);
      const req = rolesFromAccess(cmd.access, cmd.roles);
      if (req.indexOf('public') !== -1) return true;
      const have = roleSetOf(user);
      const matched = req.filter(function (r) { return have.has(r); });
      if (!matched.length) return false;
      const viaOther = matched.some(function (r) { return r !== 'manager'; });
      if (!viaOther) return managerAllowsKind(cmd.kind);
      return true;
    }
    function canUseAccess(user, access, roles, kind) {
      if (user && !user._panel && !isOwnerUser(user) && kind && isRestrictedManager(user)) return managerAllowsKind(kind);
      const req = rolesFromAccess(access, roles);
      if (req.indexOf('public') !== -1) return true;
      if (user && (user._panel || isOwnerUser(user))) return true;
      if (!user) return false;
      const have = roleSetOf(user);
      const matched = req.filter(function (r) { return have.has(r); });
      if (!matched.length) return false;
      if (kind) {
        const viaOther = matched.some(function (r) { return r !== 'manager'; });
        if (!viaOther) return managerAllowsKind(kind);
      }
      return true;
    }
    function canUseAdminCommands(user) {
      if (!user) return false;
      if (user._panel || isBotAdmin(user)) return true;
      if (isManagerUser(user)) return managerAllowsKind('admin');
      return false;
    }
    function canUseDestination(user, dest) {
      if (!dest) return false;
      return canUseAccess(user, dest.access || 'public', dest.roles, 'teleport');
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
    function chatPayload(chunk, userId) {
      // مهم: Highrise يتوقع الحقل whisper_target_id موجوداً دائماً — قيمته null لرسالة الروم العامة
      // (نفس بنية ChatRequest في SDK الرسمي highrise.bot@2.8.1). حذف الحقل يجعل السيرفر يتجاهل الرسالة أحياناً.
      return { _type: 'ChatRequest', message: chunk, whisper_target_id: userId ? String(userId) : null };
    }
    // ألوان مميزة لكل نوع أمر: نضع رمزاً ملوناً مميزاً في بداية كل رد حتى تتمايز الردود بالألوان
    // (واجهة Highrise لا تدعم تلوين نص شات البوتات، فالرمز الملوّن هو الوسيلة الوحيدة الثابتة للتمييز اللوني)
    const REPLY_COLORS = {
      stop: '🟥', help: '🟦', danceList: '🟪', dance: '🟣', teleport: '🔵', move: '🟩',
      fetch: '🟢', return: '🟡', hit: '🔴', take: '🟠', freeze: '🧊', unfreeze: '⬜', jail: '⬛',
      custom: '🟤', admin: '🟨', warn: '🟨', system: '⬜'
    };
    function withColor(text, kind) {
      if (!text) return text;
      const badge = kind && REPLY_COLORS[kind];
      if (!badge) return text;
      const s = String(text);
      if (s.indexOf(badge) === 0) return s;
      return badge + ' ' + s;
    }
    function colorize(text, kind) { return withColor(text, kind); }
    function sendChat(text, userId) {
      if (!text) return;
      splitMessage(String(text), 245).forEach(function (chunk) {
        const payload = chatPayload(chunk, userId);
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
        send(chatPayload(chunk, userId));
      });
      nextChatSlotAt = Math.max(nextChatSlotAt, Date.now() + 200);
    }
    // إرسال موثوق: ينتظر تأكيد Highrise لكل جزء ويرجع نتيجة حقيقية (تُستخدم لرسائل لوحة التحكم)
    async function sendChatAsync(text, userId) {
      if (!text) return { ok: false, error: 'الرسالة فارغة' };
      const chunks = splitMessage(String(text), 245);
      if (!chunks.length) return { ok: false, error: 'الرسالة فارغة' };
      const target = userId ? String(userId) : null;
      let sent = 0;
      for (let i = 0; i < chunks.length; i++) {
        if (!ws || ws.readyState !== 1) return { ok: false, error: 'الاتصال بالروم غير مفتوح', sent: sent, parts: chunks.length };
        try {
          await request(chatPayload(chunks[i], target), 6000);
          sent++;
        } catch (e) {
          return { ok: false, error: (e && e.message) || 'لم يصل تأكيد الإرسال من Highrise', sent: sent, parts: chunks.length };
        }
        if (i < chunks.length - 1) await new Promise(function (r) { setTimeout(r, 220); });
      }
      nextChatSlotAt = Math.max(nextChatSlotAt, Date.now() + 200);
      return { ok: true, sent: sent, parts: chunks.length };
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
    const DEFAULT_TAKE_WORDS = 'خذ, خذوا, ودي, اودي, نقل, انقل, take, move';
    const DEFAULT_FREEZE_WORDS = 'تثبيت, ثبت, اثبت, فريز, freeze, fix';
    const DEFAULT_UNFREEZE_WORDS = 'فك, فك التثبيت, فك تثبيت, فك السجن, فك سجن, حرر, unfreeze, unfix, release';
    const DEFAULT_JAIL_WORDS = 'سجن, احبس, اسجن, حبس, سجنه, jail, prison';
    const ACTION_KEYS = ['fetch', 'return', 'hit', 'take', 'freeze', 'unfreeze', 'jail'];
    const ACTION_META = {
      fetch:    { defaults: DEFAULT_FETCH_WORDS, label: 'جلب لاعب', actor: '', victim: '' },
      return:   { defaults: DEFAULT_RETURN_WORDS, label: 'إرجاع اللاعب', actor: '', victim: '' },
      hit:      { defaults: DEFAULT_HIT_WORDS, label: 'ضرب', actor: 'emote-slap', victim: 'emote-deathdrop' },
      take:     { defaults: DEFAULT_TAKE_WORDS, label: 'نقل لاعب إلى لاعب', actor: '', victim: '' },
      freeze:   { defaults: DEFAULT_FREEZE_WORDS, label: 'تثبيت لاعب', actor: '', victim: '' },
      unfreeze: { defaults: DEFAULT_UNFREEZE_WORDS, label: 'فك التثبيت/السجن', actor: '', victim: '' },
      jail:     { defaults: DEFAULT_JAIL_WORDS, label: 'سجن لاعب', actor: '', victim: '' }
    };

    function getAction(key) {
      const meta = ACTION_META[key] || { defaults: '', label: key, actor: '', victim: '' };
      const ac = (settings.actionCommands && settings.actionCommands[key]) || {};
      return {
        key: key,
        words: ac.words != null && String(ac.words).trim() ? ac.words : meta.defaults,
        access: ac.access || 'public',
        roles: Array.isArray(ac.roles) ? ac.roles.slice() : null,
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
      ACTION_KEYS.forEach(function (k) {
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
        // «خذ <شخص> إلى <شخص آخر>»: بقية الجملة تحتوي اسمين وحرف جر، فنمرّرها كاملة لأمر النقل
        if (eN.key === 'take') {
          const takeRest = toks.slice(1).join(' ').replace(/^[@#]/, '').trim();
          if (takeRest) push('take', takeRest, eN.ac);
          return;
        }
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
        const actPublic = act.ac.access === 'public' || (Array.isArray(act.ac.roles) && act.ac.roles.indexOf('public') !== -1);
        return { kind: act.key, arg: act.arg, candidates: actCands, sensitive: !actPublic, access: act.ac.access, roles: act.ac.roles || null, ref: act.ac };
      }

      // 2) فوق / تحت — كأمر مستقل فقط
      const upW = wordList(moveCfg.upWords || 'فوق، up، طلعني').concat(['فوق', 'قوف', 'اطلع', 'ارفعني', 'up', 'rise', 'subir', 'monte']);
      const downW = wordList(moveCfg.downWords || 'تحت، down، نزلني').concat(['تحت', 'ثت', 'انزلني', 'down', 'lower', 'bajar']);
      const upHit = matchWhole(text, upW) || matchWhole(text, ['فوق', 'قوف', 'up', 'subir']);
      const downHit = !upHit && (matchWhole(text, downW) || matchWhole(text, ['تحت', 'down', 'bajar']));
      if ((upHit || downHit) && moveCfg.enabled !== false) {
        return { kind: upHit ? 'up' : 'down', words: upHit ? upW : downW, sensitive: moveCfg.sensitive === true, access: moveCfg.access || 'public', roles: Array.isArray(moveCfg.roles) ? moveCfg.roles : null };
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
          return { kind: 'custom', words: wordList(c.words), ref: c, sensitive: c.sensitive === true, access: c.access || 'public', roles: Array.isArray(c.roles) ? c.roles : null };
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
          if (dest) return { kind: 'teleport', words: wordList(dest.words), ref: dest, sensitive: dest.sensitive === true, access: dest.access || 'public', roles: Array.isArray(dest.roles) ? dest.roles : null };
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

    function roleOf(user) {
      if (isOwnerUser(user) || (user && user._panel)) return 'owner';
      if (isManagerUser(user)) return 'manager';
      if (isBotAdmin(user)) return 'moderator';
      if (isVipUser(user)) return 'vip';
      return 'public';
    }
    function roleLabel(role) {
      return ROLE_LABELS[role] || '👤 لاعب';
    }

    function helpText(user) {
      const role = roleOf(user);
      const lines = [String(botCfg.helpTitle || '📋 أوامر البوت') + ' — رتبتك: ' + roleLabel(role)];
      const pubDests = destinations.filter(function (d) {
        if (d.enabled === false) return false;
        const r = rolesFromAccess(d.access || 'public', d.roles);
        return r.indexOf('public') !== -1 || (r.indexOf('owner') === -1 && r.indexOf('manager') === -1 && r.indexOf('moderator') === -1 && r.indexOf('vip') === -1);
      });
      const restrictedDests = destinations.filter(function (d) { return d.enabled !== false && pubDests.indexOf(d) === -1 && canUseDestination(user, d); });
      lines.push('⏹ توقف (أو 0) لإيقاف الرقصة');
      if (moveCfg.enabled !== false && canUseAccess(user, moveCfg.access || 'public', moveCfg.roles, 'movement')) lines.push('↕ فوق · تحت');
      lines.push('💃 الرقص: اكتب الرقم أو اسم الرقصة مباشرة، واكتب «قائمة الرقصات» لعرض جميع الرقصات بأرقامها');
      if (pubDests.length) lines.push('📍 الأماكن: ' + pubDests.map(function (d) { return wordList(d.words)[0] || d.name; }).join(' · '));
      const actionBits = [];
      const actionPairs = [['fetch', '<الاسم>'], ['return', '[الاسم]'], ['hit', '<الاسم>'], ['take', '<اسم> إلى <اسم>'], ['freeze', '<الاسم>'], ['unfreeze', '<الاسم>'], ['jail', '<الاسم>']];
      actionPairs.forEach(function (pair) {
        const ac = getAction(pair[0]);
        if (!ac.enabled) return;
        if (!canUseAccess(user, ac.access, ac.roles, pair[0])) return;
        const firstW = wordList(ac.words)[0] || ac.label;
        actionBits.push(firstW + ' ' + pair[1]);
      });
      if (actionBits.length) lines.push('🎯 أوامر اللاعبين: ' + actionBits.join(' · '));
      if (restrictedDests.length) lines.push('🔐 أماكن خاصة بك: ' + restrictedDests.map(function (d) { return (wordList(d.words)[0] || d.name) + ' [' + rolesLabel(rolesFromAccess(d.access || 'public', d.roles)).replace(/👑 |🧑‍💼 |🛡️ |⭐ |👤 /g, '') + ']'; }).join(' · '));
      if (canUseAdminCommands(user)) {
        lines.push('🛠 إدارة: اضف مميز <اسم> · ازل مميز <اسم> · قائمة مميزين · اضف انتقال <اسم> هنا (ويحدّد الرتب) · اضف مشرف <اسم> · اضف اداري <اسم>');
      }
      if (role === 'owner') lines.push('👑 مالك: عرض الرتب · اضف اداري <اسم> · صلاحيات اداري <كل|رقص انتقال جلب ارجاع ضرب خذ تثبيت سجن اوامر> · اضف انتقال <اسم> هنا رتبة: مشرف + vip');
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
      return isCommandAllowed(user, cmd || {});
    }

    function reply(text, user, sensitive, kind) {
      if (!text) return;
      const colored = withColor(String(text), kind || 'warn');
      if (replyCapture) { try { replyCapture.push(String(text)); } catch (e) {} }
      if (settings.replyMode === 'off') return;
      const mode = settings.replyMode || 'smart';
      // كل ردود البوت تُلحق بها شارة لونية حسب نوع الأمر وتُرسل في شات الروم ليراها الجميع
      const asWhisper = !kind && (!user || !user._panel) ? (mode === 'smart' ? !!sensitive : mode === 'whisper') : false;
      sendChat(colored, asWhisper && user ? user.id : null);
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

    // ===== الرقصات المكررة بلا نهاية + إيقاف فوري حقيقي =====
    // Highrise يستبدل الحركة الجارية فوراً بأي EmoteRequest جديد (يرسل EmoteResponse بنفس rid).
    // لذلك نُرسل الجولة التالية بحيث تصل للسيرفر *قبل* نهاية الحركة الحالية بهامش استباق (lead):
    // إن وصل الطلب بعد نهاية الحركة ولو لعشرات الأجزاء من الثانية تظهر وضعية الوقوف.
    // الجدولة تعتمد على لحظة الإرسال نفسها وليس على لحظة وصول EmoteResponse (الذي يتأخر
    // ويتذبذب مع الشبكة/ضغط السيرفر)، ونضيف عليها تأخر المؤقّت المرصود تلقائياً.
    const DANCE_ACK_TIMEOUT_MS = 4000; // مؤقّت أمان فقط إن لم يصل أي رد إطلاقاً
    const DANCE_LEAD_RATIO = 0.10;     // الاستباق = ~10% من مدة الرقصة
    const DANCE_LEAD_MIN_MS = 250;     // حد أدنى للاستباق يغطي تذبذب المؤقّت والشبكة
    const DANCE_LEAD_MAX_MS = 1200;    // حد أقصى كي لا تُقطع الرقصات الطويلة كثيراً
    const DANCE_MIN_INTERVAL_MS = 350;
    const DANCE_RESET_EMOTE = 'idle';
    let lastLoopStatusAt = 0;

    function rememberSentEmote(rid, emoteId, userId, isReset) {
      if (!rid) return;
      const now = Date.now();
      sentEmotesByRid.set(String(rid), { emoteId: String(emoteId), userId: String(userId), reset: isReset === true, at: now });
      if (sentEmotesByRid.size > 200) {
        const cutoff = now - 120000;
        sentEmotesByRid.forEach(function (v, k) {
          if (!v || v.at < cutoff) sentEmotesByRid.delete(k);
        });
        while (sentEmotesByRid.size > 400) {
          const oldest = sentEmotesByRid.keys().next().value;
          sentEmotesByRid.delete(oldest);
        }
      }
    }

    function playEmote(emoteId, userId) {
      if (!emoteId || !userId) return;
      const sid = String(emoteId), uid = String(userId);
      lastEmotes.set(uid, { emoteId: sid, at: Date.now() });
      nonLoopEmotes.set(uid + ':' + sid, Date.now());
      const rid = send({
        _type: 'EmoteRequest',
        emote_id: sid,
        target_user_id: uid
      });
      if (rid) rememberSentEmote(rid, sid, uid, false);
      return rid;
    }

    // إيموت "idle" هو إرجاع اللاعب لوضع الوقوف الطبيعي فوراً (يُستخدم في بوتات Highrise المعروفة
    // لإلغاء أي حركة جارية فوراً). لا نضعه في خريطة lastEmotes حتى لا يُعامل كرقصة قابلة للاستبدال.
    function resetEmoteNow(userId) {
      if (!userId) return false;
      if (!ws || ws.readyState !== 1) return false;
      const rid = send({
        _type: 'EmoteRequest',
        emote_id: DANCE_RESET_EMOTE,
        target_user_id: String(userId)
      });
      if (rid) rememberSentEmote(rid, DANCE_RESET_EMOTE, String(userId), true);
      return !!rid;
    }

    function stopDanceLoop(userId) {
      const key = String(userId);
      const loop = danceLoops.get(key);
      if (loop) {
        if (loop.timer) { clearTimeout(loop.timer); loop.timer = null; }
        if (loop.ackTimer) { clearTimeout(loop.ackTimer); loop.ackTimer = null; }
      }
      danceLoops.delete(key);
    }

    function emoteDurationMs(emoteId) {
      let sec = Number(EMOTE_DURATIONS[emoteId]) || 0;
      if (!sec) { const defD = dances.find(function (d) { return d && d.emoteId === emoteId && Number(d.duration) > 0; }); if (defD) sec = Number(defD.duration) || 0; }
      if (sec >= 0.5) return Math.max(700, Math.round(sec * 1000));
      return 3200;
    }

    // هامش الاستباق: نرسل الطلب التالي قبل نهاية الحركة الحالية بهذا القدر.
    // كلما تأخر مؤقّت Node (ضغط/GC) زدنا الاستباق تلقائياً كي لا يتأخر الإرسال عن النهاية.
    function danceLeadMs(emoteId, extraLagMs) {
      const dur = emoteDurationMs(emoteId);
      let lead = Math.round(dur * DANCE_LEAD_RATIO);
      lead = Math.max(DANCE_LEAD_MIN_MS, Math.min(DANCE_LEAD_MAX_MS, lead));
      lead += Math.max(0, Math.min(400, Math.round(extraLagMs || 0)));
      // لا نستهلك أكثر من 45% من الرقصات القصيرة جداً
      return Math.max(80, Math.min(lead, Math.round(dur * 0.45)));
    }

    // الفاصل الفعلي بين الإرسالات (المدة ناقص الاستباق) — للعرض في التشخيص.
    function danceIntervalMs(emoteId) {
      const custom = Number(settings.danceRepeatMs);
      if (Number.isFinite(custom) && custom >= 1000) return Math.round(custom);
      const dur = emoteDurationMs(emoteId);
      return Math.max(DANCE_MIN_INTERVAL_MS, dur - danceLeadMs(emoteId, 0));
    }

    // الإيموتات الحقيقية المؤكدة من كتالوج Highrise الرسمي (highrise.bot 2.8.1 — 371 إيموتاً).
    // أي معرّف غير موجود هنا يرد عليه السيرفر بـ EmoteResponse لكنه لا يحرّك الشخصية إطلاقاً
    // (فتظهر وضعية الوقوف بلا أي رسالة خطأ)، لذلك نستبدله تلقائياً برقصة حقيقية.
    const REAL_EMOTE_IDS = (function () {
      const set = Object.create(null);
      const ids = [
        'sit-idle-cute idle_zombie idle_layingdown2 idle_layingdown idle-sleep idle-sad idle-posh idle-loop-tapdance',
        'idle-loop-sitfloor idle-loop-shy idle-loop-sad idle-loop-happy idle-loop-annoyed idle-loop-aerobics idle-lookup idle-hero',
        'idle-floorsleeping2 idle-floorsleeping idle-enthusiastic idle-dance-swinging idle-dance-headbobbing idle-angry emote-yes emote-wings',
        'emote-wave emote-tired emote-think emote-theatrical emote-tapdance emote-superrun emote-superpunch emote-sumo',
        'emote-suckthumb emote-splitsdrop emote-snowball emote-snowangel emote-secrethandshake emote-sad emote-ropepull emote-roll',
        'emote-rofl emote-robot emote-rainbow emote-proposing emote-peekaboo emote-peace emote-panic emote-no',
        'emote-ninjarun emote-nightfever emote-monster_fail emote-model emote-lust emote-levelup emote-laughing2 emote-laughing',
        'emote-kiss emote-kicking emote-jumpb emote-judochop emote-jetpack emote-hugyourself emote-hot emote-hero',
        'emote-hello emote-headball emote-harlemshake emote-happy emote-handstand emote-greedy emote-graceful emote-gordonshuffle',
        'emote-ghost-idle emote-gangnam emote-frollicking emote-fainting emote-fail2 emote-fail1 emote-exasperatedb emote-exasperated',
        'emote-elbowbump emote-disco emote-disappear emote-deathdrop emote-death2 emote-death emote-dab emote-curtsy',
        'emote-confused emote-cold emote-charging emote-bunnyhop emote-bow emote-boo emote-baseball emote-apart',
        'emoji-thumbsup emoji-there emoji-sneeze emoji-smirking emoji-sick emoji-scared emoji-punch emoji-pray',
        'emoji-poop emoji-naughty emoji-mind-blown emoji-lying emoji-halo emoji-hadoken emoji-give-up emoji-gagging',
        'emoji-flex emoji-dizzy emoji-cursing emoji-crying emoji-clapping emoji-celebrate emoji-arrogance emoji-angry',
        'dance-voguehands dance-tiktok8 dance-tiktok2 dance-spiritual dance-smoothwalk dance-singleladies dance-shoppingcart dance-russian',
        'dance-robotic dance-pennywise dance-orangejustice dance-metal dance-martial-artist dance-macarena dance-handsup dance-floss',
        'dance-duckwalk dance-breakdance dance-blackpink dance-aerobics emote-hyped dance-jinglebell idle-nervous idle-toilet',
        'emote-attention emote-astronaut dance-zombie emoji-ghost emote-hearteyes emote-swordfight emote-timejump emote-snake',
        'emote-heartfingers emote-heartshape emote-hug emoji-eyeroll emote-embarrassed emote-float emote-telekinesis dance-sexy',
        'emote-puppet idle-fighter dance-pinguin dance-creepypuppet emote-sleigh emote-maniac emote-energyball idle_singing',
        'emote-frog emote-superpose emote-cute dance-tiktok9 dance-weird dance-tiktok10 emote-pose7 emote-pose8',
        'idle-dance-casual emote-pose1 emote-pose3 emote-pose5 emote-cutey emote-punkguitar emote-zombierun emote-fashionista',
        'emote-gravity dance-icecream dance-wrong idle-uwu idle-dance-tiktok4 emote-shy2 dance-anime dance-kawai',
        'idle-wild emote-iceskating emote-pose6 emote-celebrationstep emote-creepycute emote-frustrated emote-pose10 sit-open',
        'emote-stargazer emote-slap emote-boxer emote-headblowup idle-dance-tiktok7 emote-shrink emote-pose9 emote-teleporting',
        'dance-touch idle-guitar emote-gift dance-employee emote-offdutyangels-comehere emote-offdutyangels-backoff emote-sugarbite-pose1 emote-sugarbite-pose2',
        'emote-sugarbite-pose3 emote-rainstruck-success emote-rainstruck-fail emote-pose-goth1 emote-pose-goth2 emote-pose-goth3 emote-idle-daydreaming dance-ballet',
        'emote-bloomify-pose2 emote-bloomify-pose1 emote-bloomify-pose3 emote-pose-stand1 emote-punkandlaces-pose1 dance-cheerleader emote-coolguy idle-crouched',
        'emote-cutesalute dance-tiktok15 dance-tiktok16 dance-anime3 emote-threadexchange-posing dance-tiktok13 emote-armcannon emote-cartwheel',
        'emote-dinner emote-dramatic emote-electrified emote-fading emote-fireworks emote-flirt emote-gooey emote-hopscotch',
        'emote-juggling emote-kissing-passionate emote-opera emote-outfit2 emote-pose11 emote-pose13 emote-sheephop emote-shocked',
        'emote-surf emote-twitched emote-fail3 idle-floating emote-looping fishing-cast fishing-idle dance-fruity',
        'dance-hiphop dance-hipshake idle-headless idle-phone idle_tough emote-jewelrise-vibing fishing-pull-small emote-launch',
        'mining-mine mining-fail mining-success emote-howl emote-pose-sit emote-pose2 emote-pose4 profile-breakscreen',
        'dance-true-heart emote-punkandlaces-pose2 emote-receive-disappointed emote-pose-stand2 emoji-shush dance-shuffle emote-threadexchange-floating sit-chair',
        'sit-idle-springSun emote-outfit3 emote-kissing emote-punkandlaces-pose3 dance-tiktok1 dance-tiktok14 dance-tiktok3 dance-tiktok5',
        'dance-tiktok6 emote-trampoline emote-yoga-treePose dance-twerk emote-thought dance-wait emote-yoga-warrior2 emote-yoga-warrior3',
        'dance-wild dance-tiktok11 idle-space sit-relaxed emote-salute run-vertical walk-vertical fishing-pull',
        'emote-spiderman emote-threadexchange-star sit-idle-phone-text idle-phone-camera emote-phone idle-phone-talking idle-laying-phone-texting idle-cold',
        'emote-swing-celebrate emote-thief dance-tiktok7 emote-wavey dance-kid emote-receive-happy emote-pose12 dance-freshprince',
        'dance-mine dance-popularvibe dance-swagbounce dance-woah dance-tiktok12 emote-celebrate emote-guitar emote-handwalk',
        'emote-kawaiigogo emote-kissing-bound emote-knocking-screen emote-oops emote-collab-celebrate-right emote-repose emote-rifle emote-rifle-throw',
        'emote-runhop emote-shy emote-stargaze emote-swing-celebrate-idle emote-swing-net emote-swing-net-2 emote-swing-net-3 emote-swing-sneak-Idle',
        'hcc-jetpack idle-howl idle-laying-phone-talking idle-loop-tired dance-running-man sit-cute sit-ground-crossed sit-ground-relaxed',
        'sit-idle-sleep dance-tiktok4 emote-holding-hot-cocoa emote-mittens emote-outfit emote-yogaSurprise sit-idle-laidBack dance-griddy',
        'emote-sixseven emote-sixseve-noimg emote-scuba-dance',
      ].join(" ").split(/\s+/);
      ids.forEach(function (id) { if (id) set[id] = true; });
      return set;
    })();

    // يتبع سلسلة الاستبدال (orig -> free1 -> free2 ...) مع حماية من الدوران اللانهائي
    function resolveLoopEmote(origId) {
      const orig = String(origId || '');
      let id = orig;
      const seen = Object.create(null);
      for (let i = 0; i < 8; i++) {
        if (!id || seen[id]) break;
        seen[id] = true;
        const next = runtimeSwap.get(id);
        if (!next || String(next) === id) break;
        id = String(next);
      }
      if (id && REAL_EMOTE_IDS && !REAL_EMOTE_IDS[id]) {
        let repl = '';
        try { repl = String(FREE_API.pickFreeReplacement(orig || id, id) || ''); } catch (e) {}
        if (!repl || repl === id || !REAL_EMOTE_IDS[repl]) repl = 'emote-yes';
        runtimeSwap.set(id, repl);
        log('⚠️ رقصة غير معروفة في Highrise (' + id + ') — استُبدلت تلقائياً برقصة حقيقية: ' + repl);
        id = repl;
      }
      return id;
    }

    function shouldStopDisabledDance(cur) {
      if (!cur || cur.custom || !cur.danceId) return false;
      const def = dances.find(function (d) { return (d.id || '') === cur.danceId; });
      return !!(def && def.enabled === false);
    }

    function armDanceTimer(rec, delay) {
      if (!rec) return;
      const cur = danceLoops.get(rec.userId);
      if (!cur || cur.gen !== rec.gen) return;
      if (cur.timer) { clearTimeout(cur.timer); cur.timer = null; }
      const snapshot = { userId: rec.userId, gen: rec.gen };
      const ms = Math.max(40, Math.round(delay || 0));
      cur.timerDueAt = Date.now() + ms;
      cur.timer = setTimeout(function () { sendDanceAttempt(snapshot, 'timer'); }, ms);
    }

    function hasCustomDanceRepeat() {
      const custom = Number(settings.danceRepeatMs);
      return Number.isFinite(custom) && custom >= 1000 ? Math.round(custom) : 0;
    }

    // إرسال طلب الرقصة الآن، وجدولة الطلب التالي فوراً من لحظة الإرسال (قبل نهاية الحركة بهامش الاستباق).
    // EmoteResponse لم يعد يحدد موعد الجولة التالية؛ له مؤقّت أمان منفصل فقط (ackTimer).
    function sendDanceAttempt(cur, reason) {
      if (!cur) return;
      const key = String(cur.userId);
      const live = danceLoops.get(key);
      if (!live || live.gen !== cur.gen) return;
      if (stopped) {
        if (live.timer) { clearTimeout(live.timer); live.timer = null; }
        if (live.ackTimer) { clearTimeout(live.ackTimer); live.ackTimer = null; }
        danceLoops.delete(key);
        return;
      }
      if (!ws || ws.readyState !== 1) { armDanceTimer(live, 600); return; }
      try {
        if (shouldStopDisabledDance(live)) { stopDanceLoop(key); return; }
        // قياس تأخر المؤقّت الفعلي عن موعده (ضغط السيرفر/GC) لتعويضه في الاستباق القادم
        if (reason === 'timer' && live.timerDueAt) {
          const lag = Math.max(0, Math.min(1500, Date.now() - live.timerDueAt));
          live.lagEmaMs = Math.round(((live.lagEmaMs || 0) * 0.6) + (lag * 0.4));
          live.lagPeakMs = Math.max((live.lagPeakMs || 0) * 0.92, Math.min(600, lag));
        }
        if (live.ackTimer) { clearTimeout(live.ackTimer); live.ackTimer = null; }
        const mapped = resolveLoopEmote(live.origEmoteId);
        live.emoteId = mapped;
        live.period = emoteDurationMs(mapped);
        live.ticks = (live.ticks || 0) + 1;
        live.lastSentAt = Date.now();
        const rid = playEmote(mapped, key);
        if (!rid) { armDanceTimer(live, 600); return; }
        live.pendingRids = new Set([String(rid)]);
        live.waitingAck = true;
        const custom = hasCustomDanceRepeat();
        let delay;
        if (custom) {
          delay = Math.max(50, custom);
        } else {
          const extraLag = Math.max(live.lagEmaMs || 0, Math.min(300, live.lagPeakMs || 0));
          const lead = danceLeadMs(mapped, extraLag);
          delay = Math.max(DANCE_MIN_INTERVAL_MS, live.period - lead);
        }
        armDanceTimer(live, delay);
        // مؤقّت أمان للـ ACK فقط: إن لم يصل أي رد إطلاقاً (طلب مفقود) نعيد المحاولة
        const snapshot = { userId: live.userId, gen: live.gen };
        live.ackTimer = setTimeout(function () {
          const curLoop = danceLoops.get(key);
          if (!curLoop || curLoop.gen !== live.gen || !curLoop.waitingAck) return;
          sendDanceAttempt(snapshot, 'ack-timeout');
        }, Math.max(1500, DANCE_ACK_TIMEOUT_MS));
      } catch (e) {
        log('⚠️ خطأ أثناء تكرار الرقصة — إعادة المحاولة تلقائياً:', e && e.message ? e.message : e);
        armDanceTimer(live, 600);
      }
    }

    // EmoteResponse = السيرفر استلم الطلب. نكتفي بإلغاء مؤقّت الأمان وتحديث التشخيص،
    // ولا نعيد جدولة الجولة التالية هنا (المؤقّت مجدول مسبقاً من لحظة الإرسال).
    function handleEmoteAck(data) {
      const rid = data && data.rid ? String(data.rid) : '';
      if (!rid) return;
      const entry = sentEmotesByRid.get(rid);
      if (!entry || entry.reset) return;
      sentEmotesByRid.delete(rid);
      const key = String(entry.userId);
      const cur = danceLoops.get(key);
      if (!cur || !cur.pendingRids || !cur.pendingRids.has(rid)) return;
      const now = Date.now();
      const sentAt = entry.at || now;
      const rtt = Math.max(0, now - sentAt);
      cur.lastAckRttMs = rtt;
      cur.lastStartAt = sentAt + (rtt / 2);
      cur.waitingAck = false;
      if (cur.ackTimer) { clearTimeout(cur.ackTimer); cur.ackTimer = null; }
      cur.pendingRids.clear();
      if (Date.now() - lastLoopStatusAt > 1500) {
        lastLoopStatusAt = Date.now();
        try { notifyStatus(); } catch (e) {}
      }
    }

    function startDanceLoop(emoteId, userId, opts) {
      if (!emoteId || !userId) return;
      const key = String(userId);
      const o = (typeof opts === 'string') ? { danceId: opts } : (opts || {});
      const seed = o.seed || o.danceId || String(emoteId);
      const origId = String(emoteId);
      // لو رفض السيرفر هذا الإيموت سابقاً (not free / owned) نستخدم البديل المجاني المسجّل دون تغيير الإعدادات
      const send0 = resolveLoopEmote(origId);
      stopDanceLoop(key);
      const gen = (loopGeneration++);
      const rec = {
        userId: key, timer: null, ackTimer: null, timerDueAt: 0, lagEmaMs: 0, lagPeakMs: 0,
        emoteId: send0, origEmoteId: origId, seed: seed,
        danceId: o.danceId || '', custom: !!o.custom, gen: gen, period: emoteDurationMs(send0),
        ticks: 0, startedAt: Date.now(), lastSentAt: Date.now()
      };
      danceLoops.set(key, rec);
      sendDanceAttempt(rec);
      lastLoopStatusAt = Date.now();
      try { notifyStatus(); } catch (e) {}
    }

    // إيقاف فوري: نلغي المؤقت والعمليات المؤجلة، ونُرسل EmoteRequest(emote_id='idle') للاعب
    // فيتوقف أي ظهور للحركة الجارية في الحال بلا انتظار انتهاء مدتها ولا أي Teleport.
    // opts.reset === false يُستخدم عند المغادرة/الانتقال حيث يكفي إلغاء المؤقت (الانتقال نفسه يوقف الحركة).
    function stopDanceForUser(userId, opts) {
      const key = String(userId);
      const o = opts || {};
      const hadLoop = danceLoops.has(key);
      stopDanceLoop(key);
      const q = pendingActionTimers.get(key) || pendingActionTimers.get(userId);
      if (q) { q.forEach(function (t) { clearTimeout(t); }); pendingActionTimers.delete(key); pendingActionTimers.delete(userId); }
      lastStopAt.set(key, Date.now());
      if (o.reset !== false) {
        try { resetEmoteNow(key); } catch (e) {}
      }
      if (hadLoop || o.reset !== false) {
        lastLoopStatusAt = Date.now();
        try { notifyStatus(); } catch (e) {}
      }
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
    function directTeleport(userId, dest, opts) {
      if (!userId || !dest) return null;
      const cur = positions.get(userId) || null;
      const o = opts || {};
      const facing = dest.facing ? cleanFacing(dest.facing) : cleanFacing(cur && cur.facing);
      const d = { x: validCoord(dest.x), y: validCoord(dest.y), z: validCoord(dest.z), facing: facing };
      stopDanceForUser(userId, { reset: false }); // الانتقال نفسه يلغي الحركة الجارية — لا حاجة لإيموت idle هنا
      teleport(userId, d);
      positions.set(userId, d);
      maybeSetBotSticky(userId, d); // مكان البوت نفسه يُحفظ دائماً
      // أمر انتقال للاعب آخر: أي شخص منقول لأي مكان يتجه تلقائياً إلى نفس اتجاه اللاعب الذي أمر بالانتقال
      if (o.sourceFacing && o.sourceId && String(o.sourceId) !== String(userId)) {
        pickFacingForUser(userId, o.sourceFacing, o.sourceId);
      }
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
            const rp = { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) };
            const anchor = restrictionAnchor(u.id);
            if (anchor) {
              const far = Math.abs(rp.x - anchor.pos.x) > 0.6 || Math.abs(rp.z - anchor.pos.z) > 0.6 || Math.abs(rp.y - anchor.pos.y) > 0.6;
              if (far) enforceRestriction(u.id);
              positions.set(u.id, { x: anchor.pos.x, y: anchor.pos.y, z: anchor.pos.z, facing: anchor.pos.facing });
            } else {
              positions.set(u.id, rp);
            }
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

    // ===== فرض قيود التثبيت/السجن على أي محاولة حركة =====
    function restrictionAnchor(uid) {
      const j = jailedUsers.get(uid);
      if (j) return { type: 'jail', pos: j };
      const f = frozenUsers.get(uid);
      if (f) return { type: 'freeze', pos: f };
      return null;
    }
    function enforceRestriction(uid) {
      const a = restrictionAnchor(uid);
      if (!a) return false;
      const now = Date.now();
      const last = lastFreezePullAt.get(uid) || 0;
      if (now - last < 350) return true; // منع إغراق السيرفر بطلبات متكررة
      lastFreezePullAt.set(uid, now);
      stopDanceLoop(uid);
      const p = { x: validCoord(a.pos.x), y: validCoord(a.pos.y), z: validCoord(a.pos.z), facing: cleanFacing(a.pos.facing) };
      positions.set(uid, p);
      teleport(uid, p);
      return true;
    }
    function rememberPosition(data) {
      if (!data || !data.user || !data.user.id) return;
      if (data.user.username) userNames.set(data.user.id, data.user.username);
      if (!data.position) return;
      const p = data.position;
      if (typeof p.x !== 'number' || typeof p.y !== 'number' || typeof p.z !== 'number') return;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) return;
      const uid = data.user.id;
      const anchor = restrictionAnchor(uid);
      if (anchor) {
        const far = Math.abs(p.x - anchor.pos.x) > 0.6 || Math.abs(p.z - anchor.pos.z) > 0.6 || Math.abs(p.y - anchor.pos.y) > 0.6;
        if (far) enforceRestriction(uid);
        positions.set(uid, { x: validCoord(anchor.pos.x), y: validCoord(anchor.pos.y), z: validCoord(anchor.pos.z), facing: cleanFacing(anchor.pos.facing) });
        return;
      }
      positions.set(uid, { x: validCoord(p.x), y: validCoord(p.y), z: validCoord(p.z), facing: cleanFacing(p.facing) });
      // تتبّع آخر مكان حقيقي للبوت أولاً بأول (بعد انتهاء نافذة الاستعادة) حتى يرجع له عند
      // الإيقاف/التشغيل أو أي إعادة اتصال، وليس فقط عند نقله بأمر انتقال.
      if (String(uid) === String(botUserId) && Date.now() >= botStickyRestoreUntil) {
        try { maybeSetBotSticky(uid, positions.get(uid)); } catch (e) {}
      }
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

    // ===== الاتجاه: أي شخص يُنقل بأمر انتقال يتجه إلى نفس اتجاه اللاعب الذي أمر بالانتقال =====
    function desiredFacingFrom(sourceFacing) {
      const f = cleanFacing(sourceFacing);
      if (f === 'FrontRight') return 'BackLeft';
      if (f === 'FrontLeft') return 'BackRight';
      if (f === 'BackRight') return 'FrontLeft';
      if (f === 'BackLeft') return 'FrontRight';
      return 'FrontRight';
    }
    // يرسل TeleportRequest لضبط الاتجاه فقط (نفس الإحداثيات) — لا يغيّر المكان
    function pickFacingForUser(userId, sourceFacing, sourceId) {
      const uid = String(userId || '');
      if (!uid) return;
      // لا نحرّك اللاعبين المثبتين أو المسجونين
      if (frozenUsers.has(uid) || jailedUsers.has(uid)) return;
      const desired = desiredFacingFrom(sourceFacing);
      const attempt = function (dir, force) {
        if (frozenUsers.has(uid) || jailedUsers.has(uid)) return;
        const cur = positions.get(uid);
        if (!cur) return;
        if (!force && cur.facing === dir) return;
        const dest = { x: validCoord(cur.x), y: validCoord(cur.y), z: validCoord(cur.z), facing: dir };
        positions.set(uid, dest);
        teleport(uid, dest);
      };
      if (sourceId != null) {
        setTimeout(function () { attempt(desired, false); }, 0);
        setTimeout(function () { attempt(desired, true); }, 380);
      } else {
        // نحاول الاتجاه المعاكس المتوقع ثم الخلفي ثم المعاكس مرة أخرى (يستقر على أول اتجاه يقبله السيرفر)
        setTimeout(function () { attempt('BackLeft', false); }, 40);
        setTimeout(function () { attempt('FrontRight', true); }, 420);
        setTimeout(function () { attempt('BackLeft', true); }, 900);
      }
    }

    // ===== التثبيت / السجن (يمنعان اللاعب من الحركة تماماً) =====
    function realTargetUser(user) {
      // أوامر من اللوحة: الهدف الحقيقي هو البوت نفسه (المعرّف owner_panel/اللوحة ليس لاعباً حقيقياً)
      if (!user) return null;
      if (user._panel || user.id === 'owner_panel') return botUserId ? { id: botUserId, username: userNames.get(botUserId) || botCfg.name || 'Bot' } : null;
      return { id: user.id, username: user.username || userNames.get(user.id) || '' };
    }
    function stopLoopOnly(userId) {
      const key = String(userId);
      stopDanceLoop(key);
      const q = pendingActionTimers.get(key);
      if (q) { q.forEach(function (t) { clearTimeout(t); }); pendingActionTimers.delete(key); }
    }
    function freezeUserRid(targetId, targetName, byUser, anchorPos) {
      const uid = String(targetId);
      const cur = anchorPos || positions.get(uid) || null;
      const pos = cur ? { x: validCoord(cur.x), y: validCoord(cur.y), z: validCoord(cur.z), facing: cleanFacing(cur.facing) } : { x: 0, y: 0, z: 0, facing: 'FrontRight' };
      frozenUsers.set(uid, { x: pos.x, y: pos.y, z: pos.z, facing: pos.facing, by: byUser && byUser.id || '', byName: byUser && byUser.username || '', at: Date.now() });
      jailedUsers.delete(uid);
      stopLoopOnly(uid);
      try { resetEmoteNow(uid); } catch (e) {}
      // نثبّت اللاعب في مكانه بنقل فوري + تثبيت إضافي لو غيّر السيرفر وضعيته
      teleport(uid, { x: pos.x, y: pos.y, z: pos.z, facing: pos.facing });
      positions.set(uid, pos);
      setTimeout(function () {
        const fz = frozenUsers.get(uid);
        if (!fz) return;
        teleport(uid, { x: fz.x, y: fz.y, z: fz.z, facing: fz.facing });
      }, 140);
      return pos;
    }
    function unfreezeUser(targetId) {
      const uid = String(targetId);
      const wasFrozen = frozenUsers.get(uid) || null;
      const wasJailed = jailedUsers.get(uid) || null;
      frozenUsers.delete(uid);
      jailedUsers.delete(uid);
      return { uid: uid, wasFrozen: wasFrozen, wasJailed: wasJailed, wasAny: !!(wasFrozen || wasJailed) };
    }
    function jailUserRid(targetId, targetName, byUser) {
      const uid = String(targetId);
      const cur = positions.get(uid) || null;
      const back = cur ? { x: validCoord(cur.x), y: validCoord(cur.y), z: validCoord(cur.z), facing: cleanFacing(cur.facing) } : { x: 0, y: 0, z: 0, facing: 'FrontRight' };
      const spot = jailSpotCfg();
      jailedUsers.set(uid, { x: spot.x, y: spot.y, z: spot.z, facing: spot.facing, back: back, by: byUser && byUser.id || '', byName: byUser && byUser.username || '', at: Date.now() });
      frozenUsers.delete(uid);
      if (cur) savedSpots.set(uid, { x: back.x, y: back.y, z: back.z, facing: back.facing, by: byUser && byUser.id || '', byName: byUser && byUser.username || '', targetName: targetName || '', at: Date.now() });
      stopLoopOnly(uid);
      try { resetEmoteNow(uid); } catch (e) {}
      teleport(uid, spot);
      positions.set(uid, { x: spot.x, y: spot.y, z: spot.z, facing: spot.facing });
      setTimeout(function () {
        const j = jailedUsers.get(uid);
        if (j) teleport(uid, { x: j.x, y: j.y, z: j.z, facing: j.facing });
      }, 140);
      return spot;
    }
    function saveStickySpotsNow() {
      try {
        const out = {};
        stickySpots.forEach(function (sp, uid) { out[uid] = { x: sp.x, y: sp.y, z: sp.z, facing: sp.facing, by: sp.by || '', byName: sp.byName || '', at: sp.at || Date.now() }; });
        settings.stickySpots = out;
        persistConfig();
      } catch (e) {}
    }
    function flushStickySpots() {
      if (stickySaveTimer) {
        clearTimeout(stickySaveTimer);
        stickySaveTimer = null;
        saveStickySpotsNow();
      }
    }
    function persistStickySpotsSoon() {
      if (stickySaveTimer) return;
      stickySaveTimer = setTimeout(function () {
        stickySaveTimer = null;
        saveStickySpotsNow();
      }, 600);
    }
    // مكان عودة البوت فقط (بوت الحساب نفسه): عند إعادة اتصاله/دخوله يرجع لآخر مكان نُقل إليه
    // لا يُطبَّق على أي لاعب ولا حتى المالك
    function botKeyOf(userId) {
      if (!botUserId || userId == null) return null;
      return String(userId) === String(botUserId) ? String(botUserId) : null;
    }
    function maybeSetBotSticky(userId, pos, byUser) {
      const key = botKeyOf(userId);
      if (!key || !pos) return;
      if (Date.now() < botStickyRestoreUntil) return; // لا نكتب فوق المكان المحفوظ أثناء استعادته
      stickySpots.clear(); // مكان واحد فقط للبوت
      stickySpots.set(key, { x: validCoord(pos.x), y: validCoord(pos.y), z: validCoord(pos.z), facing: cleanFacing(pos.facing), by: byUser && byUser.id || '', byName: byUser && byUser.username || '', at: Date.now() });
      persistStickySpotsSoon();
    }
    function pruneStickyToBot() {
      if (!botUserId) return;
      let changed = false;
      stickySpots.forEach(function (_sp, uid) { if (String(uid) !== String(botUserId)) { stickySpots.delete(uid); changed = true; } });
      if (changed) persistStickySpotsSoon();
    }
    function applyBotStickyOnce(label) {
      if (!botUserId || !ws || ws.readyState !== 1) return false;
      const sp = stickySpots.get(String(botUserId));
      if (!sp) return false;
      const dest = { x: validCoord(sp.x), y: validCoord(sp.y), z: validCoord(sp.z), facing: cleanFacing(sp.facing) };
      stopDanceLoop(String(botUserId));
      teleport(String(botUserId), dest);
      positions.set(String(botUserId), dest);
      if (label) log('📍 إعادة البوت إلى مكانه المحفوظ (' + dest.x + ',' + dest.y + ',' + dest.z + ')');
      return true;
    }
    function scheduleBotStickyRestore() {
      [500, 1500, 3200].forEach(function (ms, i) {
        setTimeout(function () { applyBotStickyOnce(i === 0); }, ms);
      });
    }
    function clearStickySpot(userId) {
      if (!userId) return;
      if (stickySpots.delete(String(userId))) persistStickySpotsSoon();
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
        reply('أنت هنا أصلاً 😄 اكتب اسم شخص آخر لأجلبه إليك.', caller, false, 'fetch');
        return;
      }
      if (restrictionAnchor(target.id)) {
        reply('🧊 ' + target.username + ' مثبّت/مسجون حالياً ولا يمكن نقله — افكّه أولاً بالأمر «فك ' + target.username + '».', caller, false, 'fetch');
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
      // «جلب» = إحضار اللاعب إلى نفس إحداثياتك بالضبط (نفس x/y/z) + اتجاه يتجه نحو/بنفس اتجاهك
      const dest = { x: callerPos.x, y: callerPos.y, z: callerPos.z, facing: cleanFacing(callerPos.facing) };
      // أي شخص يُنقل بأمر انتقال يتجه تلقائياً إلى اتجاه من أمر بالانتقال
      pickFacingForUser(target.id, callerPos.facing, caller.id);
      teleport(target.id, dest);
      positions.set(target.id, dest);
      maybeSetBotSticky(target.id, dest, caller); // إن كان المجلوب هو البوت نفسه نحفظ مكانه الجديد
      log('📥 جلب ' + (target.username || target.id) + ' إلى نفس مكان ' + caller.username + ' بالضبط (' + dest.x + ',' + dest.y + ',' + dest.z + ')');
      sendChat(withColor('📥 جلبت ' + target.username + ' عندك بالضبط ✅', 'fetch'), caller.id);
      sendChat(withColor('📥 ' + caller.username + ' أحضرك إلى مكانه بالضبط — اكتب «ارجاع» للعودة إلى مكانك السابق', 'fetch'), target.id);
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
      if (restrictionAnchor(targetId)) {
        reply('🧊 اللاعب ' + (targetName || '') + ' مثبّت/مسجون حالياً ولا يمكن إرجاعه — افكّه أولاً بالأمر «فك ' + (targetName || 'الاسم') + '».', caller, false, 'return');
        return;
      }
      const dest = { x: entry.x, y: entry.y, z: entry.z, facing: cleanFacing(entry.facing) };
      stopDanceLoop(targetId);
      teleport(targetId, dest);
      positions.set(targetId, dest);
      savedSpots.delete(targetId);
      log('↩️ إرجاع ' + targetName + ' إلى موقعه السابق (' + dest.x + ',' + dest.y + ',' + dest.z + ')');
      sendChat(withColor('↩️ رجّعت ' + (targetName || 'اللاعب') + ' إلى مكانه السابق ✅', 'return'), caller.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'return', name: targetName, ok: true });
    }

    async function executeHit(caller, arg, rawText, ac, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      if (!argClean) {
        reply('اكتب اسم الشخص الذي تريد ضربه مثل: ضرب AmjedKd 👊', caller, false, 'hit');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'hit', name: '', ok: false });
        return;
      }
      const target = picked.target;
      if (!target) {
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم لأضربه. تأكد من الاسم.', caller, false, 'hit');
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
      sendChat(withColor('💥 ' + caller.username + ' ضرب ' + target.username + ' 👊', 'hit'), caller.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'hit', name: target.username, ok: true });
    }

    // «خذ <شخص> إلى <شخص آخر>» — ينقل الشخص الأول إلى نفس مكان الشخص الثاني بالضبط
    async function executeTake(caller, arg, rawText, ac, cmdObj) {
      const raw = String(arg || '').replace(/[\u200B-\u200F\u202A-\u202E]/g, '').trim();
      const argClean = raw.replace(/^[@#]/, '');
      if (!argClean) {
        reply('اكتب: خذ <اسم الشخص> إلى <اسم الشخص الآخر> — مثال: خذ AmjedKd إلى bos3adi', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'take', name: '', ok: false });
        return;
      }
      const preps = ['الى', 'إلى', 'الي', 'على', 'عند', 'لدي', 'ل', 'to', 'at', 'with'];
      // نقسّم الجملة إلى كلمات مع الحفاظ على الرموز (مثل AmjedKd) كما هي
      const rawTokens = argClean.split(/\s+/).filter(Boolean);
      let sepIdx = -1;
      for (let i = 1; i < rawTokens.length; i++) {
        if (preps.indexOf(normalize(rawTokens[i])) !== -1) { sepIdx = i; break; }
      }
      let fromPart, toPart;
      if (sepIdx !== -1) {
        fromPart = rawTokens.slice(0, sepIdx).join(' ').trim();
        toPart = rawTokens.slice(sepIdx + 1).join(' ').trim();
      } else {
        fromPart = rawTokens[0] || '';
        toPart = rawTokens.slice(1).join(' ').trim();
      }
      if (!fromPart || !toPart) {
        reply('اكتب: خذ <اسم الشخص> إلى <اسم الشخص الآخر> — مثال: خذ AmjedKd إلى bos3adi', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'take', name: '', ok: false });
        return;
      }
      const resolveByFullName = async function (q) {
        const cleanQ = cleanUsernameQuery(q);
        if (!cleanQ) return null;
        // 1) التطابق المعتاد (تام أو بادئة وحيدة)
        const direct = await resolveRoomUser(cleanQ, true);
        if (direct) return direct;
        // 2) تطابق مرن يتجاهل _ و - و . والمسافات (bos3adi = Bos_3adi) من قائمة الروم الطازجة
        let users = [];
        try { users = await getRoomUsers(); } catch (e) { users = []; }
        const qn = normalize(cleanQ).replace(/\s+/g, '');
        if (!qn) return null;
        let best = null, bestScore = -1;
        (users || []).forEach(function (u) {
          if (!u || !u.id || !u.username) return;
          const un = normalize(u.username).replace(/\s+/g, '');
          if (!un) return;
          let score = -1;
          if (un === qn) score = 1000;
          else if (un.indexOf(qn) === 0) score = 600 + Math.min(qn.length, 99);
          else if (qn.length >= 3 && qn.indexOf(un) === 0) score = 400 + Math.min(un.length, 99);
          if (score > bestScore) { bestScore = score; best = u; }
        });
        return best;
      };
      const fromUser = await resolveByFullName(fromPart);
      const toUser = await resolveByFullName(toPart);
      if (!fromUser) {
        reply('❌ لم أجد الشخص «' + fromPart.slice(0, 40) + '» في الروم حالياً. تأكد من اسمه تماماً.', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'take', name: fromPart, ok: false });
        return;
      }
      if (!toUser) {
        reply('❌ لم أجد الشخص «' + toPart.slice(0, 40) + '» في الروم حالياً. تأكد من اسمه تماماً.', caller, false);
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'take', name: toPart, ok: false });
        return;
      }
      if (fromUser.id === toUser.id) {
        reply('😄 الشخصان نفسهما — اختر شخصين مختلفين.', caller, false, 'take');
        return;
      }
      if (restrictionAnchor(fromUser.id)) {
        reply('🧊 ' + fromUser.username + ' مثبّت/مسجون حالياً ولا يمكن نقله — افكّه أولاً بالأمر «فك ' + fromUser.username + '».', caller, false, 'take');
        return;
      }
      // نجلب موقع الشخص الثاني (الوجهة) طازجاً ثم ننقل الأول إليه بالضبط
      await refreshPositions(true);
      const destPos = await ensurePosition(toUser.id) || positions.get(toUser.id) || toUser.position || null;
      if (!destPos) {
        reply('⚠️ لم ألتقط موقع «' + toUser.username + '» بعد — تحرّك خطوة بسيطة ثم أعد كتابة الأمر.', caller, false);
        return;
      }
      const fromPos = positions.get(fromUser.id) || fromUser.position || null;
      if (fromPos) {
        savedSpots.set(fromUser.id, { x: fromPos.x, y: fromPos.y, z: fromPos.z, facing: fromPos.facing, by: caller.id, byName: caller.username, targetName: fromUser.username, at: Date.now() });
        if (savedSpots.size > 80) { const oldestKey = savedSpots.keys().next().value; savedSpots.delete(oldestKey); }
      }
      lastFetchByCaller.set(caller.id, fromUser.id);
      stopDanceLoop(fromUser.id);
      const dest = { x: validCoord(destPos.x), y: validCoord(destPos.y), z: validCoord(destPos.z), facing: cleanFacing(destPos.facing) };
      // ينقل بأمر انتقال → يتجه إلى نفس اتجاه اللاعب الذي أمر بالانتقال (caller)
      const callerPosForFacing = await ensurePosition(caller.id);
      pickFacingForUser(fromUser.id, (callerPosForFacing && callerPosForFacing.facing) || destPos.facing, caller.id);
      teleport(fromUser.id, dest);
      positions.set(fromUser.id, dest);
      log('🚚 خذ: ' + caller.username + ' نقل ' + fromUser.username + ' إلى ' + toUser.username + ' (' + dest.x + ',' + dest.y + ',' + dest.z + ')');
      sendChat(withColor('🚚 تم نقل ' + fromUser.username + ' إلى ' + toUser.username + ' ✅', 'take'), caller.id);
      sendChat(withColor('🚚 ' + caller.username + ' نقلك إلى مكان ' + toUser.username + ' — اكتب «ارجاع» للعودة إلى مكانك السابق', 'take'), fromUser.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'take', name: fromUser.username + ' → ' + toUser.username, ok: true });
    }

    // «تثبيت <اسم>» — يجمّد اللاعب في مكانه الحالي تماماً: لا يستطيع الحركة ولا الرقص حتى يُكتب «فك <اسم>»
    async function executeFreeze(caller, arg, rawText, ac, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      if (!argClean) {
        reply('اكتب: تثبيت <اسم الشخص> — مثال: تثبيت AmjedKd', caller, false, 'freeze');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'freeze', name: '', ok: false });
        return;
      }
      const target = picked.target;
      if (!target) {
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم لتثبيته.', caller, false, 'freeze');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'freeze', name: argClean, ok: false });
        return;
      }
      if (botUserId && target.id === botUserId) {
        reply('لا يمكن تثبيت البوت نفسه 🙂', caller, false, 'freeze');
        return;
      }
      const pos = await ensurePosition(target.id) || target.position || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
      freezeUserRid(target.id, target.username, caller, pos);
      log('🧊 تثبيت ' + (target.username || target.id) + ' عند (' + pos.x + ',' + pos.y + ',' + pos.z + ') بواسطة ' + caller.username);
      reply('🧊 تم تثبيت ' + target.username + ' في مكانه — لا يستطيع الحركة حتى يُكتب «فك ' + target.username + '»', caller, false, 'freeze');
      sendChat(withColor('🧊 ' + target.username + ' تم تثبيتك في مكانك بواسطة ' + caller.username + ' — انتظر حتى يتم فكّك', 'freeze'), target.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'freeze', name: target.username, ok: true });
    }

    // «فك <اسم>» — يفك التثبيت (أو السجن) ويعيد اللاعب لقادر على الحركة
    async function executeUnfreeze(caller, arg, rawText, ac, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      let target = picked.target;
      // بدون اسم: يفكّ التثبيت عن المتصل نفسه إن كان مثبّتاً (وللوحة يظهر الإرشاد)
      if (!argClean && !target) {
        const self = caller._panel ? { wasAny: false } : unfreezeUser(caller.id);
        if (self.wasAny) {
          reply('🔓 تم فكّ التثبيت عنك — أصبحت قادراً على الحركة ✅', caller, false, 'unfreeze');
          log('🔓 فك عن ' + (caller.username || caller.id));
          emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'unfreeze', name: caller.username, ok: true });
        } else {
          reply('اكتب: فك <اسم الشخص> — مثال: فك AmjedKd', caller, false, 'unfreeze');
          emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'unfreeze', name: '', ok: false });
        }
        return;
      }
      if (!target && argClean) {
        // اللاعب قد يكون غير موجود في الروم لكنه مثبّت/مسجون باسم معروف — نبحث بالاسم في الخرائط
        const q = normalize(argClean);
        let foundId = null;
        const checkMap = function (map) {
          map.forEach(function (rec, uid) {
            if (foundId) return;
            const uname = userNames.get(uid) || (rec && rec.byName) || '';
            if (uname && normalize(uname) === q) foundId = uid;
          });
        };
        checkMap(frozenUsers); checkMap(jailedUsers);
        if (foundId) target = { id: foundId, username: userNames.get(foundId) || argClean };
      }
      if (!target) {
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم لفكّ تثبيته.', caller, false, 'unfreeze');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'unfreeze', name: argClean, ok: false });
        return;
      }
      const res = unfreezeUser(target.id);
      if (!res.wasAny) {
        reply('ℹ️ اللاعب ' + target.username + ' غير مثبّت ولا مسجون أصلاً.', caller, false, 'unfreeze');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'unfreeze', name: target.username, ok: false });
        return;
      }
      if (res.wasJailed) {
        const back = res.wasJailed.back || null;
        if (back) {
          teleport(target.id, back);
          positions.set(target.id, { x: validCoord(back.x), y: validCoord(back.y), z: validCoord(back.z), facing: cleanFacing(back.facing) });
        }
      }
      // إن كان مكان الرجوع المحفوظ (sticky) هو نفس مكان التثبيت نبقيه، وإلا نحدّثه ليشمل مكانه الآن
      log('🔓 فكّ ' + (res.wasJailed ? 'سجن ' : 'تثبيت ') + (target.username || target.id) + ' بواسطة ' + caller.username);
      reply('🔓 تم فكّ ' + (res.wasJailed ? 'سجن ' : 'تثبيت ') + target.username + ' — أصبح قادراً على الحركة ✅', caller, false, 'unfreeze');
      sendChat(withColor('🔓 تم فكّ ' + (res.wasJailed ? 'سجنك' : 'تثبيتك') + ' بواسطة ' + caller.username + ' — يمكنك الحركة الآن ✅', 'unfreeze'), target.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'unfreeze', name: target.username, ok: true });
    }

    // «سجن <اسم>» — ينقل اللاعب إلى نقطة السجن المعزولة ويمنعه من الحركة حتى «فك <اسم>» (يعود لمكانه عند الفك)
    async function executeJail(caller, arg, rawText, ac, cmdObj) {
      const picked = await resolveTargetFromCmd(caller, cmdObj, arg);
      const argClean = picked.argUsed || cleanUsernameQuery(arg);
      if (!argClean) {
        reply('اكتب: سجن <اسم الشخص> — مثال: سجن AmjedKd', caller, false, 'jail');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'jail', name: '', ok: false });
        return;
      }
      const target = picked.target;
      if (!target) {
        if (/\s/.test(argClean)) return;
        reply('❌ لم أجد اللاعب «' + argClean.slice(0, 40) + '» في الروم لسجنه.', caller, false, 'jail');
        emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'jail', name: argClean, ok: false });
        return;
      }
      if (botUserId && target.id === botUserId) {
        reply('لا يمكن سجن البوت نفسه 🙂', caller, false, 'jail');
        return;
      }
      const cur = positions.get(target.id) || target.position || null;
      if (cur) await refreshPositions(false);
      const pos = positions.get(target.id) || cur || { x: 0, y: 0, z: 0, facing: 'FrontRight' };
      const spot = jailUserRid(target.id, target.username, caller);
      log('⛓️ سجن ' + (target.username || target.id) + ' في (' + spot.x + ',' + spot.y + ',' + spot.z + ') بواسطة ' + caller.username);
      reply('⛓️ تم سجن ' + target.username + ' — لا يستطيع الحركة حتى يُكتب «فك ' + target.username + '»', caller, false, 'jail');
      sendChat(withColor('⛓️ ' + target.username + ' تم سجنك بواسطة ' + caller.username + ' — انتظر حتى يتم فكّ سجنك', 'jail'), target.id);
      emitCommand({ user: caller.username, userId: caller.id, text: rawText, kind: 'jail', name: target.username, ok: true });
    }

    function buildCommands() {
      const list = [];
      dances.forEach(function (d, i) {
        if (!d.emoteId) return;
        list.push({ id: d.id || ('dance_' + i), kind: 'dance', words: wordList(d.words), ref: d, enabled: d.enabled !== false, sensitive: d.sensitive === true, access: d.access || 'public', roles: Array.isArray(d.roles) ? d.roles.slice() : null });
      });
      destinations.forEach(function (d, i) {
        list.push({ id: d.id || ('dest_' + i), kind: 'teleport', words: wordList(d.words), ref: d, enabled: d.enabled !== false, sensitive: d.sensitive === true, access: d.access || 'public', roles: Array.isArray(d.roles) ? d.roles.slice() : null });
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
      if (!canUseAdminCommands(user)) return null;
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
      const ADM_WORDS = '(?:مشرفين|مشرف|ادمن|ادمنيه|admin|administrator|mod)';
      const MGR_WORDS = '(?:اداريين|اداري|الاداريين|الاداري|مديرين|مدير|managers?|management)';

      // cancel
      if (low === normalize('الغاء') || low === 'cancel') {
        if (pendingTeleport.has(user.id)) { pendingTeleport.delete(user.id); return { reply: 'تم الإلغاء ✅', sensitive: true }; }
      }

      // complete pending teleport
      const pending = pendingTeleport.get(user.id);
      if (pending && pending.ts && Date.now() - pending.ts > 60000) { pendingTeleport.delete(user.id); }
      if (pending && !(pending.ts && Date.now() - pending.ts > 60000)) {
        // رد المالك على سؤال «هذا المكان لمن بالضبط؟» — يدعم رتبة واحدة أو أكثر («المشرفين + vip» أو «اداري و vip»)
        const chosenRoles = parseRolesFromText(text);
        if (chosenRoles && chosenRoles.length) {
          const dest = { id: 't' + Date.now().toString(36), name: pending.name, words: pending.name, x: pending.x, y: pending.y, z: pending.z, facing: pending.facing || 'FrontRight', reply: 'تم نقلك إلى ' + pending.name + ' ✅', roles: chosenRoles, access: accessFromRoles(chosenRoles), enabled: true };
          destinations.push(dest);
          pendingTeleport.delete(user.id);
          refreshCommands();
          persistConfig();
          return { reply: '✅ تم حفظ الانتقال "' + pending.name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') لمن: ' + rolesSummaryShort(chosenRoles) + ' — اكتب «' + pending.name + '» أو «اذهب ' + pending.name + '» للانتقال', sensitive: true };
        }
      }

      // ===== حفظ الانتقال مباشرة: «حفظ موقع الانتقال» أو «حفظ <اسم>» أو «حفظ انتقال <اسم>» =====
      // يُحفظ فوراً في نفس إحداثيات اللاعب، وأي كتابة للاسم أو «اذهب <اسم>» أو «الانتقال» تنقل مباشرة بحزمة واحدة
      const saveDestNow = function (rawName, rawAccess, rawRoles) {
        let name = String(rawName || '').trim().replace(/^[@#«"']+|[»"']+$/g, '');
        if (!name) return null;
        if (name.length > 40) name = name.slice(0, 40);
        const pos = positions.get(user.id);
        if (!pos) { refreshPositions(true).catch(function () {}); return { reply: 'ما لقيت موقعك الآن. تحرك خطوة ثم أعد المحاولة.', sensitive: true }; }
        let roles = Array.isArray(rawRoles) ? normalizeRoleList(rawRoles) : null;
        if (!roles || !roles.length) {
          const parsed = rawAccess ? parseRolesFromText(String(rawAccess)) : null;
          roles = (parsed && parsed.length) ? parsed : ['public'];
        }
        const acc = accessFromRoles(roles);
        const nName = normalize(name);
        let dest = destinations.find(function (d) { return normalize(d.name) === nName || wordList(d.words).some(function (w) { return w === nName || canonStr(w) === canonStr(nName); }); });
        if (!dest) {
          dest = { id: 't' + Date.now().toString(36), name: name, words: name, x: 0, y: 0, z: 0, facing: 'FrontRight', reply: 'تم نقلك إلى ' + name + ' ✅', access: acc, roles: roles, enabled: true };
          destinations.push(dest);
        }
        dest.x = validCoord(pos.x); dest.y = validCoord(pos.y); dest.z = validCoord(pos.z); dest.facing = cleanFacing(pos.facing);
        dest.access = acc; dest.roles = roles; dest.enabled = true;
        if (!dest.words) dest.words = name;
        pendingTeleport.delete(user.id);
        refreshCommands();
        persistConfig();
        const how = name === 'الانتقال' ? 'اكتب «الانتقال»' : ('اكتب «' + name + '» أو «اذهب ' + name + '»');
        return { reply: '✅ تم حفظ الانتقال "' + name + '" عند (' + dest.x + ',' + dest.y + ',' + dest.z + ') — ' + how + ' للانتقال المباشر الفوري — لمن: ' + rolesSummaryShort(roles), sensitive: true };
      };
      const ACCESS_SUFFIX = '(?:\\s+(vip|خاص|مميز|عام|public|عادي))?';
      let r = null;
      // (أ) بدون اسم: حفظ موقع الانتقال / احفظ موقع الانتقال هنا / حفظ الانتقال
      if (/^(?:حفظ|احفظ|سجل|سجل|save)\s+(?:موقع\s+|مكان\s+|نقطه\s+|نقط\s+)?الانتقال(?:\s+هنا)?$/i.test(low)) {
        return saveDestNow('الانتقال', 'public');
      }
      // (ب) مع اسم صريح بعد انتقال/نقطة/مكان/موقع: «ضع انتقال ط3 هنا» أو «اضف انتقال ط3 هنا vip» أو «اضف انتقال ط3 هنا المشرفين + vip»
      r = low.match(/^(?:ضع|سجل|حفظ|احفظ|اضف|ضيف|اضافه|add|save|set)\s+(?:انتقال|نقطه|نقط|مكان|موقع|tp|teleport|spot|point)\s+(.+)$/i);
      if (r) {
        const tail = String(r[1] || '').trim();
        const tks = tail.split(/\s+/).filter(Boolean);
        let nm = tks.shift() || '';
        if (nm === 'هنا') nm = 'الانتقال';
        const restToks = tks.filter(function (x) { return x !== 'هنا'; });
        const restText = restToks.join(' ');
        const explicitRoles = parseRolesFromText(restText);
        const nmAsRole = normalizeRoleId(nm);
        if (nmAsRole && !restToks.length) {
          // «اضف انتقال vip» بدون اسم → انتقال عام بالاسم الافتراضي «الانتقال»
          return saveDestNow('الانتقال', '', [nmAsRole]);
        }
        if (nm && nm !== 'هنا') {
          if (explicitRoles && explicitRoles.length) return saveDestNow(nm, '', explicitRoles);
          // لم يحدّد الرتبة: نلتقط الموقع ونسأله «لمن هذا الانتقال؟» ثم نحفظ عند رده
          const pos = positions.get(user.id);
          if (!pos) { refreshPositions(true).catch(function () {}); return { reply: 'ما لقيت موقعك الآن. تحرك خطوة ثم أعد المحاولة.', sensitive: true }; }
          pendingTeleport.set(user.id, { name: nm, x: validCoord(pos.x), y: validCoord(pos.y), z: validCoord(pos.z), facing: cleanFacing(pos.facing), ts: Date.now() });
          return { reply: '📍 التقطت مكان الانتقال "' + nm + '" عند (' + validCoord(pos.x) + ',' + validCoord(pos.y) + ',' + validCoord(pos.z) + ').\nهذا المكان لمن بالضبط؟\n👑 المالك · 🧑‍💼 اداري · 🛡️ المشرفين · ⭐ vip · 👤 اللاعبين (العامين)\nاكتب رتبة واحدة أو أكثر مثل: المشرفين + vip — أو «الكل» — أو «الغاء».', sensitive: true };
        }
      }
      // (ج) صيغة قصيرة: حفظ <اسم> [vip] — نتجنب التقاط «حفظ مميز/مشرف ...» الخاصة بأوامر أخرى
      r = low.match(new RegExp('^(?:حفظ|احفظ|سجل|سجل|save)\\s+(\\S+)' + ACCESS_SUFFIX + '$', 'i'));
      if (r) {
        const nm = r[1];
        if (!/^(?:مميز|مميزين|vip|مشرف|مشرفين|ادمن|ادمنيه|اداري|اداريين|مدير|admin|admins|manager|managers)$/i.test(nm)) {
          return saveDestNow(nm, r[2] || '');
        }
      }

      // ===== رتبة «إداري»: يعيّن المالك من يكون إداري ويحدّد الصلاحيات والأوامر المسموحة له =====
      const PERM_MAP = {
        'رقص': 'dances', 'رقصات': 'dances', 'الرقص': 'dances', 'الرقصات': 'dances', 'dances': 'dances', 'dance': 'dances',
        'انتقال': 'teleports', 'انتقالات': 'teleports', 'الانتقال': 'teleports', 'الانتقالات': 'teleports', 'teleport': 'teleports', 'teleports': 'teleports',
        'جلب': 'fetch', 'الجلب': 'fetch', 'fetch': 'fetch',
        'ارجاع': 'return', 'الارجاع': 'return', 'return': 'return',
        'ضرب': 'hit', 'الضرب': 'hit', 'hit': 'hit', 'slap': 'hit',
        'خذ': 'take', 'اخذ': 'take', 'نقل': 'take', 'النقل': 'take', 'take': 'take',
        'تثبيت': 'freeze', 'التثبيت': 'freeze', 'فك': 'freeze', 'فريز': 'freeze', 'freeze': 'freeze',
        'سجن': 'jail', 'السجن': 'jail', 'حبس': 'jail', 'jail': 'jail',
        'اوامر': 'admin', 'الاوامر': 'admin', 'ادارة': 'admin', 'الادارة': 'admin', 'ادمن': 'admin', 'مشرف': 'admin', 'مشرفين': 'admin', 'vip': 'admin', 'admin': 'admin', 'list': 'danceList', 'قائمة': 'danceList'
      };
      const PERM_LABELS = { dances: '🩰 الرقصات', teleports: '📍 الانتقالات', fetch: '📥 الجلب', 'return': '↩️ الإرجاع', hit: '👊 الضرب', take: '🚚 النقل (خذ)', freeze: '🧊 التثبيت والفك', jail: '⛓️ السجن', admin: '🛠 إدارة الأوامر (VIP/مشرفين/انتقالات)', danceList: '📋 قائمة الرقصات' };
      const parsePerms = function (txt) {
        const t = normalize(txt);
        if (!t) return null;
        const toks = t.split(/\s+/).filter(Boolean);
        if (toks.some(function (x) { return x === 'كل' || x === 'الكل' || x === 'جميع' || x === 'all' || x === 'everything' || x === 'كامل' || x === 'كامله'; })) return { all: true, perms: [] };
        const out = [];
        toks.forEach(function (tk) {
          if (tk === 'و' || tk === 'مع' || tk === 'plus' || tk === 'and') return;
          let id = PERM_MAP[tk];
          if (!id && tk.length > 2 && (tk.charAt(0) === 'و' || tk.charAt(0) === 'ب')) id = PERM_MAP[tk.slice(1)];
          if (id && out.indexOf(id) === -1) out.push(id);
        });
        return out.length ? { all: false, perms: out } : null;
      };
      const permsSummary = function (mp) {
        if (!mp || mp.all !== false) return 'كل الصلاحيات ✅';
        const arr = Array.isArray(mp.perms) ? mp.perms : [];
        return arr.length ? arr.map(function (p) { return PERM_LABELS[p] || p; }).join(' · ') : 'لا شيء';
      };
      const applyPerms = function (txt) {
        const parsed = parsePerms(txt);
        if (!parsed) return null;
        settings.managerPerms = { all: !!parsed.all, perms: parsed.perms };
        return settings.managerPerms;
      };

      // إضافة إداري (مع إمكانية تحديد صلاحياته مباشرة: اضف اداري Ahmed رقص انتقال)
      r = low.match(new RegExp('^' + ADD_WORDS + '\\s+' + MGR_WORDS + '\\s+(\\S+)(?:\\s+(.*))?$', 'i'));
      if (r) {
        if (!isOwnerUser(user) && !user._panel) return { reply: 'فقط المالك يقدر يعيّن الإداريين', sensitive: true };
        const name = ((mOrig(new RegExp(MGR_WORDS + '\\s+(\\S+)', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.managers = Array.isArray(settings.managers) ? settings.managers : [];
        const ok = addUniqueName(settings.managers, name);
        let permNote = '';
        if (r[2]) {
          const mp = applyPerms(r[2]);
          if (mp) permNote = ' — الصلاحيات: ' + permsSummary(mp);
        }
        persistConfig();
        return { reply: (ok ? ('🧑‍💼 تم تعيين ' + name + ' كإداري') : (name + ' موجود بالفعل كإداري')) + permNote, sensitive: true };
      }
      r = low.match(new RegExp('^' + DEL_WORDS + '\\s+' + MGR_WORDS + '\\s+(\\S+)$', 'i'));
      if (r) {
        if (!isOwnerUser(user) && !user._panel) return { reply: 'فقط المالك يقدر يحذف الإداريين', sensitive: true };
        const name = ((mOrig(new RegExp(MGR_WORDS + '\\s+(\\S+)$', 'i')) || r)[1]).trim().replace(/^[@#]/, '');
        settings.managers = Array.isArray(settings.managers) ? settings.managers : [];
        const ok = removeName(settings.managers, name); persistConfig();
        return { reply: ok ? ('🗑️ تمت إزالة ' + name + ' من الإداريين') : (name + ' غير موجود في الإداريين'), sensitive: true };
      }
      if (/^(?:قائمة|عرض|اعرض|list|show)?\s*(?:الاداريين|الاداري|اداريين|اداري|المديرين|managers?)(?:\s+list)?$/.test(low)) {
        const list = Array.isArray(settings.managers) ? settings.managers : [];
        return { reply: (list.length ? ('🧑‍💼 الإداريون (' + list.length + '): ' + list.join('، ')) : 'لا يوجد إداريون بعد — أضف: اضف اداري <اسم>') + '\nصلاحيات رتبة الإداري: ' + permsSummary(settings.managerPerms), sensitive: true };
      }
      // صلاحيات اداري كل | صلاحيات اداري رقص انتقال جلب ...
      r = low.match(/^(?:صلاحيات|صلاحيه|permissions?)\s+(?:الاداري|اداري|manager|managers)(?:\s+(.+))?$/i);
      if (r) {
        if (!isOwnerUser(user) && !user._panel) return { reply: 'فقط المالك يقدر يغيّر صلاحيات الإداري', sensitive: true };
        if (!r[1]) return { reply: '🧑‍💼 صلاحيات الإداري الحالية: ' + permsSummary(settings.managerPerms) + '\nلتغييرها اكتب: صلاحيات اداري كل — أو: صلاحيات اداري رقص انتقال جلب ارجاع ضرب خذ اوامر', sensitive: true };
        const mp = applyPerms(r[1]);
        if (!mp) return { reply: 'ما فهمت الصلاحيات. اكتب: صلاحيات اداري كل — أو كلمات مثل: رقص انتقال جلب ارجاع ضرب خذ اوامر', sensitive: true };
        persistConfig();
        return { reply: '✅ صلاحيات رتبة الإداري الآن: ' + permsSummary(mp), sensitive: true };
      }
      if (/^(?:عرض|قائمة|الرتب|الرتبة|roles?|show\s+roles|list\s+roles|من\s+في\s+الرتب)$/.test(low)) {
        return { reply: '👥 الرتب:\n👑 المالك: ' + (botCfg.ownerUsername || '—') + '\n🧑‍💼 الإداريون (' + ((settings.managers || []).length) + '): ' + ((settings.managers || []).join('، ') || '—') + ' — صلاحياتهم: ' + permsSummary(settings.managerPerms) + '\n🛡️ المشرفون (' + ((settings.botAdmins || []).length) + '): ' + ((settings.botAdmins || []).join('، ') || '—') + '\n⭐ VIP (' + ((settings.vipUsers || []).length) + '): ' + ((settings.vipUsers || []).join('، ') || '—'), sensitive: true };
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

      // list teleports (مع الرتب المسموحة لكل انتقال)
      if (/^(?:قائمة|list|show)?\s*(?:الانتقالات|الاماكن|المواقع|teleports?|tps?|spots?)(?:\s+list)?$/.test(low)) {
        const lines = destinations.filter(function (d) { return d.enabled !== false; }).map(function (d) {
          const rl = rolesFromAccess(d.access || 'public', d.roles);
          return '• ' + d.name + ' [' + rolesSummaryShort(rl) + ']';
        });
        return { reply: ('📍 الانتقالات (' + lines.length + '):\n' + (lines.join('\n') || '—')).slice(0, 245), sensitive: true };
      }

      return null;
    }

    // ===== الترحيب عند الدخول والوداع عند الخروج حسب الفئة =====
    const WELCOME_KEY_BY_ROLE = { owner: 'welcomeOwner', roomOwner: 'welcomeRoomOwner', manager: 'welcomeManager', admin: 'welcomeAdmin', vip: 'welcomeVip', 'public': 'welcomePublic' };
    const FAREWELL_KEY_BY_ROLE = { owner: 'farewellOwner', roomOwner: 'farewellRoomOwner', manager: 'farewellManager', admin: 'farewellAdmin', vip: 'farewellVip', 'public': 'farewellPublic' };
    const recentJoins = new Map();

    function memberRole(user) {
      if (!user) return 'public';
      const ownerName = normalize(botCfg.ownerUsername || '');
      if (ownerName && normalize(user.username || '') === ownerName) return 'owner';
      if (roomOwnerId && user.id && user.id === roomOwnerId) return 'roomOwner';
      if (hasName(settings.managers || [], user)) return 'manager';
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
      if ((!pool || !String(pool).trim()) && role === 'manager') pool = settings[map['admin']] || settings[map['public']];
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
      const msg = greetingFor(kind, user);
      if (!msg) return null;
      // الترحيب والوداع يُرسلان دائماً في شات الروم العام (إلغاء الهمس القديم الذي كان يخفي الترحيب عن الجميع)
      const badge = kind === 'farewell' ? '🟨' : '🟩';
      const publicMsg = msg.indexOf(badge) === 0 ? msg : (badge + ' ' + msg);
      const chunks = splitMessage(publicMsg, 245);
      chunks.forEach(function (chunk, i) {
        if (i === 0) sendChat(chunk, null);
        else setTimeout(function () { sendChat(chunk, null); }, i * 400);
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
      // ترتيب أولويات العودة عند الدخول: المسجون → المثبّت فقط
      // (مكان العودة المحفوظ يخص البوت نفسه فقط — لا يُطبَّق على أي لاعب ولا حتى المالك)
      const applyOnJoin = function () {
        if (jailedUsers.has(uid)) {
          const j = jailedUsers.get(uid);
          teleport(uid, { x: j.x, y: j.y, z: j.z, facing: j.facing });
          positions.set(uid, { x: j.x, y: j.y, z: j.z, facing: j.facing });
          return;
        }
        if (frozenUsers.has(uid)) {
          const f = frozenUsers.get(uid);
          teleport(uid, { x: f.x, y: f.y, z: f.z, facing: f.facing });
          positions.set(uid, { x: f.x, y: f.y, z: f.z, facing: f.facing });
          return;
        }
      };
      // نطبّقها مباشرة وبعد لحظة قصيرة لأن Highrise قد يرسل موقع الدخول الافتراضي (الرسبن) متأخراً
      setTimeout(applyOnJoin, 120);
      setTimeout(applyOnJoin, 650);
      if (settings.welcomeOnJoin === false) return;
      // تأخير الترحيب قليلاً بعد حدث الدخول: عميل اللاعب الداخل يحتاج لحظة ليجهّز الشات،
      // وإرسال الترحيب فوراً يجعل الباقين يرونه بينما اللاعب الداخل نفسه لا يراه.
      const rawDelay = Number(settings.welcomeDelayMs);
      const delay = Number.isFinite(rawDelay) && rawDelay >= 0 ? Math.max(300, Math.min(5000, rawDelay)) : 1800;
      log('👋 ترحيب باللاعب:', data.user.username || uid, '(' + memberRole(data.user) + ')');
      setTimeout(function () {
        if (recentJoins.get(uid) !== now) return; // غادر قبل موعد الترحيب
        if (jailedUsers.has(uid) || frozenUsers.has(uid)) { /* يبقى الترحيب */ }
        sendGreeting('welcome', data.user, { whisper: false });
      }, delay);
    }
    function handleUserLeft(data) {
      if (!data || !data.user || !data.user.id) return;
      const uid = data.user.id;
      const uname = data.user.username || userNames.get(uid) || '';
      stopDanceForUser(uid, { reset: false }); // اللاعب غادر الروم — نلغي الحلقة فقط
      positions.delete(uid);
      recentJoins.delete(uid);
      if (uid === botUserId) return;
      // لا نحذف التثبيت/السجن/مكان العودة: يُطبَّق تلقائياً عند عودة اللاعب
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
      if (!strictStop && canUseAdminCommands(user) && !matchWhole(text, helpWordsList()) && !matchWhole(text, danceListWordsList())) {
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
      const allowed = isCommandAllowed(user, cmd);
      if (!allowed) {
        log('🔒 رفض أمر ' + cmd.kind + ' لغير المصرّح له: ' + (user.username || user.id));
        return;
      }

      if (cmd.kind === 'dance' && cmd.ref && cmd.ref.enabled === false) return;
      if (cmd.kind === 'teleport' && cmd.ref && cmd.ref.enabled === false) return;

      log('أمر من ' + (user.username || user.id) + ': ' + text + ' → ' + cmd.kind);
      if (['fetch', 'return', 'hit', 'take', 'freeze', 'unfreeze', 'jail'].indexOf(cmd.kind) === -1) {
        emitCommand({ user: user.username || user.id, userId: user.id, text: text, kind: cmd.kind, name: (cmd.ref && (cmd.ref.name || cmd.ref.emoteId)) || cmd.kind, ok: true });
      }

      // اللاعب المثبّت أو المسجون لا يستطيع الحركة ولا الرقص ولا الانتقال (يبقى قادراً على «توقف» وأوامر الإدارة)
      const selfRestriction = (user.id && user.id !== botUserId) ? restrictionAnchor(user.id) : null;
      if (selfRestriction && ['dance', 'teleport', 'up', 'down', 'custom'].indexOf(cmd.kind) !== -1) {
        const why = selfRestriction.type === 'jail' ? 'أنت مسجون ⛓️' : 'أنت مثبّت 🧊';
        reply(why + ' — لا يمكنك الحركة أو الرقص حتى يتم فكّك.', user, false, selfRestriction.type === 'jail' ? 'jail' : 'freeze');
        return;
      }

      try {
        if (cmd.kind === 'stop') {
          if (isPanel) {
            // توقف من اللوحة يوقف جميع حلقات الرقص النشطة فوراً ويرسل idle لكل لاعب — بلا أي Teleport
            Array.from(danceLoops.keys()).forEach(function (uid) { stopDanceForUser(uid, { reset: true }); });
          } else {
            stopDanceForUser(user.id);
            sendChatNow(withColor('⏹️ توقفت الرقصة ✅', 'stop'), user.id); // إشعار فوري بلا أي انتظار في الطابور
          }
          return;
        }

        if (cmd.kind === 'help') {
          const txt = helpText(user);
          sendChat(withColor(txt, 'help'), null); // في شات الروم عبر قائمة الإرسال المنتظمة دون قص
          return;
        }

        if (cmd.kind === 'danceList') {
          const canSee = function (d) {
            if (d.enabled === false) return false;
            return canUseAccess(user, d.access || 'public', d.roles, 'dance');
          };
          const active = dances.filter(canSee);
          const lines = ['💃 قائمة الرقصات المتاحة (' + active.length + ') — اكتب الرقم أو الاسم وحدَه للتكرار، واكتب «توقف» للإيقاف:'];
          active.forEach(function (d) {
            const n = String(d.words || '').split(/[،,]/)[0].trim();
            const label = n ? ('#' + n) : (String(d.words || '').split(/[،,]/)[0].trim() || wordList(d.words)[0] || d.name || '');
            const rList = rolesFromAccess(d.access || 'public', d.roles);
            const tag = rList.indexOf('public') === -1 ? ' 🔐' : '';
            lines.push(label + ' ' + (d.name || d.emoteId || '') + tag);
          });
          const txt = lines.join('\n');
          // للاعب: تُرسل القائمة في الخاص كي لا تُغرق شات الروم، ولوحة التحكم تراها في شات الروم والسجل
          sendChat(withColor(txt, 'danceList'), isPanel ? null : user.id);
          log('📋 أُرسلت قائمة الرقصات (' + active.length + ' رقصة) إلى ' + (user.username || user.id));
          return;
        }

        if (cmd.kind === 'dance') {
          const seed = cmd.ref.id || String(cmd.ref.words || '').split(/[،,]/)[0].trim() || cmd.ref.emoteId;
          startDanceLoop(cmd.ref.emoteId, user.id, { danceId: seed, seed: seed });
          if (cmd.ref.reply) reply(cmd.ref.reply, user, false, 'dance');
          else reply('💃 ' + (cmd.ref.name || 'الرقصة') + ' — اكتب «توقف» للإيقاف', user, false, 'dance');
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
          maybeSetBotSticky(user.id, dest, user); // يُحفظ مكان العودة للبوت فقط — لا يُطبَّق على اللاعبين ولا المالك
          // إيموت الانتقال اختياري فقط عند تفعيله صراحة (لا نشغّل رقصة 11 ثانية تلقائياً)
          if (moveCfg.teleportEmote === true && moveCfg.teleportEmoteId) { stopDanceLoop(user.id); playEmote(moveCfg.teleportEmoteId, user.id); }
          if (cmd.ref.reply && settings.teleportReply !== false) reply(cmd.ref.reply, user, false, 'teleport');
          else if (settings.teleportReply !== false) reply('📍 تم نقلك إلى «' + (cmd.ref.name || 'المكان المحدد') + '» ✅', user, false, 'teleport');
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
              maybeSetBotSticky(user.id, dest, user);
              reply(isUp ? '⬆️ تم رفعك خطوة للأعلى ✅' : '⬇️ تم تنزيلك خطوة للأسفل ✅', user, false, 'move');
            }).catch(function () {});
          };
          doMove();
          return;
        }

        if (cmd.kind === 'fetch') { await executeFetch(user, cmd.arg, text, cmd); return; }
        if (cmd.kind === 'return') { await executeReturn(user, cmd.arg, text, cmd); return; }
        if (cmd.kind === 'hit') { await executeHit(user, cmd.arg, text, cmd.ref || getAction('hit'), cmd); return; }
        if (cmd.kind === 'take') { await executeTake(user, cmd.arg, text, cmd.ref || getAction('take'), cmd); return; }
        if (cmd.kind === 'freeze') { await executeFreeze(user, cmd.arg, text, cmd.ref || getAction('freeze'), cmd); return; }
        if (cmd.kind === 'unfreeze') { await executeUnfreeze(user, cmd.arg, text, cmd.ref || getAction('unfreeze'), cmd); return; }
        if (cmd.kind === 'jail') { await executeJail(user, cmd.arg, text, cmd.ref || getAction('jail'), cmd); return; }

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
          if (c.reply) reply(c.reply, user, false, 'custom');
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
          pruneStickyToBot(); // تنظيف أي أماكن محفوظة قديمة للاعبين — البوت فقط
          botStickyRestoreUntil = Date.now() + 4500; // لا نحفظ أحداث الدخول/الحركة المؤقتة قبل اكتمال الاستعادة
          scheduleBotStickyRestore(); // إعادة البوت لمكانه المحفوظ بعد أي إعادة اتصال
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
        case 'EmoteResponse':
          handleEmoteAck(data);
          break;
        case 'Error': {
          const errText = String(data.message || data.error || '');
          log('رسالة خطأ من Highrise:', (errText || JSON.stringify(data).slice(0, 200)) + (data.rid ? ' [rid=' + data.rid + ']' : ' [بدون rid — السيرفر يغلق الجلسة]'));
          // نعرف بدقة أي إيموت رفضه السيرفر عبر rid الطلب (وإلا نرجع لآخر إيموت مرسل)
          const sentInfo = data.rid ? (sentEmotesByRid.get(String(data.rid)) || null) : null;
          if (sentInfo) sentEmotesByRid.delete(String(data.rid));
          if (/not free|owned by target/i.test(errText)) {
            if (sentInfo && sentInfo.reset) {
              // رفض إيموت الإيقاف idle (نادر جداً) — لا نستبدله ولا نكسر أي شيء
              log('⚠️ السيرفر لم يقبل إيموت الإيقاف idle');
            } else {
              // رقصة مدفوعة/غير مملوكة للاعب: لا نوقف الحلقة ولا نعطّل الرقصة أبداً — نستبدلها بمجانية فوراً
              let badId = data.emote_id || (sentInfo && sentInfo.emoteId) || '';
              let targetUser = (sentInfo && sentInfo.userId) || null;
              if (!badId) {
                const now = Date.now();
                let bestAt = 0;
                lastEmotes.forEach(function (rec, uid) {
                  if (rec && now - rec.at < 12000 && rec.at >= bestAt) { bestAt = rec.at; badId = rec.emoteId; targetUser = uid; }
                });
              }
              if (badId) {
                badId = String(badId);
                // لا نغيّر الإعدادات المحفوظة: نبدّل الحركة وقت التشغيل فقط ونكمل نفس الحلقة دون توقف
                const bad = dances.find(function (d) { return (d.emoteId === badId || d.id === badId); }) || null;
                const badEmote = String((bad && bad.emoteId) || badId);
                const badKey = (bad && bad.id) ? String(bad.id) : badEmote;
                const replaceId = String(FREE_API.pickFreeReplacement(badKey, badEmote) || 'idle-loop-sitfloor');
                let anyLoop = false;
                danceLoops.forEach(function (l, uid) {
                  const curResolved = String(l.emoteId || resolveLoopEmote(l.origEmoteId));
                  const usesBad = l.origEmoteId === badEmote || l.origEmoteId === badKey || curResolved === badEmote || curResolved === badId;
                  if (!usesBad) return;
                  // وجّه هذه الحلقة تحديداً إلى البديل الجديد: orig → replaceId مباشرة
                  // (وإن كان المرفوض بديلاً سابقاً في سلسلة، نضيف رابطته أيضاً)
                  runtimeSwap.set(l.origEmoteId, replaceId);
                  runtimeSwap.set(badEmote, replaceId);
                  runtimeSwap.set(badKey, replaceId);
                  l.emoteId = replaceId;
                  l.period = emoteDurationMs(replaceId);
                  l.pendingRids = new Set();
                  l.lastSentAt = Date.now();
                  anyLoop = true;
                  sendDanceAttempt(l); // نرسل البديل فوراً بدل الانتظار لنهاية الحلقة
                });
                if (!anyLoop) {
                  // لا حلقة نشطة الآن (ربما انتهت أو توقفت): نتذكر الاستبدال فقط للطلبات القادمة
                  runtimeSwap.set(badEmote, replaceId);
                  runtimeSwap.set(badKey, replaceId);
                }
                log('⛔→✅ رقصة غير متاحة (' + badId + ') — استُبدلت وقت التشغيل بمجانية: ' + replaceId + (anyLoop ? ' واستمرت الحلقة' : ''));
              }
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
      danceLoops.forEach(function (l) {
        if (l.timer) { clearTimeout(l.timer); l.timer = null; }
        if (l.ackTimer) { clearTimeout(l.ackTimer); l.ackTimer = null; }
      });
      danceLoops.clear();
      pendingActionTimers.forEach(function (arr) { arr.forEach(function (t) { clearTimeout(t); }); });
      pendingActionTimers.clear();
      flushStickySpots(); // حفظ آخر مكان للبوت فوراً قبل الإيقاف حتى يعود إليه عند التشغيل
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
          loopTicks: (function () { let n = 0; danceLoops.forEach(function (l) { n += (l && l.ticks) || 0; }); return n; })(),
          loops: Array.from(danceLoops.values()).map(function (l) {
            return {
              emoteId: l.emoteId, origEmoteId: l.origEmoteId, ticks: l.ticks || 0, periodMs: danceIntervalMs(l.emoteId),
              leadMs: danceLeadMs(l.emoteId, Math.max(l.lagEmaMs || 0, Math.min(300, l.lagPeakMs || 0))),
              lagEmaMs: l.lagEmaMs || 0, lastAckRttMs: l.lastAckRttMs || 0,
              ageMs: Date.now() - (l.startedAt || Date.now())
            };
          }),
          positions: positions.size,
          savedSpots: savedSpots.size
        };
      },
      sendChat: sendChat,
      sendChatNow: sendChatNow,
      sendChatAsync: sendChatAsync,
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
