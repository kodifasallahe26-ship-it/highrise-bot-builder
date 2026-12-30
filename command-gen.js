/* ============================================================================
 * command-gen.js — مولّد الأوامر الذكي ومفسّر الأفكار بالعربية والإنجليزية
 * يعمل في Node (server.js) وفي المتصفح (app.js) دون أي اعتماد خارجي.
 * يحوّل وصف المستخدم بأي صيغة ("ضيف أمر ..."، "أبغى لما أكتب ..."، "add command ...")
 * إلى تعريف أمر واضح (رقصة / أمر مخصص / إضافة كلمات لأمر موجود / رتبة VIP / إلخ).
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.COMMAND_GEN = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function cleanText(s) {
    let t = String(s == null ? '' : s);
    try { t = t.normalize('NFKC'); } catch (e) {}
    return t
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\u061C\uFEFF\u0640]/g, '')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/\s+/g, ' ').trim();
  }

  function normLoose(s) {
    return cleanText(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  // مرادفات افتراضية للأوامر الإدارية المهمة (عربي بديل + إنجليزي)
  // الأوامر القديمة تبقى كما هي — هنا نضيف الصيغ الجديدة فقط.
  const DEFAULT_ADMIN_ALIASES = {
    addVip: 'اضف مميز، أضف مميز، ضيف مميز، اضافة مميز، اضف تميز، اضف مميزين، add vip، add premium، give vip، make vip، vip add، vip add member، vip إضافة',
    removeVip: 'ازل مميز، احذف مميز، شيل مميز، إزالة مميز، حذف مميز، remove vip، delete vip، take vip، unvip',
    listVip: 'قائمة مميزين، قائمة المميزين، قائمة مميز، قائمة vip، vip قائمة، vips، list vip، show vip',
    addAdmin: 'اضف ادمن، ضيف ادمن، اضف مدير، ضيف مدير، ترقية مشرف، add admin، add mod، make admin، add administrator',
    removeAdmin: 'ازل ادمن، احذف ادمن، شيل ادمن، ازل مدير، remove admin، delete admin',
    listAdmins: 'قائمة ادمن، قائمة الادمنية، قائمة المديرين، قائمة مشرفين، admins، list admin',
    addTeleport: 'سجل نقطة، اضف نقطة، اضف مكان، احفظ مكان، add teleport، set point، save spot، create tp',
    listTeleport: 'قائمة الانتقالات، قائمة الاماكن، قائمة اماكن، list teleports، tp list'
  };

  // مرادفات افتراضية للأفعال العامة
  const DEFAULT_ACTION_EXTRA = {
    fetch: 'هاته، هاته عندي، جيبه عندي، fetch him',
    return: 'رجعه، رجعه مكانه، ارجعه، ارجعه مكانه',
    hit: 'اضربه بالصفعه، صفعه له'
  };

  const KNOWN_ACTIONS = [
    { id: 'dance', label: 'رقصة من قائمة الرقصات (تتكرر حتى يكتب توقف)', needsArg: false },
    { id: 'addVip', label: 'إضافة شخص إلى VIP', needsArg: true, needsName: true },
    { id: 'removeVip', label: 'إزالة شخص من VIP', needsArg: true, needsName: true },
    { id: 'listVip', label: 'عرض قائمة VIP', needsArg: false },
    { id: 'addAdmin', label: 'إضافة مشرف للبوت', needsArg: true, needsName: true },
    { id: 'removeAdmin', label: 'إزالة مشرف من البوت', needsArg: true, needsName: true },
    { id: 'listAdmins', label: 'عرض قائمة المشرفين', needsArg: false },
    { id: 'addTeleport', label: 'حفظ مكان انتقال جديد عند موقع اللاعب', needsArg: false },
    { id: 'listTeleport', label: 'عرض أماكن الانتقال', needsArg: false },
    { id: 'fetch', label: 'جلب لاعب إلى نفس مكان المنفّذ بالضبط', needsArg: true, needsName: true },
    { id: 'return', label: 'إرجاع لاعب لمكانه المحفوظ', needsArg: false },
    { id: 'hit', label: 'ضرب لاعب (إيموت بلا أي انتقال)', needsArg: true, needsName: true },
    { id: 'stop', label: 'توقف فوري (يلغي التكرار ويرسل idle لإيقاف الحركة الجارية فوراً بلا نقل)', needsArg: false },
    { id: 'help', label: 'قائمة الأوامر', needsArg: false },
    { id: 'up', label: 'صعود/فوق', needsArg: false },
    { id: 'down', label: 'نزول/تحت', needsArg: false },
    { id: 'teleport', label: 'انتقال إلى مكان محفوظ (أو إحداثيات)', needsArg: true },
    { id: 'emote', label: 'تأدية رقصة محددة بالاسم/المعرّف', needsArg: true },
    { id: 'reaction', label: 'إرسال تفاعل (قلب/تصفيق/موجة...)', needsArg: false },
    { id: 'chat', label: 'إرسال رسالة في الشات من البوت', needsArg: true },
    { id: 'whisper', label: 'إرسال همس لاسم لاعب', needsArg: true, needsName: true }
  ];

  // كل المعرّفات هنا مجانية 100% (انظر free-emotes.js) — لا تُرجع أي إيموت مدفوع أبداً
  const EMOTE_NAME_MAP = [
    [/macarena|ماكارينا/i, 'dance-macarena'],
    [/gangnam|غانغنام|gangnam style|dab|داب|floss|فلوس/i, 'dance-tiktok8'],
    [/twerk|تويرك|تورك|kpop|كي بوب/i, 'dance-blackpink'],
    [/tiktok|تيك توك|تيكتوك|savage|سافج/i, 'dance-tiktok8'],
    [/russian|روسيه|روسية|shopping|تسوق/i, 'dance-russian'],
    [/sit|sitdown|جلوس|اجلس|اقعد|قعد/i, 'idle-loop-sitfloor'],
    [/sleep|nap|نوم|نام|نومه|تعبان|تعب|tired/i, 'emote-tired'],
    [/wave|hello|hi|موجه|سلام|تحيه|اهلا|أهلا/i, 'emote-wave'],
    [/kiss|بوسه|بوس|قبله/i, 'emote-kiss'],
    [/love|قلب|حب|celebrate|احتفال/i, 'emoji-celebrate'],
    [/hug|حضن|عناق|شكر|thanks/i, 'emoji-thumbsup'],
    [/cry|بكاء|يبكي|ابكي|حزين|ساد/i, 'emote-sad'],
    [/laugh|ضحك|يضحك|اضحك/i, 'emote-laughing'],
    [/angry|غضب|زعل|عصبيه|غاضب/i, 'emoji-angry'],
    [/yes|موافق|ايوه|نعم/i, 'emote-yes'],
    [/no|لا\b|رفض/i, 'emote-no'],
    [/clap|تصفيق|صفق/i, 'emoji-celebrate'],
    [/bow|انحناء|انحناءه/i, 'emote-bow'],
    [/death|موت|سقوط|يموت|اسقط|slap|صفعه|كف/i, 'emote-tired'],
    [/model|موديل|بوز/i, 'emote-model'],
    [/shy|خجل/i, 'emote-shy'],
    [/dance|رقص|يرقص|ارقص/i, 'dance-macarena']
  ];

  function freeEmoteList() {
    try {
      if (typeof require === 'function') {
        const f = require('./free-emotes.js');
        if (f && Array.isArray(f.FREE_EMOTES)) return f.FREE_EMOTES;
      }
    } catch (e) {}
    return (root && root.FREE_EMOTES) || [];
  }

  function guessEmote(text, emoteList) {
    const t = String(text || '');
    const list = Array.isArray(emoteList) && emoteList.length ? emoteList : [];
    const free = freeEmoteList();
    // 1) معرّف مباشر (dance-xxx أو emote-xxx) — يُقبل إن كان في كتالوج الرقصات الكامل (417)
    const mId = t.match(/\b(?:dance|emote|idle|sit|emoji)-[A-Za-z0-9_-]{2,}\b/);
    if (mId) {
      if (list.length) { const hit = list.find(function (e) { return e.id === mId[0]; }); if (hit) return hit.id; }
      else return mId[0];
    }
    // 1.5) تطابق الاسم الكامل مع كتالوج الرقصات الحقيقي أولاً (قبل البحث الجزئي في المجاني)
    {
      const cleanAll = cleanText(t).toLowerCase();
      if (list.length && cleanAll.length >= 2) {
        const exactAll = list.find(function (e) { return e.name && cleanText(e.name).toLowerCase() === cleanAll; });
        if (exactAll) return exactAll.id;
      }
    }
    // 2) مطابقة أسماء الإيموتات المجانية المؤكدة أولاً
    if (free.length) {
      const cleanFree = cleanText(t).toLowerCase();
      const exactFree = free.find(function (e) { return e.name && cleanText(e.name).toLowerCase() === cleanFree; });
      if (exactFree) return exactFree.id;
      const partialFree = free.find(function (e) {
        const nm = cleanText(e.name || '').toLowerCase();
        return nm.length >= 4 && cleanFree.indexOf(nm) !== -1;
      });
      if (partialFree) return partialFree.id;
    }
    for (const pair of EMOTE_NAME_MAP) {
      if (pair[0].test(t)) {
        if (list.length) {
          const exact = list.find(function (e) { return e.id === pair[1]; });
          if (exact) return exact.id;
        }
        return pair[1];
      }
    }
    // 3) البحث في كتالوج الإيموتات باسم الحركة نفسه (يُحوّل لبديل مجاني عند الحفظ)
    const clean = cleanText(t).toLowerCase();
    if (list.length && clean.length >= 2) {
      const exactName = list.find(function (e) { return e.name && cleanText(e.name).toLowerCase() === clean; });
      if (exactName) return exactName.id;
      const byToken = list.find(function (e) {
        const nm = cleanText(e.name || '').toLowerCase();
        return nm.length >= 3 && clean.indexOf(nm) !== -1;
      });
      if (byToken) return byToken.id;
    }
    return '';
  }

  function guessReaction(text) {
    const t = String(text || '').toLowerCase();
    if (/clap|تصفيق|صفق/.test(t)) return 'clap';
    if (/heart|حب|قلب/.test(t)) return 'heart';
    if (/thumbs|اعجاب|ابهام/.test(t)) return 'thumbs';
    if (/wink|غمز/.test(t)) return 'wink';
    return 'wave';
  }

  // استخراج كلمات الاستدعاء داخل النص المكتوب بأي صيغة
  function extractQuoted(s) {
    const out = [];
    const re = /[«"“'`]([^»"”'`]{1,60})[»"”'`]/g;
    let m;
    while ((m = re.exec(s))) {
      const v = m[1].trim();
      if (v) out.push(v);
    }
    return out;
  }

  function splitWords(str) {
    return String(str || '').split(/[،,؛;\n|\/]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function mergeWords(existingStr, newWords) {
    const base = splitWords(existingStr);
    splitWords(newWords).forEach(function (w) {
      const wn = normLoose(w);
      if (!wn) return;
      if (!base.some(function (x) { return normLoose(x) === wn; })) base.push(w);
    });
    return base.join('، ');
  }

  function resolveActionTarget(norm, emoteList) {
    if (/\b(ضيف|اضف|اضافة|ضف|add|give|انشئ|اعمل|سوي|اعملي)\b/.test(norm) && /\b(vip|في اي بي|مميز|premium)\b/.test(norm)) return 'addVip';
    if (/\b(ازل|حذف|احذف|شيل|remove|delete)\b/.test(norm) && /\b(vip|في اي بي|مميز)\b/.test(norm)) return 'removeVip';
    if (/\b(قائمه|قائمة|list|show)\b/.test(norm) && /\b(vip|في اي بي|مميز)\b/.test(norm)) return 'listVip';
    if (/\b(اضف|ضيف|add)\b/.test(norm) && /\b(مشرف|ادمن|admin|administrator)\b/.test(norm) && !/ازل|حذف|remove/.test(norm)) return 'addAdmin';
    if (/\b(ازل|حذف|احذف|remove)\b/.test(norm) && /\b(مشرف|ادمن|admin)\b/.test(norm)) return 'removeAdmin';
    if (/\b(جلب|اجلب|جيب|هات|fetch|bring)\b/.test(norm)) return 'fetch';
    if (/\b(ارجاع|ارجع|رجع|رجوع|return)\b/.test(norm)) return 'return';
    if (/\b(ضرب|اضرب|صفعه|صفعة|slap|hit)\b/.test(norm)) return 'hit';
    if (/\b(توقف|وقف|اوقف|stop)\b/.test(norm) && norm.length < 30) return 'stop';
    if (/\b(اوامر|مساعده|قائمه الاوامر|help)\b/.test(norm)) return 'help';
    if (/\b(فوق|صعود|ارفع|up)\b/.test(norm) && norm.length < 25) return 'up';
    if (/\b(تحت|نزول|انزل|down)\b/.test(norm) && norm.length < 25) return 'down';
    if (/\b(قلب|حب|تصفيق|موجه|غمز)\b/.test(norm) && /\b(تفاعل|ارسل|ابعث|عمل)\b/.test(norm)) return 'reaction';
    return null;
  }

  /**
   * التحليل الرئيسي للفكرة
   * @param {string} input النص الذي كتبه المستخدم
   * @param {object} opts { emotes: [...], config: {...}, previous: draft|null }
   */
  function analyze(input, opts) {
    opts = opts || {};
    const emoteList = opts.emotes || [];
    const cfg = opts.config || {};
    const prev = opts.previous || null;
    const raw = String(input || '').trim();
    const norm = normLoose(raw);
    const clarifyingReplies = [];

    // 0) إن كان المستخدم يرد على سؤال توضيحي سابق
    if (prev && prev.needs) {
      return resolveFollowUp(prev, raw, opts);
    }

    // 1) أولوية الاستيراد/المرادفات على أمر موجود
    if (/اضيف\s*(كلمات|مرادفات|مصطلحات|اسماء)|مرادفات|synonym|aliases/i.test(raw)) {
      return buildAddAliasDraft(raw, opts);
    }

    // 2) هل يطلب رقصة جديدة باسم معين؟
    const isDanceRequest = /رقصه|رقصه|رقصة|رقص|dance/i.test(raw) && !/اضافه لاعب|اضف في|مميز/i.test(raw);
    if (isDanceRequest || prev && prev.action === 'dance') {
      return buildDanceDraft(raw, opts);
    }

    // 3) الأفعال المعروفة (vip / admin / جلب / ضرب / توقف...)
    const targetAction = resolveActionTarget(norm, emoteList);
    if (targetAction) {
      const meta = KNOWN_ACTIONS.find(function (k) { return k.id === targetAction; }) || {};
      // استخراج كلمات الاستدعاء المكتوبة بين علامات تنصيص
      let quoted = extractQuoted(raw);
      // أو بعد «لما اكتب/لما يكتب ...» أو «بدل» أو «اسمه»
      const trig = extractTriggerPhrase(raw, quoted);
      const words = mergeWords('', trig || quoted.join('، '));
      const draft = {
        kind: 'alias',
        action: targetAction,
        actionLabel: meta.label || targetAction,
        words: words,
        emoteId: '',
        access: /للمالك|المالك فقط|owner only/i.test(raw) ? 'owner' : (/للمميزين|vip فقط|فقط vip/i.test(raw) ? 'vip' : 'public'),
        reply: '',
        summary: ''
      };
      if (!draft.words) {
        draft.needs = 'words';
        draft.summary = 'فهمت أنك تريد إضافة مصطلحات للأمر «' + draft.actionLabel + '». اكتب لي الكلمات التي تريد أن تستدعيه (مثلاً: ' + defaultExampleTrigger(targetAction) + ').';
      } else {
        draft.summary = summarizeDraft(draft);
      }
      return draft;
    }

    // 4) أمر جديد يؤدي فعلاً محدداً (همس / كلام في الروم / إيموت / إحداثيات / ردة فعل)
    const customDraft = tryBuildCustomDraft(raw, opts);
    if (customDraft) return customDraft;

    // 5) افتراضي ذكي: إن احتوى على إيموت أو كلمة رقصة/تحية => أمر مخصص برقصة/تفاعل/رسالة
    const eId = guessEmote(raw, emoteList);
    if (eId || /قلب|تصفيق|موجه|سلام|تحيه|مرحبا/i.test(raw)) {
      return tryBuildCustomDraft(raw, opts, eId);
    }

    return {
      kind: 'unknown',
      needs: 'clarify',
      summary: 'لم أتأكد من الفعل المطلوب بالضبط. قل لي مثلاً:\n• «ضيف أمر سلام يقول أهلاً وسهلاً» (رسالة)\n• «ضيف رقصة باسم نوم رقصتها idle-floorsleeping»\n• «ضيف كلمة تحية كمرادف للرقصة رقم 7»\n• «ضيف أمر مميزين يعرض قائمة VIP»',
      suggestions: ['ضيف رقصة باسم نوم 2 بإيموت idle-sleep', 'ضيف أمر سلام يرحب بالناس', 'اضف مرادف add vip للأمر مميز']
    };
  }

  function defaultExampleTrigger(action) {
    const map = { addVip: 'add vip، اضف مميز', removeVip: 'remove vip، ازل مميز', listVip: 'قائمة مميزين، vips', fetch: 'هات، fetch', stop: 'كفايه، stop now', hit: 'بوكس، punch' };
    return map[action] || 'صيغة جديدة';
  }

  function extractTriggerPhrase(raw, quoted) {
    if (quoted && quoted.length) return quoted.join('، ');
    const patterns = [
      /(?:لما|لما|عندما|اذا)\s+(?:اكتب|يكتب|قال|يقول)\s+([^،,.\n«]+?)(?:\s+(?:يقوم|يبقى|يفعل|يعمل|يسوي|سوي|يشتغل|يعمل ب|يؤدي)|[،,.\n]|$)/i,
      /اسم\s+(?:الرقصه|الأمر|الامر)\s+([^\s،,]+(?:\s+[^\s،,]+)?)/i,
      /باسم\s+([^\s،,]+(?:\s+[^\s،,]+)?)(?:\s|$)/i,
      /trigger\s*(?:is|:)?\s*([a-z0-9 _-]+)/i
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = raw.match(patterns[i]);
      if (m && m[1]) {
        let w = m[1].trim();
        // تنظيف الكلمات الزائدة في نهاية العبارة
        w = w.replace(/\s+(?:يقوم|يعمل|يفعل|يبقى|رقصه|رقصة|dance|command|امر|أمر)$/i, '').trim();
        if (w && w.split(/\s+/).length <= 4 && !/^(في|على|الى|الى|كذا)$/i.test(w)) return w;
      }
    }
    return '';
  }

  function buildDanceDraft(raw, opts) {
    const emoteList = opts.emotes || [];
    const cfg = opts.config || {};
    let emoteId = guessEmote(raw, emoteList);
    // رقم الرقصة الأساسية: «من رقصة 12» / «رقم الرقصة 12» / «برقم 12» / «رقم 12»
    let baseNumber = '';
    const dancesAll = Array.isArray(cfg.dances) ? cfg.dances : [];
    const numRefM = raw.match(/(?:من|على|نفس|رقم)\s*(?:ال)?(?:رقصه|رقصة|dance)?\s*(?:رقم)?\s*#?(\d{1,4})\b/i);
    if (numRefM) {
      const dd = dancesAll.find(function (x) { return String(x.words || '').split(/[،,]/)[0].trim() === String(Number(numRefM[1])); });
      if (dd && dd.emoteId) { emoteId = String(dd.emoteId); baseNumber = String(numRefM[1]); }
    }
    const quoted = extractQuoted(raw);
    let words = '';
    // استخراج «باسم X» أو «اسمها X» أو «X» بين تنصيص
    const mName = raw.match(/(?:باسم|اسمها|اسم\s+الرقصه|اسم\s+الرقصة|اسمه)\s+[«"'`]?([^«»"'`،,\n]+?)(?:\s+(?:بإيموت|بايمونت|بحركه|بحركة|بيمونت|يعمل|تكون|تكون هي|من\s+رقص|رقم\s*(?:ال)?(?:رقصه|رقصة)?|emote)|[،,.\n]|$)/i);
    if (mName) words = mName[1].trim();
    else if (quoted.length) words = quoted.join('، ');
    if (!words) words = extractTriggerPhrase(raw, []);
    // تنظيف أي لاحقة رقم من الاسم («جوست رقم 12» → «جوست»)
    words = String(words || '').replace(/\s*(?:رقم\s*(?:ال)?(?:رقصه|رقصة)?|من\s*(?:ال)?(?:رقصه|رقصة)|برقم)\s*#?\d{1,4}\s*$/i, '').trim();

    const hasDance = emoteId || /رقصه|رقصة|رقص|dance/i.test(raw);
    if (!words) {
      return {
        kind: 'dance', needs: 'name', emoteId: emoteId || '', baseNumber: baseNumber,
        summary: 'أكيد! أضيف رقصة تتكرر تلقائياً ولا تتوقف إلا بـ «توقف». ' + (emoteId ? ('اخترت الحركة: ' + emoteId + (baseNumber ? (' (رقم الرقصة ' + baseNumber + ')') : '') + '. ') : '') + 'بأي **اسم أو كلمة** تريد استدعاءها في الروم؟ (مثلاً: جوست، نوم سعيد، فرح)'
      };
    }
    if (!emoteId) {
      return {
        kind: 'dance', needs: 'emote', words: words, baseNumber: baseNumber,
        summary: 'ممتاز! الاسم الذي سيكتبه اللاعب هو «' + words + '». اكتب **رقم الرقصة** التي تريدها (مثلاً: 12) أو اسم الرقصة (مثل: ماكارينا، فلوس، نوم، جلوس) أو معرّفها مباشرة.'
      };
    }

    // اقتراح رقم تسلسلي غير مستخدم إن لم يطلب رقماً محدداً
    let wordsFinal = words;
    const numMatch = words.match(/^(\d{1,3})$/);
    const dances = Array.isArray(cfg.dances) ? cfg.dances : [];
    if (!numMatch) {
      const usedNums = new Set();
      dances.forEach(function (d) {
        String(d.words || '').split(/[،,]+/).forEach(function (w) {
          const n = Number(String(w).trim());
          if (n > 0 && /^\d+$/.test(String(w).trim())) usedNums.add(n);
        });
      });
      let nextNum = 1;
      while (usedNums.has(nextNum)) nextNum++;
      wordsFinal = words + '، ' + nextNum;
    }

    const draft = {
      kind: 'dance',
      words: wordsFinal,
      name: words,
      emoteId: emoteId,
      baseNumber: baseNumber,
      access: 'public',
      reply: '',
      repeat: true,
      summary: ''
    };
    draft.summary = summarizeDraft(draft);
    return draft;
  }

  function tryBuildCustomDraft(raw, opts, forcedEmote) {
    const emoteList = (opts && opts.emotes) || [];
    const norm = normLoose(raw);
    let replyMsg = '';
    const mSay = raw.match(/(?:يقول|تقول|يرد|ترد|يكتب\s+في\s+الشات|يرسل\s+رساله|رساله\s+تقول|رسالة\s+تقول)\s+[«"'`]?([^»"'`،,\n]+)[»"'`]?/i);
    if (mSay) replyMsg = mSay[1].trim();
    // «ضيف أمر ترحيب» بدون نص محدد -> اقتراح نص ترحيبي
    let emoteId = forcedEmote || '';
    if (!emoteId && /رقص|dance|حركه|حركة|اعمل|يعمل/i.test(raw)) emoteId = guessEmote(raw, emoteList);
    let reaction = '';
    if (/قلب|تفاعل|reaction|موجه|تصفيق|سلام|تحيه/i.test(raw) && !/vip|جلب|ضرب/i.test(raw)) reaction = guessReaction(raw);

    let quoted = extractQuoted(raw);
    let words = extractTriggerPhrase(raw, quoted);
    if (!words) {
      // محاولة قراءة الاسم بعد «أمر/امر» مباشرة
      const mAfterCmd = raw.match(/(?:أمر|امر|command)\s+[«"'`]?([^\s،,«»"'`]+(?:\s+[^\s،,«»"'`]+)?)/i);
      if (mAfterCmd) {
        const cand = mAfterCmd[1].replace(/\s+(?:يقول|يعمل|يؤدي|يرقص|يرسل|يضيف|يكتب)$/i, '').trim();
        if (cand && !/^(ضيف|اضف|جديد)$/i.test(cand)) words = cand;
      }
    }

    if (!replyMsg && !emoteId && !reaction) {
      if (/ترحيب|يرحب|welcome|ترحيبا/i.test(raw)) replyMsg = 'أهلاً وسهلاً بك يا {name} 🌹';
      else if (/شكر|thanks/i.test(raw)) replyMsg = 'العفو يا {name} 🤍';
    }

    if (!words || (!replyMsg && !emoteId && !reaction)) {
      const missingWords = !words;
      const missingWhat = !replyMsg && !emoteId && !reaction;
      let q = '';
      if (missingWords && missingWhat) q = 'اكتب لي: 1) الكلمة التي ستُكتب في الروم، و2) ماذا يفعل البوت عندها (يرقص أي رقصة / يقول أي جملة / يرسل أي تفاعل)؟';
      else if (missingWords) q = 'بأي **كلمة** يستدعي اللاعب هذا الأمر في الروم؟ اكتب الكلمة فقط.';
      else q = 'ماذا تريد أن يفعل البوت عند كتابة «' + words + '»؟ (مثلاً: يرقص ماكارينا، أو يقول أهلاً وسهلاً، أو يرسل تفاعل قلب)';
      return { kind: 'custom', needs: missingWords ? 'words' : 'what', words: words || '', emoteId: emoteId || '', reaction: reaction || '', reply: replyMsg || '', summary: q };
    }

    const draft = {
      kind: 'custom',
      words: words,
      name: words,
      emoteId: emoteId || '',
      reaction: reaction || '',
      reply: replyMsg || '',
      access: /للمالك|المالك فقط/i.test(raw) ? 'owner' : 'public',
      summary: ''
    };
    draft.summary = summarizeDraft(draft);
    return draft;
  }

  function buildAddAliasDraft(raw, opts) {
    const norm = normLoose(raw);
    const target = resolveActionTarget(norm) || 'addVip';
    const quoted = extractQuoted(raw);
    const words = mergeWords('', quoted.join('، ') || extractTriggerPhrase(raw, []));
    const meta = KNOWN_ACTIONS.find(function (k) { return k.id === target; }) || { label: target };
    if (!words) return { kind: 'alias', action: target, needs: 'words', summary: 'أعرف الأمر الذي تقصده (' + meta.label + '). اكتب لي المرادف/الكلمات الجديدة التي تريد إضافتها.' };
    const draft = { kind: 'alias', action: target, actionLabel: meta.label, words: words, access: 'public', summary: '' };
    draft.summary = summarizeDraft(draft);
    return draft;
  }

  function resolveFollowUp(prev, raw, opts) {
    const next = Object.assign({}, prev);
    const wordsRaw = raw.trim();
    delete next.needs;

    if (prev.needs === 'words' || prev.needs === 'name') {
      const extracted = extractQuoted(raw).join('، ') || extractTriggerPhrase(raw, []);
      next.words = extracted || wordsRaw.replace(/^[:：\s]+/, '').trim();
      if (prev.kind === 'dance') next.name = next.words;
    } else if (prev.needs === 'emote') {
      let emoteId = guessEmote(raw, (opts && opts.emotes) || []);
      const cfg0 = (opts && opts.config) || {};
      const numOnly = String(raw || '').match(/(?:رقم\s*)?(\d{1,4})/);
      if (numOnly) {
        const dd = (cfg0.dances || []).find(function (x) { return String(x.words || '').split(/[،,]/)[0].trim() === String(Number(numOnly[1])); });
        if (dd && dd.emoteId) { emoteId = String(dd.emoteId); next.baseNumber = String(numOnly[1]); }
      }
      if (!emoteId) {
        return Object.assign({}, prev, { summary: 'لم أتعرف على الرقصة «' + raw + '». اكتب **رقم الرقصة** (مثل: 12) أو اسم رقصة معروفة (مثل: ماكارينا، فلوس، نوم) أو معرّفها مثل dance-macarena.' });
      }
      next.emoteId = emoteId;
      // إضافة رقم غير مستخدم
      const cfg = (opts && opts.config) || {};
      const usedNums = new Set();
      (cfg.dances || []).forEach(function (d) {
        String(d.words || '').split(/[،,]+/).forEach(function (w) { const n = Number(String(w).trim()); if (n > 0 && /^\d+$/.test(String(w).trim())) usedNums.add(n); });
      });
      let n = 1; while (usedNums.has(n)) n++;
      next.words = next.words + '، ' + n;
    } else if (prev.needs === 'what') {
      const emoteId = guessEmote(raw, (opts && opts.emotes) || []);
      if (emoteId && /رقص|dance|رقصة|حركه/i.test(raw)) next.emoteId = emoteId;
      else if (emoteId && !next.reply) next.emoteId = emoteId;
      if (/قلب|تصفيق|موجه|reaction|تفاعل/i.test(raw) && !next.emoteId) next.reaction = guessReaction(raw);
      if (!next.emoteId && !next.reaction) {
        const cleaned = raw.replace(/^(?:يرد|ترد|يقول|تقول|يرسل|ان\s+يقول)\s+/i, '').trim();
        next.reply = cleaned;
      }
    } else if (prev.needs === 'clarify') {
      return analyze(raw, opts);
    }

    if (!next.words) {
      next.needs = 'words';
      next.summary = 'اكتب الكلمة (أو الكلمات مفصولة بفاصلة) التي تريد استخدامها للاستدعاء.';
      return next;
    }
    if (next.kind === 'dance' && !next.emoteId) {
      next.needs = 'emote';
      next.summary = 'جميل! الاسم «' + next.words + '». الآن اكتب الرقصة (مثل ماكارينا أو معرّفها dance-macarena).';
      return next;
    }
    next.summary = summarizeDraft(next);
    return next;
  }

  function summarizeDraft(d) {
    if (d.kind === 'dance') {
      return '💃 **سأضيف رقصة جديدة مكرّرة** (تستمر بلا توقف حتى كتابة «توقف»):\n• كلمات الاستدعاء: `' + d.words + '`\n• الحركة: `' + d.emoteId + '`\n• الوصول: ' + (d.access === 'owner' ? 'المالك فقط' : d.access === 'vip' ? 'VIP فقط' : 'للجميع') + '\n\nاضغط «✅ تأكيد وإضافة» أو اكتب تعديلك بأي جملة (مثل: غيّر الاسم إلى فرح).';
    }
    if (d.kind === 'alias') {
      return '🏷️ **سأضيف مصطلحات جديدة لأمر موجود مع بقاء مصطلحاته القديمة كما هي:**\n• الأمر الأصلي: ' + (d.actionLabel || d.action) + '\n• المصطلحات الجديدة: `' + d.words + '`\n\nملاحظة: يعمل الأمر عند كتابته وحده (أو متبوعاً باسم الشخص مثل `' + d.words.split(/[،,]/)[0].trim() + ' AmjedKd`) وبصيغته المقلوبة أيضاً.\n\nاضغط «✅ تأكيد وإضافة» لتطبيقها فوراً.';
    }
    const bits = [];
    if (d.emoteId) bits.push('رقصة/إيموت `' + d.emoteId + '` مكرّر' + (/^(dance-|idle|emote)/.test(d.emoteId) ? '' : ''));
    if (d.reaction) bits.push('تفاعل `' + d.reaction + '`');
    if (d.reply) bits.push('رسالة: «' + d.reply + '»');
    return '✨ **سأضيف أمراً جديداً:**\n• كلمات الاستدعاء: `' + d.words + '`\n• عند كتابته يقوم بـ: ' + bits.join(' + ') + '\n• الوصول: ' + (d.access === 'owner' ? 'المالك فقط' : 'للجميع') + '\n\nاضغط «✅ تأكيد وإضافة» أو اكتب تعديلاً مثل «غير الرسالة إلى ...».';
  }

  return {
    cleanText: cleanText,
    normLoose: normLoose,
    DEFAULT_ADMIN_ALIASES: DEFAULT_ADMIN_ALIASES,
    DEFAULT_ACTION_EXTRA: DEFAULT_ACTION_EXTRA,
    KNOWN_ACTIONS: KNOWN_ACTIONS,
    guessEmote: guessEmote,
    extractQuoted: extractQuoted,
    splitWords: splitWords,
    mergeWords: mergeWords,
    analyze: analyze,
    summarizeDraft: summarizeDraft
  };
});
