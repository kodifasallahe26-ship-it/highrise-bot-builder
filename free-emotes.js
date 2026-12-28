/* ============================================================================
 * free-emotes.js — القائمة البيضاء الثابتة للإيموتات المجانية 100% في Highrise
 * مُتحقَّق منها من السيرفر الرسمي webapi.highrise.game/items/{id}:
 *   acquisition_cost === 0  &&  category === 'emote'
 *   && auth === 'public' في emotes.js  &&  مدعومة من بوتات Highrise
 * لا تحتاج أي اتصال بالإنترنت وقت التشغيل.
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.FREE_EMOTES = factory().FREE_EMOTES;
    root.FREE_EMOTE_MAP = factory().FREE_EMOTE_MAP;
    root.FREE_EMOTES_API = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FREE_EMOTES = [
    { id: 'idle-loop-sitfloor', name: 'Sit', ar: 'جلوس', duration: 21.7 },
    { id: 'emote-tired', name: 'Tired', ar: 'تعبان / نوم', duration: 4.4 },
    { id: 'idle-enthusiastic', name: 'Enthused', ar: 'حماس', duration: 15.2 },
    { id: 'emote-yes', name: 'Yes', ar: 'نعم', duration: 1.9 },
    { id: 'emote-wave', name: 'The Wave', ar: 'موجة', duration: 2.5 },
    { id: 'emote-snowball', name: 'Snowball Fight!', ar: 'كرات الثلج', duration: 4.6 },
    { id: 'emote-snowangel', name: 'Snow Angel', ar: 'ملاك الثلج', duration: 5.5 },
    { id: 'emote-sad', name: 'Sad', ar: 'حزين', duration: 5.4 },
    { id: 'emote-no', name: 'No', ar: 'لا', duration: 2.3 },
    { id: 'emote-model', name: 'Model', ar: 'بوز موديل', duration: 5.9 },
    { id: 'emote-laughing', name: 'Laugh', ar: 'ضحك', duration: 2.5 },
    { id: 'emote-kiss', name: 'Kiss', ar: 'بوسة', duration: 2.4 },
    { id: 'emote-hot', name: 'Sweating', ar: 'تعرق', duration: 4.4 },
    { id: 'emote-hello', name: 'Hello', ar: 'أهلا', duration: 2.5 },
    { id: 'emote-greedy', name: 'Greedy Emote', ar: 'طماع', duration: 4.2 },
    { id: 'emote-curtsy', name: 'Curtsy', ar: 'انحناءة', duration: 2.2 },
    { id: 'emote-confused', name: 'Confusion', ar: 'حيرة', duration: 8.1 },
    { id: 'emote-charging', name: 'Charging', ar: 'شحن طاقة', duration: 7.6 },
    { id: 'emote-bow', name: 'Bow', ar: 'انحناء', duration: 2.8 },
    { id: 'emoji-thumbsup', name: 'Thumbs Up', ar: 'إعجاب', duration: 2.3 },
    { id: 'emoji-gagging', name: 'Tummy Ache', ar: 'ألم بطن', duration: 5.7 },
    { id: 'emoji-celebrate', name: 'Raise The Roof', ar: 'احتفال', duration: 3.0 },
    { id: 'emoji-angry', name: 'Angry', ar: 'غاضب', duration: 6.4 },
    { id: 'dance-tiktok8', name: 'Savage Dance', ar: 'رقصة سافج', duration: 10.2 },
    { id: 'dance-tiktok2', name: "Don't Start Now", ar: 'رقصة تيك توك 2', duration: 10.0 },
    { id: 'dance-shoppingcart', name: "Let's Go Shopping", ar: 'تسوق', duration: 3.7 },
    { id: 'dance-russian', name: 'Russian Dance', ar: 'رقصة روسية', duration: 9.6 },
    { id: 'dance-macarena', name: 'Macarena', ar: 'ماكارينا', duration: 11.7 },
    { id: 'dance-blackpink', name: 'K-Pop Dance', ar: 'كي بوب', duration: 6.4 },
    { id: 'emote-shy', name: 'Shy', ar: 'خجل', duration: 4.5 }
  ];

  const FREE_EMOTE_MAP = Object.create(null);
  FREE_EMOTES.forEach(function (e) { FREE_EMOTE_MAP[e.id] = e; });

  // بادئات/أنماط تُعرف أنها ملصقات أو أدوات أو حزم مدفوعة وليست رقصات حرة للجميع
  const KNOWN_PAID_PATTERNS = [
    /^emoji-/, /^fishing-/, /^mining-/, /^emote-swing-/i, /^emote-pose/,
    /punkandlaces/i, /bloomify/i, /threadexchange/i, /jewelrise/i, /sicklycute/i,
    /springsun/i, /sugarbite/i, /offdutyangels/i, /rainstruck/i, /^profile-/,
    /^run-/, /^walk-/, /^hcc-/
  ];

  function isFreeEmote(id) {
    return Object.prototype.hasOwnProperty.call(FREE_EMOTE_MAP, String(id || ''));
  }

  function isKnownNonFree(id) {
    const s = String(id || '');
    if (!s || isFreeEmote(s)) return false;
    return KNOWN_PAID_PATTERNS.some(function (re) { return re.test(s); });
  }

  // بديل مجاني ثابت وحتمي لأي معرّف (نفس المعرّف يعطي دائماً نفس البديل)
  function pickFreeReplacement(seed, avoidId) {
    const s = String(seed == null ? '' : seed);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const start = Math.abs(h) % FREE_EMOTES.length;
    for (let k = 0; k < FREE_EMOTES.length; k++) {
      const cand = FREE_EMOTES[(start + k) % FREE_EMOTES.length].id;
      if (cand !== avoidId) return cand;
    }
    return FREE_EMOTES[0].id;
  }

  function guardFreeEmote(id, seed) {
    if (isFreeEmote(id)) return String(id);
    return pickFreeReplacement(seed != null ? seed : id, id);
  }

  return {
    FREE_EMOTES: FREE_EMOTES,
    FREE_EMOTE_MAP: FREE_EMOTE_MAP,
    KNOWN_PAID_PATTERNS: KNOWN_PAID_PATTERNS,
    isFreeEmote: isFreeEmote,
    isKnownNonFree: isKnownNonFree,
    pickFreeReplacement: pickFreeReplacement,
    guardFreeEmote: guardFreeEmote
  };
});
