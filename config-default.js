/* الإعدادات الافتراضية للوحة التحكم — كل شيء قابل للتعديل من الموقع */
window.DEFAULT_CONFIG = {
  bot: {
    name: 'بوت الروم',
    ownerUsername: 'AmjedKd',
    token: '',
    roomId: '',
    welcomeMessage: 'أهلاً بك! اكتب مساعدة لمعرفة أوامر الروم 🎉',
    helpTitle: '📋 أوامر البوت'
  },
  settings: {
    prefix: '',
    replyMode: 'smart',        // smart | whisper | chat | off
    cooldownMs: 600,
    permissionsMode: 'everyone', // everyone | byUser
    ownerAlwaysAllowed: true,
    allowedUsers: '',
    userPermissions: [],
    botAdmins: [],             // يتحكمون بالأوامر الحساسة داخل اللعبة (يحددهم المالك/AmjedKd فقط)
    vipUsers: [],              // VIP للانتقالات الخاصة فقط (لا يتحكمون بالبوت)
    autoRestart: true,
    welcomeOnJoin: true,
    ignoreWhispers: false,
    helpWords: 'مساعدة، help، أوامر',
    danceAliases: 'رقصة، رقص، dance',
    teleportAliases: 'انتقل، اذهب، tp، go',
    logPayloads: false
  },
  movement: {
    enabled: true,
    sensitive: false,
    access: 'public',          // public | vip
    upWords: 'فوق، up، ↑، طلعني',
    downWords: 'تحت، down، ↓، نزلني',
    relative: true,
    stepY: 2,
    minY: 0,
    maxY: 60,
    upTarget: { x: 0, y: 4, z: 0, facing: 'FrontRight' },
    downTarget: { x: 0, y: 0, z: 0, facing: 'FrontRight' },
    teleportEmoteId: 'emote-teleporting',
    upReply: 'تم رفعك لأعلى ⬆️',
    downReply: 'تم إنزالك لأسفل ⬇️'
  },
  dances: [
    { id: 'd1', name: 'Macarena', emoteId: 'dance-macarena', words: '1، ماكارينا', reply: '', enabled: true },
    { id: 'd2', name: 'Floss', emoteId: 'dance-floss', words: '2، فلوس', reply: '', enabled: true },
    { id: 'd3', name: 'Gangnam Style', emoteId: 'emote-gangnam', words: '3، غانغنام', reply: '', enabled: true },
    { id: 'd4', name: 'Breakdance', emoteId: 'dance-breakdance', words: '4، بريكدانس', reply: '', enabled: true },
    { id: 'd5', name: 'Harlem Shake', emoteId: 'emote-harlemshake', words: '5، هارلم', reply: '', enabled: true },
    { id: 'd6', name: 'Moonwalk', emoteId: 'emote-gordonshuffle', words: '6، مون ووك', reply: '', enabled: true },
    { id: 'd7', name: 'Dab', emoteId: 'emote-dab', words: '7، داب', reply: '', enabled: true },
    { id: 'd8', name: 'TikTok Dance', emoteId: 'dance-tiktok4', words: '8، تيك توك', reply: '', enabled: true },
    { id: 'd9', name: 'Robot', emoteId: 'emote-robot', words: '9، روبوت', reply: '', enabled: true },
    { id: 'd10', name: 'Happy', emoteId: 'emote-happy', words: '10، سعيد', reply: '', enabled: true }
  ],
  destinations: [
    { id: 't1', name: 'المدخل', words: 'مدخل، 0', x: 0, y: 0, z: 0, facing: 'FrontRight', reply: 'وصلت للمدخل 🚪', access: 'public', enabled: true },
    { id: 't2', name: 'الطابق الثاني', words: 'ط2، الثاني', x: 0, y: 4, z: 0, facing: 'FrontRight', reply: 'وصلت للطابق الثاني ⬆️', access: 'public', enabled: true },
    { id: 't3', name: 'الطابق الثالث', words: 'ط3، الثالث', x: 0, y: 8, z: 0, facing: 'FrontRight', reply: 'وصلت للطابق الثالث ⬆️', access: 'public', enabled: true },
    { id: 't4', name: 'ركن الدي جي', words: 'ديجي، dj', x: 12, y: 0, z: 12, facing: 'FrontLeft', reply: 'وصلت لركن الدي جي 🎧', access: 'public', enabled: true }
  ],
  customCommands: [
    { id: 'c1', name: 'تحية', words: 'اهلا، أهلا، hi، hello', reply: 'أهلاً وسهلاً بك في الروم! 💖', reaction: 'wave', emoteId: '', roomId: '', x: '', y: '', z: '', facing: 'FrontRight', enabled: true }
  ]
};
