const CROPS = [
  { name: "りんご", unlockLv: 8, baseTime: 360, basePrice: 40, minYield: 3, maxYield: 4, seedCost: 0, type: "果樹園", harvestExp: 10 },
  { name: "もも", unlockLv: 10, baseTime: 240, basePrice: 90, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 18 },
  { name: "さくらんぼ", unlockLv: 20, baseTime: 270, basePrice: 30, minYield: 8, maxYield: 10, seedCost: 0, type: "果樹園", harvestExp: 20 },
  { name: "みかん", unlockLv: 30, baseTime: 300, basePrice: 70, minYield: 4, maxYield: 5, seedCost: 0, type: "果樹園", harvestExp: 25 },
  { name: "オリーブ", unlockLv: 35, baseTime: 720, basePrice: 40, minYield: 10, maxYield: 12, seedCost: 0, type: "果樹園", harvestExp: 28 },
  { name: "ぶどう", unlockLv: 40, baseTime: 300, basePrice: 120, minYield: 4, maxYield: 5, seedCost: 0, type: "果樹園", harvestExp: 30 },
  { name: "キウイ", unlockLv: 45, baseTime: 780, basePrice: 135, minYield: 4, maxYield: 5, seedCost: 0, type: "果樹園", harvestExp: 33 },
  { name: "スターフルーツ", unlockLv: 50, baseTime: 300, basePrice: 150, minYield: 4, maxYield: 5, seedCost: 0, type: "果樹園", harvestExp: 35 },
  { name: "パイナップル", unlockLv: 55, baseTime: 360, basePrice: 400, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 50 },
  { name: "レモン", unlockLv: 60, baseTime: 330, basePrice: 450, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 55 },
  { name: "マスカット", unlockLv: 65, baseTime: 360, basePrice: 560, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 65 },
  { name: "なし", unlockLv: 15, baseTime: 600, basePrice: 95, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: null },
  { name: "マンゴー", unlockLv: 60, baseTime: 960, basePrice: 640, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 70 },
  { name: "バナナ", unlockLv: 85, baseTime: 1200, basePrice: 2580, minYield: 2, maxYield: 3, seedCost: 0, type: "果樹園", harvestExp: 120 },
  { name: "にんじん", unlockLv: 1, baseTime: 3, basePrice: 2, minYield: 1, maxYield: 2, seedCost: 0, type: "畑", harvestExp: 1 },
  { name: "トマト", unlockLv: 1, baseTime: 15, basePrice: 4, minYield: 3, maxYield: 5, seedCost: 7, type: "畑", harvestExp: 3 },
  { name: "とうもろこし", unlockLv: 1, baseTime: 45, basePrice: 14, minYield: 3, maxYield: 4, seedCost: 16, type: "畑", harvestExp: 8 },
  { name: "かぼちゃ", unlockLv: 1, baseTime: 120, basePrice: 150, minYield: 1, maxYield: 1, seedCost: 30, type: "畑", harvestExp: 20 },
  { name: "小麦", unlockLv: 2, baseTime: 30, basePrice: 6, minYield: 4, maxYield: 6, seedCost: 8, type: "畑", harvestExp: 5 },
  { name: "キャベツ", unlockLv: 4, baseTime: 60, basePrice: 40, minYield: 2, maxYield: 2, seedCost: 20, type: "畑", harvestExp: 12 },
  { name: "すいか", unlockLv: 6, baseTime: 240, basePrice: 320, minYield: 1, maxYield: 1, seedCost: 72, type: "畑", harvestExp: 40 },
  { name: "レタス", unlockLv: 15, baseTime: 90, basePrice: 55, minYield: 2, maxYield: 3, seedCost: 25, type: "畑", harvestExp: 15 },
  { name: "イネ(お米)", unlockLv: 20, baseTime: 70, basePrice: 100, minYield: 1, maxYield: 2, seedCost: 66, type: "畑", harvestExp: 13 },
  { name: "いちご", unlockLv: 25, baseTime: 180, basePrice: 70, minYield: 4, maxYield: 5, seedCost: 60, type: "畑", harvestExp: 30 },
  { name: "じゃがいも", unlockLv: 35, baseTime: 120, basePrice: 45, minYield: 4, maxYield: 6, seedCost: 33, type: "畑", harvestExp: 22 },
  { name: "さつまいも", unlockLv: 35, baseTime: 240, basePrice: 130, minYield: 3, maxYield: 4, seedCost: 72, type: "畑", harvestExp: 45 },
  { name: "メロン", unlockLv: 50, baseTime: 300, basePrice: 800, minYield: 1, maxYield: 1, seedCost: 100, type: "畑", harvestExp: 60 },
  { name: "きゅうり", unlockLv: 10, baseTime: 75, basePrice: 22, minYield: 4, maxYield: 6, seedCost: 20, type: "畑", harvestExp: 14 },
  { name: "たまねぎ", unlockLv: 25, baseTime: 80, basePrice: 55, minYield: 2, maxYield: 3, seedCost: 25, type: "畑", harvestExp: null },
  { name: "ねぎ", unlockLv: 30, baseTime: 180, basePrice: 80, minYield: 3, maxYield: 5, seedCost: 40, type: "畑", harvestExp: 30 },
  { name: "アスパラガス", unlockLv: 50, baseTime: 960, basePrice: 2200, minYield: 1, maxYield: 1, seedCost: 275, type: "畑", harvestExp: 90 },
  { name: "ブロッコリー", unlockLv: 55, baseTime: 240, basePrice: 360, minYield: 1, maxYield: 1, seedCost: 100, type: "畑", harvestExp: null },
  { name: "だいこん", unlockLv: 60, baseTime: 390, basePrice: 1000, minYield: 1, maxYield: 1, seedCost: 125, type: "畑", harvestExp: 112 },
  { name: "にんにく", unlockLv: 70, baseTime: 720, basePrice: 2100, minYield: 1, maxYield: 1, seedCost: 250, type: "畑", harvestExp: null },
  { name: "しいたけ", unlockLv: 40, baseTime: 300, basePrice: 100, minYield: 5, maxYield: 6, seedCost: 1000, type: "きのこごや", harvestExp: null },
  { name: "バジル", unlockLv: 52, baseTime: 120, basePrice: 60, minYield: 5, maxYield: 6, seedCost: 60, type: "はっぱのかだん", harvestExp: null },
  { name: "大葉", unlockLv: 55, baseTime: 120, basePrice: 50, minYield: 6, maxYield: 8, seedCost: 60, type: "はっぱのかだん", harvestExp: null },
  { name: "ミント", unlockLv: 58, baseTime: 120, basePrice: 55, minYield: 6, maxYield: 8, seedCost: 75, type: "はっぱのかだん", harvestExp: null },

];

