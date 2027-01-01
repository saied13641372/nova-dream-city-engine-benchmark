export const catalog = {
  materials: {
    wood: { nameFa: "چوب", descriptionFa: "برای ساخت خانه و اثاثیه", category: "construction", stack: 99, price: 25, icon: "🪵" },
    stone: { nameFa: "سنگ", descriptionFa: "برای سازه‌های مقاوم", category: "construction", stack: 99, price: 20, icon: "🪨" },
    brick: { nameFa: "آجر", descriptionFa: "برای ساخت و ارتقای ساختمان", category: "construction", stack: 99, price: 18, icon: "🧱" },
    glass: { nameFa: "شیشه", descriptionFa: "برای پنجره و چراغ", category: "construction", stack: 99, price: 30, icon: "◫" },
    food: { nameFa: "غذا", descriptionFa: "برای مراقبت از حیوانات خانگی", category: "consumable", stack: 99, price: 12, icon: "🍎" },
  },
  buildings: {
    cottage: { nameFa: "خانه کوچک", size: "small", quality: 1, cost: { wood: 8, stone: 4 }, price: 180 },
    townhouse: { nameFa: "خانه شهری", size: "medium", quality: 2, cost: { wood: 12, brick: 8, glass: 4 }, price: 420 },
  },
  furniture: {
    table: { nameFa: "میز", descriptionFa: "برای چیدمان خانه", cost: { wood: 3 }, price: 35 },
    chair: { nameFa: "صندلی", descriptionFa: "برای نشستن در خانه", cost: { wood: 2 }, price: 20 },
    lamp: { nameFa: "لامپ", descriptionFa: "چراغ رومیزی خانه", cost: { glass: 2, brick: 1 }, price: 28 },
  },
  shops: {
    materials: ["wood", "stone", "brick", "glass"],
    furniture: ["table", "chair", "lamp"],
    vehicles: ["city_car", "delivery_cart"],
    pets: ["cat", "rabbit"],
  },
  vehicles: {
    city_car: { nameFa: "خودروی شهری", descriptionFa: "وسیلهٔ نقلیهٔ قابل‌راندن", category: "car", price: 650, maxSpeed: 8, unlock: "city_car" },
    delivery_cart: { nameFa: "کامیونت کوچک", descriptionFa: "ماشین‌آلات سبک شهری", category: "machinery", price: 900, maxSpeed: 6, unlock: "townhouse" },
  },
  animals: {
    cat: { nameFa: "گربه", descriptionFa: "همراه کوچک باغ حیوانات", habitat: "pet-area", price: 120, careIntervalMs: 300000, unlock: "cottage" },
    rabbit: { nameFa: "خرگوش", descriptionFa: "همراه بازیگوش باغ حیوانات", habitat: "pet-area", price: 90, careIntervalMs: 300000, unlock: "rabbit" },
  },
};
