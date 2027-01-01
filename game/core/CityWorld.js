export const CITY_CONFIG = Object.freeze({
  id: "founders",
  rows: 6,
  columns: 8,
  plotSpacing: 22,
  plotSize: 18,
  districtBounds: { minX: -128, maxX: 128, minZ: -100, maxZ: 100 },
  roads: [
    { id: "avenue-west", axis: "z", coordinate: -44, width: 4 },
    { id: "avenue-center", axis: "z", coordinate: 0, width: 8 },
    { id: "avenue-east", axis: "z", coordinate: 44, width: 4 },
    { id: "cross-north", axis: "x", coordinate: -22, width: 4 },
    { id: "cross-south", axis: "x", coordinate: 22, width: 4 },
  ],
});

const landmarkDefinitions = [
  { id: "city-hall", titleFa: "میدان مرکزی و شهرداری", plotId: "FD-D3", kind: "civic", action: "map" },
  { id: "starter-home", titleFa: "خانهٔ شخصی", plotId: "FD-E3", kind: "home", action: "home" },
  { id: "school", titleFa: "مدرسهٔ شهر", plotId: "FD-C1", kind: "school", action: "lesson" },
  { id: "library", titleFa: "کتابخانهٔ دانایی", plotId: "FD-E1", kind: "library", action: "journal" },
  { id: "park", titleFa: "پارک تفریحی", plotId: "FD-A3", kind: "park", action: "activity" },
  { id: "animal-garden", titleFa: "باغ حیوانات و حیوانات خانگی", plotId: "FD-A5", kind: "animal", action: "pets" },
  { id: "item-shop", titleFa: "فروشگاه مجازی", plotId: "FD-H1", kind: "shop", action: "shop" },
  { id: "achievement-hall", titleFa: "تالار مدال و دستاورد", plotId: "FD-H3", kind: "trophy", action: "achievements" },
  { id: "mystery-gate", titleFa: "دروازهٔ ماموریت و اکتشاف", plotId: "FD-D6", kind: "mission", action: "missions" },
];

export function createFoundersDistrict() {
  const plots = [];
  for (let row = 1; row <= CITY_CONFIG.rows; row += 1) {
    for (let column = 1; column <= CITY_CONFIG.columns; column += 1) {
      const id = `FD-${String.fromCharCode(64 + column)}${row}`;
      plots.push({
        id,
        row,
        column,
        x: (column - (CITY_CONFIG.columns + 1) / 2) * CITY_CONFIG.plotSpacing,
        z: (row - (CITY_CONFIG.rows + 1) / 2) * CITY_CONFIG.plotSpacing,
        width: CITY_CONFIG.plotSize,
        depth: CITY_CONFIG.plotSize,
      });
    }
  }
  const byId = new Map(plots.map(plot => [plot.id, plot]));
  const landmarks = landmarkDefinitions.map(definition => {
    const plot = byId.get(definition.plotId);
    return { ...definition, x: plot.x, z: plot.z, entrance: { x: plot.x, z: plot.z - plot.depth / 2 - 2 } };
  });
  return { config: CITY_CONFIG, plots, roads: CITY_CONFIG.roads, landmarks };
}

export const FOUNDERS_DISTRICT = createFoundersDistrict();