const WATERING = [
  null,
  { duration: 15, extra: 1/4, effect: "4秒に1秒減", speed: "1.25倍" },
  { duration: 15, extra: 1/3, effect: "3秒に1秒減", speed: "約1.33倍" },
  { duration: 15, extra: 1/2, effect: "2秒に1秒減", speed: "1.50倍" },
  { duration: 15, extra: 2/3, effect: "3秒に2秒減", speed: "約1.67倍" },
  { duration: 15, extra: 1,   effect: "2秒に2秒減", speed: "2.00倍" },
  { duration: 20, extra: 1,   effect: "2秒に2秒減", speed: "2.00倍" },
  { duration: 25, extra: 4/3, effect: "3秒に4秒減", speed: "2.33倍" },
  { duration: 30, extra: 2,   effect: "2秒に4秒減", speed: "3.00倍" },
  { duration: 40, extra: 2.5, effect: "2秒に5秒減", speed: "3.50倍" },
  { duration: 40, extra: 2.5, effect: "2秒に5秒減", speed: "3.50倍" }
];

const SEED_EFFECTS = [
  { timeMult: 1.0, priceMult: 1.0, yieldBonus: 0,    timeText: "効果なし", priceText: "効果なし", yieldText: "なし" ,expText: "なし" },
  { timeMult: 0.9, priceMult: 1.0, yieldBonus: 0,    timeText: "-10%",    priceText: "効果なし", yieldText: "なし" ,expText: "なし" },
  { timeMult: 0.9, priceMult: 1.2, yieldBonus: 0,    timeText: "-10%", priceText: "+20%",    yieldText: "なし" ,expText: "なし" },
  { timeMult: 0.9, priceMult: 1.2, yieldBonus: 0.25, timeText: "-10%", priceText: "+20%", yieldText: "25%の確率で+1（期待値+0.25）" ,expText: "なし" },
  { timeMult: 0.8, priceMult: 1.4, yieldBonus: 0.25, timeText: "-20%",    priceText: "+40%",    yieldText: "25%の確率で+1（期待値+0.25）" ,expText: "なし" },
  { timeMult: 0.7, priceMult: 1.6, yieldBonus: 0.25, timeText: "-30%",    priceText: "+60%",    yieldText: "25%の確率で+1（期待値+0.25）" ,expText: "なし" },
  { timeMult: 0.5, priceMult: 2.0, yieldBonus: 2,    timeText: "-50%",    priceText: "+100%",   yieldText: "必ず+2" ,expText: "なし" },
  { timeMult: 0.4, priceMult: 2.5, yieldBonus: 4,    timeText: "-60%",    priceText: "+150%",   yieldText: "必ず+4" ,expText: "なし" },
  { timeMult: 0.4, priceMult: 3.0, yieldBonus: 4,    timeText: "-60%",    priceText: "+200%",   yieldText: "必ず+4" ,expText: "+100%" }, 
  { timeMult: 0.35, priceMult: 4.0, yieldBonus: 7,    timeText: "-65%",    priceText: "+300%",   yieldText: "必ず+7" ,expText: "+200%" }
];

const SEED_EFFECTS_LEAF = [
  { timeMult: 1.0, priceMult: 1.0, yieldBonus: 0,    timeText: "効果なし", priceText: "効果なし", yieldText: "なし" },
  { timeMult: 0.9, priceMult: 1.0, yieldBonus: 0,    timeText: "-10%",    priceText: "効果なし", yieldText: "なし" },
  { timeMult: 0.9, priceMult: 1.2, yieldBonus: 0,    timeText: "-10%", priceText: "+20%",    yieldText: "なし" }
];

// crops.html 表示用
const SEED_LEVELS = SEED_EFFECTS.map((e, i) => ({
  lv: i + 1,
  time: e.timeText,
  price: e.priceText,
  yield: e.yieldText,
  exp: e.expText
}));

// crops.html 表示用
const SEED_LEVELS_LEAF = SEED_EFFECTS_LEAF.map((e, i) => ({
  lv: i + 1,
  time: e.timeText,
  price: e.priceText,
  yield: e.yieldText
}));
