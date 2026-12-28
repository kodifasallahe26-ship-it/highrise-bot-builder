window.DEFAULT_CONFIG = {
  "bot": {
    "name": "بوت الروم",
    "ownerUsername": "AmjedKd",
    "token": "",
    "roomId": "",
    "welcomeMessage": "أهلاً بك يا {name} 👋 مرحباً في الروم! اكتب «اوامر» لمعرفة أوامر البوت 🎉",
    "helpTitle": "📋 أوامر البوت"
  },
  "settings": {
    "prefix": "",
    "replyMode": "smart",
    "cooldownMs": 250,
    "permissionsMode": "everyone",
    "ownerAlwaysAllowed": true,
    "allowedUsers": "",
    "userPermissions": [],
    "botAdmins": [
      "AmjedKd"
    ],
    "vipUsers": [],
    "autoRestart": true,
    "welcomeOnJoin": true,
    "ignoreWhispers": false,
    "helpWords": "مساعدة، help، أوامر، اوامر، قائمة الاوامر، ساعدني، رماوا",
    "danceAliases": "رقصة، رقص، dance",
    "teleportAliases": "انتقال، انتقل، اذهب، tp، go، روح",
    "logPayloads": false,
    "actionCommands": {
      "fetch": { "words": "جلب، اجلب، جيب، fetch, bring", "access": "public", "enabled": true },
      "return": { "words": "ارجاع، ارجع، رجع، رجوع، return, back", "access": "public", "enabled": true },
      "hit": { "words": "ضرب، اضرب، صفعة، صفعه، slap, hit", "access": "public", "enabled": true, "actorEmoteId": "emote-slap", "victimEmoteId": "emote-deathdrop" }
    },
    "stopWords": "توقف، stop، 0، وقف، ايقاف، إيقاف، كفو، خلاص، اوقف، اوقف الرقصة، فقوت، halt، cancel",
    "welcomeWhisper": false
  },
  "movement": {
    "enabled": true,
    "sensitive": false,
    "access": "public",
    "upWords": "فوق، up، ↑، طلعني",
    "downWords": "تحت، down، ↓، نزلني",
    "relative": true,
    "stepY": 2,
    "minY": 0,
    "maxY": 60,
    "upTarget": {
      "x": 0,
      "y": 4,
      "z": 0,
      "facing": "FrontRight"
    },
    "downTarget": {
      "x": 0,
      "y": 0,
      "z": 0,
      "facing": "FrontRight"
    },
    "teleportEmote": false, "teleportEmoteId": "emote-teleporting",
    "upReply": "تم رفعك لأعلى ⬆️",
    "downReply": "تم إنزالك لأسفل ⬇️"
  },
  "dances": [
    {
      "id": "d1",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "1، ماكارينا",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d3",
      "name": "Gangnam Style",
      "emoteId": "emote-gangnam",
      "words": "2، غانغنام",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d5",
      "name": "Harlem Shake",
      "emoteId": "emote-harlemshake",
      "words": "3، هارلم",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d6",
      "name": "Moonwalk",
      "emoteId": "emote-gordonshuffle",
      "words": "4، مون ووك",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d7",
      "name": "Dab",
      "emoteId": "emote-dab",
      "words": "5، داب",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d9",
      "name": "Robot",
      "emoteId": "emote-robot",
      "words": "6، روبوت",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d10",
      "name": "Happy",
      "emoteId": "emote-happy",
      "words": "7، سعيد",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgto7yw",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "8، Yes",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgte23f",
      "name": "I Believe I Can Fly",
      "emoteId": "emote-wings",
      "words": "9، I Believe I Can Fly",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgunhva",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "10، The Wave",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur65b",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "11، Tired",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugjv3",
      "name": "Think",
      "emoteId": "emote-think",
      "words": "12، Think",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutj44",
      "name": "Theatrical",
      "emoteId": "emote-theatrical",
      "words": "13، Theatrical",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguyojk",
      "name": "Tap Dance",
      "emoteId": "emote-tapdance",
      "words": "14، Tap Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupftk",
      "name": "Super Run",
      "emoteId": "emote-superrun",
      "words": "15، Super Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufp9f",
      "name": "Super Punch",
      "emoteId": "emote-superpunch",
      "words": "16، Super Punch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguhd3j",
      "name": "Sumo Fight",
      "emoteId": "emote-sumo",
      "words": "17، Sumo Fight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgujwph",
      "name": "Thumb Suck",
      "emoteId": "emote-suckthumb",
      "words": "18، Thumb Suck",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgudn1c",
      "name": "Splits Drop",
      "emoteId": "emote-splitsdrop",
      "words": "19، Splits Drop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguaysy",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "20، Snowball Fight!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu1gpn",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
      "words": "21، Snow Angel",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgucmf4",
      "name": "Secret Handshake",
      "emoteId": "emote-secrethandshake",
      "words": "22، Secret Handshake",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvj9y",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "23، Sad",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguoj9m",
      "name": "Rope Pull",
      "emoteId": "emote-ropepull",
      "words": "24، Rope Pull",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvj4t",
      "name": "Roll",
      "emoteId": "emote-roll",
      "words": "25، Roll",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgusx3j",
      "name": "ROFL!",
      "emoteId": "emote-rofl",
      "words": "26، ROFL!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguglpu",
      "name": "Rainbow",
      "emoteId": "emote-rainbow",
      "words": "27، Rainbow",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2mf8",
      "name": "Proposing",
      "emoteId": "emote-proposing",
      "words": "28، Proposing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguk4kw",
      "name": "Peekaboo!",
      "emoteId": "emote-peekaboo",
      "words": "29، Peekaboo!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufsgx",
      "name": "Peace",
      "emoteId": "emote-peace",
      "words": "30، Peace",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguizrr",
      "name": "Panic",
      "emoteId": "emote-panic",
      "words": "31، Panic",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgumx8a",
      "name": "No",
      "emoteId": "emote-no",
      "words": "32، No",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgue6gj",
      "name": "Ninja Run",
      "emoteId": "emote-ninjarun",
      "words": "33، Ninja Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu19ts",
      "name": "Night Fever",
      "emoteId": "emote-nightfever",
      "words": "34، Night Fever",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguqlrg",
      "name": "Monster Fail",
      "emoteId": "emote-monster_fail",
      "words": "35، Monster Fail",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguh4qx",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "36، Model",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgunx4x",
      "name": "Level Up!",
      "emoteId": "emote-levelup",
      "words": "37، Level Up!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgubobj",
      "name": "Amused",
      "emoteId": "emote-laughing2",
      "words": "38، Amused",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu8z0u",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "39، Laugh",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguodka",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "40، Kiss",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3et2",
      "name": "Super Kick",
      "emoteId": "emote-kicking",
      "words": "41، Super Kick",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4gbb",
      "name": "Jump",
      "emoteId": "emote-jumpb",
      "words": "42، Jump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguespp",
      "name": "Judo Chop",
      "emoteId": "emote-judochop",
      "words": "43، Judo Chop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu1dyz",
      "name": "Imaginary Jetpack",
      "emoteId": "emote-jetpack",
      "words": "44، Imaginary Jetpack",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu5wb6",
      "name": "Hug Yourself",
      "emoteId": "emote-hugyourself",
      "words": "45، Hug Yourself",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupvwe",
      "name": "Sweating",
      "emoteId": "emote-hot",
      "words": "46، Sweating",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgud40i",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "47، Hello",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2bj5",
      "name": "Handstand",
      "emoteId": "emote-handstand",
      "words": "48، Handstand",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguilvx",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "49، Greedy Emote",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgusi1d",
      "name": "Ghost Float",
      "emoteId": "emote-ghost-idle",
      "words": "50، Ghost Float",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3vvd",
      "name": "Faint",
      "emoteId": "emote-fainting",
      "words": "51، Faint",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzg00",
      "name": "Clumsy",
      "emoteId": "emote-fail2",
      "words": "52، Clumsy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu7196",
      "name": "Fall",
      "emoteId": "emote-fail1",
      "words": "53، Fall",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugqah",
      "name": "Face Palm",
      "emoteId": "emote-exasperatedb",
      "words": "54، Face Palm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgumnb5",
      "name": "Exasperated",
      "emoteId": "emote-exasperated",
      "words": "55، Exasperated",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgul84p",
      "name": "Elbow Bump",
      "emoteId": "emote-elbowbump",
      "words": "56، Elbow Bump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguj54g",
      "name": "Disco",
      "emoteId": "emote-disco",
      "words": "57، Disco",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutjn4",
      "name": "Blast Off",
      "emoteId": "emote-disappear",
      "words": "58، Blast Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguipsi",
      "name": "Faint Drop",
      "emoteId": "emote-deathdrop",
      "words": "59، Faint Drop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulqxq",
      "name": "Collapse",
      "emoteId": "emote-death2",
      "words": "60، Collapse",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguu7m2",
      "name": "Revival",
      "emoteId": "emote-death",
      "words": "61، Revival",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgun4gm",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "62، Curtsy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguqrh2",
      "name": "Confusion",
      "emoteId": "emote-confused",
      "words": "63، Confusion",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzdft",
      "name": "Cold",
      "emoteId": "emote-cold",
      "words": "64، Cold",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgum57w",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "65، Charging",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugiwy",
      "name": "Bunny Hop",
      "emoteId": "emote-bunnyhop",
      "words": "66، Bunny Hop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguqm7v",
      "name": "Bow",
      "emoteId": "emote-bow",
      "words": "67، Bow",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur4lp",
      "name": "Boo",
      "emoteId": "emote-boo",
      "words": "68، Boo",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguosmo",
      "name": "Home Run!",
      "emoteId": "emote-baseball",
      "words": "69، Home Run!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur7cc",
      "name": "Falling Apart",
      "emoteId": "emote-apart",
      "words": "70، Falling Apart",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9ebz",
      "name": "Vogue Hands",
      "emoteId": "dance-voguehands",
      "words": "71، Vogue Hands",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu79qh",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "72، Savage Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu8df2",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "73، Don't Start Now",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguyuo7",
      "name": "Smoothwalk",
      "emoteId": "dance-smoothwalk",
      "words": "74، Smoothwalk",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu39xg",
      "name": "Ring on It",
      "emoteId": "dance-singleladies",
      "words": "75، Ring on It",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgucs3p",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "76، Let's Go Shopping",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6pl0",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "77، Russian Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu1lvi",
      "name": "Orange Juice Dance",
      "emoteId": "dance-orangejustice",
      "words": "78، Orange Juice Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgumkcs",
      "name": "Rock Out",
      "emoteId": "dance-metal",
      "words": "79، Rock Out",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu78ye",
      "name": "Hands in the Air",
      "emoteId": "dance-handsup",
      "words": "80، Hands in the Air",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgueya2",
      "name": "Duck Walk",
      "emoteId": "dance-duckwalk",
      "words": "81، Duck Walk",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguln7t",
      "name": "K-Pop Dance",
      "emoteId": "dance-blackpink",
      "words": "82، K-Pop Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguyuhs",
      "name": "Push Ups",
      "emoteId": "dance-aerobics",
      "words": "83، Push Ups",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufp16",
      "name": "Hyped",
      "emoteId": "emote-hyped",
      "words": "84، Hyped",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc1qn",
      "name": "Jinglebell",
      "emoteId": "dance-jinglebell",
      "words": "85، Jinglebell",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgui2l1",
      "name": "Attention",
      "emoteId": "emote-attention",
      "words": "86، Attention",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguarr4",
      "name": "Astronaut",
      "emoteId": "emote-astronaut",
      "words": "87، Astronaut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgue530",
      "name": "Dance Zombie",
      "emoteId": "dance-zombie",
      "words": "88، Dance Zombie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4411",
      "name": "Heart Eyes",
      "emoteId": "emote-hearteyes",
      "words": "89، Heart Eyes",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguz1p1",
      "name": "Swordfight",
      "emoteId": "emote-swordfight",
      "words": "90، Swordfight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc330",
      "name": "Heart Fingers",
      "emoteId": "emote-heartfingers",
      "words": "91، Heart Fingers",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguho4y",
      "name": "Heart Shape",
      "emoteId": "emote-heartshape",
      "words": "92، Heart Shape",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgud2s5",
      "name": "Hug",
      "emoteId": "emote-hug",
      "words": "93، Hug",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgujpmq",
      "name": "Embarrassed",
      "emoteId": "emote-embarrassed",
      "words": "94، Embarrassed",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgua27e",
      "name": "Float",
      "emoteId": "emote-float",
      "words": "95، Float",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgug4yj",
      "name": "Telekinesis",
      "emoteId": "emote-telekinesis",
      "words": "96، Telekinesis",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupwxb",
      "name": "Sexy dance",
      "emoteId": "dance-sexy",
      "words": "97، Sexy dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6qs9",
      "name": "Puppet",
      "emoteId": "emote-puppet",
      "words": "98، Puppet",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu42wt",
      "name": "Penguin dance",
      "emoteId": "dance-pinguin",
      "words": "99، Penguin dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9by5",
      "name": "Creepy puppet",
      "emoteId": "dance-creepypuppet",
      "words": "100، Creepy puppet",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgued4i",
      "name": "Sleigh",
      "emoteId": "emote-sleigh",
      "words": "101، Sleigh",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzvyp",
      "name": "Maniac",
      "emoteId": "emote-maniac",
      "words": "102، Maniac",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutyax",
      "name": "Energy Ball",
      "emoteId": "emote-energyball",
      "words": "103، Energy Ball",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurq3w",
      "name": "Cute",
      "emoteId": "emote-cute",
      "words": "104، Cute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugjoe",
      "name": "TikTok Dance 9",
      "emoteId": "dance-tiktok9",
      "words": "105، TikTok Dance 9",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguocer",
      "name": "Weird Dance",
      "emoteId": "dance-weird",
      "words": "106، Weird Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguq3c1",
      "name": "TikTok Dance 10",
      "emoteId": "dance-tiktok10",
      "words": "107، TikTok Dance 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu08vn",
      "name": "Pose 7",
      "emoteId": "emote-pose7",
      "words": "108، Pose 7",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguuf5y",
      "name": "Pose 8",
      "emoteId": "emote-pose8",
      "words": "109، Pose 8",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguh8fe",
      "name": "Pose 1",
      "emoteId": "emote-pose1",
      "words": "110، Pose 1",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3yj9",
      "name": "Pose 3",
      "emoteId": "emote-pose3",
      "words": "111، Pose 3",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4fg7",
      "name": "Pose 5",
      "emoteId": "emote-pose5",
      "words": "112، Pose 5",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3nxj",
      "name": "Cutey",
      "emoteId": "emote-cutey",
      "words": "113، Cutey",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3vx7",
      "name": "Punk Guitar",
      "emoteId": "emote-punkguitar",
      "words": "114، Punk Guitar",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgunr64",
      "name": "Zombie Run",
      "emoteId": "emote-zombierun",
      "words": "115، Zombie Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurqj1",
      "name": "Fashionista",
      "emoteId": "emote-fashionista",
      "words": "116، Fashionista",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2c7y",
      "name": "Gravity",
      "emoteId": "emote-gravity",
      "words": "117، Gravity",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc5md",
      "name": "Ice Cream Dance",
      "emoteId": "dance-icecream",
      "words": "118، Ice Cream Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguaou7",
      "name": "Wrong Dance",
      "emoteId": "dance-wrong",
      "words": "119، Wrong Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguosr1",
      "name": "Advanced Shy",
      "emoteId": "emote-shy2",
      "words": "120، Advanced Shy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguz5y5",
      "name": "Anime Dance",
      "emoteId": "dance-anime",
      "words": "121، Anime Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu10qf",
      "name": "Kawaii",
      "emoteId": "dance-kawai",
      "words": "122، Kawaii",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguao3y",
      "name": "Ice Skating",
      "emoteId": "emote-iceskating",
      "words": "123، Ice Skating",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6u3h",
      "name": "SurpriseBig",
      "emoteId": "emote-pose6",
      "words": "124، SurpriseBig",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3g6q",
      "name": "Celebration Step",
      "emoteId": "emote-celebrationstep",
      "words": "125، Celebration Step",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzj3c",
      "name": "Creepycute",
      "emoteId": "emote-creepycute",
      "words": "126، Creepycute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur0h7",
      "name": "Frustrated",
      "emoteId": "emote-frustrated",
      "words": "127، Frustrated",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu79qg",
      "name": "Pose 10",
      "emoteId": "emote-pose10",
      "words": "128، Pose 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguu3wq",
      "name": "Star gazing",
      "emoteId": "emote-stargazer",
      "words": "129، Star gazing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguj3o2",
      "name": "Slap",
      "emoteId": "emote-slap",
      "words": "130، Slap",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurtuu",
      "name": "Boxer",
      "emoteId": "emote-boxer",
      "words": "131، Boxer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2ize",
      "name": "Shrink",
      "emoteId": "emote-shrink",
      "words": "132، Shrink",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgudeys",
      "name": "Ditzy Pose",
      "emoteId": "emote-pose9",
      "words": "133، Ditzy Pose",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguwt5j",
      "name": "Teleporting",
      "emoteId": "emote-teleporting",
      "words": "134، Teleporting",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguwvfy",
      "name": "Touch",
      "emoteId": "dance-touch",
      "words": "135، Touch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvqd6",
      "name": "This Is For You",
      "emoteId": "emote-gift",
      "words": "136، This Is For You",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzdjn",
      "name": "Push it",
      "emoteId": "dance-employee",
      "words": "137، Push it",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupsd6",
      "name": "Come Here",
      "emoteId": "emote-offdutyangels-comehere",
      "words": "138، Come Here",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufdvk",
      "name": "Back Off",
      "emoteId": "emote-offdutyangels-backoff",
      "words": "139، Back Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguk9g0",
      "name": "Sweet Strike",
      "emoteId": "emote-sugarbite-pose1",
      "words": "140، Sweet Strike",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgub3lx",
      "name": "Sweet Fix",
      "emoteId": "emote-sugarbite-pose2",
      "words": "141، Sweet Fix",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu751u",
      "name": "Sweet Lure",
      "emoteId": "emote-sugarbite-pose3",
      "words": "142، Sweet Lure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgubltb",
      "name": "Storm Groove",
      "emoteId": "emote-rainstruck-success",
      "words": "143، Storm Groove",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3b4q",
      "name": "Storm Mood",
      "emoteId": "emote-rainstruck-fail",
      "words": "144، Storm Mood",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguh36x",
      "name": "Midnight Poise",
      "emoteId": "emote-pose-goth1",
      "words": "145، Midnight Poise",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2cgh",
      "name": "Midnight Strut",
      "emoteId": "emote-pose-goth2",
      "words": "146، Midnight Strut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufev7",
      "name": "Midnight Allure",
      "emoteId": "emote-pose-goth3",
      "words": "147، Midnight Allure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgue55j",
      "name": "Daydreaming",
      "emoteId": "emote-idle-daydreaming",
      "words": "148، Daydreaming",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzdp9",
      "name": "Bloom Charm",
      "emoteId": "emote-bloomify-pose2",
      "words": "149، Bloom Charm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6glb",
      "name": "Bloom Flutter",
      "emoteId": "emote-bloomify-pose1",
      "words": "150، Bloom Flutter",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvxqa",
      "name": "Bloom Radiance",
      "emoteId": "emote-bloomify-pose3",
      "words": "151، Bloom Radiance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9le4",
      "name": "Chaos Cutie",
      "emoteId": "emote-punkandlaces-pose1",
      "words": "152، Chaos Cutie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguefdl",
      "name": "Cheer",
      "emoteId": "dance-cheerleader",
      "words": "153، Cheer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulno3",
      "name": "Cool Guy",
      "emoteId": "emote-coolguy",
      "words": "154، Cool Guy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulopq",
      "name": "Cute Salute",
      "emoteId": "emote-cutesalute",
      "words": "155، Cute Salute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d156",
      "name": "Sing Along",
      "emoteId": "idle_singing",
      "words": "156",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d157",
      "name": "Enthused",
      "emoteId": "idle-enthusiastic",
      "words": "157",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d158",
      "name": "Raise the roof",
      "emoteId": "emoji-celebrate",
      "words": "158",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d159",
      "name": "Casual",
      "emoteId": "idle-dance-casual",
      "words": "159",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d160",
      "name": "Gagging",
      "emoteId": "emoji-gagging",
      "words": "160",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d161",
      "name": "Say so",
      "emoteId": "idle-dance-tiktok4",
      "words": "161",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d162",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "162",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d163",
      "name": "Guitar",
      "emoteId": "idle-guitar",
      "words": "163",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d164",
      "name": "Repose",
      "emoteId": "sit-relaxed",
      "words": "164",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d165",
      "name": "Nervous",
      "emoteId": "idle-nervous",
      "words": "165",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d166",
      "name": "Launch",
      "emoteId": "emote-launch",
      "words": "166",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d167",
      "name": "Salute",
      "emoteId": "emote-salute",
      "words": "167",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d168",
      "name": "Fairy Twirl",
      "emoteId": "emote-looping",
      "words": "168",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d169",
      "name": "Fairy Float",
      "emoteId": "idle-floating",
      "words": "169",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d170",
      "name": "Fishing Pull",
      "emoteId": "fishing-pull-small",
      "words": "170",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d171",
      "name": "Fishing Cast",
      "emoteId": "fishing-cast",
      "words": "171",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d172",
      "name": "Fishing",
      "emoteId": "fishing-idle",
      "words": "172",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d173",
      "name": "Mining",
      "emoteId": "mining-mine",
      "words": "173",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d174",
      "name": "Mine Success",
      "emoteId": "mining-success",
      "words": "174",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d175",
      "name": "Mine Fail",
      "emoteId": "mining-fail",
      "words": "175",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d176",
      "name": "Fishing Pull",
      "emoteId": "fishing-pull",
      "words": "176",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d177",
      "name": "Tough",
      "emoteId": "idle_tough",
      "words": "177",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d178",
      "name": "Fail",
      "emoteId": "emote-fail3",
      "words": "178",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d179",
      "name": "Disappointed",
      "emoteId": "emote-receive-disappointed",
      "words": "179",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d180",
      "name": "Cold",
      "emoteId": "idle-cold",
      "words": "180",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d181",
      "name": "Wop",
      "emoteId": "dance-tiktok11",
      "words": "181",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d182",
      "name": "Party",
      "emoteId": "emote-celebrate",
      "words": "182",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d183",
      "name": "Zombie",
      "emoteId": "idle_zombie",
      "words": "183",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d184",
      "name": "Relaxed",
      "emoteId": "idle_layingdown2",
      "words": "184",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d185",
      "name": "Attentive",
      "emoteId": "idle_layingdown",
      "words": "185",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d186",
      "name": "Sleepy",
      "emoteId": "idle-sleep",
      "words": "186",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d187",
      "name": "Pouty Face",
      "emoteId": "idle-sad",
      "words": "187",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d188",
      "name": "Posh",
      "emoteId": "idle-posh",
      "words": "188",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d189",
      "name": "Sleepy",
      "emoteId": "idle-loop-tired",
      "words": "189",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d190",
      "name": "Tap Loop",
      "emoteId": "idle-loop-tapdance",
      "words": "190",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d191",
      "name": "Sit",
      "emoteId": "idle-loop-sitfloor",
      "words": "191",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d192",
      "name": "Shy",
      "emoteId": "idle-loop-shy",
      "words": "192",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d193",
      "name": "Bummed",
      "emoteId": "idle-loop-sad",
      "words": "193",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d194",
      "name": "Chillin",
      "emoteId": "idle-loop-happy",
      "words": "194",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d195",
      "name": "Annoyed",
      "emoteId": "idle-loop-annoyed",
      "words": "195",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d196",
      "name": "Aerobics",
      "emoteId": "idle-loop-aerobics",
      "words": "196",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d197",
      "name": "Ponder",
      "emoteId": "idle-lookup",
      "words": "197",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d198",
      "name": "Hero Pose",
      "emoteId": "idle-hero",
      "words": "198",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d199",
      "name": "Relaxing",
      "emoteId": "idle-floorsleeping2",
      "words": "199",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d200",
      "name": "Cozy Nap",
      "emoteId": "idle-floorsleeping",
      "words": "200",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d201",
      "name": "Feel The Beat",
      "emoteId": "idle-dance-headbobbing",
      "words": "201",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d202",
      "name": "Irritated",
      "emoteId": "idle-angry",
      "words": "202",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d203",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "203",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d204",
      "name": "Point",
      "emoteId": "emoji-there",
      "words": "204",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d205",
      "name": "Sneeze",
      "emoteId": "emoji-sneeze",
      "words": "205",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d206",
      "name": "Smirk",
      "emoteId": "emoji-smirking",
      "words": "206",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d207",
      "name": "Sick",
      "emoteId": "emoji-sick",
      "words": "207",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d208",
      "name": "Gasp",
      "emoteId": "emoji-scared",
      "words": "208",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d209",
      "name": "Punch",
      "emoteId": "emoji-punch",
      "words": "209",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d210",
      "name": "Pray",
      "emoteId": "emoji-pray",
      "words": "210",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d211",
      "name": "Stinky",
      "emoteId": "emoji-poop",
      "words": "211",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d212",
      "name": "Naughty",
      "emoteId": "emoji-naughty",
      "words": "212",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d213",
      "name": "Mind Blown",
      "emoteId": "emoji-mind-blown",
      "words": "213",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d214",
      "name": "Lying",
      "emoteId": "emoji-lying",
      "words": "214",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d215",
      "name": "Levitate",
      "emoteId": "emoji-halo",
      "words": "215",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d216",
      "name": "Fireball Lunge",
      "emoteId": "emoji-hadoken",
      "words": "216",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d217",
      "name": "Give Up",
      "emoteId": "emoji-give-up",
      "words": "217",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d218",
      "name": "Stunned",
      "emoteId": "emoji-dizzy",
      "words": "218",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d219",
      "name": "Sob",
      "emoteId": "emoji-crying",
      "words": "219",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d220",
      "name": "Clap",
      "emoteId": "emoji-clapping",
      "words": "220",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d221",
      "name": "Arrogance",
      "emoteId": "emoji-arrogance",
      "words": "221",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d222",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "222",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d223",
      "name": "Ghost",
      "emoteId": "emoji-ghost",
      "words": "223",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d224",
      "name": "Eyeroll",
      "emoteId": "emoji-eyeroll",
      "words": "224",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d225",
      "name": "Fighter",
      "emoteId": "idle-fighter",
      "words": "225",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d226",
      "name": "Laid Back",
      "emoteId": "sit-open",
      "words": "226",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d227",
      "name": "Tiktok7",
      "emoteId": "idle-dance-tiktok7",
      "words": "227",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d228",
      "name": "Karma Dance",
      "emoteId": "dance-wild",
      "words": "228",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d229",
      "name": "hipshake",
      "emoteId": "dance-hipshake",
      "words": "229",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d230",
      "name": "confused2",
      "emoteId": "emote-confused2",
      "words": "230",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d231",
      "name": "Fruity",
      "emoteId": "dance-fruity",
      "words": "231",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d232",
      "name": "Magnetic",
      "emoteId": "dance-tiktok14",
      "words": "232",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d233",
      "name": "Rifle Throw",
      "emoteId": "emote-rifle-throw",
      "words": "233",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d234",
      "name": "swing-sneak-Idle",
      "emoteId": "emote-swing-sneak-Idle",
      "words": "234",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d235",
      "name": "swing-net-3",
      "emoteId": "emote-swing-net-3",
      "words": "235",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d236",
      "name": "swing-celebrate",
      "emoteId": "emote-swing-celebrate",
      "words": "236",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d237",
      "name": "swing-net-2",
      "emoteId": "emote-swing-net-2",
      "words": "237",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d238",
      "name": "swing-net",
      "emoteId": "emote-swing-net",
      "words": "238",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d239",
      "name": "idle-sleep",
      "emoteId": "sit-idle-sleep",
      "words": "239",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d240",
      "name": "nova",
      "emoteId": "emote-tune-accept",
      "words": "240",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d241",
      "name": "yoga",
      "emoteId": "emote-yoga-treePose",
      "words": "241",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d242",
      "name": "sitpose",
      "emoteId": "emote-pose-sit",
      "words": "242",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d243",
      "name": "yogawarrior",
      "emoteId": "emote-yoga-warrior2",
      "words": "243",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d244",
      "name": "yogawarrior3",
      "emoteId": "emote-yoga-warrior3",
      "words": "244",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d245",
      "name": "stand2",
      "emoteId": "emote-pose-stand2",
      "words": "245",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d246",
      "name": "runningman",
      "emoteId": "dance-running-man",
      "words": "246",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d247",
      "name": "yogasurprise",
      "emoteId": "emote-yogaSurprise",
      "words": "247",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d248",
      "name": "sweet tease",
      "emoteId": "emote-punkandlaces-pose3",
      "words": "248",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d249",
      "name": "rebel darling",
      "emoteId": "emote-punkandlaces-pose2",
      "words": "249",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d250",
      "name": "silently judging",
      "emoteId": "emote-threadexchange-floating",
      "words": "250",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d251",
      "name": "just vibing",
      "emoteId": "emote-jewelrise-vibing",
      "words": "251",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d252",
      "name": "crowd jammer",
      "emoteId": "emote-sicklycute-sing-fast",
      "words": "252",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d253",
      "name": "sweet jammer",
      "emoteId": "emote-sicklycute-sing-slow",
      "words": "253",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d254",
      "name": "spring sun",
      "emoteId": "sit-idle-springSun",
      "words": "254",
      "reply": "",
      "sensitive": false,
      "enabled": true
    }
  ],
  "destinations": [
    {
      "id": "t_entrance",
      "name": "المدخل",
      "words": "مدخل، روح",
      "x": 0,
      "y": 0,
      "z": 0,
      "facing": "FrontRight",
      "access": "public",
      "enabled": true
    },
    {
      "id": "t3",
      "name": "الطابق الثالث",
      "words": "ط3، الثالث",
      "x": 0,
      "y": 8,
      "z": 0,
      "facing": "FrontRight",
      "reply": "وصلت للطابق الثالث ⬆️",
      "enabled": true
    }
  ],
  "customCommands": [
    {
      "id": "c1",
      "name": "تحية",
      "words": "اهلا، أهلا، hi، hello",
      "reply": "أهلاً وسهلاً بك في الروم! 💖",
      "reaction": "wave",
      "emoteId": "",
      "roomId": "",
      "x": "",
      "y": "",
      "z": "",
      "facing": "FrontRight",
      "enabled": true
    }
  ]
};
