// =====================================================================
//  STORY FILE — edit this file to change text and photos.
//  You never need to touch game.js.
//
//  Text format:  { jp: "日本語", en: "English" }
//  Furigana:     write [漢字|かんじ]  →  shows かんじ above 漢字
//  Speakers:     who: "pibble" | "me" | "conductor" | "narrator"
//
//  Each station:
//    memory  → lines shown under the first photo (your slide text)
//    photos  → photos[0] is the photo you step into.
//              photos[1...] are hidden in the level — find them all
//              to open the torii gate. Each has its own caption.
//    intro / outro → optional extra lines (before / after the level)
//
//  Japanese marked  // (fixed)  had a tiny particle/spelling fix.
// =====================================================================

window.STORY = {
  gameTitle: "Saving Pibble",
  title:    { jp: "[銀河鉄道|ぎんがてつどう] ― わたしの[時間|じかん][旅行|りょこう]", en: "Galactic Railroad — A Journey Through My Time" },
  subtitle: { jp: "わたしの[写真|しゃしん]と[話|はなし]", en: "My photos and my story" },

  characters: {
    conductor: { jp: "[車掌|しゃしょう]さん", en: "Conductor" },
    me:        { jp: "わたし", en: "Me" },
    narrator:  { jp: "", en: "" },
    pibble:    { jp: "ピブル", en: "Pibble" },
    boss:      { jp: "[子犬|こいぬ]のボス", en: "Puppy Boss" },
  },

  // ---------------------------------------------------------------- OPENING
  // Pibble explains the mission at the station, before the train leaves.
  // ★ Change these lines to your own Japanese!
  opening: [
    { who: "pibble", jp: "こんにちは！ぼくはピブルです。", en: "Hi! I'm Pibble." },
    { who: "pibble", jp: "これは、ぼくの[金継|きんつ]ぎのかけらです。", en: "These are my kintsugi pieces." },
    { who: "pibble", jp: "[金継|きんつ]ぎは、われたものを[金|きん]でなおすことです。", en: "Kintsugi is fixing broken things with gold." },
    { who: "pibble", jp: "[百匹|ひゃっぴき]の[子犬|こいぬ]がぼくを[食|た]べたから、かけらをつけなければなりません！！", en: "The hundred puppies ate me, so we have to put the pieces back together!!" }, // (fixed) は→が, 百匹子犬→百匹の子犬, つけましょう→つけなければなりません (have to)
    { who: "pibble", jp: "かけらは[時間|じかん]の[中|なか]にあります。[駅|えき]にひとつずつ。", en: "The pieces are lost in time, one at each station." },
    { who: "pibble", jp: "[写真|しゃしん]を[見|み]つけて、かけらをあつめてください！", en: "Find the photos and collect the pieces!" },
    { who: "pibble", jp: "おわんがなおったら…ぼくが[百匹|ひゃっぴき]の[子犬|こいぬ]を[食|た]べます！", en: "And when the bowl is whole… I'll be the one who eats the hundred puppies!" },
  ],
  // Then the puppies arrive and you run along the top of the train.
  chase: {
    alarm: [
      { who: "pibble", jp: "あっ！[子犬|こいぬ]が[来|き]ました！！", en: "Oh no! The puppies are here!!" },
      { who: "pibble", jp: "にげて！れっしゃの[上|うえ]を[走|はし]って！", en: "Run! Run along the top of the train!" },
    ],
    weapon: [
      { who: "pibble", jp: "ビッグマック・ランチャー！！Xで[子犬|こいぬ]をうって！", en: "A Big Mac Launcher!! Press X to shoot the puppies!" },
    ],
    // little notes on the train roof: hints about where to go first
    hints: [
      { who: "narrator", jp: "メモ①：「つぎの[駅|えき]は、とてもとおいです。」", en: "Note 1: \"The next station is very far away.\"" },
      { who: "narrator", jp: "メモ②：「わたしが[生|う]まれる[前|まえ]…」", en: "Note 2: \"Before I was born…\"" },
      { who: "narrator", jp: "メモ③：「[上|うえ]を[見|み]て！[星|ほし]がたくさん！」", en: "Note 3: \"Look up! So many stars!\"" },
    ],
    // at the front of the train: pick where to go. The one with right: true opens the portal.
    question: { who: "pibble", jp: "どこへ[行|い]きますか？▲でえらんでください。", en: "Where do we go? Stand on a sign and press ▲." },
    choices: [
      { jp: "[海|うみ]", en: "Sea" },
      { jp: "[宇宙|うちゅう]", en: "Space", right: true },
      { jp: "[山|やま]", en: "Mountain" },
    ],
    wrong: { who: "pibble", jp: "ちがう！メモをよんで！", en: "Nope! Read the notes!" },
    right: [
      { who: "pibble", jp: "そうです！わたしの[旅|たび]は[宇宙|うちゅう]からはじまります！", en: "Yes! The journey starts in space!" },
    ],
  },

  stations: [
    // ------------------------------------------------------------ 1  before birth
    {
      id: "space", theme: "space",
      era:  { jp: "宇宙", kana: "うちゅう", en: "Space" },
      when: { jp: "138億年前", en: "13.8 billion years ago" },
      age:  { jp: "[生|う]まれる[前|まえ]", en: "Before I was born" },
      memory: [
        { who: "me", jp: "[生|う]まれる[前|まえ]に、ちいさすぎます。", en: "Before I was born, I was too small." }, // (fixed) ちさすぎ→ちいさすぎ
        { who: "me", jp: "MCDONALDSはまだ[食|た]べられません。", en: "I can't eat McDonald's yet." },
      ],
      photos: [
        { src: "photos/01_ultrasound.jpg" },
      ],
      outro: [
        { who: "me", jp: "DINOSAURだと[思|おも]います。", en: "I think I'm a dinosaur." }, // (fixed) と→だと
      ],
    },
    // ------------------------------------------------------------ 2  age 0
    {
      id: "dino", theme: "dino",
      era:  { jp: "恐竜時代", kana: "きょうりゅうじだい", en: "Age of Dinosaurs" },
      when: { jp: "6600万年前", en: "66 million years ago" },
      age:  { jp: "0さい", en: "Age 0" },
      playerAge: 0,
      memory: [
        { who: "me", jp: "はじめて[起|お]きます。", en: "I wake up for the first time." }, // (fixed) はじめは→はじめて
      ],
      photos: [
        { src: "photos/02_newborn.jpg" },
      ],
    },
    // ------------------------------------------------------------ 3  age 1
    {
      id: "ice", theme: "ice",
      era:  { jp: "氷河期", kana: "ひょうがき", en: "Ice Age" },
      when: { jp: "2万年前", en: "20,000 years ago" },
      age:  { jp: "1さい", en: "Age 1" },
      playerAge: 0,
      memory: [
        { who: "me", jp: "これは、わたしがはじめていろいろなものになった[時|とき]です。", en: "This is when I started to become a lot of things." },
      ],
      photos: [
        { src: "photos/03_baptism.jpg", jp: "Baptizedになります。", en: "I get baptized.", look: { outfit: 'gown' } },  // (fixed) を→に
        { src: "photos/03_santa.jpg",   jp: "SANTAになります。", en: "I become Santa.", look: { outfit: 'santa' } },     // (fixed)
        { src: "photos/03_onesie.jpg",  jp: "Polishになります。", en: "I become Polish.", look: { outfit: 'polish' } },   // (fixed)
        { src: "photos/03_pooh.jpg",    jp: "WINNIE THE POOHになります。", en: "I become Winnie the Pooh.", look: { outfit: 'bear', hold: 'honey' } }, // (fixed)
      ],
    },
    // ------------------------------------------------------------ 4  age 1–2
    {
      id: "egypt", theme: "egypt",
      raid: { weapon: 'fries', count: 14 },   // the puppies come back! (delete this line to turn it off)
      era:  { jp: "古代エジプト", kana: "こだいエジプト", en: "Ancient Egypt" },
      when: { jp: "紀元前2500年", en: "2500 BC" },
      age:  { jp: "1〜2さい", en: "Age 1–2" },
      playerAge: 0,
      memory: [
        { who: "me", jp: "MEXICANになります。", en: "I become Mexican." }, // (fixed)
      ],
      photos: [
        { src: "photos/04_sombrero.jpg", look: { outfit: 'sombrero' } },
        { src: "photos/04_car.jpg",    jp: "うんてんしゅになります。", en: "I become a driver.", look: { ride: 'car' } },       // (fixed)
        { src: "photos/04_cactus.jpg", jp: "ALCOHOLICになります。", en: "I become an alcoholic. (joke!)", look: { keepRide: true, fx: 'bubbles' } }, // (fixed)
        { src: "photos/04_swim.jpg",   jp: "ずっと、[泳|およ]ぐことになります。", en: "I keep on swimming.", at: "underwater", look: { outfit: 'goggles' } }, // (fixed) ずと→ずっと, を→に
        { src: "photos/04_duck.jpg",   jp: "そして、アヒル！！！", en: "And then — a duck!!!", at: "surface", look: { buddy: 'duck' } },
      ],
    },
    // ------------------------------------------------------------ 5  age 3–4
    {
      id: "rome", theme: "rome",
      era:  { jp: "古代ローマ", kana: "こだいローマ", en: "Ancient Rome" },
      when: { jp: "西暦100年", en: "100 AD" },
      age:  { jp: "3〜4さい", en: "Age 3–4" },
      playerAge: 1,
      memory: [
        { who: "me", jp: "プロBIKERに[早|はや]くなります。", en: "I quickly become a pro biker." }, // (fixed) は→に
      ],
      photos: [
        { src: "photos/05_bike.jpg", look: { ride: 'bike', outfit: 'helmet' } },
        { src: "photos/05_pony.jpg", jp: "それから、プロHORSERIDERになります。", en: "Then I become a pro horse rider.", look: { ride: 'pony' } }, // (fixed)
      ],
    },
    // ------------------------------------------------------------ 6  age 5
    {
      id: "heian", theme: "heian",
      era:  { jp: "平安京", kana: "へいあんきょう", en: "Heian-kyō (Old Kyoto)" },
      when: { jp: "西暦1000年", en: "1000 AD" },
      age:  { jp: "5さい", en: "Age 5" },
      playerAge: 1,
      memory: [
        { who: "me", jp: "[古|ふる]いPOLITICIANになります。", en: "I become an old-time politician." }, // (fixed)
      ],
      photos: [
        { src: "photos/06_politician.jpg", look: { outfit: 'flatcap' } },
      ],
    },
    // ------------------------------------------------------------ 7  age 6–7
    {
      id: "edo", theme: "edo",
      // THE WHALE: find the whale photo on the lake → the whale eats you →
      // climb up inside it → find the boss's HQ in its brain → boss fight.
      whale: {
        appear: [
          { who: "pibble", jp: "えっ！？くじらに[食|た]べられました！", en: "Huh?! We got eaten by a whale!" },
          { who: "boss",   jp: "ワン！ぼくは[子犬|こいぬ]のボスです！", en: "Woof! I'm the Puppy Boss!" },
          { who: "boss",   jp: "このくじらは、ぼくのです！", en: "This whale is mine!" },
        ],
        inside: [
          { who: "pibble", jp: "ここは、くじらの[中|なか]です！", en: "We're inside the whale!" },
          { who: "pibble", jp: "ボスのHQは、くじらの[頭|あたま]の[中|なか]にあります。[上|うえ]へ[行|い]こう！", en: "The boss's HQ is in the whale's head. Let's climb up!" },
        ],
        raid: { count: 16 },   // puppies inside the whale. The taco photo gives you the TACO LAUNCHER.
        hint: { who: "narrator", jp: "メモ：「HQは[赤|あか]いドアのうしろです。」", en: "Note: \"The HQ is behind the red door.\"" },
        question: { who: "pibble", jp: "どのドアですか？ドアの[前|まえ]で▲！", en: "Which door? Stand in front of it and press ▲!" },
        doors: [
          { jp: "[青|あお]いドア", en: "Blue door" },
          { jp: "[赤|あか]いドア", en: "Red door", right: true },
          { jp: "[黄色|きいろ]いドア", en: "Yellow door" },
        ],
        wrong: { who: "pibble", jp: "ちがう！メモをよんで！", en: "Nope! Read the note!" },
        bossStart: [
          { who: "boss",   jp: "ワン！ここまで[来|き]ましたか！", en: "Woof! So you made it all the way here!" },
          { who: "pibble", jp: "タコス・ランチャーでうって！", en: "Shoot him with the Taco Launcher!" },
        ],
        bossEscape: [
          { who: "boss",   jp: "ワン…！おぼえていてください！", en: "Woof… You'll remember this!" },
          { who: "pibble", jp: "にげました！でも、つぎの[駅|えき]へ[行|い]こう！", en: "He got away! Let's go on to the next station!" },
        ],
      },
      era:  { jp: "江戸", kana: "えど", en: "Edo Japan" },
      when: { jp: "1800年", en: "1800" },
      age:  { jp: "6〜7さい", en: "Age 6–7" },
      playerAge: 2,
      memory: [
        { who: "me", jp: "FARMERにもなります。", en: "I also become a farmer." }, // (fixed)
      ],
      photos: [
        { src: "photos/07_farmer.jpg", look: { outfit: 'straw' } },
        { src: "photos/07_whale.jpg", jp: "WHALEは[私|わたし]を[食|た]べます。", en: "A whale eats me.", at: "surface", look: { fx: 'splash' } }, // (fixed) に→を
        { src: "photos/07_sleep.jpg", jp: "", en: "", look: { outfit: 'nightcap' } },
        { src: "photos/07_tacos.jpg", jp: "[私|わたし]はタコスはじめての[時|とき]だいすきです。ときどき[家族|かぞく]といっしょにMEXICANなレストランに[行|い]きます。", en: "I loved tacos from the first time. Sometimes I go to a Mexican restaurant with my family.", weapon: "taco", look: { hold: 'taco' } }, // (fixed) いしょ→いっしょ, レスタラン→レストラン
      ],
      exit: "tamatebako", // Urashima Tarō's box carries you to the next era
    },
    // ------------------------------------------------------------ 8  age 8
    {
      id: "meiji", theme: "meiji",
      // THE MATCH: after you find all the photos here (soccer too), the puppies
      // challenge you to soccer at a Tokyo stadium… and they cheat. Then: revenge.
      stadium: {
        arrive: [
          { who: "pibble", jp: "あっ！[子犬|こいぬ]たちです！", en: "Oh no! The puppies!" },
          { who: "boss",   jp: "ワン！サッカーで[勝負|しょうぶ]です！", en: "Woof! Let's settle this with soccer!" },
        ],
        zone: { who: "boss", jp: "[子犬|こいぬ]ゾーン、はじめ！！ぼくたちはとめられません！", en: "Puppy Zone, activate!! You can't stop us!" },
        lose: [
          { who: "boss", jp: "ワンワン！ぼくたちの[勝|か]ちです！", en: "Woof woof! We win!" },
          { who: "me",   jp: "[負|ま]けました…", en: "We lost…" },
        ],
        weapon: [
          { who: "pibble", jp: "あっ！これは…シェイク・バズーカ！！", en: "Wait! This is… the Milkshake Bazooka!!" },
        ],
        sad: [
          { who: "boss", jp: "くぅーん…", en: "*whimper*…" },
          { who: "boss", jp: "[子犬|こいぬ][軍|ぐん]！[来|き]てください！！", en: "Puppy Army! Get over here!!" },
          { who: "me",   jp: "えっ！？", en: "Huh!?" },
          { who: "pibble", jp: "にげて！ポータルへ[走|はし]って！！", en: "Run! To the portal!!" },
        ],
      },
      era:  { jp: "明治", kana: "めいじ", en: "Meiji Japan" },
      when: { jp: "1872年 ― 日本初の鉄道", en: "1872 — Japan's first railway" },
      age:  { jp: "8さい", en: "Age 8" },
      playerAge: 2,
      memory: [
        { who: "me", jp: "メキシコでおばあさんは[私|わたし]にとりをくれます。", en: "In Mexico, my grandma gives me a chick." },
      ],
      photos: [
        { src: "photos/08_chick.jpg", look: { buddy: 'chick' } },
        { src: "photos/08_guitar.jpg", jp: "はじめて、ギターをならいます。", en: "I learn guitar for the first time.", look: { back: 'guitar' } }, // (fixed)
        { src: "photos/08_kungfu.jpg", jp: "KUNGFUもはじめてならいます。", en: "I also learn kung fu for the first time.", look: { outfit: 'kungfu' } }, // (fixed)
        { src: "photos/08_soccer.jpg", jp: "サッカーをします。", en: "I play soccer.", look: { hold: 'ball' } }, // (fixed) サッカ→サッカー
      ],
    },
    // ------------------------------------------------------------ 9  age 9 (+14)
    {
      id: "rocket", theme: "rocket",
      era:  { jp: "月面着陸", kana: "げつめんちゃくりく", en: "The Moon Landing" },
      when: { jp: "1969年", en: "1969" },
      age:  { jp: "9さい", en: "Age 9" },
      playerAge: 2,
      memory: [
        { who: "me", jp: "ロケットをつくります。", en: "I build a rocket." }, // (fixed) つき→つくり
      ],
      photos: [
        { src: "photos/09_rocket.jpg", look: { back: 'rocket' } },
        { src: "photos/09_rocket2.jpg", jp: "14さい：二番目のLEGOロケットをつくります。", en: "Age 14: I build my second LEGO rocket.", look: { back: 'rocket' } }, // (fixed)
        { src: "photos/09_boat.jpg",    jp: "ふねもつくります。", en: "I build a boat, too.", look: { hold: 'boat' } }, // (fixed)
      ],
    },
    // ------------------------------------------------------------ 10  age 10–13
    {
      id: "phone", theme: "phone",
      era:  { jp: "スマホ時代", kana: "スマホじだい", en: "The Smartphone Age" },
      when: { jp: "2010年代", en: "2010s" },
      age:  { jp: "10〜13さい", en: "Age 10–13" },
      playerAge: 3,
      memory: [
        { who: "me", jp: "メキシコに[行|い]きます。", en: "I go to Mexico." },
      ],
      photos: [
        { src: "photos/10_mexico.jpg", look: { outfit: 'sombrero' } },
        { src: "photos/10_aquarium.jpg", jp: "", en: "", look: { buddy: 'fish' } },
        { src: "photos/10_snapchat.jpg", jp: "SNAPCHATをはじめて[見|み]つけます。", en: "I discover Snapchat for the first time.", look: { hold: 'phone' } }, // (fixed)
        { src: "photos/10_uni.jpg",      jp: "13さい：ユニに[来|き]ます！！！", en: "Age 13: I come to Uni!!!", look: { back: 'backpack' } },
      ],
    },
    // ------------------------------------------------------------ 11  age 14–16
    {
      id: "now", theme: "world",
      raid: { weapon: 'all', count: 30 },   // the puppies come back! (delete this line to turn it off)
      era:  { jp: "今", kana: "いま", en: "Now" },
      when: { jp: "今", en: "Now" },
      age:  { jp: "14〜16さい ― 今のわたし", en: "Age 14–16 — me today" },
      playerAge: 3,
      memory: [
        { who: "me", jp: "メキシコにもういちど[行|い]きます。", en: "I go to Mexico once more." }, // (fixed) もいちょど→もういちど
      ],
      photos: [
        { src: "photos/11_pyramid.jpg", look: { outfit: 'sunhat' } },
        { src: "photos/11_rabbit.jpg",      jp: "", en: "", look: { buddy: 'bunny' } },
        { src: "photos/11_poland_kids.jpg", jp: "ポーランドに[行|い]きます。", en: "I go to Poland.", look: { hold: 'flag' } }, // (fixed)
        { src: "photos/11_knight.jpg",      jp: "15さい：ポーランドにもういちど[行|い]きます。", en: "Age 15: I go to Poland once more.", look: { outfit: 'knight', hold: 'sword' } }, // (fixed)
        { src: "photos/11_castle.jpg",      jp: "", en: "" },
        { src: "photos/11_jamaica.jpg",     jp: "16さい：ジャマイカに[行|い]きます。", en: "Age 16: I go to Jamaica.", look: { outfit: 'shades' } },
        { src: "photos/11_sunset.jpg",      jp: "", en: "" },
      ],
    },
  ],

  // Ending: you walk past every photo, the bowl is whole, and Pibble gets the puppies.
  ending: [
    { who: "pibble", jp: "おわんがなおりました！", en: "The bowl is whole again!" },
    { who: "pibble", jp: "じゃあ…ぼくが[百匹|ひゃっぴき]の[子犬|こいぬ]を[食|た]べます！！", en: "So now… I eat the hundred puppies!!" },
  ],
  ending2: [
    { who: "pibble", jp: "ごちそうさまでした！", en: "Thanks for the meal!" },
    // { who: "me", jp: "（おわりの言葉）", en: "(your last line)" },
  ],

  // ---------------------------------------------------------------- Class quiz (Pibble Quiz)
  // Each question: a photo, a question, 4 choices. The FIRST choice is the right one
  // (the game shuffles them). Add, remove or change any of these!
  quiz: {
    title: { jp: "ピブル・クイズ", en: "Pibble Quiz" },
    rounds: 6,          // how many questions per game (picked at random)
    seconds: 20,        // time for each question
    questions: [
      { src: "photos/03_santa.jpg",   q: { jp: "わたしは[何|なに]になりましたか？", en: "What did I become?" },
        c: [ { jp: "サンタ", en: "Santa" }, { jp: "にんじゃ", en: "a ninja" }, { jp: "パイロット", en: "a pilot" }, { jp: "ピエロ", en: "a clown" } ] },
      { src: "photos/03_pooh.jpg",    q: { jp: "わたしは[何|なに]になりましたか？", en: "What did I become?" },
        c: [ { jp: "プーさん", en: "Winnie the Pooh" }, { jp: "ピカチュウ", en: "Pikachu" }, { jp: "トトロ", en: "Totoro" }, { jp: "ドラえもん", en: "Doraemon" } ] },
      { src: "photos/04_car.jpg",     q: { jp: "わたしは[何|なに]になりましたか？", en: "What did I become?" },
        c: [ { jp: "うんてんしゅ", en: "a driver" }, { jp: "いしゃ", en: "a doctor" }, { jp: "せんせい", en: "a teacher" }, { jp: "コック", en: "a cook" } ] },
      { src: "photos/04_duck.jpg",    q: { jp: "[何|なに]がいますか？", en: "What is in the photo?" },
        c: [ { jp: "アヒル", en: "a duck" }, { jp: "ペンギン", en: "a penguin" }, { jp: "ねこ", en: "a cat" }, { jp: "百匹の子犬", en: "100 puppies" } ] },
      { src: "photos/07_whale.jpg",   q: { jp: "[何|なに]がわたしを[食|た]べましたか？", en: "What ate me?" },
        c: [ { jp: "くじら", en: "a whale" }, { jp: "サメ", en: "a shark" }, { jp: "ワニ", en: "a crocodile" }, { jp: "ピブル", en: "Pibble" } ] },
      { src: "photos/07_tacos.jpg",   q: { jp: "わたしのだいすきな[食|た]べものは？", en: "My favourite food?" },
        c: [ { jp: "タコス", en: "tacos" }, { jp: "すし", en: "sushi" }, { jp: "ピザ", en: "pizza" }, { jp: "ラーメン", en: "ramen" } ] },
      { src: "photos/08_kungfu.jpg",  q: { jp: "はじめて[何|なに]をならいましたか？", en: "What did I learn for the first time?" },
        c: [ { jp: "カンフー", en: "kung fu" }, { jp: "からて", en: "karate" }, { jp: "じゅうどう", en: "judo" }, { jp: "けんどう", en: "kendo" } ] },
      { src: "photos/08_guitar.jpg",  q: { jp: "はじめて[何|なに]をならいましたか？", en: "What did I learn for the first time?" },
        c: [ { jp: "ギター", en: "guitar" }, { jp: "ピアノ", en: "piano" }, { jp: "ドラム", en: "drums" }, { jp: "バイオリン", en: "violin" } ] },
      { src: "photos/09_rocket2.jpg", q: { jp: "14さいで[何|なに]をつくりましたか？", en: "What did I build at 14?" },
        c: [ { jp: "LEGOロケット", en: "a LEGO rocket" }, { jp: "ロボット", en: "a robot" }, { jp: "ケーキ", en: "a cake" }, { jp: "おしろ", en: "a castle" } ] },
      { src: "photos/10_snapchat.jpg", q: { jp: "はじめて[何|なに]を[見|み]つけましたか？", en: "What did I discover for the first time?" },
        c: [ { jp: "SNAPCHAT", en: "Snapchat" }, { jp: "TIKTOK", en: "TikTok" }, { jp: "YOUTUBE", en: "YouTube" }, { jp: "LINE", en: "LINE" } ] },
      { src: "photos/11_knight.jpg",  q: { jp: "わたしは[何|なに]になりましたか？", en: "What did I become?" },
        c: [ { jp: "ナイト", en: "a knight" }, { jp: "おうさま", en: "a king" }, { jp: "まほうつかい", en: "a wizard" }, { jp: "ドラゴン", en: "a dragon" } ] },
      { src: "photos/11_jamaica.jpg", q: { jp: "16さいでどこに[行|い]きましたか？", en: "Where did I go at 16?" },
        c: [ { jp: "ジャマイカ", en: "Jamaica" }, { jp: "ハワイ", en: "Hawaii" }, { jp: "フランス", en: "France" }, { jp: "ブラジル", en: "Brazil" } ] },
    ],
  },
};
