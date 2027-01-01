export const catalog = {
  materials: {
    wood: { nameFa: "چوب", category: "construction", stack: 99, price: 25, icon: "🪵" },
    stone: { nameFa: "سنگ", category: "construction", stack: 99, price: 20, icon: "🪨" },
    brick: { nameFa: "آجر", category: "construction", stack: 99, price: 18, icon: "🧱" },
    glass: { nameFa: "شیشه", category: "construction", stack: 99, price: 30, icon: "◫" },
    food: { nameFa: "غذا", category: "consumable", stack: 99, price: 12, icon: "🍎" },
  },
  buildings: {
    cottage: { nameFa: "خانه کوچک", size: "small", quality: 1, cost: { wood: 8, stone: 4 }, price: 180 },
    townhouse: { nameFa: "خانه شهری", size: "medium", quality: 2, cost: { wood: 12, brick: 8, glass: 4 }, price: 420 },
  },
  furniture: {
    table: { nameFa: "میز", cost: { wood: 3 }, price: 35 },
    chair: { nameFa: "صندلی", cost: { wood: 2 }, price: 20 },
    lamp: { nameFa: "لامپ", cost: { glass: 2, brick: 1 }, price: 28 },
  },
  shops: {
    materials: ["wood", "stone", "brick", "glass"],
    furniture: ["table", "chair", "lamp"],
  },
  vehicles: {
    city_car: { nameFa: "خودروی شهری", category: "car", price: 650, maxSpeed: 8 },
    delivery_cart: { nameFa: "کامیونت کوچک", category: "machinery", price: 900, maxSpeed: 6 },
  },
  animals: {
    cat: { nameFa: "گربه", habitat: "pet-area", price: 120, careIntervalMs: 300000 },
    rabbit: { nameFa: "خرگوش", habitat: "pet-area", price: 90, careIntervalMs: 300000 },
  },
};
