import type { StageDialogueDefinition } from "@/features/stage/logic/stageDefinition";

export const SAKURA_STAGE_DIALOGUES = [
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
] as const satisfies readonly StageDialogueDefinition[];
