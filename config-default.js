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
    "welcomeWhisper": true,
    "farewellOnLeave": true,
    "danceListWords": "قائمة الرقصات، قائمه الرقصات، قائمة رقصات، الرقصات، رقصات، dance list، dances",
    "_danceLayoutV3": true,
    "welcomeOwner": "👑 أهلاً بعزيزنا المالك {name} — نورت الروم! ✨\n👑 مالكنا الغالي {name} وصل! الروم صار أحلى 🎉",
    "welcomeRoomOwner": "🏠 أهلاً بصاحب الروم {name} — تشرفنا بوجودك! ✨\n🏠 نورت الروم يا {name} يا صاحب المكان 👑",
    "welcomeAdmin": "🛡️ أهلاً بالمشرف {name} — الروم في أمان بوجودك ✅\n🛡️ نورت يا مشرفنا {name} 🌟",
    "welcomeVip": "⭐ أهلاً بالـ VIP {name} — وجودك يزيّن الروم 💎\n⭐ نورت الروم يا {name} يا مميزنا الغالي ✨",
    "welcomePublic": "👋 أهلاً وسهلاً {name}! نورت الروم 🎉\n🌸 حيّاك الله {name}! اتمنى لك وقتاً ممتعاً هنا ✨\n🎈 يا هلا بالغالي {name}! الروم صار أحلى بوجودك 💫\n🤗 أهلاً {name}! اكتب «اوامر» لتشوف كل الأوامر 📋\n🌟 منوّرنا يا {name}! استمتع بوقتك معنا 💖\n🎊 مرحباً {name}! سعيدين بانضمامك للروم 🥳",
    "farewellOwner": "👑 إلى اللقاء يا مالكنا {name} — ننتظر رجعتك بفارغ الصبر 💫\n👑 وداعاً {name}، الروم منوّر بوجودك ونراك قريباً 🌟",
    "farewellRoomOwner": "🏠 مع السلامة يا صاحب الروم {name} — نورتنا وبانتظارك ✨\n🏠 إلى اللقاء {name}، شرفنا حضورك 👑",
    "farewellAdmin": "🛡️ مع السلامة يا مشرفنا {name} — شكراً لجهدك 🌟\n🛡️ إلى اللقاء {name}، الروم ينتظر رجعتك ✅",
    "farewellVip": "⭐ مع السلامة يا {name} يا مميزنا — نراك قريباً 💎\n⭐ إلى اللقاء {name}، وجودك كان يزيّن الروم ✨",
    "farewellPublic": "👋 مع السلامة {name}! نورتنا ونتمنى نشوفك قريباً 💫\n🌸 إلى اللقاء {name}! كانت سعيدة بوجودك ✨\n🎈 وداعاً {name}، لا تطوّل الغيبة علينا 🤗\n💖 مع السلامة يا {name}! بالتوفيق وين ما تروح 🌟\n👋 نشوفك على خير {name}! الروم ينور برجعتك 🎉"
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
  ],
  "emoteDurations": {
    "sit-idle-cute": 17.1,
    "idle_zombie": 28.8,
    "idle_layingdown2": 21.5,
    "idle_layingdown": 24.6,
    "idle-sleep": 22.6,
    "idle-sad": 24.4,
    "idle-posh": 21.9,
    "idle-loop-tapdance": 6.3,
    "idle-loop-sitfloor": 21.7,
    "idle-loop-shy": 16.5,
    "idle-loop-sad": 6.1,
    "idle-loop-happy": 18.8,
    "idle-loop-annoyed": 17.1,
    "idle-loop-aerobics": 8.5,
    "idle-lookup": 22.3,
    "idle-hero": 21.9,
    "idle-floorsleeping2": 17.3,
    "idle-floorsleeping": 13.9,
    "idle-enthusiastic": 15.2,
    "idle-dance-swinging": 13.2,
    "idle-dance-headbobbing": 25.4,
    "idle-angry": 25.4,
    "emote-yes": 1.9,
    "emote-wings": 13.1,
    "emote-wave": 2.5,
    "emote-tired": 4.4,
    "emote-think": 3.7,
    "emote-theatrical": 8.6,
    "emote-tapdance": 11.1,
    "emote-superrun": 6.3,
    "emote-superpunch": 3.8,
    "emote-sumo": 10.9,
    "emote-suckthumb": 4.2,
    "emote-splitsdrop": 4.5,
    "emote-snowball": 4.6,
    "emote-snowangel": 5.5,
    "emote-secrethandshake": 3.9,
    "emote-sad": 5.4,
    "emote-ropepull": 8.8,
    "emote-roll": 3.6,
    "emote-rofl": 6.3,
    "emote-robot": 7.6,
    "emote-rainbow": 2.8,
    "emote-proposing": 4.3,
    "emote-peekaboo": 3.6,
    "emote-peace": 5.8,
    "emote-panic": 2.9,
    "emote-no": 2.3,
    "emote-ninjarun": 4.8,
    "emote-nightfever": 5.5,
    "emote-monster_fail": 4.6,
    "emote-model": 5.9,
    "emote-lust": 4.7,
    "emote-levelup": 6.1,
    "emote-laughing2": 5.1,
    "emote-laughing": 2.5,
    "emote-kiss": 2.4,
    "emote-kicking": 4.9,
    "emote-jumpb": 3.6,
    "emote-judochop": 2.4,
    "emote-jetpack": 16.8,
    "emote-hugyourself": 5,
    "emote-hot": 4.4,
    "emote-hero": 5,
    "emote-hello": 2.5,
    "emote-headball": 10.1,
    "emote-harlemshake": 13.6,
    "emote-happy": 3.5,
    "emote-handstand": 4,
    "emote-greedy": 4.2,
    "emote-graceful": 3.8,
    "emote-gordonshuffle": 8.1,
    "emote-ghost-idle": 19.6,
    "emote-gangnam": 7.3,
    "emote-frollicking": 3.7,
    "emote-fainting": 18.4,
    "emote-fail2": 6.5,
    "emote-fail1": 5.6,
    "emote-exasperatedb": 2.7,
    "emote-exasperated": 2.4,
    "emote-elbowbump": 3.8,
    "emote-disco": 5.4,
    "emote-disappear": 6.2,
    "emote-deathdrop": 3.8,
    "emote-death2": 4.9,
    "emote-death": 6.6,
    "emote-dab": 2.7,
    "emote-curtsy": 2.2,
    "emote-confused": 8.1,
    "emote-cold": 3.7,
    "emote-charging": 7.6,
    "emote-bunnyhop": 12.4,
    "emote-bow": 2.8,
    "emote-boo": 4.5,
    "emote-baseball": 7.3,
    "emote-apart": 4.8,
    "emoji-thumbsup": 2.3,
    "emoji-there": 2.1,
    "emoji-sneeze": 3,
    "emoji-smirking": 4.8,
    "emoji-sick": 5.1,
    "emoji-scared": 3,
    "emoji-punch": 1.8,
    "emoji-pray": 4.5,
    "emoji-poop": 4.8,
    "emoji-naughty": 4.3,
    "emoji-mind-blown": 2.4,
    "emoji-lying": 6.3,
    "emoji-halo": 5.8,
    "emoji-hadoken": 2.7,
    "emoji-give-up": 5.4,
    "emoji-gagging": 5.7,
    "emoji-flex": 2.1,
    "emoji-dizzy": 4.1,
    "emoji-cursing": 2.4,
    "emoji-crying": 3.7,
    "emoji-clapping": 2.2,
    "emoji-celebrate": 3,
    "emoji-arrogance": 6.9,
    "emoji-angry": 6.4,
    "dance-voguehands": 9.2,
    "dance-tiktok8": 10.2,
    "dance-tiktok2": 10,
    "dance-spiritual": 15.8,
    "dance-smoothwalk": 6.7,
    "dance-singleladies": 21.2,
    "dance-shoppingcart": 3.7,
    "dance-russian": 9.6,
    "dance-robotic": 17.8,
    "dance-pennywise": 0.7,
    "dance-orangejustice": 6.5,
    "dance-metal": 15.1,
    "dance-martial-artist": 13.3,
    "dance-macarena": 11.7,
    "dance-handsup": 22.3,
    "dance-floss": 20.5,
    "dance-duckwalk": 11.7,
    "dance-breakdance": 17.6,
    "dance-blackpink": 6.4,
    "dance-aerobics": 8.8,
    "emote-hyped": 7,
    "dance-jinglebell": 10.6,
    "idle-nervous": 22.6,
    "idle-toilet": 31.9,
    "emote-attention": 4.4,
    "emote-astronaut": 14.4,
    "dance-zombie": 12.9,
    "emoji-ghost": 3.5,
    "emote-hearteyes": 4,
    "emote-swordfight": 5.3,
    "emote-timejump": 3.5,
    "emote-snake": 4.7,
    "emote-heartfingers": 4,
    "emote-heartshape": 6.2,
    "emote-hug": 3.5,
    "emoji-eyeroll": 3,
    "emote-embarrassed": 7.4,
    "emote-float": 8.1,
    "emote-telekinesis": 9.6,
    "dance-sexy": 12.3,
    "emote-puppet": 16.3,
    "idle-fighter": 17.2,
    "dance-pinguin": 10.8,
    "dance-creepypuppet": 5.9,
    "emote-sleigh": 11.1,
    "emote-maniac": 4.5,
    "emote-energyball": 7.2,
    "idle_singing": 9.8,
    "emote-frog": 14.1,
    "emote-superpose": 5.3,
    "emote-cute": 3.3,
    "dance-tiktok9": 11.5,
    "dance-weird": 21.1,
    "dance-tiktok10": 7.5,
    "emote-pose7": 4,
    "emote-pose8": 4.8,
    "idle-dance-casual": 8.8,
    "emote-pose1": 2.3,
    "emote-pose3": 4.5,
    "emote-pose5": 4.2,
    "emote-cutey": 2.7,
    "emote-punkguitar": 8.7,
    "emote-zombierun": 8.7,
    "emote-fashionista": 5.1,
    "emote-gravity": 8.5,
    "dance-icecream": 6.3,
    "dance-wrong": 11.9,
    "idle-uwu": 24.8,
    "idle-dance-tiktok4": 15.1,
    "emote-shy2": 4.8,
    "dance-anime": 7.8,
    "dance-kawai": 9.7,
    "idle-wild": 26.6,
    "emote-iceskating": 7,
    "emote-pose6": 5,
    "emote-celebrationstep": 3,
    "emote-creepycute": 7.3,
    "emote-frustrated": 5.6,
    "emote-pose10": 3.5,
    "sit-open": 26,
    "emote-stargazer": 6.5,
    "emote-slap": 2.7,
    "emote-boxer": 6.6,
    "emote-headblowup": 11.3,
    "idle-dance-tiktok7": 13,
    "emote-shrink": 8.7,
    "emote-pose9": 4,
    "emote-teleporting": 11.5,
    "dance-touch": 11.3,
    "idle-guitar": 13.5,
    "emote-gift": 4.5,
    "dance-employee": 6.5,
    "emote-offdutyangels-comehere": 5.8,
    "emote-offdutyangels-backoff": 5.8,
    "emote-sugarbite-pose1": 10.5,
    "emote-sugarbite-pose2": 10.6,
    "emote-sugarbite-pose3": 10.5,
    "emote-rainstruck-success": 5.5,
    "emote-rainstruck-fail": 6.5,
    "emote-pose-goth1": 10,
    "emote-pose-goth2": 10,
    "emote-pose-goth3": 10,
    "emote-idle-daydreaming": 11.4,
    "dance-ballet": 7.8,
    "emote-bloomify-pose2": 7.5,
    "emote-bloomify-pose1": 6.5,
    "emote-bloomify-pose3": 4,
    "emote-pose-stand1": 4,
    "emote-punkandlaces-pose1": 3.5,
    "dance-cheerleader": 11.5,
    "emote-coolguy": 4,
    "idle-crouched": 15,
    "emote-cutesalute": 2.4,
    "dance-tiktok15": 13.6,
    "dance-tiktok16": 8.8,
    "dance-anime3": 10.5,
    "emote-threadexchange-posing": 24,
    "dance-tiktok13": 7.7,
    "emote-armcannon": 7.3,
    "emote-cartwheel": 5,
    "emote-dinner": 12.3,
    "emote-dramatic": 7.7,
    "emote-electrified": 4.3,
    "emote-fading": 12.6,
    "emote-fireworks": 11.4,
    "emote-flirt": 6.6,
    "emote-gooey": 4.8,
    "emote-hopscotch": 4.2,
    "emote-juggling": 4.4,
    "emote-kissing-passionate": 9.2,
    "emote-opera": 4.6,
    "emote-outfit2": 10.5,
    "emote-pose11": 3.6,
    "emote-pose13": 5,
    "emote-sheephop": 2.4,
    "emote-shocked": 4,
    "emote-surf": 17,
    "emote-twitched": 7.5,
    "emote-fail3": 6.7,
    "idle-floating": 26.1,
    "emote-looping": 8.6,
    "fishing-cast": 1.5,
    "fishing-idle": 16,
    "dance-fruity": 17.6,
    "dance-hiphop": 26.3,
    "dance-hipshake": 12,
    "idle-headless": 43.9,
    "idle-phone": 13,
    "idle_tough": 26.7,
    "emote-jewelrise-vibing": 12.3,
    "fishing-pull-small": 1,
    "emote-launch": 8.4,
    "mining-mine": 3,
    "mining-fail": 2.8,
    "mining-success": 2.5,
    "emote-howl": 10,
    "emote-pose-sit": 6,
    "emote-pose2": 4.5,
    "emote-pose4": 4.2,
    "profile-breakscreen": 10.9,
    "dance-true-heart": 11,
    "emote-punkandlaces-pose2": 3.5,
    "emote-receive-disappointed": 5.3,
    "emote-pose-stand2": 5,
    "emoji-shush": 1.8,
    "dance-shuffle": 7.6,
    "emote-threadexchange-floating": 16.3,
    "sit-chair": 1.7,
    "sit-idle-springSun": 10,
    "emote-outfit3": 15,
    "emote-kissing": 5,
    "emote-punkandlaces-pose3": 3.5,
    "dance-tiktok1": 11,
    "dance-tiktok14": 10.5,
    "dance-tiktok3": 8.9,
    "dance-tiktok5": 11.3,
    "dance-tiktok6": 10.4,
    "emote-trampoline": 15,
    "emote-yoga-treePose": 5,
    "dance-twerk": 11,
    "emote-thought": 5,
    "dance-wait": 9,
    "emote-yoga-warrior2": 5,
    "emote-yoga-warrior3": 5.5,
    "dance-wild": 20,
    "dance-tiktok11": 9.2,
    "idle-space": 36.2,
    "sit-relaxed": 29.6,
    "emote-salute": 3,
    "run-vertical": 1,
    "walk-vertical": 1,
    "fishing-pull": 1,
    "emote-spiderman": 10,
    "emote-threadexchange-star": 16,
    "sit-idle-phone-text": 15,
    "idle-phone-camera": 11,
    "emote-phone": 15,
    "idle-phone-talking": 13,
    "idle-laying-phone-texting": 22,
    "idle-cold": 16.7,
    "emote-swing-celebrate": 1.6,
    "emote-thief": 4.6,
    "dance-tiktok7": 12.6,
    "emote-wavey": 10.7,
    "dance-kid": 9.6,
    "emote-receive-happy": 4.3,
    "emote-pose12": 4.1,
    "dance-freshprince": 11,
    "dance-mine": 11,
    "dance-popularvibe": 11,
    "dance-swagbounce": 11,
    "dance-woah": 8,
    "dance-tiktok12": 13.8,
    "emote-celebrate": 3.9,
    "emote-guitar": 10,
    "emote-handwalk": 6,
    "emote-kawaiigogo": 10,
    "emote-kissing-bound": 5.8,
    "emote-knocking-screen": 5,
    "emote-oops": 6.4,
    "emote-collab-celebrate-right": 7,
    "emote-repose": 1.1,
    "emote-rifle": 5,
    "emote-rifle-throw": 6.6,
    "emote-runhop": 6.5,
    "emote-shy": 4.5,
    "emote-stargaze": 1.1,
    "emote-swing-celebrate-idle": 1.6,
    "emote-swing-net": 2.6,
    "emote-swing-net-2": 2.5,
    "emote-swing-net-3": 2,
    "emote-swing-sneak-Idle": 2.5,
    "hcc-jetpack": 8,
    "idle-howl": 10,
    "idle-laying-phone-talking": 22,
    "idle-loop-tired": 22,
    "dance-running-man": 9.5,
    "sit-cute": 15,
    "sit-ground-crossed": 20,
    "sit-ground-relaxed": 20,
    "sit-idle-sleep": 17.3,
    "dance-tiktok4": 15,
    "emote-holding-hot-cocoa": 3.87,
    "emote-mittens": 3.17,
    "emote-outfit": 13.2,
    "emote-yogaSurprise": 17,
    "sit-idle-laidBack": 20,
    "dance-griddy": 20,
    "emote-sixseven": 4.7,
    "emote-sixseve-noimg": 4.7,
    "emote-scuba-dance": 8.5,
    "emote-faint": 6,
    "dance-argentine": 10,
    "dance-ballroom": 10,
    "dance-belly": 10,
    "dance-breakdance2": 10,
    "dance-can-can": 10,
    "dance-cha-cha": 10,
    "dance-charleston": 10,
    "dance-contemporary": 10,
    "dance-cuban": 10,
    "dance-folk": 10,
    "dance-foxtrot": 10,
    "dance-freestyle": 10,
    "dance-hip-hop": 10,
    "dance-jazz": 10,
    "dance-jive": 10,
    "dance-latin": 10,
    "dance-merengue": 10,
    "dance-modern": 10,
    "dance-moonwalk": 10,
    "dance-paso": 10,
    "dance-quickstep": 10,
    "dance-robot2": 10,
    "dance-rumba": 10,
    "dance-salsa": 10,
    "dance-samba": 10,
    "dance-street": 10,
    "dance-swing": 10,
    "dance-tango": 10,
    "dance-tap": 10,
    "dance-twist": 10,
    "dance-viennese": 10,
    "dance-waltz": 10,
    "emote-bow2": 6,
    "emote-clap": 6,
    "emote-curtsy2": 6,
    "emote-dance1": 6,
    "emote-dance2": 6,
    "emote-dance3": 6,
    "emote-drums": 6,
    "emote-flex2": 6,
    "emote-lagughing": 1.13,
    "emote-mad": 6,
    "emote-microphone": 6,
    "emote-mindblown": 6,
    "emote-nod": 6,
    "emote-piano": 6,
    "emote-point": 6,
    "emote-shake": 6,
    "emote-shrug": 6,
    "emote-sing": 6,
    "emote-sleepy": 6,
    "emote-thewave": 6,
    "emote-thumbsup": 6,
    "emote-violin": 6,
    "idle_relaxed": 7,
    "Idle_zombie": 20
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
      "id": "d2",
      "name": "Gangnam Style",
      "emoteId": "emote-gangnam",
      "words": "2، غانغنام",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d3",
      "name": "Harlem Shake",
      "emoteId": "emote-harlemshake",
      "words": "3، هارلم",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d4",
      "name": "Moonwalk",
      "emoteId": "emote-gordonshuffle",
      "words": "4، مون ووك",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d5",
      "name": "Sit Relaxed",
      "emoteId": "sit-relaxed",
      "words": "5، جلوس، جلوس متقدم، اجلس، اقعد، sit، sit relaxed",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d6",
      "name": "Robot",
      "emoteId": "emote-robot",
      "words": "6، روبوت",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d7",
      "name": "Savage Dance",
      "emoteId": "dance-tiktok8",
      "words": "7، سعيد",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d8",
      "name": "Yes",
      "emoteId": "emote-yes",
      "words": "8، Yes",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d9",
      "name": "I Believe I Can Fly",
      "emoteId": "emote-wings",
      "words": "9، I Believe I Can Fly",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d10",
      "name": "The Wave",
      "emoteId": "emote-wave",
      "words": "10، The Wave",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d11",
      "name": "Tired",
      "emoteId": "emote-tired",
      "words": "11، Tired",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d12",
      "name": "Think",
      "emoteId": "emote-think",
      "words": "12، Think",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d13",
      "name": "Theatrical",
      "emoteId": "emote-theatrical",
      "words": "13، Theatrical",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d14",
      "name": "Attentive",
      "emoteId": "idle_layingdown",
      "words": "14، نوم، نام، نوم عميق، استلقاء، استلقي، sleep، lying",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d15",
      "name": "Relaxed",
      "emoteId": "idle_layingdown2",
      "words": "15، نوم2، نوم ٢، نوم عميق 2، sleep2، lying2",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d16",
      "name": "Super Punch",
      "emoteId": "emote-superpunch",
      "words": "16، Super Punch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d17",
      "name": "Sumo Fight",
      "emoteId": "emote-sumo",
      "words": "17، Sumo Fight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d18",
      "name": "Thumb Suck",
      "emoteId": "emote-suckthumb",
      "words": "18، Thumb Suck",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d19",
      "name": "Splits Drop",
      "emoteId": "emote-splitsdrop",
      "words": "19، Splits Drop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d20",
      "name": "Snowball Fight!",
      "emoteId": "emote-snowball",
      "words": "20، Snowball Fight!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d21",
      "name": "Snow Angel",
      "emoteId": "emote-snowangel",
      "words": "21، Snow Angel",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d22",
      "name": "Secret Handshake",
      "emoteId": "emote-secrethandshake",
      "words": "22، Secret Handshake",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d23",
      "name": "Sad",
      "emoteId": "emote-sad",
      "words": "23، Sad",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d24",
      "name": "Rope Pull",
      "emoteId": "emote-ropepull",
      "words": "24، Rope Pull",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d25",
      "name": "Roll",
      "emoteId": "emote-roll",
      "words": "25، Roll",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d26",
      "name": "ROFL!",
      "emoteId": "emote-rofl",
      "words": "26، ROFL!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d27",
      "name": "Rainbow",
      "emoteId": "emote-rainbow",
      "words": "27، Rainbow",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d28",
      "name": "Proposing",
      "emoteId": "emote-proposing",
      "words": "28، Proposing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d29",
      "name": "Peekaboo!",
      "emoteId": "emote-peekaboo",
      "words": "29، Peekaboo!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d30",
      "name": "Peace",
      "emoteId": "emote-peace",
      "words": "30، Peace",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d31",
      "name": "Panic",
      "emoteId": "emote-panic",
      "words": "31، Panic",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d32",
      "name": "No",
      "emoteId": "emote-no",
      "words": "32، No",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d33",
      "name": "Ninja Run",
      "emoteId": "emote-ninjarun",
      "words": "33، Ninja Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d34",
      "name": "Night Fever",
      "emoteId": "emote-nightfever",
      "words": "34، Night Fever",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d35",
      "name": "Monster Fail",
      "emoteId": "emote-monster_fail",
      "words": "35، Monster Fail",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d36",
      "name": "Model",
      "emoteId": "emote-model",
      "words": "36، Model",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d37",
      "name": "Level Up!",
      "emoteId": "emote-levelup",
      "words": "37، Level Up!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d38",
      "name": "Amused",
      "emoteId": "emote-laughing2",
      "words": "38، Amused",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d39",
      "name": "Laugh",
      "emoteId": "emote-laughing",
      "words": "39، Laugh",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d40",
      "name": "Kiss",
      "emoteId": "emote-kiss",
      "words": "40، Kiss",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d41",
      "name": "Super Kick",
      "emoteId": "emote-kicking",
      "words": "41، Super Kick",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d42",
      "name": "Jump",
      "emoteId": "emote-jumpb",
      "words": "42، Jump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d43",
      "name": "Judo Chop",
      "emoteId": "emote-judochop",
      "words": "43، Judo Chop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d44",
      "name": "Imaginary Jetpack",
      "emoteId": "emote-jetpack",
      "words": "44، Imaginary Jetpack",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d45",
      "name": "Hug Yourself",
      "emoteId": "emote-hugyourself",
      "words": "45، Hug Yourself",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d46",
      "name": "Sweating",
      "emoteId": "emote-hot",
      "words": "46، Sweating",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d47",
      "name": "Hello",
      "emoteId": "emote-hello",
      "words": "47، Hello",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d48",
      "name": "Handstand",
      "emoteId": "emote-handstand",
      "words": "48، Handstand",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d49",
      "name": "Greedy Emote",
      "emoteId": "emote-greedy",
      "words": "49، Greedy Emote",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d50",
      "name": "Float",
      "emoteId": "emote-float",
      "words": "50، Ghost Float",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d51",
      "name": "Faint",
      "emoteId": "emote-fainting",
      "words": "51، Faint",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d52",
      "name": "Clumsy",
      "emoteId": "emote-fail2",
      "words": "52، Clumsy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d53",
      "name": "Fall",
      "emoteId": "emote-fail1",
      "words": "53، Fall",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d54",
      "name": "Face Palm",
      "emoteId": "emote-exasperatedb",
      "words": "54، Face Palm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d55",
      "name": "Rest",
      "emoteId": "sit-idle-cute",
      "words": "55",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d56",
      "name": "Elbow Bump",
      "emoteId": "emote-elbowbump",
      "words": "56، Elbow Bump",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d57",
      "name": "Disco",
      "emoteId": "emote-disco",
      "words": "57، Disco",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d58",
      "name": "Blast Off",
      "emoteId": "emote-disappear",
      "words": "58، Blast Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d59",
      "name": "Faint",
      "emoteId": "emote-faint",
      "words": "59، Faint Drop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d60",
      "name": "Collapse",
      "emoteId": "emote-death2",
      "words": "60، Collapse",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d61",
      "name": "Revival",
      "emoteId": "emote-death",
      "words": "61، Revival",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d62",
      "name": "Curtsy",
      "emoteId": "emote-curtsy",
      "words": "62، Curtsy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d63",
      "name": "Confusion",
      "emoteId": "emote-confused",
      "words": "63، Confusion",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d64",
      "name": "Cold",
      "emoteId": "emote-cold",
      "words": "64، Cold",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d65",
      "name": "Charging",
      "emoteId": "emote-charging",
      "words": "65، Charging",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d66",
      "name": "Bunny Hop",
      "emoteId": "emote-bunnyhop",
      "words": "66، Bunny Hop",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d67",
      "name": "Bow",
      "emoteId": "emote-bow",
      "words": "67، Bow",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d68",
      "name": "Boo",
      "emoteId": "emote-boo",
      "words": "68، Boo",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d69",
      "name": "Home Run!",
      "emoteId": "emote-baseball",
      "words": "69، Home Run!",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d70",
      "name": "Falling Apart",
      "emoteId": "emote-apart",
      "words": "70، Falling Apart",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d71",
      "name": "Vogue Hands",
      "emoteId": "dance-voguehands",
      "words": "71، Vogue Hands",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d72",
      "name": "Zombie",
      "emoteId": "idle_zombie",
      "words": "72",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d73",
      "name": "Don't Start Now",
      "emoteId": "dance-tiktok2",
      "words": "73، Don't Start Now",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d74",
      "name": "Smoothwalk",
      "emoteId": "dance-smoothwalk",
      "words": "74، Smoothwalk",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d75",
      "name": "Ring on It",
      "emoteId": "dance-singleladies",
      "words": "75، Ring on It",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d76",
      "name": "Let's Go Shopping",
      "emoteId": "dance-shoppingcart",
      "words": "76، Let's Go Shopping",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d77",
      "name": "Russian Dance",
      "emoteId": "dance-russian",
      "words": "77، Russian Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d78",
      "name": "Orange Juice Dance",
      "emoteId": "dance-orangejustice",
      "words": "78، Orange Juice Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d79",
      "name": "Rock Out",
      "emoteId": "dance-metal",
      "words": "79، Rock Out",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d80",
      "name": "Hands in the Air",
      "emoteId": "dance-handsup",
      "words": "80، Hands in the Air",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d81",
      "name": "Duck Walk",
      "emoteId": "dance-duckwalk",
      "words": "81، Duck Walk",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d82",
      "name": "K-Pop Dance",
      "emoteId": "dance-blackpink",
      "words": "82، K-Pop Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d83",
      "name": "Push Ups",
      "emoteId": "dance-aerobics",
      "words": "83، Push Ups",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d84",
      "name": "Hyped",
      "emoteId": "emote-hyped",
      "words": "84، Hyped",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d85",
      "name": "Jinglebell",
      "emoteId": "dance-jinglebell",
      "words": "85، Jinglebell",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d86",
      "name": "Attention",
      "emoteId": "emote-attention",
      "words": "86، Attention",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d87",
      "name": "Astronaut",
      "emoteId": "emote-astronaut",
      "words": "87، Astronaut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d88",
      "name": "Dance Zombie",
      "emoteId": "dance-zombie",
      "words": "88، Dance Zombie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d89",
      "name": "Heart Eyes",
      "emoteId": "emote-hearteyes",
      "words": "89، Heart Eyes",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d90",
      "name": "Swordfight",
      "emoteId": "emote-swordfight",
      "words": "90، Swordfight",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d91",
      "name": "Heart Fingers",
      "emoteId": "emote-heartfingers",
      "words": "91، Heart Fingers",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d92",
      "name": "Heart Shape",
      "emoteId": "emote-heartshape",
      "words": "92، Heart Shape",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d93",
      "name": "Hug",
      "emoteId": "emote-hug",
      "words": "93، Hug",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d94",
      "name": "Embarrassed",
      "emoteId": "emote-embarrassed",
      "words": "94، Embarrassed",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d95",
      "name": "Sleepy",
      "emoteId": "idle-sleep",
      "words": "95",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d96",
      "name": "Telekinesis",
      "emoteId": "emote-telekinesis",
      "words": "96، Telekinesis",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d97",
      "name": "Sexy dance",
      "emoteId": "dance-sexy",
      "words": "97، Sexy dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d98",
      "name": "Creepy puppet",
      "emoteId": "dance-creepypuppet",
      "words": "98، Puppet",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d99",
      "name": "Penguin dance",
      "emoteId": "dance-pinguin",
      "words": "99، Penguin dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d100",
      "name": "Pouty Face",
      "emoteId": "idle-sad",
      "words": "100",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d101",
      "name": "Sleigh",
      "emoteId": "emote-sleigh",
      "words": "101، Sleigh",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d102",
      "name": "Maniac",
      "emoteId": "emote-maniac",
      "words": "102، Maniac",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d103",
      "name": "Energy Ball",
      "emoteId": "emote-energyball",
      "words": "103، Energy Ball",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d104",
      "name": "Cute",
      "emoteId": "emote-cute",
      "words": "104، Cute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d105",
      "name": "TikTok Dance 9",
      "emoteId": "dance-tiktok9",
      "words": "105، TikTok Dance 9",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d106",
      "name": "Weird Dance",
      "emoteId": "dance-weird",
      "words": "106، Weird Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d107",
      "name": "TikTok Dance 10",
      "emoteId": "dance-tiktok10",
      "words": "107، TikTok Dance 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d108",
      "name": "Pose 7",
      "emoteId": "emote-pose7",
      "words": "108، Pose 7",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d109",
      "name": "Pose 8",
      "emoteId": "emote-pose8",
      "words": "109، Pose 8",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d110",
      "name": "Pose 1",
      "emoteId": "emote-pose1",
      "words": "110، Pose 1",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d111",
      "name": "Pose 3",
      "emoteId": "emote-pose3",
      "words": "111، Pose 3",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d112",
      "name": "Pose 5",
      "emoteId": "emote-pose5",
      "words": "112، Pose 5",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d113",
      "name": "Cutey",
      "emoteId": "emote-cutey",
      "words": "113، Cutey",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d114",
      "name": "Punk Guitar",
      "emoteId": "emote-punkguitar",
      "words": "114، Punk Guitar",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d115",
      "name": "Zombie Run",
      "emoteId": "emote-zombierun",
      "words": "115، Zombie Run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d116",
      "name": "Fashionista",
      "emoteId": "emote-fashionista",
      "words": "116، Fashionista",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d117",
      "name": "Gravity",
      "emoteId": "emote-gravity",
      "words": "117، Gravity",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d118",
      "name": "Ice Cream Dance",
      "emoteId": "dance-icecream",
      "words": "118، Ice Cream Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d119",
      "name": "Wrong Dance",
      "emoteId": "dance-wrong",
      "words": "119، Wrong Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d120",
      "name": "Advanced Shy",
      "emoteId": "emote-shy2",
      "words": "120، Advanced Shy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d121",
      "name": "Anime Dance",
      "emoteId": "dance-anime",
      "words": "121، Anime Dance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d122",
      "name": "Kawaii Go Go",
      "emoteId": "emote-kawaiigogo",
      "words": "122، Kawaii",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d123",
      "name": "Ice Skating",
      "emoteId": "emote-iceskating",
      "words": "123، Ice Skating",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d124",
      "name": "SurpriseBig",
      "emoteId": "emote-pose6",
      "words": "124، SurpriseBig",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d125",
      "name": "Raise The Roof",
      "emoteId": "emoji-celebrate",
      "words": "125، Celebration Step",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d126",
      "name": "Creepycute",
      "emoteId": "emote-creepycute",
      "words": "126، Creepycute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d127",
      "name": "Frustrated",
      "emoteId": "emote-frustrated",
      "words": "127، Frustrated",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d128",
      "name": "Pose 10",
      "emoteId": "emote-pose10",
      "words": "128، Pose 10",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d129",
      "name": "Star gazing",
      "emoteId": "emote-stargazer",
      "words": "129، Star gazing",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d130",
      "name": "Slap",
      "emoteId": "emote-slap",
      "words": "130، Slap",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d131",
      "name": "Boxer",
      "emoteId": "emote-boxer",
      "words": "131، Boxer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d132",
      "name": "Shrink",
      "emoteId": "emote-shrink",
      "words": "132، Shrink",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d133",
      "name": "Ditzy Pose",
      "emoteId": "emote-pose9",
      "words": "133، Ditzy Pose",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d134",
      "name": "Teleporting",
      "emoteId": "emote-teleporting",
      "words": "134، Teleporting",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d135",
      "name": "Touch",
      "emoteId": "dance-touch",
      "words": "135، Touch",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d136",
      "name": "This Is For You",
      "emoteId": "emote-gift",
      "words": "136، This Is For You",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d137",
      "name": "Push it",
      "emoteId": "dance-employee",
      "words": "137، Push it",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d138",
      "name": "Come Here",
      "emoteId": "emote-offdutyangels-comehere",
      "words": "138، Come Here",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d139",
      "name": "Back Off",
      "emoteId": "emote-offdutyangels-backoff",
      "words": "139، Back Off",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d140",
      "name": "Sweet Strike",
      "emoteId": "emote-sugarbite-pose1",
      "words": "140، Sweet Strike",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d141",
      "name": "Sweet Fix",
      "emoteId": "emote-sugarbite-pose2",
      "words": "141، Sweet Fix",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d142",
      "name": "Sweet Lure",
      "emoteId": "emote-sugarbite-pose3",
      "words": "142، Sweet Lure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d143",
      "name": "Storm Groove",
      "emoteId": "emote-rainstruck-success",
      "words": "143، Storm Groove",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d144",
      "name": "Storm Mood",
      "emoteId": "emote-rainstruck-fail",
      "words": "144، Storm Mood",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d145",
      "name": "Midnight Poise",
      "emoteId": "emote-pose-goth1",
      "words": "145، Midnight Poise",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d146",
      "name": "Midnight Strut",
      "emoteId": "emote-pose-goth2",
      "words": "146، Midnight Strut",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d147",
      "name": "Midnight Allure",
      "emoteId": "emote-pose-goth3",
      "words": "147، Midnight Allure",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d148",
      "name": "Daydreaming",
      "emoteId": "emote-idle-daydreaming",
      "words": "148، Daydreaming",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d149",
      "name": "Bloom Charm",
      "emoteId": "emote-bloomify-pose2",
      "words": "149، Bloom Charm",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d150",
      "name": "Bloom Flutter",
      "emoteId": "emote-bloomify-pose1",
      "words": "150، Bloom Flutter",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d151",
      "name": "Bloom Radiance",
      "emoteId": "emote-bloomify-pose3",
      "words": "151، Bloom Radiance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d152",
      "name": "Chaos Cutie",
      "emoteId": "emote-punkandlaces-pose1",
      "words": "152، Chaos Cutie",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d153",
      "name": "Cheer",
      "emoteId": "dance-cheerleader",
      "words": "153، Cheer",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d154",
      "name": "Cool Guy",
      "emoteId": "emote-coolguy",
      "words": "154، Cool Guy",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d155",
      "name": "Cute Salute",
      "emoteId": "emote-cutesalute",
      "words": "155، Cute Salute",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d156",
      "name": "Posh",
      "emoteId": "idle-posh",
      "words": "156",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d157",
      "name": "Tap Loop",
      "emoteId": "idle-loop-tapdance",
      "words": "157",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d158",
      "name": "Sit",
      "emoteId": "idle-loop-sitfloor",
      "words": "158",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d159",
      "name": "Shy",
      "emoteId": "idle-loop-shy",
      "words": "159",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d160",
      "name": "Bummed",
      "emoteId": "idle-loop-sad",
      "words": "160",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d161",
      "name": "Chillin'",
      "emoteId": "idle-loop-happy",
      "words": "161",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d162",
      "name": "Annoyed",
      "emoteId": "idle-loop-annoyed",
      "words": "162",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d163",
      "name": "Aerobics",
      "emoteId": "idle-loop-aerobics",
      "words": "163",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d164",
      "name": "Ponder",
      "emoteId": "idle-lookup",
      "words": "164",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d165",
      "name": "Hero Pose",
      "emoteId": "idle-hero",
      "words": "165",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d166",
      "name": "Relaxing",
      "emoteId": "idle-floorsleeping2",
      "words": "166",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d167",
      "name": "Cozy Nap",
      "emoteId": "idle-floorsleeping",
      "words": "167",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d168",
      "name": "Enthused",
      "emoteId": "idle-enthusiastic",
      "words": "168",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d169",
      "name": "Boogie Swing",
      "emoteId": "idle-dance-swinging",
      "words": "169",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d170",
      "name": "Feel The Beat",
      "emoteId": "idle-dance-headbobbing",
      "words": "170",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d171",
      "name": "Irritated",
      "emoteId": "idle-angry",
      "words": "171",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d172",
      "name": "Flirty Wave",
      "emoteId": "emote-lust",
      "words": "172",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d173",
      "name": "Hero Entrance",
      "emoteId": "emote-hero",
      "words": "173",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d174",
      "name": "Headball",
      "emoteId": "emote-headball",
      "words": "174",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d175",
      "name": "Happy",
      "emoteId": "emote-happy",
      "words": "175",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d176",
      "name": "Graceful",
      "emoteId": "emote-graceful",
      "words": "176",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d177",
      "name": "Ghost Float",
      "emoteId": "emote-ghost-idle",
      "words": "177",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d178",
      "name": "Frolic",
      "emoteId": "emote-frollicking",
      "words": "178",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d179",
      "name": "Exasperated",
      "emoteId": "emote-exasperated",
      "words": "179",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d180",
      "name": "Faint Drop",
      "emoteId": "emote-deathdrop",
      "words": "180",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d181",
      "name": "Thumbs Up",
      "emoteId": "emoji-thumbsup",
      "words": "181",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d182",
      "name": "Point",
      "emoteId": "emoji-there",
      "words": "182",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d183",
      "name": "Sneeze",
      "emoteId": "emoji-sneeze",
      "words": "183",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d184",
      "name": "Smirk",
      "emoteId": "emoji-smirking",
      "words": "184",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d185",
      "name": "Sick",
      "emoteId": "emoji-sick",
      "words": "185",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d186",
      "name": "Gasp",
      "emoteId": "emoji-scared",
      "words": "186",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d187",
      "name": "Punch",
      "emoteId": "emoji-punch",
      "words": "187",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d188",
      "name": "Pray",
      "emoteId": "emoji-pray",
      "words": "188",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d189",
      "name": "Stinky",
      "emoteId": "emoji-poop",
      "words": "189",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d190",
      "name": "Naughty",
      "emoteId": "emoji-naughty",
      "words": "190",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d191",
      "name": "Mind Blown",
      "emoteId": "emoji-mind-blown",
      "words": "191",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d192",
      "name": "Lying",
      "emoteId": "emoji-lying",
      "words": "192",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d193",
      "name": "Levitate",
      "emoteId": "emoji-halo",
      "words": "193",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d194",
      "name": "Fireball Lunge",
      "emoteId": "emoji-hadoken",
      "words": "194",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d195",
      "name": "Give Up",
      "emoteId": "emoji-give-up",
      "words": "195",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d196",
      "name": "Tummy Ache",
      "emoteId": "emoji-gagging",
      "words": "196",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d197",
      "name": "Flex",
      "emoteId": "emoji-flex",
      "words": "197",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d198",
      "name": "Stunned",
      "emoteId": "emoji-dizzy",
      "words": "198",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d199",
      "name": "Cursing Emote",
      "emoteId": "emoji-cursing",
      "words": "199",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d200",
      "name": "Sob",
      "emoteId": "emoji-crying",
      "words": "200",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d201",
      "name": "Clap",
      "emoteId": "emoji-clapping",
      "words": "201",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d202",
      "name": "Arrogance",
      "emoteId": "emoji-arrogance",
      "words": "202",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d203",
      "name": "Angry",
      "emoteId": "emoji-angry",
      "words": "203",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d204",
      "name": "Yoga Flow",
      "emoteId": "dance-spiritual",
      "words": "204",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d205",
      "name": "Robotic",
      "emoteId": "dance-robotic",
      "words": "205",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d206",
      "name": "Penny's Dance",
      "emoteId": "dance-pennywise",
      "words": "206",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d207",
      "name": "Karate",
      "emoteId": "dance-martial-artist",
      "words": "207",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d208",
      "name": "Floss",
      "emoteId": "dance-floss",
      "words": "208",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d209",
      "name": "Breakdance",
      "emoteId": "dance-breakdance",
      "words": "209",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d210",
      "name": "Nervous",
      "emoteId": "idle-nervous",
      "words": "210",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d211",
      "name": "Toilet",
      "emoteId": "idle-toilet",
      "words": "211",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d212",
      "name": "Ghost",
      "emoteId": "emoji-ghost",
      "words": "212",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d213",
      "name": "TimeJump",
      "emoteId": "emote-timejump",
      "words": "213",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d214",
      "name": "Snake",
      "emoteId": "emote-snake",
      "words": "214",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d215",
      "name": "Eyeroll",
      "emoteId": "emoji-eyeroll",
      "words": "215",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d216",
      "name": "Puppet",
      "emoteId": "emote-puppet",
      "words": "216",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d217",
      "name": "Fighter idle",
      "emoteId": "idle-fighter",
      "words": "217",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d218",
      "name": "Singing",
      "emoteId": "idle_singing",
      "words": "218",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d219",
      "name": "Frog",
      "emoteId": "emote-frog",
      "words": "219",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d220",
      "name": "Superpose",
      "emoteId": "emote-superpose",
      "words": "220",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d221",
      "name": "Casual Dance",
      "emoteId": "idle-dance-casual",
      "words": "221",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d222",
      "name": "UwU",
      "emoteId": "idle-uwu",
      "words": "222",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d223",
      "name": "TikTok Dance 4",
      "emoteId": "idle-dance-tiktok4",
      "words": "223",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d224",
      "name": "Kawaii",
      "emoteId": "dance-kawai",
      "words": "224",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d225",
      "name": "Scritchy",
      "emoteId": "idle-wild",
      "words": "225",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d226",
      "name": "Celebration Step",
      "emoteId": "emote-celebrationstep",
      "words": "226",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d227",
      "name": "Laid Back",
      "emoteId": "sit-open",
      "words": "227",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d228",
      "name": "Head Blowup",
      "emoteId": "emote-headblowup",
      "words": "228",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d229",
      "name": "Tiktok7",
      "emoteId": "idle-dance-tiktok7",
      "words": "229",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d230",
      "name": "Air Guitar",
      "emoteId": "idle-guitar",
      "words": "230",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d231",
      "name": "Ballet Bliss",
      "emoteId": "dance-ballet",
      "words": "231",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d232",
      "name": "Blossom Reach",
      "emoteId": "emote-pose-stand1",
      "words": "232",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d233",
      "name": "Crouch",
      "emoteId": "idle-crouched",
      "words": "233",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d234",
      "name": "Dance Tiktok15",
      "emoteId": "dance-tiktok15",
      "words": "234",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d235",
      "name": "Dance Tiktok16",
      "emoteId": "dance-tiktok16",
      "words": "235",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d236",
      "name": "dance-anime3",
      "emoteId": "dance-anime3",
      "words": "236",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d237",
      "name": "Diva Moment",
      "emoteId": "emote-threadexchange-posing",
      "words": "237",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d238",
      "name": "Dont Touch Dance",
      "emoteId": "dance-tiktok13",
      "words": "238",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d239",
      "name": "Emote Armcannon",
      "emoteId": "emote-armcannon",
      "words": "239",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d240",
      "name": "Emote Cartwheel",
      "emoteId": "emote-cartwheel",
      "words": "240",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d241",
      "name": "Emote Dinner",
      "emoteId": "emote-dinner",
      "words": "241",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d242",
      "name": "Emote Dramatic",
      "emoteId": "emote-dramatic",
      "words": "242",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d243",
      "name": "Emote Electrified",
      "emoteId": "emote-electrified",
      "words": "243",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d244",
      "name": "Emote Fading",
      "emoteId": "emote-fading",
      "words": "244",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d245",
      "name": "Emote Fireworks",
      "emoteId": "emote-fireworks",
      "words": "245",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d246",
      "name": "Emote Flirt",
      "emoteId": "emote-flirt",
      "words": "246",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d247",
      "name": "Emote Gooey",
      "emoteId": "emote-gooey",
      "words": "247",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d248",
      "name": "Emote Hopscotch",
      "emoteId": "emote-hopscotch",
      "words": "248",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d249",
      "name": "Emote Juggling",
      "emoteId": "emote-juggling",
      "words": "249",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d250",
      "name": "Emote Kissing Passionate",
      "emoteId": "emote-kissing-passionate",
      "words": "250",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d251",
      "name": "Emote Opera",
      "emoteId": "emote-opera",
      "words": "251",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d252",
      "name": "Emote Outfit2",
      "emoteId": "emote-outfit2",
      "words": "252",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d253",
      "name": "Emote Pose11",
      "emoteId": "emote-pose11",
      "words": "253",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d254",
      "name": "Emote Pose13",
      "emoteId": "emote-pose13",
      "words": "254",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d255",
      "name": "Dab",
      "emoteId": "emote-dab",
      "words": "255، داب، dab",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d256",
      "name": "Tap Dance",
      "emoteId": "emote-tapdance",
      "words": "256، تاب، تاب دانس، tap dance، tapdance",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d257",
      "name": "Super Run",
      "emoteId": "emote-superrun",
      "words": "257، سوبر رن، سوبرران، superrun، super run",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d258",
      "name": "Emote Sheephop",
      "emoteId": "emote-sheephop",
      "words": "258",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d259",
      "name": "Emote Shocked",
      "emoteId": "emote-shocked",
      "words": "259",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d260",
      "name": "Emote Surf",
      "emoteId": "emote-surf",
      "words": "260",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d261",
      "name": "Emote Twitched",
      "emoteId": "emote-twitched",
      "words": "261",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d262",
      "name": "Fail 3",
      "emoteId": "emote-fail3",
      "words": "262",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d263",
      "name": "Fairy Float",
      "emoteId": "idle-floating",
      "words": "263",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d264",
      "name": "Fairy Twirl",
      "emoteId": "emote-looping",
      "words": "264",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d265",
      "name": "Fishing Cast",
      "emoteId": "fishing-cast",
      "words": "265",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d266",
      "name": "Fishing Idle",
      "emoteId": "fishing-idle",
      "words": "266",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d267",
      "name": "Fruity Dance",
      "emoteId": "dance-fruity",
      "words": "267",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d268",
      "name": "Hip Hop Dance",
      "emoteId": "dance-hiphop",
      "words": "268",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d269",
      "name": "Hip Shake",
      "emoteId": "dance-hipshake",
      "words": "269",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d270",
      "name": "Idle Headless",
      "emoteId": "idle-headless",
      "words": "270",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d271",
      "name": "Idle Phone",
      "emoteId": "idle-phone",
      "words": "271",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d272",
      "name": "Idle Tough",
      "emoteId": "idle_tough",
      "words": "272",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d273",
      "name": "JUST VIBING!",
      "emoteId": "emote-jewelrise-vibing",
      "words": "273",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d274",
      "name": "Landing A Fish!",
      "emoteId": "fishing-pull-small",
      "words": "274",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d275",
      "name": "Launch",
      "emoteId": "emote-launch",
      "words": "275",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d276",
      "name": "Mine Dance",
      "emoteId": "mining-mine",
      "words": "276",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d277",
      "name": "Mining Fail",
      "emoteId": "mining-fail",
      "words": "277",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d278",
      "name": "Mining Success",
      "emoteId": "mining-success",
      "words": "278",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d279",
      "name": "Moonlit Howl",
      "emoteId": "emote-howl",
      "words": "279",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d280",
      "name": "Petal Perch",
      "emoteId": "emote-pose-sit",
      "words": "280",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d281",
      "name": "Pose 2",
      "emoteId": "emote-pose2",
      "words": "281",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d282",
      "name": "Pose 4",
      "emoteId": "emote-pose4",
      "words": "282",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d283",
      "name": "Profile Breakscreen",
      "emoteId": "profile-breakscreen",
      "words": "283",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d284",
      "name": "Pure Heart",
      "emoteId": "dance-true-heart",
      "words": "284",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d285",
      "name": "Rebel Darling",
      "emoteId": "emote-punkandlaces-pose2",
      "words": "285",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d286",
      "name": "Receive Disappointed",
      "emoteId": "emote-receive-disappointed",
      "words": "286",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d287",
      "name": "Sakura Step",
      "emoteId": "emote-pose-stand2",
      "words": "287",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d288",
      "name": "Shrug",
      "emoteId": "emoji-shush",
      "words": "288",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d289",
      "name": "Shuffle",
      "emoteId": "dance-shuffle",
      "words": "289",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d290",
      "name": "Silently Judging",
      "emoteId": "emote-threadexchange-floating",
      "words": "290",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d291",
      "name": "Sit Chair",
      "emoteId": "sit-chair",
      "words": "291",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d292",
      "name": "Spring Sun",
      "emoteId": "sit-idle-springSun",
      "words": "292",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d293",
      "name": "Sugar Stun",
      "emoteId": "emote-outfit3",
      "words": "293",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d294",
      "name": "Sweet Smooch",
      "emoteId": "emote-kissing",
      "words": "294",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d295",
      "name": "Sweet Tease",
      "emoteId": "emote-punkandlaces-pose3",
      "words": "295",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d296",
      "name": "TikTok Dance 1",
      "emoteId": "dance-tiktok1",
      "words": "296",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d297",
      "name": "TikTok Dance 14",
      "emoteId": "dance-tiktok14",
      "words": "297",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d298",
      "name": "TikTok Dance 3",
      "emoteId": "dance-tiktok3",
      "words": "298",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d299",
      "name": "TikTok Dance 5",
      "emoteId": "dance-tiktok5",
      "words": "299",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d300",
      "name": "TikTok Dance 6",
      "emoteId": "dance-tiktok6",
      "words": "300",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d301",
      "name": "Trampoline",
      "emoteId": "emote-trampoline",
      "words": "301",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d302",
      "name": "Tree Pose",
      "emoteId": "emote-yoga-treePose",
      "words": "302",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d303",
      "name": "Twerk It Out",
      "emoteId": "dance-twerk",
      "words": "303",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d304",
      "name": "Upmmm",
      "emoteId": "emote-thought",
      "words": "304",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d305",
      "name": "Wait",
      "emoteId": "dance-wait",
      "words": "305",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d306",
      "name": "Warrior II",
      "emoteId": "emote-yoga-warrior2",
      "words": "306",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d307",
      "name": "Warrior Ill",
      "emoteId": "emote-yoga-warrior3",
      "words": "307",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d308",
      "name": "Wild",
      "emoteId": "dance-wild",
      "words": "308",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d309",
      "name": "Wop Dance",
      "emoteId": "dance-tiktok11",
      "words": "309",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d310",
      "name": "ZeroGravity Chill",
      "emoteId": "idle-space",
      "words": "310",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d311",
      "name": "Salute",
      "emoteId": "emote-salute",
      "words": "311",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d312",
      "name": "Run Vertical",
      "emoteId": "run-vertical",
      "words": "312",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d313",
      "name": "Walk Vertical",
      "emoteId": "walk-vertical",
      "words": "313",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d314",
      "name": "Fishing Pull",
      "emoteId": "fishing-pull",
      "words": "314",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d315",
      "name": "Spiderman",
      "emoteId": "emote-spiderman",
      "words": "315",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d316",
      "name": "Star Exchange",
      "emoteId": "emote-threadexchange-star",
      "words": "316",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d317",
      "name": "Sit Idle Phone Text",
      "emoteId": "sit-idle-phone-text",
      "words": "317",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d318",
      "name": "Phone Camera",
      "emoteId": "idle-phone-camera",
      "words": "318",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d319",
      "name": "Phone",
      "emoteId": "emote-phone",
      "words": "319",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d320",
      "name": "Phone Talking",
      "emoteId": "idle-phone-talking",
      "words": "320",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d321",
      "name": "Laying Phone Texting",
      "emoteId": "idle-laying-phone-texting",
      "words": "321",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d322",
      "name": "Idle Cold",
      "emoteId": "idle-cold",
      "words": "322",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d323",
      "name": "Swing Celebrate",
      "emoteId": "emote-swing-celebrate",
      "words": "323",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d324",
      "name": "Thief",
      "emoteId": "emote-thief",
      "words": "324",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d325",
      "name": "TikTok Dance 7",
      "emoteId": "dance-tiktok7",
      "words": "325",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d326",
      "name": "Wavey",
      "emoteId": "emote-wavey",
      "words": "326",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d327",
      "name": "Kid Dance",
      "emoteId": "dance-kid",
      "words": "327",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d328",
      "name": "Receive Happy",
      "emoteId": "emote-receive-happy",
      "words": "328",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d329",
      "name": "Emote Pose12",
      "emoteId": "emote-pose12",
      "words": "329",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d330",
      "name": "The Fresh Step",
      "emoteId": "dance-freshprince",
      "words": "330",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d331",
      "name": "Mine Dance",
      "emoteId": "dance-mine",
      "words": "331",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d332",
      "name": "Popular Vibe",
      "emoteId": "dance-popularvibe",
      "words": "332",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d333",
      "name": "Swag Bounce",
      "emoteId": "dance-swagbounce",
      "words": "333",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d334",
      "name": "Woah",
      "emoteId": "dance-woah",
      "words": "334",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d335",
      "name": "Pokedance",
      "emoteId": "dance-tiktok12",
      "words": "335",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d336",
      "name": "Partytime",
      "emoteId": "emote-celebrate",
      "words": "336",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d337",
      "name": "Guitar",
      "emoteId": "emote-guitar",
      "words": "337",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d338",
      "name": "Handwalk",
      "emoteId": "emote-handwalk",
      "words": "338",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d339",
      "name": "Smooch",
      "emoteId": "emote-kissing-bound",
      "words": "339",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d340",
      "name": "Knock Knock",
      "emoteId": "emote-knocking-screen",
      "words": "340",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d341",
      "name": "Oops",
      "emoteId": "emote-oops",
      "words": "341",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d342",
      "name": "celebration",
      "emoteId": "emote-collab-celebrate-right",
      "words": "342",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d343",
      "name": "Repose",
      "emoteId": "emote-repose",
      "words": "343",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d344",
      "name": "Tactical Flex",
      "emoteId": "emote-rifle",
      "words": "344",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d345",
      "name": "Riflethrow",
      "emoteId": "emote-rifle-throw",
      "words": "345",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d346",
      "name": "Runhop",
      "emoteId": "emote-runhop",
      "words": "346",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d347",
      "name": "Shy Loop",
      "emoteId": "emote-shy",
      "words": "347",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d348",
      "name": "Star Gaze",
      "emoteId": "emote-stargaze",
      "words": "348",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d349",
      "name": "Celebrateidle",
      "emoteId": "emote-swing-celebrate-idle",
      "words": "349",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d350",
      "name": "Swingnet1",
      "emoteId": "emote-swing-net",
      "words": "350",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d351",
      "name": "Swingnet2",
      "emoteId": "emote-swing-net-2",
      "words": "351",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d352",
      "name": "Swingnet3",
      "emoteId": "emote-swing-net-3",
      "words": "352",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d353",
      "name": "Swingsneak",
      "emoteId": "emote-swing-sneak-Idle",
      "words": "353",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d354",
      "name": "Ignition Boost",
      "emoteId": "hcc-jetpack",
      "words": "354",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d355",
      "name": "Howl2",
      "emoteId": "idle-howl",
      "words": "355",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d356",
      "name": "Laying Phone Talk",
      "emoteId": "idle-laying-phone-talking",
      "words": "356",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d357",
      "name": "Tired",
      "emoteId": "idle-loop-tired",
      "words": "357",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d358",
      "name": "runningman",
      "emoteId": "dance-running-man",
      "words": "358",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d359",
      "name": "Cute Sit",
      "emoteId": "sit-cute",
      "words": "359",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d360",
      "name": "Ground Sit Crossed",
      "emoteId": "sit-ground-crossed",
      "words": "360",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d361",
      "name": "Ground Sit Relaxed",
      "emoteId": "sit-ground-relaxed",
      "words": "361",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d362",
      "name": "Laid2",
      "emoteId": "sit-idle-sleep",
      "words": "362",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d363",
      "name": "TikTok Dance",
      "emoteId": "dance-tiktok4",
      "words": "363",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d364",
      "name": "Hot Cocoa",
      "emoteId": "emote-holding-hot-cocoa",
      "words": "364",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d365",
      "name": "Mittens",
      "emoteId": "emote-mittens",
      "words": "365",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d366",
      "name": "Outfit",
      "emoteId": "emote-outfit",
      "words": "366",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d367",
      "name": "Yoga Surprise",
      "emoteId": "emote-yogaSurprise",
      "words": "367",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d368",
      "name": "kicking",
      "emoteId": "sit-idle-laidBack",
      "words": "368",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d369",
      "name": "gwiddy",
      "emoteId": "dance-griddy",
      "words": "369",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d370",
      "name": "sixseven",
      "emoteId": "emote-sixseven",
      "words": "370",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d371",
      "name": "sixseve",
      "emoteId": "emote-sixseve-noimg",
      "words": "371",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d372",
      "name": "scuba dance",
      "emoteId": "emote-scuba-dance",
      "words": "372",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d373",
      "name": "Argentine",
      "emoteId": "dance-argentine",
      "words": "373",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d374",
      "name": "Ballroom",
      "emoteId": "dance-ballroom",
      "words": "374",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d375",
      "name": "Belly Dance",
      "emoteId": "dance-belly",
      "words": "375",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d376",
      "name": "Breakdance 2",
      "emoteId": "dance-breakdance2",
      "words": "376",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d377",
      "name": "Can Can",
      "emoteId": "dance-can-can",
      "words": "377",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d378",
      "name": "Cha Cha",
      "emoteId": "dance-cha-cha",
      "words": "378",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d379",
      "name": "Charleston",
      "emoteId": "dance-charleston",
      "words": "379",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d380",
      "name": "Contemporary",
      "emoteId": "dance-contemporary",
      "words": "380",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d381",
      "name": "Cuban",
      "emoteId": "dance-cuban",
      "words": "381",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d382",
      "name": "Folk Dance",
      "emoteId": "dance-folk",
      "words": "382",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d383",
      "name": "Foxtrot",
      "emoteId": "dance-foxtrot",
      "words": "383",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d384",
      "name": "Freestyle",
      "emoteId": "dance-freestyle",
      "words": "384",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d385",
      "name": "Hip Hop",
      "emoteId": "dance-hip-hop",
      "words": "385",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d386",
      "name": "Jazz",
      "emoteId": "dance-jazz",
      "words": "386",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d387",
      "name": "Jive",
      "emoteId": "dance-jive",
      "words": "387",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d388",
      "name": "Latin",
      "emoteId": "dance-latin",
      "words": "388",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d389",
      "name": "Merengue",
      "emoteId": "dance-merengue",
      "words": "389",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d390",
      "name": "Modern Dance",
      "emoteId": "dance-modern",
      "words": "390",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d391",
      "name": "Moonwalk",
      "emoteId": "dance-moonwalk",
      "words": "391",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d392",
      "name": "Paso Doble",
      "emoteId": "dance-paso",
      "words": "392",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d393",
      "name": "Quickstep",
      "emoteId": "dance-quickstep",
      "words": "393",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d394",
      "name": "Robot 2",
      "emoteId": "dance-robot2",
      "words": "394",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d395",
      "name": "Rumba",
      "emoteId": "dance-rumba",
      "words": "395",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d396",
      "name": "Salsa",
      "emoteId": "dance-salsa",
      "words": "396",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d397",
      "name": "Samba",
      "emoteId": "dance-samba",
      "words": "397",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d398",
      "name": "Street Dance",
      "emoteId": "dance-street",
      "words": "398",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d399",
      "name": "Swing",
      "emoteId": "dance-swing",
      "words": "399",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d400",
      "name": "Tango",
      "emoteId": "dance-tango",
      "words": "400",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d401",
      "name": "Tap Dance 2",
      "emoteId": "dance-tap",
      "words": "401",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d402",
      "name": "Twist",
      "emoteId": "dance-twist",
      "words": "402",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d403",
      "name": "Viennese Waltz",
      "emoteId": "dance-viennese",
      "words": "403",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d404",
      "name": "Waltz",
      "emoteId": "dance-waltz",
      "words": "404",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d405",
      "name": "Bow 2",
      "emoteId": "emote-bow2",
      "words": "405",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d406",
      "name": "Clap",
      "emoteId": "emote-clap",
      "words": "406",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d407",
      "name": "Curtsy 2",
      "emoteId": "emote-curtsy2",
      "words": "407",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d408",
      "name": "Dance 1",
      "emoteId": "emote-dance1",
      "words": "408",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d409",
      "name": "Dance 2",
      "emoteId": "emote-dance2",
      "words": "409",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d410",
      "name": "Dance 3",
      "emoteId": "emote-dance3",
      "words": "410",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d411",
      "name": "Drums",
      "emoteId": "emote-drums",
      "words": "411",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d412",
      "name": "Flex 2",
      "emoteId": "emote-flex2",
      "words": "412",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d413",
      "name": "Laughing 2",
      "emoteId": "emote-lagughing",
      "words": "413",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d414",
      "name": "Mad",
      "emoteId": "emote-mad",
      "words": "414",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d415",
      "name": "Microphone",
      "emoteId": "emote-microphone",
      "words": "415",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d416",
      "name": "Mind Blown",
      "emoteId": "emote-mindblown",
      "words": "416",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d417",
      "name": "Nod",
      "emoteId": "emote-nod",
      "words": "417",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d418",
      "name": "Piano",
      "emoteId": "emote-piano",
      "words": "418",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d419",
      "name": "Point",
      "emoteId": "emote-point",
      "words": "419",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d420",
      "name": "Shake",
      "emoteId": "emote-shake",
      "words": "420",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d421",
      "name": "Shrug",
      "emoteId": "emote-shrug",
      "words": "421",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d422",
      "name": "Sing",
      "emoteId": "emote-sing",
      "words": "422",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d423",
      "name": "Sleepy",
      "emoteId": "emote-sleepy",
      "words": "423",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d424",
      "name": "The Wave 2",
      "emoteId": "emote-thewave",
      "words": "424",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d425",
      "name": "Thumbs Up 2",
      "emoteId": "emote-thumbsup",
      "words": "425",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d426",
      "name": "Violin",
      "emoteId": "emote-violin",
      "words": "426",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d427",
      "name": "Idle Relaxed",
      "emoteId": "idle_relaxed",
      "words": "427",
      "reply": "",
      "sensitive": false,
      "enabled": true
    },
    {
      "id": "d428",
      "name": "Idle Zombie",
      "emoteId": "Idle_zombie",
      "words": "428",
      "reply": "",
      "sensitive": false,
      "enabled": true
    }
  ]
};
