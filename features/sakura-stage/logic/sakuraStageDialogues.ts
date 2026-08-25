import type { StageDialogueDefinition } from "@/features/stage/logic/stageDefinition";

export const SAKURA_STAGE_DIALOGUES = [
  {
    id: "sakura-town-prince-ra-first-meeting",
    speakerName: "ラー王子",
    lines: [
      "なんだおまえら。城に用があるのか？",
      "ムダムダ！このラー王子様ですら入れてもらえなかったんだからな！",
      "……なんだその顔。",
      "おまえ、ボクより強いつもりか？",
      "ちょうどムシャクシャしてたところだ！",
      "勝負しろ！",
    ],
  },
  {
    id: "sakura-town-prince-ra-first-battle-victory",
    speakerName: "ラー王子",
    lines: [
      "ぐぬぬ……！",
      "きょ、今日はちょっと調子が悪かっただけだからな！",
      "覚えてろよーっ！",
    ],
  },
  {
    id: "sakura-town-prince-ra-first-battle-defeat",
    speakerName: "ラー王子",
    lines: [
      "へへーん！ やっぱりボクの方が強いじゃないか！",
      "もっと修行してからボクに挑むんだな！",
      "じゃあな！",
    ],
  },
  {
    id: "sakura-entrance-inn",
    speakerName: "宿屋",
    lines: ["宿屋です。", "（準備中）"],
  },
  {
    id: "sakura-entrance-guide-onigiri",
    speakerName: "おにぎり",
    lines: [
      "ようこそ！",
      "この町では料理同士が",
      "腕を磨くために",
      "手合わせをしているんだ！",
      "焦らず、",
      "町を歩いてみてね！",
    ],
  },
  {
    id: "sakura-entrance-egg-sushi",
    speakerName: "たまご寿司",
    lines: [
      "いらっしゃい。",
      "このあたりは風がやさしくて、",
      "酢飯もふんわり落ち着くんだ。",
    ],
  },
  {
    id: "sakura-entrance-udon",
    speakerName: "うどん",
    lines: [
      "旅のはじまりは、",
      "ゆっくりでいいんだよ。",
      "あたたかい町だからね。",
    ],
  },
  {
    id: "sakura-entrance-sign",
    speakerName: "木製看板",
    lines: ["サクラの町", "ようこそ！"],
  },
  {
    id: "sakura-entrance-bench",
    speakerName: "ベンチ",
    lines: ["料理たちが", "休憩しているみたい。"],
  },
  {
    id: "sakura-entrance-gate",
    speakerName: "町門",
    lines: ["ここから", "サクラ街道へ続いている。"],
  },
  {
    id: "sakura-shopping-conveyor-sushi",
    speakerName: "回転寿司",
    lines: [
      "今日はよく賑わっているね。",
      "いろんな料理が通るから、",
      "見ているだけでも楽しいよ。",
    ],
  },
  {
    id: "sakura-shopping-sparring-white-rice",
    speakerName: "白ご飯",
    lines: [
      "ぼくはこの商店街で",
      "手合わせの相手をしているんだ。",
      "準備ができたら声をかけてね。",
    ],
  },
  {
    id: "sakura-shopping-sparring-white-rice-victory",
    speakerName: "白ご飯",
    lines: ["おいしかった！", "また腕を磨こう！"],
  },
  {
    id: "sakura-shopping-dango-shop",
    speakerName: "団子屋",
    lines: ["今日は焼きたてのお団子が", "人気みたい。"],
  },
  {
    id: "sakura-shopping-tea-shop",
    speakerName: "お茶屋",
    lines: ["いい香りのお茶が", "町中に広がっている。"],
  },
  {
    id: "sakura-shopping-greengrocer",
    speakerName: "八百屋",
    lines: ["新鮮な野菜が", "きれいに並んでいる。"],
  },
  {
    id: "sakura-shopping-lantern",
    speakerName: "提灯",
    lines: ["夜になると", "町を優しく照らす。"],
  },
  {
    id: "sakura-shopping-stall-back-chest-fe",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-shopping-tree-back-chest-recipe",
    speakerName: "宝箱",
    lines: ["レシピを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-shopping-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-shopping-stall-back-sign",
    speakerName: "屋台裏",
    lines: ["屋台の裏にも", "小さな通り道が続いている。"],
  },
  {
    id: "sakura-shopping-sakura-back-sign",
    speakerName: "桜並木",
    lines: ["桜の枝の向こうに", "静かな抜け道が見える。"],
  },
  {
    id: "sakura-residential-vinegared-rice",
    speakerName: "酢飯",
    lines: [
      "ここではみんな、",
      "朝から料理の腕を磨いているんだ。",
      "でも、休む時間も",
      "ちゃんと大切にしているよ。",
    ],
  },
  {
    id: "sakura-residential-tkg",
    speakerName: "TKG",
    lines: [
      "井戸の近くは",
      "風が気持ちいいんだ。",
      "神社へ行く前に、",
      "少し町を見ていくといいよ！",
    ],
  },
  {
    id: "sakura-residential-sparring-udon",
    speakerName: "うどん",
    lines: ["少し手合わせをしていかない？"],
  },
  {
    id: "sakura-residential-sparring-udon-victory",
    speakerName: "うどん",
    lines: ["なかなかコシのある料理だね！", "またいつか手合わせしよう！"],
  },
  {
    id: "sakura-residential-well",
    speakerName: "井戸",
    lines: ["料理たちが毎日使っている", "きれいな井戸だ。"],
  },
  {
    id: "sakura-residential-miso-barrel",
    speakerName: "味噌樽",
    lines: ["じっくり時間をかけて", "味噌を育てているみたい。"],
  },
  {
    id: "sakura-residential-soy-sauce-barrel",
    speakerName: "醤油樽",
    lines: ["香ばしい醤油の香りが", "少しだけ漂っている。"],
  },
  {
    id: "sakura-residential-veranda",
    speakerName: "縁側",
    lines: ["ここで料理たちが", "ひなたぼっこをするみたい。"],
  },
  {
    id: "sakura-residential-fork-tool",
    speakerName: "フォークの農具",
    lines: ["大きなフォークが", "農具のように使われている。"],
  },
  {
    id: "sakura-residential-small-garden",
    speakerName: "小さな庭",
    lines: ["春の野菜が", "大切に育てられている。"],
  },
  {
    id: "sakura-residential-house-back-note",
    speakerName: "家の裏",
    lines: ["家の裏にも", "細い生活道が続いている。"],
  },
  {
    id: "sakura-residential-well-back-note",
    speakerName: "井戸の裏",
    lines: ["井戸の裏は涼しくて、", "小さな隠れ場所になっている。"],
  },
  {
    id: "sakura-residential-fe-chest",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-residential-recipe-note-03",
    speakerName: "レシピメモ",
    lines: ["レシピメモ No.03を見つけた。", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-residential-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-shrine-conveyor-sushi",
    speakerName: "回転寿司",
    lines: ["ここではみんな、", "まず一礼してから修行を始めるんだ。", "気持ちがすっと整うよ。"],
  },
  {
    id: "sakura-shrine-vinegared-rice",
    speakerName: "酢飯",
    lines: ["御神木の下にいると、", "町のみんなの声が", "ゆっくり重なって聞こえる気がするよ。"],
  },
  {
    id: "sakura-shrine-sparring-fish",
    speakerName: "おさかな",
    lines: ["ここは静かな修行の場だ。", "よければ、ひと勝負どうだい？"],
  },
  {
    id: "sakura-shrine-sparring-fish-victory",
    speakerName: "おさかな",
    lines: ["いい包丁さばきだった。", "また修行しよう。"],
  },
  {
    id: "sakura-shrine-chozuya",
    speakerName: "手水舎",
    lines: ["木製のおたまが置かれている。", "心もお腹も整った気がする。"],
  },
  {
    id: "sakura-shrine-ema-stronger",
    speakerName: "絵馬",
    lines: ["もっと強くなれますように。"],
  },
  {
    id: "sakura-shrine-ema-sushi",
    speakerName: "絵馬",
    lines: ["いつか特上握り寿司様みたいに", "なれますように。"],
  },
  {
    id: "sakura-shrine-ema-cook",
    speakerName: "絵馬",
    lines: ["毎日おいしく料理できますように。"],
  },
  {
    id: "sakura-shrine-bell",
    speakerName: "鈴",
    lines: ["カラン……", "澄んだ音が町中へ響いた。"],
  },
  {
    id: "sakura-shrine-offertory-box",
    speakerName: "お賽銭箱",
    lines: ["今はまだ奉納できないみたい。"],
  },
  {
    id: "sakura-shrine-stone-lantern",
    speakerName: "石灯籠",
    lines: ["やさしい灯りが", "町を見守っている。"],
  },
  {
    id: "sakura-shrine-torii",
    speakerName: "鳥居",
    lines: ["ここから先は", "神聖な場所だ。"],
  },
  {
    id: "sakura-shrine-wagasa",
    speakerName: "和傘",
    lines: ["きれいに手入れされている。"],
  },
  {
    id: "sakura-shrine-moss",
    speakerName: "苔",
    lines: ["静かな時間が", "流れている。"],
  },
  {
    id: "sakura-shrine-sacred-tree",
    speakerName: "御神木",
    lines: ["町のみんなを", "ずっと見守ってきた", "大きな桜の木だ。"],
  },
  {
    id: "sakura-shrine-tree-back-note",
    speakerName: "御神木の裏",
    lines: ["御神木の裏側にも", "静かな小道が続いている。"],
  },
  {
    id: "sakura-shrine-lantern-back-note",
    speakerName: "石灯籠の裏",
    lines: ["石灯籠の陰に", "ひんやりした空気が残っている。"],
  },
  {
    id: "sakura-shrine-fe-chest",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-shrine-recipe-chest",
    speakerName: "宝箱",
    lines: ["レシピを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-shrine-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-bamboo-friendly-vegetables",
    speakerName: "やさい",
    lines: ["この竹林は静かだけど、", "風の音を聞いていると", "落ち着くんだ。"],
  },
  {
    id: "sakura-bamboo-friendly-egg-sushi",
    speakerName: "たまご寿司",
    lines: ["道が分かれているように見えても、", "城下町へ続く道はひとつだよ。", "竹の間をよく見て進んでね。"],
  },
  {
    id: "sakura-bamboo-sparring-vegetables",
    speakerName: "やさい",
    lines: ["竹林で修行しているんだ。", "少し手合わせしていかない？"],
  },
  {
    id: "sakura-bamboo-sparring-vegetables-victory",
    speakerName: "やさい",
    lines: ["まっすぐ伸びる竹みたいな", "いい戦いだったよ！", "また一緒に修行しよう！"],
  },
  {
    id: "sakura-bamboo-guide-sign",
    speakerName: "竹製の案内板",
    lines: ["この先、", "サクラ城下町。"],
  },
  {
    id: "sakura-bamboo-tube",
    speakerName: "竹筒",
    lines: ["竹の中を風が通り、", "やさしい音が鳴っている。"],
  },
  {
    id: "sakura-bamboo-basket",
    speakerName: "竹かご",
    lines: ["採れたての食材を", "運ぶための竹かごだ。"],
  },
  {
    id: "sakura-bamboo-mossy-stone",
    speakerName: "苔の生えた石",
    lines: ["長い時間をかけて、", "きれいな苔が育っている。"],
  },
  {
    id: "sakura-bamboo-rest-shelter",
    speakerName: "休憩所",
    lines: ["旅の料理たちが", "ここでひと休みするみたい。"],
  },
  {
    id: "sakura-bamboo-gap-view",
    speakerName: "竹の隙間",
    lines: ["竹の向こうに", "城下町が少し見える。"],
  },
  {
    id: "sakura-bamboo-fallen-leaves",
    speakerName: "落ち葉",
    lines: ["竹の葉が", "静かに積もっている。"],
  },
  {
    id: "sakura-bamboo-hidden-wind",
    speakerName: "隠し通路の奥",
    lines: ["ここだけ風の流れが", "少し違うみたい。"],
  },
  {
    id: "sakura-bamboo-fe-chest",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-bamboo-recipe-chest",
    speakerName: "宝箱",
    lines: ["レシピを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-bamboo-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-castle-town-conveyor-sushi",
    speakerName: "回転寿司",
    lines: ["サクラ城へ挑む料理たちが、", "ここで最後の準備をするんだ。", "みんな少し緊張しているけど、", "どこか楽しそうだろ？"],
  },
  {
    id: "sakura-castle-town-tkg",
    speakerName: "TKG",
    lines: ["城の前まで来ると、", "さすがにドキドキするね。", "でも、ここまで来たなら", "胸を張って進もう！"],
  },
  {
    id: "sakura-castle-town-fish",
    speakerName: "おさかな",
    lines: ["特上握り寿司様は強いよ。", "でも、挑戦する料理を", "笑ったりはしないんだ。"],
  },
  {
    id: "sakura-castle-town-sparring-egg-sushi",
    speakerName: "たまご寿司",
    lines: ["サクラ城へ挑む前に、", "最後の手合わせをしない？"],
  },
  {
    id: "sakura-castle-town-sparring-egg-sushi-victory",
    speakerName: "たまご寿司",
    lines: ["その調子なら、", "サクラ城でもきっと戦えるよ！", "いい勝負だった！"],
  },
  {
    id: "sakura-castle-town-gate",
    speakerName: "城下町の門",
    lines: ["ここから先は、", "サクラ城の城下町だ。"],
  },
  {
    id: "sakura-castle-town-challenger-reception",
    speakerName: "挑戦者受付所",
    lines: ["サクラ城へ挑む料理たちの", "名前が並んでいる。", "タマゴゥの名前は", "まだ書かれていない。"],
  },
  {
    id: "sakura-castle-town-training-yard",
    speakerName: "修行場",
    lines: ["料理たちが", "最後の調整をしている。"],
  },
  {
    id: "sakura-castle-town-knife-rack",
    speakerName: "巨大な包丁掛け",
    lines: ["立派な包丁が", "きれいに並べられている。"],
  },
  {
    id: "sakura-castle-town-long-chopsticks",
    speakerName: "長い菜箸",
    lines: ["まるで槍のような", "長い菜箸だ。"],
  },
  {
    id: "sakura-castle-town-pot-lid",
    speakerName: "鍋蓋",
    lines: ["修行では盾のように", "使うこともあるらしい。"],
  },
  {
    id: "sakura-castle-town-rice-bales",
    speakerName: "米俵",
    lines: ["城下町で使われるお米が", "たくさん積まれている。"],
  },
  {
    id: "sakura-castle-town-sushi-tub",
    speakerName: "寿司桶",
    lines: ["きれいに洗われた", "大きな寿司桶だ。"],
  },
  {
    id: "sakura-castle-town-castle-sign",
    speakerName: "城前の看板",
    lines: ["この先、", "サクラ城。"],
  },
  {
    id: "sakura-castle-town-teahouse",
    speakerName: "茶屋",
    lines: ["挑戦前にひと休みする料理で", "賑わっている。"],
  },
  {
    id: "sakura-castle-town-hidden-wind",
    speakerName: "隠し通路の奥",
    lines: ["人通りは少ないけれど、", "城へ吹く風が感じられる。"],
  },
  {
    id: "sakura-castle-town-fe-chest",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-castle-town-recipe-chest",
    speakerName: "宝箱",
    lines: ["レシピを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-castle-town-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-castle-conveyor-sushi",
    speakerName: "回転寿司",
    lines: ["ここまで来たんだね。", "応援しているよ。", "落ち着いて、いつもの味を出そう。"],
  },
  {
    id: "sakura-castle-tkg",
    speakerName: "TKG",
    lines: ["ここまで来たんだね。", "応援しているよ。", "深呼吸してから進もう！"],
  },
  {
    id: "sakura-castle-fish",
    speakerName: "おさかな",
    lines: ["ここまで来たんだね。", "応援しているよ。", "静かな広間だけど、熱はちゃんと伝わってくる。"],
  },
  {
    id: "sakura-castle-sparring-premium-egg-sushi",
    speakerName: "特上たまご寿司",
    lines: ["王の間へ向かう前に、", "最後の手合わせをしよう。"],
  },
  {
    id: "sakura-castle-sparring-premium-egg-sushi-victory",
    speakerName: "特上たまご寿司",
    lines: ["もう十分強い。", "胸を張って進もう。"],
  },
  {
    id: "sakura-castle-rest-space",
    speakerName: "最後の休憩所",
    lines: ["ここで最後の準備ができそうだ。"],
  },
  {
    id: "sakura-castle-boss-door",
    speakerName: "王の扉",
    lines: ["この先に", "特上握り寿司様がいる。", "王の間へ進みますか？"],
  },
  {
    id: "sakura-castle-boss-door-victory",
    speakerName: "王の扉",
    lines: ["王の間から", "静かな気配が消えている。", "特上握り寿司との戦いに", "勝利した。"],
  },
  {
    id: "sakura-castle-throne",
    speakerName: "玉座",
    lines: ["王だけが座ることを", "許された席だ。"],
  },
  {
    id: "sakura-castle-hanging-scroll",
    speakerName: "掛け軸",
    lines: ["歴代の料理王が", "描かれている。"],
  },
  {
    id: "sakura-castle-golden-frying-pan",
    speakerName: "黄金フライパン",
    lines: ["神聖な調理器具らしい。"],
  },
  {
    id: "sakura-castle-giant-rice-paddle",
    speakerName: "巨大しゃもじ",
    lines: ["料理王だけが", "扱えるらしい。"],
  },
  {
    id: "sakura-castle-royal-door",
    speakerName: "王の扉",
    lines: ["大きな扉の向こうから", "静かな気配を感じる。"],
  },
  {
    id: "sakura-castle-fe-chest",
    speakerName: "宝箱",
    lines: ["FEを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-castle-recipe-chest",
    speakerName: "宝箱",
    lines: ["レシピを見つけた！", "（仮データ・保存なし）"],
  },
  {
    id: "sakura-castle-opened-chest",
    speakerName: "宝箱",
    lines: ["宝箱は空っぽです。"],
  },
  {
    id: "sakura-town-arrival-guide",
    speakerName: "案内役",
    lines: [
      "サクラの町へようこそ。",
      "この町は、御神木を中心に料理たちが暮らしている町だよ。",
      "まずは住宅街にいる町長さんへ会ってみて。",
      "今、この町では少し気になることが起きているんだ。",
    ],
  },
  {
    id: "sakura-town-mayor-request",
    speakerName: "サクラ町長",
    lines: [
      "よく来てくれたね、タマゴゥ。",
      "サクラの町の御神木が、近ごろ元気を失っている。",
      "町のみんなも心配していてね。",
      "まずは御神木の広場へ行き、その様子を調べてくれないか。",
    ],
  },
  {
    id: "sakura-town-sacred-tree-investigation",
    speakerName: "御神木",
    lines: [
      "大きな桜の木だ。",
      "枝先の花びらが、少しだけ色を失っている。",
      "根元から、かすかに神社の方へ続く気配を感じる。",
      "御神木の先祖が祀られている神社へ行ってみよう。",
    ],
  },
  {
    id: "sakura-town-conveyor-sushi-shop",
    speakerName: "回転寿司",
    lines: [
      "いらっしゃい。",
      "今はまだ準備中だけど、町の様子をよく見ていくといいよ。",
      "サクラの町には、いろんな寿司の物語があるんだ。",
    ],
  },
  {
    id: "sakura-town-conveyor-sushi-battle-before",
    speakerName: "回転寿司",
    lines: [
      "おみくじの声を聞いたんだね。",
      "高級のマグロ寿司を託す前に、キミの腕を見せてくれ。",
    ],
  },
  {
    id: "sakura-town-conveyor-sushi-battle-victory",
    speakerName: "回転寿司",
    lines: [
      "見事だよ。",
      "高級のマグロ寿司は、キミたちに任せよう。",
    ],
  },
  {
    id: "sakura-town-egg-sushi-normal",
    speakerName: "たまご寿司",
    lines: [
      "商店街は今日も静かだね。",
      "御神木が元気になれば、もっと明るくなるはずだよ。",
    ],
  },
  {
    id: "sakura-town-egg-sushi-battle-before",
    speakerName: "たまご寿司",
    lines: [
      "最高のスシを集めているんだね。",
      "高級たまご寿司を託せるか、ひと勝負しよう。",
    ],
  },
  {
    id: "sakura-town-egg-sushi-battle-victory",
    speakerName: "たまご寿司",
    lines: [
      "うん、これなら安心だね。",
      "高級たまご寿司の想い、受け取って。",
    ],
  },
  {
    id: "sakura-town-salmon-roe-sushi-normal",
    speakerName: "いくら寿司",
    lines: [
      "竹林の風は、御神木の声を運ぶんだ。",
      "耳を澄ませて歩くといいよ。",
    ],
  },
  {
    id: "sakura-town-salmon-roe-sushi-battle-before",
    speakerName: "いくら寿司",
    lines: [
      "ここまで来たなら、迷いは少ないみたいだね。",
      "高級いくら寿司を託す前に、その力を確かめるよ。",
    ],
  },
  {
    id: "sakura-town-salmon-roe-sushi-battle-victory",
    speakerName: "いくら寿司",
    lines: [
      "いい勝負だった。",
      "高級いくら寿司は、キミと一緒に御神木へ向かうよ。",
    ],
  },
  {
    id: "sakura-town-shrine-visit",
    speakerName: "神社の管理役",
    lines: [
      "御神木のことで来たのですね。",
      "この神社には、御神木の先祖にあたる桜が祀られています。",
      "迷ったときは、おみくじに耳をすませるとよいでしょう。",
    ],
  },
  {
    id: "sakura-town-omikuji-confirm",
    speakerName: "おみくじ台",
    lines: ["おみくじを引きますか？"],
  },
  {
    id: "sakura-town-omikuji-result",
    speakerName: "おみくじ",
    lines: [
      "吉！",
      "御神木に最高のスシを3種供えたら大吉！",
      "最高のスシを3種類集めよう。",
    ],
  },
  {
    id: "sakura-castle-front-gate-blocked",
    speakerName: "門番",
    lines: [
      "城主様は御神木の件でお忙しい。",
      "御神木が元気になるまで通すわけにはいかぬ。",
    ],
  },
  {
    id: "sakura-town-sacred-tree-offering",
    speakerName: "御神木",
    lines: [
      "高級マグロ寿司、高級たまご寿司、高級いくら寿司を御神木へ供えた。",
      "御神木が強く光り、花びらが町中へ舞い広がっていく。",
      "タマゴゥたちは、胸の奥までぽかぽかと元気になった！",
    ],
  },
  {
    id: "sakura-town-sacred-tree-revived-note",
    speakerName: "御神木",
    lines: [
      "御神木は満開の花を揺らしている。",
      "近づくだけで、ふわりと力が湧いてくる。",
    ],
  },
  {
    id: "sakura-town-after-revival-guide",
    speakerName: "酢飯",
    lines: [
      "桜の花びらがこんなに増えるなんて……。",
      "本当にありがとう。町のみんな、すごく元気になっているよ。",
    ],
  },
  {
    id: "sakura-town-mayor-castle-call",
    speakerName: "サクラ町長",
    lines: [
      "御神木を元気にしてくれて、本当にありがとう。",
      "君たちなら、城主・特上寿司さまにも胸を張って会えるはずだ。",
      "サクラ城の門を開けておこう。特上寿司さまに会ってきなさい。",
    ],
  },
  {
    id: "sakura-town-mayor-after-castle-call",
    speakerName: "サクラ町長",
    lines: [
      "サクラ城の門は開いているよ。",
      "城主・特上寿司さまに、君たちの力を見せておいで。",
    ],
  },
  {
    id: "sakura-castle-boss-door-ready",
    speakerName: "特上寿司",
    lines: [
      "君たちの腕前を、もう一度見せてほしい。",
      "これは敵意ではない。サクラの町から旅立つための最後の試練だ。",
    ],
  },
  {
    id: "sakura-town-premium-sushi-audience",
    speakerName: "特上寿司",
    lines: [
      "御神木を救ってくれたこと、心から感謝する。",
      "まずは旅支度に使うといい。500FEを受け取ってほしい。",
      "そして、君たちの腕前も見ておきたい。最後に私と手合わせしてくれないか。",
    ],
  },
  {
    id: "sakura-castle-boss-door-victory-formal",
    speakerName: "特上寿司",
    lines: [
      "見事だ。君たちなら、次の地方でも必ず道を開ける。",
      "先ほど渡した500FEとは別に、こちらも受け取ってほしい。",
      "モッツァレラタウンへの紹介状と、鶏肉のレシピだ。",
      "港へ行けば、次の地方へ向かう準備ができるだろう。",
    ],
  },
] as const satisfies readonly StageDialogueDefinition[];
