const MATERIALS = [
  { name: "塩", cost: 20 },
  { name: "牛乳", cost: 30 },
  { name: "バター", cost: 40 },
  { name: "卵", cost: 25 },
  { name: "肉", cost: 60 },
  { name: "砂糖", cost: 30 },
  { name: "生クリーム", cost: 50 },
  { name: "炭酸水", cost: 40 }
];

const COOKING = [
  // なべ
  { method: "なべ", name: "にんじんスープ", unlockLv: 1, price: 15, cookExp: 3, mealExp: 3, time: 2, ingredients: "にんじん×4", cost: 8 },
  { method: "なべ", name: "トマトスープ", unlockLv: 1, price: 48, cookExp: 5, mealExp: 5, time: 3, ingredients: "トマト×4", cost: 16 },
  { method: "なべ", name: "野菜スープ", unlockLv: 1, price: 25, cookExp: 8, mealExp: 8, time: 5, ingredients: "にんじん×2、トマト×2、とうもろこし×1", cost: 26 },
  { method: "なべ", name: "コーンスープ", unlockLv: 1, price: 70, cookExp: 10, mealExp: 10, time: 5, ingredients: "とうもろこし×3", cost: 42 },
  { method: "なべ", name: "かぼちゃスープ", unlockLv: 1, price: 240, cookExp: 25, mealExp: 25, time: 10, ingredients: "かぼちゃ×1、にんじん×2", cost: 154 },
  { method: "なべ", name: "たまごスープ", unlockLv: 3, price: 90, cookExp: 16, mealExp: 8, time: 4, ingredients: "トマト×2、卵×1、塩×1", cost: 53 },
  { method: "なべ", name: "クリームシチュー", unlockLv: 3, price: 150, cookExp: 15, mealExp: 15, time: 8, ingredients: "にんじん×2、とうもろこし×1、牛乳×1、バター×1", cost: 88 },
  { method: "なべ", name: "ポトフ", unlockLv: 3, price: 170, cookExp: 18, mealExp: 18, time: 10, ingredients: "にんじん×2、とうもろこし×1、肉×1、塩×1", cost: 98 },
  { method: "なべ", name: "かぼちゃのポタージュ", unlockLv: 3, price: 380, cookExp: 30, mealExp: 30, time: 15, ingredients: "かぼちゃ×1、牛乳×1、バター×1", cost: 220 },
  { method: "なべ", name: "みそ汁", unlockLv: null, price: 0, cookExp: 0, mealExp: 0, time: 0, ingredients: "豆腐×1、みそ×2, cost: 0 },
  { method: "なべ", name: "キャベツのスープ", unlockLv: 4, price: 110, cookExp: 12, mealExp: 12, time: 8, ingredients: "キャベツ×1、にんじん×2、塩×1", cost: 64 },
  { method: "なべ", name: "すいとん", unlockLv: 4, price: 115, cookExp: 14, mealExp: 14, time: 10, ingredients: "小麦×4、キャベツ×1、にんじん×1", cost: 66 },
  { method: "なべ", name: "りんごのコンポート", unlockLv: 8, price: 200, cookExp: 15, mealExp: 15, time: 10, ingredients: "りんご×3", cost: 120 },
  { method: "なべ", name: "もものコンポート", unlockLv: 10, price: 300, cookExp: 20, mealExp: 20, time: 12, ingredients: "もも×2", cost: 180 },
  { method: "なべ", name: "肉じゃが", unlockLv: 35, price: 260, cookExp: 26, mealExp: 26, time: 10, ingredients: "じゃがいも×2、にんじん×1、肉×1", cost: 152 },

  // 焼き網
  { method: "焼き網", name: "焼きとうもろこし", unlockLv: 3, price: 115, cookExp: 10, mealExp: 10, time: 4, ingredients: "とうもろこし×2、バター×1", cost: 68 },
  { method: "焼き網", name: "焼き野菜", unlockLv: 4, price: 120, cookExp: 12, mealExp: 12, time: 5, ingredients: "にんじん×2、トマト×2、キャベツ×1、塩×1", cost: 72 },
  { method: "焼き網", name: "串焼き", unlockLv: 3, price: 150, cookExp: 15, mealExp: 15, time: 6, ingredients: "トマト×2、肉×1、塩×1", cost: 88 },
  { method: "焼き網", name: "焼きいも", unlockLv: 35, price: 440, cookExp: 44, mealExp: 44, time: 10, ingredients: "さつまいも×2", cost: 260 },

  // フライパン
  { method: "フライパン", name: "目玉焼き", unlockLv: 3, price: 75, cookExp: 6, mealExp: 6, time: 2, ingredients: "卵×1、塩×1", cost: 45 },
  { method: "フライパン", name: "野菜いため", unlockLv: 4, price: 210, cookExp: 18, mealExp: 18, time: 6, ingredients: "キャベツ×1、にんじん×2、肉×1、塩×1", cost: 124 },
  { method: "フライパン", name: "ホットケーキ", unlockLv: 3, price: 200, cookExp: 17, mealExp: 17, time: 8, ingredients: "小麦×4、卵×1、牛乳×1、バター×1", cost: 119 },
  { method: "フライパン", name: "ハンバーグ", unlockLv: 3, price: 200, cookExp: 25, mealExp: 25, time: 8, ingredients: "小麦×2、肉×1、卵×1、塩×1", cost: 117 },
  { method: "フライパン", name: "目玉焼きつきハンバーグ", unlockLv: 3, price: 240, cookExp: 60, mealExp: 60, time: 10, ingredients: "小麦×2、肉×1、卵×2、塩×1", cost: 142 },

  // 石窯
  { method: "石窯", name: "パン", unlockLv: 3, price: 150, cookExp: 14, mealExp: 14, time: 12, ingredients: "小麦×5、塩×1、バター×1", cost: 90 },
  { method: "石窯", name: "かぼちゃパイ", unlockLv: 3, price: 400, cookExp: 32, mealExp: 32, time: 15, ingredients: "かぼちゃ×1、小麦×4、バター×1、卵×1", cost: 239 },
  { method: "石窯", name: "アップルパイ", unlockLv: 8, price: 310, cookExp: 26, mealExp: 26, time: 15, ingredients: "りんご×3、小麦×4、バター×1", cost: 184 },
  { method: "石窯", name: "BLTサンド", unlockLv: 15, price: 240, cookExp: 24, mealExp: 24, time: 10, ingredients: "レタス×1、トマト×2、小麦×3、肉×1", cost: 141 },

  // 蒸し器
  { method: "蒸し器", name: "肉まん", unlockLv: 4, price: 210, cookExp: 18, mealExp: 18, time: 10, ingredients: "小麦×4、キャベツ×1、肉×1", cost: 124 },
  { method: "蒸し器", name: "蒸し野菜", unlockLv: 4, price: 350, cookExp: 28, mealExp: 28, time: 12, ingredients: "かぼちゃ×1、にんじん×2、キャベツ×1、とうもろこし×1", cost: 208 },
  { method: "蒸し器", name: "じゃがバター", unlockLv: 35, price: 220, cookExp: 22, mealExp: 22, time: 8, ingredients: "じゃがいも×2、バター×1", cost: 130 },

  // ジューサー
  { method: "ジューサー", name: "いちごジュース", unlockLv: 25, price: 360, cookExp: 36, mealExp: 36, time: 4, ingredients: "いちご×3", cost: 210 },
  { method: "ジューサー", name: "みかんジュース", unlockLv: 30, price: 380, cookExp: 36, mealExp: 36, time: 4, ingredients: "みかん×3", cost: 210 },
  { method: "ジューサー", name: "りんごジュース", unlockLv: 8, price: 200, cookExp: 20, mealExp: 20, time: 3, ingredients: "りんご×3", cost: 120 },
  { method: "ジューサー", name: "ももジュース", unlockLv: 10, price: 300, cookExp: 30, mealExp: 30, time: 4, ingredients: "もも×2", cost: 180 },
  { method: "ジューサー", name: "野菜ジュース", unlockLv: 1, price: 35, cookExp: 124, mealExp: 124, time: 2, ingredients: "トマト×3、にんじん×3", cost: 18 },
  { method: "ジューサー", name: "ミックスジュース", unlockLv: 30, price: 460, cookExp: 46, mealExp: 46, time: 5, ingredients: "いちご×3、みかん×1、りんご×1、もも×1", cost: 410 },
  { method: "ジューサー", name: "すいかジュース", unlockLv: 6, price: 540, cookExp: 54, mealExp: 54, time: 4, ingredients: "すいか×1", cost: 320 },
  { method: "ジューサー", name: "いちごミルク", unlockLv: 25, price: 340, cookExp: 43, mealExp: 43, time: 4, ingredients: "いちご×2、牛乳×1、砂糖×1", cost: 200 },
  { method: "ジューサー", name: "メロンジュース", unlockLv: 50, price: 1360, cookExp: 170, mealExp: 170, time: 5, ingredients: "メロン×1", cost: 800 },
  { method: "ジューサー", name: "メロンソーダ", unlockLv: 50, price: 1480, cookExp: 200, mealExp: 200, time: 6, ingredients: "メロン×1、炭酸水×1、砂糖×1", cost: 870 },
  { method: "ジューサー", name: "クリームソーダ", unlockLv: 50, price: 1665, cookExp: 208, mealExp: 208, time: 6, ingredients: "メロン×1、さくらんぼ×1、炭酸水×1、砂糖×1、牛乳×1、生クリーム×1", cost: 980 },
  { method: "ジューサー", name: "スターフルーツジュース", unlockLv: 50, price: 765, cookExp: 77, mealExp: 77, time: 5, ingredients: "スターフルーツ×1", cost: 150 },
  { method: "ジューサー", name: "パイナップルジュース", unlockLv: 55, price: 680, cookExp: 68, mealExp: 68, time: 5, ingredients: "パイナップル×1", cost: 400 },
  { method: "ジューサー", name: "レモンカッシュ", unlockLv: 60, price: 880, cookExp: 110, mealExp: 110, time: 5, ingredients: "レモン×1、炭酸水×1、砂糖×1", cost: 520 },
  { method: "ジューサー", name: "ぶどうジュース", unlockLv: 40, price: 610, cookExp: 61, mealExp: 61, time: 5, ingredients: "ぶどう×3", cost: 360 },
  { method: "ジューサー", name: "マスカットジュース", unlockLv: 65, price: 950, cookExp: 95, mealExp: 95, time: 5, ingredients: "マスカット×1", cost: 560 },

  // オーブン
  { method: "オーブン", name: "いちごのケーキ", unlockLv: 25, price: 640, cookExp: 64, mealExp: 64, time: 20, ingredients: "いちご×3、小麦×3、卵×1、砂糖×1、生クリーム×1", cost: 333 },
  { method: "オーブン", name: "もものケーキ", unlockLv: 10, price: 600, cookExp: 30, mealExp: 30, time: 20, ingredients: "もも×2、小麦×3、卵×1、砂糖×1、生クリーム×1", cost: 303 },
  { method: "オーブン", name: "みかんケーキ", unlockLv: 30, price: 620, cookExp: 22, mealExp: 22, time: 20, ingredients: "みかん×3、小麦×3、卵×1、砂糖×1、生クリーム×1", cost: 333 },
  { method: "オーブン", name: "りんごのローズタルト", unlockLv: 8, price: 385, cookExp: 38, mealExp: 38, time: 20, ingredients: "りんご×3、小麦×2、バター×1、砂糖×1", cost: 202 },
  { method: "オーブン", name: "メロンのショートケーキ", unlockLv: 50, price: 1755, cookExp: 350, mealExp: 350, time: 20, ingredients: "メロン×1、小麦×3、卵×1、砂糖×1、生クリーム×1", cost: 923 },
  { method: "オーブン", name: "スターフルーツのチーズケーキ", unlockLv: 50, price: 1075, cookExp: 107, mealExp: 107, time: 20, ingredients: "スターフルーツ×1、小麦×1、生クリーム×1、牛乳×1、砂糖×1", cost: 266 },
  { method: "オーブン", name: "パイナップルのケーキ", unlockLv: 55, price: 1145, cookExp: 114, mealExp: 114, time: 20, ingredients: "パイナップル×1、さくらんぼ×3、小麦×3、卵×1、砂糖×1", cost: 563 },
  { method: "オーブン", name: "ぶどうのムース", unlockLv: 40, price: 905, cookExp: 90, mealExp: 90, time: 20, ingredients: "ぶどう×3、小麦×1、生クリーム×1、牛乳×1、砂糖×1", cost: 476 },
  { method: "オーブン", name: "マスカットのタルト", unlockLv: 65, price: 2390, cookExp: 239, mealExp: 239, time: 20, ingredients: "マスカット×2、小麦×2、バター×1、卵×1、牛乳×1、砂糖×1", cost: 1257 },

  // すいはん
  { method: "すいはん", name: "おにぎり", unlockLv: 20, price: 205, cookExp: 20, mealExp: 20, time: 8, ingredients: "お米×1、塩×1", cost: 120 },
  { method: "すいはん", name: "親子丼", unlockLv: 20, price: 315, cookExp: 31, mealExp: 31, time: 12, ingredients: "お米×1、卵×1、肉×1", cost: 185 },
  { method: "すいはん", name: "中華丼", unlockLv: 20, price: 345, cookExp: 34, mealExp: 34, time: 12, ingredients: "お米×1、キャベツ×1、にんじん×2、肉×1", cost: 204 },
  { method: "すいはん", name: "カレーライス", unlockLv: 35, price: 430, cookExp: 43, mealExp: 43, time: 15, ingredients: "お米×1、じゃがいも×2、にんじん×2、肉×1", cost: 254 },
  { method: "すいはん", name: "サーモンのにぎり", unlockLv: 35, price: 340, cookExp: 43, mealExp: 43, time: 10, ingredients: "お米×1、塩×1、砂糖×1、サケ×1", cost: 200 },
  { method: "すいはん", name: "マグロのにぎり", unlockLv: 40, price: 8000, cookExp: 500, mealExp: 500, time: 12, ingredients: "お米×1、塩×1、砂糖×1、マグロ×1", cost: 6150 },
  { method: "すいはん", name: "タイのにぎり", unlockLv: 40, price: 6700, cookExp: 419, mealExp: 419, time: 12, ingredients: "お米×1、塩×1、砂糖×1、タイ×1", cost: 5150 },
  { method: "すいはん", name: "ブリのにぎり", unlockLv: 40, price: 6050, cookExp: 378, mealExp: 378, time: 12, ingredients: "お米×1、塩×1、砂糖×1、ブリ×1", cost: 4650 },
  { method: "すいはん", name: "ヒラメのにぎり", unlockLv: 40, price: 5400, cookExp: 337, mealExp: 337, time: 12, ingredients: "お米×1、塩×1、砂糖×1、ヒラメ×1", cost: 4150 },
  { method: "すいはん", name: "天丼", unlockLv: 35, price: 1105, cookExp: 110, mealExp: 110, time: 15, ingredients: "お米×1、かぼちゃ×2、さつまいも×1、小麦×1、卵×1、エビ×1、塩×1", cost: 481 },

  // 竹串
  { method: "竹串", name: "フナの塩焼き", unlockLv: 3, price: 16, cookExp: 6, mealExp: 6, time: 8, ingredients: "塩×1、フナ×3", cost: 29 },
  { method: "竹串", name: "ドジョウの塩焼き", unlockLv: 3, price: 20, cookExp: 9, mealExp: 9, time: 8, ingredients: "塩×1、ドジョウ×3", cost: 35 },
  { method: "竹串", name: "コイの塩焼き", unlockLv: 3, price: 32, cookExp: 12, mealExp: 12, time: 8, ingredients: "塩×1、コイ×3", cost: 56 },
  { method: "竹串", name: "ナマズの塩焼き", unlockLv: 3, price: 45, cookExp: 18, mealExp: 18, time: 8, ingredients: "塩×1、ナマズ×3", cost: 80 },
  { method: "竹串", name: "ニジマスの塩焼き", unlockLv: 3, price: 59, cookExp: 21, mealExp: 21, time: 8, ingredients: "塩×1、ニジマス×3", cost: 104 },

  // フライヤー
  { method: "フライヤー", name: "ドーナツ", unlockLv: 3, price: 185, cookExp: 16, mealExp: 16, time: 8, ingredients: "小麦×2、卵×1、牛乳×1", cost: 67 },
  { method: "フライヤー", name: "フライドポテト", unlockLv: 35, price: 165, cookExp: 18, mealExp: 18, time: 6, ingredients: "じゃがいも×2、塩×1", cost: 110 },
  { method: "フライヤー", name: "天ぷら", unlockLv: 3, price: 410, cookExp: 54, mealExp: 54, time: 10, ingredients: "かぼちゃ×1、小麦×1、卵×1、エビ×2", cost: 241 }
];