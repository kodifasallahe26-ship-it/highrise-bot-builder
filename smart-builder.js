/* ============================================================================
 * smart-builder.js — محرك «صانع الأوامر» و«الطبيب الذكي» لتنفيذ الأفكار فوراً
 * يفهم الفكرة بأي صيغة عربية/إنجليزية ويطبّقها على إعدادات البوت حياً
 * (saveAccount + applyLiveConfig) دون إعادة تشغيل أو قطع الاتصال.
 * ============================================================================ */
'use strict';

const FREE = require('./free-emotes.js');
const CMD_GEN = require('./command-gen.js');

function norm(s) { return CMD_GEN.normLoose(s); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function splitWords(v) { return CMD_GEN.splitWords(v); }
function mergeWords(existing, add) {
  const out = splitWords(existing);
  splitWords(add).forEach(function (w) {
    const n = norm(w);
    if (n && !out.some(function (x) { return norm(x) === n; })) out.push(w.trim());
  });
  return out.join('، ');
}

function firstNumber(d) {
  const w = splitWords(d.words)[0] || '';
  return /^\d+$/.test(w.trim()) ? w.trim() : '';
}
function findDanceByNumber(cfg, num) {
  return (cfg.dances || []).find(function (d) { return firstNumber(d) === String(num); });
}
function usedNumbers(cfg) {
  const s = new Set();
  (cfg.dances || []).forEach(function (d) { const n = firstNumber(d); if (n) s.add(n); });
  return s;
}
function nextNumber(cfg) {
  const s = usedNumbers(cfg);
  let n = 1;
  while (s.has(String(n))) n++;
  return String(n);
}
function findEmoteByName(text, emotes) {
  const e = CMD_GEN.guessEmote(text, emotes || []);
  return e || '';
}
function findDanceReferenceEmote(ref, emotes) {
  if (!ref) return '';
  if (/^(dance|emote|idle|sit)-/i.test(ref)) return ref;
  if (/^\d+$/.test(ref)) {
    const d = findDanceByNumber({ dances: emotes.__cfg || [] }, ref);
    return d ? d.emoteId : '';
  }
  return findEmoteByName(ref, emotes);
}
function reservedWords(cfg) {
  const s = new Set(['توقف', 'stop', 'اوامر', 'help', 'قائمة الرقصات', 'dances', 'جلوس', 'نوم']);
  ['stopWords', 'helpWords', 'danceListWords'].forEach(function (k) {
    const v = cfg.settings && cfg.settings[k];
    if (!v) return;
    splitWords(v).forEach(function (w) { s.add(norm(w)); });
  });
  (cfg.destinations || []).forEach(function (d) { splitWords(d.words).forEach(function (w) { s.add(norm(w)); }); });
  return s;
}
function wordCollides(cfg, w) {
  const n = norm(w);
  if (!n || reservedWords(cfg).has(n)) return true;
  return (cfg.dances || []).some(function (d) {
    return splitWords(d.words).some(function (x) { return norm(x) === n; }) || norm(d.name) === n;
  }) || (cfg.customCommands || []).some(function (c) {
    return splitWords(c.words).some(function (x) { return norm(x) === n; });
  });
}

// إبقاء الإيموت الحقيقي كما هو: لا استبدال مسبق بالمجاني — إن رفض السيرفر إيموتاً
// (not free / owned by target) يستبدله المحرك وقت التشغيل تلقائياً دون تغيير الإعدادات ودون إيقاف الحلقة
function keepEmote(id) { return String(id == null ? '' : id).trim(); }

function commit(user, idea, cfg, env, report, fixes) {
  cfg.settings = cfg.settings || {};
  cfg.settings._danceLayoutV3 = true;
  env.saveConfig(user, cfg);
  env.setConfig(cfg);
  env.applyLive(user);
  env.broadcast('status', env.getState(), true);
  env.pushLog('🪄 تنفيذ فكرة: ' + String(idea || '').slice(0, 100), 'info');
  return { ok: true, smart: true, applied: true, report: report, fixes: fixes, state: env.getState() };
}

function isCreationIntent(text) {
  const n = norm(text);
  return /(اضف|ضيف|اضافه|خلي|غير|عدل|بدل|حذف|احذف|ازل|عطل|فعل|سوي|اعمل|انشئ|اكتب|اربط|اجعل|add|create|make|set|edit|change|remove|delete|enable|disable|when|if|لما|عندما)/.test(n);
}

/** يقرّر إن كانت الرسالة طلب إنشاء/تعديل أمر (وليس تشخيصاً)، وينفّذها فوراً */
function applySmartIdea(user, idea, env) {
  const text = String(idea || '').trim();
  if (!text) return { ok: false, smart: true, applied: false, error: 'اكتب فكرتك أولاً' };
  if (!isCreationIntent(text)) return { ok: true, smart: false, applied: false };

  const cfg = clone(env.getConfig());
  const emotes = env.emotes || [];
  const n = norm(text);
  const report = [];
  const fixes = [];

  // ---- 0) المرادفات الإدارية: VIP / مشرف / انتقال (مفعّلة فعلاً في محرك البوت) ----
  if (/(vip|مميز|في اي بي)/.test(n) && /(اضف|ضيف|تغيير|حذف|ازل|شيل|قائمه|add|remove|delete|list)/.test(n)) {
    const isDel = /(حذف|ازل|شيل|remove|delete)/.test(n) && !/(اضف|ضيف|add)/.test(n);
    const isList = /(قائمه|list|عرض)/.test(n);
    const nameMatch = text.match(/(\S+)\s*$/);
    const nm = nameMatch ? nameMatch[1].replace(/^[@#«"']+|[»"']+$/g, '') : '';
    if (isList) {
      report.push('⭐ أمر «قائمة مميزين» و«vips» و«list vip» يعمل الآن في الروم — einfach اكتبه وحده.');
      fixes.push('تأكيد مرادفات قائمة VIP');
    } else if (nm && /^[A-Za-z0-9_.-]+$/.test(nm)) {
      report.push(isDel
        ? ('✅ أمر إزالة المميزين جاهز: اكتب «حذف مميز ' + nm + '» أو «remove vip ' + nm + '» في الروم وحدَه.')
        : ('✅ أمر إضافة المميزين جاهز: اكتب «اضف مميز ' + nm + '» أو «add vip ' + nm + '» في الروم وحدَه (و«اضف vip ' + nm + '» كما هي).'));
      fixes.push('تأكيد مرادفات VIP');
    } else {
      report.push('✅ مرادفات VIP مفعّلة الآن: «اضف مميز <الاسم>» = «اضف vip <الاسم>» = «add vip <الاسم>»، و«حذف مميز <الاسم>» = «remove vip <الاسم>»، و«قائمة مميزين» = «vips».');
      fixes.push('تأكيد مرادفات VIP');
    }
    return commit(user, idea, cfg, env, report, fixes);
  }

  // ---- 1) تعديل/حذف/تفعيل رقصة أو أمر موجود ----
  const modRes = applyModification(user, idea, cfg, env);
  if (modRes) return modRes;

  // ---- 2) تحليل الفكرة عبر المحرك اللغوي المشترك ----
  const draft = CMD_GEN.analyze(text, { emotes: emotes, config: cfg });
  if (draft && draft.needs) {
    return { ok: true, smart: true, applied: false, needs: draft.needs, report: [draft.summary], fixes: [], state: env.getState() };
  }
  if (draft && draft.kind === 'unknown') {
    return { ok: false, smart: true, applied: false, error: draft.summary, suggestions: draft.suggestions, report: [draft.summary], fixes: [], state: env.getState() };
  }

  if (draft.kind === 'dance') {
    return addDanceFromDraft(user, idea, draft, cfg, env);
  }
  if (draft.kind === 'custom') {
    return addCustomFromDraft(user, idea, draft, cfg, env);
  }
  if (draft.kind === 'alias') {
    return addAliasFromDraft(user, idea, draft, cfg, env);
  }
  return { ok: false, smart: true, applied: false, error: 'لم أفهم الفكرة بعد — جرّب أحد الأمثلة الجاهزة في تبويب «صانع الأوامر».' };
}

function applyModification(user, idea, cfg, env) {
  const text = String(idea || '').trim();
  const n = norm(text);
  if (!/(عطل|فعل|احذف|حذف|ازل|غير|عدل|بدل|خلي|disable|enable|delete|remove|edit)/.test(n)) return null;
  // لا نتدخل في «اضف» إلا إن ذُكر تعديل صريح
  if (!/(عطل|فعل|احذف|حذف|ازل|غير|عدل|بدل|خلي|disable|enable|delete|remove|edit)/.test(n)) return null;

  const numM = text.match(/\b(\d{1,3})\b/);
  const quoted = CMD_GEN.extractQuoted(text);

  // حذف
  if (/^(?:احذف|حذف|ازل|remove|delete)/.test(n)) {
    if (/(رقص|dance)/.test(n)) {
      let d = numM ? findDanceByNumber(cfg, numM[1]) : null;
      if (!d) {
        const w = (quoted[0] || n.replace(/^(?:احذف|حذف|ازل|remove|delete)\s*(?:رقصه|رقصة|امر|امر)?\s*/, '')).trim();
        d = (cfg.dances || []).find(function (x) { return norm(x.name) === norm(w) || splitWords(x.words).some(function (z) { return norm(z) === norm(w); }); });
      }
      if (d) {
        cfg.dances = cfg.dances.filter(function (x) { return x !== d; });
        return commit(user, idea, cfg, env, ['🗑️ تم حذف الرقصة «' + (d.name || d.words) + '» وتطبيقها فوراً.'], ['حذف رقصة']);
      }
    }
    const w = (quoted[0] || n.replace(/^(?:احذف|حذف|ازل|remove|delete)\s*(?:امر|أمر|command)?\s*/, '')).trim();
    const c = (cfg.customCommands || []).find(function (x) { return norm(x.name) === norm(w) || splitWords(x.words).some(function (z) { return norm(z) === norm(w); }); });
    if (c) {
      cfg.customCommands = cfg.customCommands.filter(function (x) { return x !== c; });
      return commit(user, idea, cfg, env, ['🗑️ تم حذف الأمر «' + (c.name || c.words) + '» وتطبيقه فوراً.'], ['حذف أمر']);
    }
    return { ok: false, smart: true, applied: false, error: 'ما لقيت الرقصة أو الأمر المطلوب حذفه. اكتب الرقم أو الاسم بالضبط (مثال: احذف رقصة 250).' };
  }

  // تعطيل / تفعيل
  if (/(عطل|تعطيل|فعل|تفعيل|disable|enable)/.test(n)) {
    const disable = /(عطل|تعطيل|disable)/.test(n);
    const target = numM ? findDanceByNumber(cfg, numM[1]) : null;
    if (target) {
      target.enabled = !disable;
      return commit(user, idea, cfg, env,
        [(disable ? '⏸️ عطّلت' : '✅ فعّلت') + ' الرقصة رقم ' + numM[1] + ' («' + (target.name || target.emoteId) + '») فوراً.'],
        [disable ? 'تعطيل رقصة' : 'تفعيل رقصة']);
    }
  }

  // تعديل رقصة بالرقم: «خلي رقصة 14 نوم» / «غير الرقصة 20 الى ماكارينا»
  if (numM && /(رقص|dance)/.test(n)) {
    const d = findDanceByNumber(cfg, numM[1]);
    if (d) {
      const toM = text.match(/(?:الى|إلى|إلي|بـ|ب|الى|يعمل|تعمل|تسوي|يسوي|with|to|=)\s*([^\s،,]+)/i);
      const ref = (quoted && quoted[0]) || (toM && toM[1]) || '';
      const eId = ref ? findEmoteByName(ref, env.emotes || []) : '';
      let extraWords = '';
      const wordsM = text.match(/(?:اسمها|اسمه|كلمة|الكلمه|باسم)\s+([^\s،,]+)/i);
      if (wordsM) extraWords = wordsM[1];
      else if (ref && !/^(dance|emote|idle|sit)-/i.test(ref)) extraWords = ref;
      const before = d.emoteId;
      if (eId) d.emoteId = keepEmote(eId);
      if (extraWords && !wordCollidesExcept(cfg, extraWords, d)) d.words = mergeWords(d.words, extraWords);
      d.enabled = true;
      return commit(user, idea, cfg, env,
        ['✅ عدّلت الرقصة رقم ' + numM[1] + ': ' + before + ' → ' + d.emoteId + (extraWords ? ' · أضفت الكلمة «' + extraWords + '»' : '') + ' (تتكرر حتى «توقف»).'],
        ['تعديل رقصة ' + numM[1]]);
    }
  }

  return null;
}

function wordCollidesExcept(cfg, w, exceptItem) {
  const n = norm(w);
  if (!n || reservedWords(cfg).has(n)) return true;
  return (cfg.dances || []).some(function (d) {
    if (d === exceptItem) return false;
    return splitWords(d.words).some(function (x) { return norm(x) === n; }) || norm(d.name) === n;
  }) || (cfg.customCommands || []).some(function (c) {
    return splitWords(c.words).some(function (x) { return norm(x) === n; });
  });
}

function addDanceFromDraft(user, idea, draft, cfg, env) {
  const word = String(draft.words || '').split(/[،,]/)[0].trim();
  if (!word) return { ok: false, smart: true, applied: false, error: 'لم أجد اسم الرقصة الجديدة.' };
  if (wordCollides(cfg, word)) {
    return { ok: false, smart: true, applied: false, error: 'الكلمة «' + word + '» مستخدمة بالفعل في أمر أو رقصة أخرى. اختر اسماً مختلفاً.' };
  }
  let emoteId = keepEmote(draft.emoteId);
  let baseNum = String(draft.baseNumber || '').trim();
  if (baseNum && /^\d{1,4}$/.test(baseNum)) {
    const refBase = findDanceByNumber(cfg, baseNum);
    if (!refBase) return { ok: false, smart: true, applied: false, error: 'لا توجد رقصة بالرقم ' + baseNum + ' — اختر رقماً من 1 إلى ' + (cfg.dances || []).length + '.' };
    emoteId = keepEmote(refBase.emoteId);
  } else { baseNum = ''; }
  if (!emoteId) return { ok: false, smart: true, applied: false, error: 'حدّد رقم الرقصة الأساسية التي ستؤديها الكلمة «' + word + '» (مثال: ضيف رقصة اسمها ' + word + ' رقم 12).' };
  const num = nextNumber(cfg);
  const item = {
    id: 'dn_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: draft.name || word,
    emoteId: emoteId,
    sourceNumber: baseNum,
    words: word + '، ' + num,
    reply: '',
    sensitive: false,
    enabled: true,
    repeat: true,
    namedCustom: true,
    access: 'public'
  };
  cfg.dances.push(item);
  return commit(user, idea, cfg, env,
    ['💃 أضفت الرقصة المسماة «' + word + '» (رقم ' + num + ')' + (baseNum ? (' ← الرقصة الأساسية رقم ' + baseNum + ' ') : ' ') + 'بالحركة `' + emoteId + '` — ستتكرر باستمرار عند كتابة «' + word + '» وحدَه حتى تكتب «توقف».'],
    ['إضافة رقصة مخصصة ' + word]);
}

function addCustomFromDraft(user, idea, draft, cfg, env) {
  const word = String(draft.words || '').split(/[،,]/)[0].trim();
  if (!word) return { ok: false, smart: true, applied: false, error: 'اكتب الكلمة التي تستدعي الأمر.' };
  if (wordCollides(cfg, word)) {
    return { ok: false, smart: true, applied: false, error: 'الكلمة «' + word + '» مستخدمة بالفعل. اختر كلمة أخرى.' };
  }
  const c = {
    id: 'cn_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: draft.name || word,
    words: draft.words,
    emoteId: draft.emoteId ? keepEmote(draft.emoteId) : '',
    reaction: draft.reaction || '',
    reply: draft.reply || '',
    access: draft.access || 'public',
    sensitive: false,
    enabled: true
  };
  cfg.customCommands.push(c);
  const bits = [];
  if (c.emoteId) bits.push('رقصة مكرّرة `' + c.emoteId + '`');
  if (c.reaction) bits.push('تفاعل `' + c.reaction + '`');
  if (c.reply) bits.push('رد «' + c.reply + '»');
  return commit(user, idea, cfg, env,
    ['✨ أضفت الأمر «' + word + '» — عند كتابته وحدَه يقوم بـ: ' + bits.join(' + ') + (c.emoteId ? ' (يتكرر حتى «توقف»)' : '') + '.'],
    ['إضافة أمر مخصص ' + word]);
}

function addAliasFromDraft(user, idea, draft, cfg, env) {
  const add = draft.words;
  const action = draft.action;
  const actionMap = {
    addVip: '⭐ إضافة VIP', removeVip: '🗑️ إزالة VIP', listVip: '📋 قائمة VIP',
    addAdmin: '🛡️ إضافة مشرف', removeAdmin: '🗑️ إزالة مشرف', listAdmins: '🛡️ قائمة المشرفين',
    addTeleport: '📍 حفظ انتقال', listTeleport: '📍 قائمة الانتقالات',
    fetch: '🎯 جلب لاعب', return: '🎯 إرجاع لاعب', hit: '👊 ضرب لاعب',
    stop: '⏹️ توقف', help: '📋 الأوامر', up: '↕️ فوق', down: '↕️ تحت'
  };
  if (action === 'addVip' || action === 'removeVip' || action === 'listVip' || action === 'addAdmin' || action === 'removeAdmin' || action === 'listAdmins') {
    const keyMap = { addVip: 'addVipAliases', removeVip: 'removeVipAliases', listVip: 'listVipAliases', addAdmin: 'addAdminAliases', removeAdmin: 'removeAdminAliases', listAdmins: 'listAdminsAliases' };
    cfg.settings[keyMap[action]] = mergeWords(cfg.settings[keyMap[action]] || CMD_GEN.DEFAULT_ADMIN_ALIASES[action] || '', add);
    return commit(user, idea, cfg, env,
      ['🏷️ أضفت المصطلحات `' + add + '` كمرادفات لأمر «' + (actionMap[action] || action) + '» مع إبقاء كل المصطلحات القديمة كما هي.'],
      ['إضافة مرادفات ' + action]);
  }
  if (action === 'dance') {
    const num = (String(add).match(/\b(\d{1,3})\b/) || [])[1];
    const d = num ? findDanceByNumber(cfg, num) : null;
    if (d) { d.words = mergeWords(d.words, add); return commit(user, idea, cfg, env, ['🏷️ أضفت `' + add + '` كمرادف للرقصة رقم ' + num + '.'], ['إضافة مرادف رقصة']); }
  }
  return { ok: false, smart: true, applied: false, error: 'لم أجد الأمر الذي تريد إضافة مرادفات له. اكتب رقم الرقصة أو اسم الأمر.' };
}

/** إضافة رقصة مسماة مباشرة من خانة الرقصات الجديدة في الموقع */
function addNamedDance(user, body, env) {
  const cfg = clone(env.getConfig());
  const word = String(body.word || body.name || '').trim();
  if (!word || /\s/.test(word)) return { ok: false, error: 'اكتب اسماً واحداً بلا مسافات ليُكتب وحدَه في الروم (مثال: كيكي).' };
  if (wordCollides(cfg, word)) return { ok: false, error: 'الكلمة «' + word + '» مستخدمة بالفعل في رقصة أو أمر آخر. اختر اسماً مختلفاً.' };
  if (word.length > 40) return { ok: false, error: 'الاسم طويل جداً (الحد 40 حرفاً).' };

  // الرقم المُدخل = رقم الرقصة الأساسية التي ستؤديها الكلمة (مثل: جوست → الرقصة رقم 12)
  const baseRaw = String(body.baseNumber != null ? body.baseNumber : (body.danceNumber != null ? body.danceNumber : '')).trim();
  let emoteId = body.emoteId ? String(body.emoteId).trim() : '';
  let baseDef = null;
  if (baseRaw) {
    if (!/^\d{1,4}$/.test(baseRaw)) return { ok: false, error: 'رقم الرقصة لازم يكون رقماً (مثال: 12).' };
    baseDef = findDanceByNumber(cfg, String(Number(baseRaw)));
    if (!baseDef) return { ok: false, error: 'لا توجد رقصة بالرقم ' + baseRaw + ' — اختر رقماً من 1 إلى ' + (cfg.dances || []).length + '.' };
    emoteId = String(baseDef.emoteId || '').trim();
  }
  if (!emoteId) return { ok: false, error: 'اكتب رقم الرقصة الأساسية التي ستؤديها الكلمة «' + word + '» (من 1 إلى ' + (cfg.dances || []).length + ').' };
  emoteId = keepEmote(emoteId);

  const num = nextNumber(cfg);
  const item = {
    id: 'dn_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: body.name && body.name.trim() ? body.name.trim() : word,
    emoteId: emoteId,
    sourceNumber: baseDef ? String(baseRaw) : '',
    words: word + '، ' + num,
    reply: '',
    sensitive: false,
    enabled: true,
    repeat: true,
    namedCustom: true,
    access: body.access === 'vip' || body.access === 'owner' ? body.access : 'public'
  };
  cfg.dances.push(item);
  const out = commit(user, 'إضافة رقصة مسماة ' + word, cfg, env,
    ['💃 أضفت الرقصة «' + word + '» (رقم ' + num + ')' + (baseDef ? (' ← الرقصة الأساسية رقم ' + baseRaw + ' (' + (baseDef.name || emoteId) + ')') : '') + ' — بمجرد كتابة «' + word + '» وحدَها في الروم تؤدي الرقصة وتتكرر تلقائياً بلا توقف حتى تكتب «توقف».'],
    ['إضافة رقصة مسماة ' + word]);
  out.dance = item;
  return out;
}

function fixPaidDances(user, env) {
  const cfg = clone(env.getConfig());
  let kept = 0, freeCount = 0;
  const freeSet = new Set((FREE.FREE_EMOTES || []).map(function (e) { return e && e.id; }));
  (cfg.dances || []).forEach(function (d) { if (d && d.emoteId) { kept++; if (freeSet.has(d.emoteId)) freeCount++; } });
  (cfg.customCommands || []).forEach(function (c) { if (c && c.emoteId) kept++; });
  return commit(user, 'فحص الرقصات (بدون استبدال)', cfg, env,
    ['✅ رقصاتك الحقيقية محفوظة كما هي (' + kept + ' حركة، منها ' + freeCount + ' مجانية معروفة). لا نستبدل أي إيموت مسبقاً؛ وأي رقصة يرفضها السيرفر (not free / owned by target) تُستبدل تلقائياً وقت التشغيل بحركة مجانية دون إيقاف الحلقة أو تغيير إعداداتك.'],
    ['فحص الرقصات: ' + kept]);
}

function deleteCommand(user, body, env) {
  const cfg = clone(env.getConfig());
  const kind = body.kind === 'dance' ? 'dances' : (body.kind === 'custom' ? 'customCommands' : null);
  if (!kind) return { ok: false, error: 'نوع العنصر غير معروف' };
  const arr = cfg[kind] || [];
  const i = arr.findIndex(function (x) { return String(x.id) === String(body.id); });
  if (i === -1) return { ok: false, error: 'العنصر غير موجود' };
  const removed = arr.splice(i, 1)[0];
  return commit(user, 'حذف ' + (removed.name || removed.id), cfg, env,
    ['🗑️ حذفت «' + (removed.name || removed.words || removed.id) + '» فوراً.'], ['حذف عنصر']);
}

module.exports = {
  applySmartIdea: applySmartIdea,
  addNamedDance: addNamedDance,
  fixPaidDances: fixPaidDances,
  deleteCommand: deleteCommand
};
