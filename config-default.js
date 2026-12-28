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
      "fetch": {
        "words": "جلب، اجلب، جيب، fetch, bring",
        "access": "public",
        "enabled": true
      },
      "return": {
        "words": "ارجاع، ارجع، رجع، رجوع، return, back",
        "access": "public",
        "enabled": true
      },
      "hit": {
        "words": "ضرب، اضرب، صفعة، صفعه، slap, hit",
        "access": "public",
        "enabled": true,
        "actorEmoteId": "emote-slap",
        "victimEmoteId": "emote-deathdrop"
      }
    },
    "stopWords": "توقف، stop، 0، وقف، ايقاف، إيقاف، كفو، خلاص، اوقف، اوقف الرقصة، فقوت، halt، cancel",
    "welcomeWhisper": false,
    "danceListWords": "قائمة الرقصات، قائمه الرقصات، قائمة رقصات، الرقصات، رقصات، dance list، dances"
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
    "teleportEmote": false,
    "teleportEmoteId": "emote-teleporting",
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
      "name": "Sit",
      "emoteId": "idle-loop-sitfloor",
      "words": "2، غانغنام",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d5",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "3، هارلم",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d6",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "4، مون ووك",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d7",
      "name": "جلوس",
      "emoteId": "idle-loop-sitfloor",
      "words": "5، جلوس، sit، اجلس",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d9",
      "name": "K-Pop Dance",
      "emoteId": "dance-blackpink",
      "words": "6، روبوت",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d10",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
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
      "name": "Angry",
      "emoteId": "emoji-angry",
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
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "12، Think",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutj44",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "13، Theatrical",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguyojk",
      "name": "نوم",
      "emoteId": "emote-tired",
      "words": "14، نوم، تعبان، tired",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupftk",
      "name": "نوم 2",
      "emoteId": "emote-tired",
      "words": "15، نوم2، نوم عميق، sleep2",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufp9f",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
      "words": "16، Super Punch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguhd3j",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "17، Sumo Fight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgujwph",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "18، Thumb Suck",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgudn1c",
      "name": "Tummy Ache",
      "emoteId": "emoji-gagging",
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
      "name": "Tummy Ache",
      "emoteId": "emoji-gagging",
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
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "24، Rope Pull",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvj4t",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "25، Roll",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgusx3j",
      "name": "Confusion",
      "emoteId": "emote-confused",
      "words": "26، ROFL!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguglpu",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "27، Rainbow",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2mf8",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "28، Proposing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguk4kw",
      "name": "Bow",
      "emoteId": "emote-bow",
      "words": "29، Peekaboo!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufsgx",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "30، Peace",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguizrr",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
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
      "name": "Sit",
      "emoteId": "idle-loop-sitfloor",
      "words": "33، Ninja Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu19ts",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "34، Night Fever",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguqlrg",
      "name": "The Wave",
      "emoteId": "emote-wave",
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
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "37، Level Up!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgubobj",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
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
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "41، Super Kick",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4gbb",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "42، Jump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguespp",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "43، Judo Chop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu1dyz",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "44، Imaginary Jetpack",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu5wb6",
      "name": "Charging",
      "emoteId": "emote-charging",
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
      "name": "Macarena",
      "emoteId": "dance-macarena",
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
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "50، Ghost Float",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3vvd",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "51، Faint",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzg00",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
      "words": "52، Clumsy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu7196",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "53، Fall",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugqah",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "54، Face Palm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgumnb5",
      "name": "No",
      "emoteId": "emote-no",
      "words": "55، Exasperated",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgul84p",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "56، Elbow Bump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguj54g",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "57، Disco",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutjn4",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "58، Blast Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguipsi",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "59، Faint Drop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulqxq",
      "name": "Sweating",
      "emoteId": "emote-hot",
      "words": "60، Collapse",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguu7m2",
      "name": "Laugh",
      "emoteId": "emote-laughing",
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
      "name": "Angry",
      "emoteId": "emoji-angry",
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
      "name": "No",
      "emoteId": "emote-no",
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
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "68، Boo",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguosmo",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "69، Home Run!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur7cc",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "70، Falling Apart",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9ebz",
      "name": "No",
      "emoteId": "emote-no",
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
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "74، Smoothwalk",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu39xg",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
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
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "78، Orange Juice Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgumkcs",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "79، Rock Out",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu78ye",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "80، Hands in the Air",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgueya2",
      "name": "Laugh",
      "emoteId": "emote-laughing",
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
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "83، Push Ups",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufp16",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "84، Hyped",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc1qn",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "85، Jinglebell",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgui2l1",
      "name": "Confusion",
      "emoteId": "emote-confused",
      "words": "86، Attention",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguarr4",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "87، Astronaut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgue530",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "88، Dance Zombie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4411",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "89، Heart Eyes",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguz1p1",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "90، Swordfight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc330",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "91، Heart Fingers",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguho4y",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "92، Heart Shape",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgud2s5",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "93، Hug",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgujpmq",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "94، Embarrassed",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgua27e",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "95، Float",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgug4yj",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "96، Telekinesis",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupwxb",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "97، Sexy dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6qs9",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "98، Puppet",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu42wt",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "99، Penguin dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9by5",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "100، Creepy puppet",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgued4i",
      "name": "Tummy Ache",
      "emoteId": "emoji-gagging",
      "words": "101، Sleigh",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzvyp",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "102، Maniac",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgutyax",
      "name": "Tummy Ache",
      "emoteId": "emoji-gagging",
      "words": "103، Energy Ball",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurq3w",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "104، Cute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgugjoe",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "105، TikTok Dance 9",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguocer",
      "name": "No",
      "emoteId": "emote-no",
      "words": "106، Weird Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguq3c1",
      "name": "Enthused",
      "emoteId": "idle-enthusiastic",
      "words": "107، TikTok Dance 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu08vn",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "108، Pose 7",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguuf5y",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "109، Pose 8",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguh8fe",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "110، Pose 1",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3yj9",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "111، Pose 3",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu4fg7",
      "name": "No",
      "emoteId": "emote-no",
      "words": "112، Pose 5",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3nxj",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "113، Cutey",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3vx7",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "114، Punk Guitar",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgunr64",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "115، Zombie Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurqj1",
      "name": "Enthused",
      "emoteId": "idle-enthusiastic",
      "words": "116، Fashionista",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2c7y",
      "name": "Sweating",
      "emoteId": "emote-hot",
      "words": "117، Gravity",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguc5md",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "118، Ice Cream Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguaou7",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "119، Wrong Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguosr1",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "120، Advanced Shy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguz5y5",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "121، Anime Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu10qf",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "122، Kawaii",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguao3y",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "123، Ice Skating",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6u3h",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "124، SurpriseBig",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3g6q",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "125، Celebration Step",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzj3c",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "126، Creepycute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgur0h7",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "127، Frustrated",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu79qg",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "128، Pose 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguu3wq",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "129، Star gazing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguj3o2",
      "name": "Bow",
      "emoteId": "emote-bow",
      "words": "130، Slap",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgurtuu",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "131، Boxer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2ize",
      "name": "Sweating",
      "emoteId": "emote-hot",
      "words": "132، Shrink",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgudeys",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "133، Ditzy Pose",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguwt5j",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "134، Teleporting",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguwvfy",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "135، Touch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvqd6",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "136، This Is For You",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzdjn",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "137، Push it",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgupsd6",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "138، Come Here",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufdvk",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "139، Back Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguk9g0",
      "name": "Confusion",
      "emoteId": "emote-confused",
      "words": "140، Sweet Strike",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgub3lx",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "141، Sweet Fix",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu751u",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "142، Sweet Lure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgubltb",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
      "words": "143، Storm Groove",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu3b4q",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "144، Storm Mood",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguh36x",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "145، Midnight Poise",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu2cgh",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "146، Midnight Strut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgufev7",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "147، Midnight Allure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgue55j",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "148، Daydreaming",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguzdp9",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "149، Bloom Charm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu6glb",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "150، Bloom Flutter",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguvxqa",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "151، Bloom Radiance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgu9le4",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "152، Chaos Cutie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hguefdl",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "153، Cheer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulno3",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "154، Cool Guy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "dmy683hgulopq",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "155، Cute Salute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d156",
      "name": "Kiss",
      "emoteId": "emote-kiss",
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
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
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
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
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
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "163",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d164",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "164",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d165",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "165",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d166",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "166",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d167",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "167",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d168",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "168",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d169",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "169",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d170",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "170",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d171",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "171",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d172",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "172",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d173",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "173",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d174",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "174",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d175",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "175",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d176",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "176",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d177",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "177",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d178",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "178",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d179",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "179",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d180",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "180",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d181",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "181",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d182",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "182",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d183",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "183",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d184",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "184",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d185",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "185",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d186",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "186",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d187",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "187",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d188",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "188",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d189",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "189",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d190",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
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
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "192",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d193",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "193",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d194",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "194",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d195",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "195",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d196",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "196",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d197",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "197",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d198",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "198",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d199",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "199",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d200",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "200",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d201",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "201",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d202",
      "name": "Charging",
      "emoteId": "emote-charging",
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
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "204",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d205",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "205",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d206",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "206",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d207",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "207",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d208",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "208",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d209",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "209",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d210",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "210",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d211",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "211",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d212",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "212",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d213",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "213",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d214",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "214",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d215",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "215",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d216",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "216",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d217",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "217",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d218",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "218",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d219",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "219",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d220",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "220",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d221",
      "name": "Model",
      "emoteId": "emote-model",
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
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "223",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d224",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "224",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d225",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "225",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d226",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "226",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d227",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "227",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d228",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "228",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d229",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "229",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d230",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "230",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d231",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "231",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d232",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "232",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d233",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "233",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d234",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "234",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d235",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "235",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d236",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "236",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d237",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "237",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d238",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "238",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d239",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "239",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d240",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "240",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d241",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "241",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d242",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "242",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d243",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "243",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d244",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "244",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d245",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "245",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d246",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "246",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d247",
      "name": "Shy",
      "emoteId": "emote-shy",
      "words": "247",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d248",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "248",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d249",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "249",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d250",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "250",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d251",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "251",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d252",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "252",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d253",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "253",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d254",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "254",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d255",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "255، داب، dab",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d256",
      "name": "Macarena",
      "emoteId": "dance-macarena",
      "words": "256، تاب، tap dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d257",
      "name": "Sit",
      "emoteId": "idle-loop-sitfloor",
      "words": "257، سوبر رن، superrun",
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
