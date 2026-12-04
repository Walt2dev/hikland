// roadClasses.js - Jerarquia vial y parametros de diseno.
// Una sola fuente de verdad para anchos, banquetas, pintura y velocidad.

export const ROAD_CLASSES = {
  arterial: {
    id: 'arterial',
    label: 'Arterial',
    width: 12.8,
    lanes: 4,
    laneWidth: 3.0,
    sidewalk: 3.2,
    curb: 0.18,
    markings: 'doubleCenter',
    edgeLines: true,
    tint: 0x3c4248,
    speed: 80
  },
  collector: {
    id: 'collector',
    label: 'Colectora',
    width: 11,
    lanes: 2,
    laneWidth: 3.2,
    sidewalk: 2.6,
    curb: 0.15,
    markings: 'dashedCenter',
    edgeLines: true,
    tint: 0x454b50,
    speed: 60
  },
  local: {
    id: 'local',
    label: 'Local',
    width: 7,
    lanes: 2,
    laneWidth: 3.0,
    sidewalk: 2.0,
    curb: 0.12,
    markings: 'none',
    edgeLines: false,
    tint: 0x4f555a,
    speed: 40
  },
  dirt: {
    id: 'dirt',
    label: 'Camino de tierra',
    width: 6,
    lanes: 1,
    laneWidth: 3.0,
    sidewalk: 0,
    curb: 0,
    markings: 'none',
    edgeLines: false,
    tint: 0x8a6a4a,
    speed: 25
  },
  highway: {
    id: 'highway',
    label: 'Autopista exterior',
    width: 20,
    lanes: 4,
    laneWidth: 3.6,
    sidewalk: 0,
    curb: 0,
    divided: true,
    median: 1.2,
    guardrail: true,
    markings: 'dashedLanes',
    edgeLines: true,
    tint: 0x343a40,
    speed: 120
  }
};

export function roadClass(id) {
  return ROAD_CLASSES[id] || ROAD_CLASSES.local;
}

export function roadWidth(id, fallback) {
  const def = roadClass(id);
  const value = Number.isFinite(fallback) ? fallback : def.width;
  return Math.max(2, Number(value) || def.width);
}

export function roadSidewalk(id, fallback) {
  const def = roadClass(id);
  return Number.isFinite(fallback) ? fallback : def.sidewalk;
}
