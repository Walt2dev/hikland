export const SACRED_SITES = [
  { id: 'temple', name: 'Templo de la Vida', x: 0, z: -90 },
  { id: 'city', name: 'Jardín de la ciudad', x: 22, z: 16 }
];

export const FLOWER_OFFSETS = [
  [0, 0], [10, 6], [-11, 7], [16, -5], [-16, -4], [4, 16], [-7, -15]
];

export function sacredFlowerPositions() {
  const out = [];
  for (const site of SACRED_SITES) {
    FLOWER_OFFSETS.forEach((offset, index) => {
      out.push({
        id: site.id + '_' + index,
        site: site.id,
        name: site.name,
        x: site.x + offset[0],
        z: site.z + offset[1]
      });
    });
  }
  return out;
}

export const ORB_POINTS_SINGLE = 25;
export const ORB_POINTS_MULTI = 100;
export const ORBS_PER_EXTRA_LIFE = 3;
export const ORB_RESPAWN = 60;

export const ANT_CONFIG = {
  health: 65,
  damage: 8,
  range: 1.7,
  speed: 1.2,
  chaseSpeed: 2.3,
  wanderRadius: 10,
  respawn: 25,
  calmAfter: 14000
};
