// Moonvault level data: three hand-built heists, described as plain data so the
// simulation and the renderer read the same floor plan. Coordinates are in the
// 1280x720 world. walls/crates/statues block movement and sight; hedges and
// planters block sight but can be slipped through slowly (you are hidden inside);
// rugs and paintings are pure dressing; lamps make pools of light where you are
// spotted faster, and the dark between them is your friend.

export const WORLD = { w: 1280, h: 720 };

const wall = (x, y, w, h) => ({ x, y, w, h, kind: 'wall' });
const crate = (x, y, w = 56, h = 56) => ({ x, y, w, h, kind: 'crate' });
const statue = (x, y) => ({ x, y, w: 54, h: 54, kind: 'statue' });
const hedge = (x, y, w, h) => ({ x, y, w, h, kind: 'hedge' });
const planter = (x, y, w, h) => ({ x, y, w, h, kind: 'planter' });

// The outer shell every level shares: thick museum walls with a service door.
function shell() {
  return [
    wall(0, 0, 1280, 34), wall(0, 686, 1280, 34),
    wall(0, 0, 34, 720), wall(1246, 0, 34, 720),
  ];
}

export const LEVELS = [
  {
    name: 'I · The Gilded Gallery',
    brief: 'The Moonstone sleeps in the east vitrine. Two guards, one camera, no second chances.',
    theme: { floorA: '#2b3852', floorB: '#25324a', rug: '#6e2440', trim: '#c9a45c', wall: '#33456e', wallTop: '#4a6396' },
    start: { x: 110, y: 610 },
    gem: { x: 1140, y: 168, label: 'the Moonstone' },
    exit: { x: 96, y: 158 },
    solids: [
      ...shell(),
      wall(34, 300, 330, 26),                                   // west partition; the guard's loop owns the centre
      wall(880, 34, 26, 250), wall(880, 380, 26, 306),          // east partition, gap at y 284-380
      wall(430, 470, 26, 216),                                  // south stub
      crate(250, 150), crate(316, 150), crate(250, 216),
      crate(600, 120), crate(666, 120),
      crate(560, 520), crate(626, 520), crate(593, 454),
      crate(988, 470), crate(1054, 470),
      statue(640, 330), statue(180, 430),
    ],
    soft: [hedge(980, 200, 150, 44), hedge(120, 210, 44, 130)],
    rugs: [{ x: 430, y: 90, w: 380, h: 150 }, { x: 930, y: 430, w: 260, h: 190 }, { x: 90, y: 470, w: 280, h: 160 }],
    paintings: [[150, 40], [330, 40], [960, 40], [1140, 40], [40, 180], [40, 520]],
    lamps: [{ x: 640, y: 165, r: 150 }, { x: 1055, y: 525, r: 140 }, { x: 230, y: 550, r: 130 }, { x: 1140, y: 168, r: 110 }],
    guards: [
      { path: [[520, 210], [760, 210], [760, 420], [520, 420]], speed: 62 },
      { path: [[960, 600], [1165, 600], [1165, 330], [960, 330]], speed: 58, kind: 'lantern' },
    ],
    cameras: [{ x: 893, y: 332, base: Math.PI, sweep: 0.75, speed: 0.55 }],
    lasers: [],
    terminal: { x: 470, y: 640 },
    decor: {
      windows: [300, 640, 1080],
      cases: [[170, 148, 'vase', 'MING VASE'], [478, 148, 'crown', 'CROWN OF ASH'], [800, 148, 'mask', 'GOLD MASK'], [1140, 330, 'egg', 'IMPERIAL EGG'], [170, 648, 'chalice', 'SUN CHALICE'], [700, 648, 'orb', 'ASTRAL ORB']],
      ropes: [[980, 262, 1130, 262], [120, 392, 270, 392], [500, 268, 650, 268]],
      benches: [[770, 345, 0], [250, 560, 1.57]],
      candelabra: [[430, 120], [850, 120], [430, 610], [850, 610]],
    },
    loot: [[545, 140], [180, 120], [1055, 600], [330, 610], [760, 640]],
  },
  {
    name: 'II · The Midnight Conservatory',
    brief: 'Glass, ferns and a tripwire across the orchid walk. Crouch to duck under the beam.',
    theme: { floorA: '#1d3a2c', floorB: '#183325', rug: '#2f5c44', trim: '#9fd8b4', wall: '#26503a', wallTop: '#37755a' },
    start: { x: 110, y: 110 },
    gem: { x: 1150, y: 600, label: 'the Verdant Heart' },
    exit: { x: 1150, y: 172 },
    solids: [
      ...shell(),
      wall(400, 34, 26, 300), wall(400, 430, 26, 256),
      wall(830, 180, 26, 340), wall(830, 616, 26, 70),
      crate(180, 300), crate(246, 300),
      crate(560, 560), crate(626, 560),
      crate(980, 300), crate(1046, 300),
      statue(640, 200), statue(200, 560),
    ],
    soft: [
      hedge(90, 420, 200, 52), hedge(480, 120, 260, 52), hedge(920, 470, 230, 52),
      planter(520, 330, 190, 56), planter(120, 180, 52, 150), planter(1080, 150, 52, 150),
    ],
    rugs: [{ x: 470, y: 470, w: 300, h: 150 }, { x: 920, y: 90, w: 260, h: 130 }],
    paintings: [[560, 40], [700, 40], [40, 330]],
    lamps: [{ x: 640, y: 360, r: 160 }, { x: 210, y: 210, r: 130 }, { x: 1030, y: 540, r: 140 }, { x: 1150, y: 600, r: 105 }],
    guards: [
      { path: [[150, 640], [350, 640], [350, 500], [150, 500]], speed: 64 },
      { path: [[560, 275], [760, 275], [760, 105], [560, 105]], speed: 66 },
      { path: [[960, 180], [1160, 180], [1160, 420], [960, 420]], speed: 60, kind: 'elite' },
    ],
    cameras: [
      { x: 413, y: 382, base: 0, sweep: 0.8, speed: 0.6 },
      { x: 843, y: 568, base: Math.PI / 2, sweep: 0.7, speed: 0.5 },
    ],
    lasers: [{ x1: 856, y1: 520, x2: 1246, y2: 520 }],
    terminal: { x: 640, y: 650 },
    decor: {
      windows: [210, 640, 1050],
      cases: [[215, 148, 'egg', 'ORCHID EGG'], [920, 148, 'vase', 'FERN VASE'], [470, 648, 'orb', 'MOON ORB'], [210, 648, 'mask', 'JADE MASK']],
      ropes: [[520, 430, 700, 430], [920, 560, 1080, 560]],
      benches: [[640, 445, 0], [330, 250, 1.57]],
      candelabra: [[460, 210], [790, 210], [460, 560], [790, 560]],
    },
    loot: [[210, 110], [640, 640], [1150, 250], [330, 380], [760, 560], [120, 640]],
  },
  {
    name: 'III · The Moonvault Itself',
    brief: 'Four guards, two cameras, twin beams. Ghost it, and the night is yours.',
    theme: { floorA: '#2c2450', floorB: '#251e44', rug: '#4a3470', trim: '#d8c27a', wall: '#40346e', wallTop: '#5d4c9c' },
    start: { x: 640, y: 652 },
    gem: { x: 640, y: 120, label: 'the First Moonstone' },
    exit: { x: 110, y: 592 },
    solids: [
      ...shell(),
      wall(300, 200, 26, 320), wall(954, 200, 26, 320),
      wall(430, 300, 170, 26), wall(680, 300, 170, 26),
      wall(430, 470, 420, 26),                                  // south wall with side gaps
      crate(150, 150), crate(216, 150), crate(1010, 150), crate(1076, 150),
      crate(500, 150), crate(724, 150),
      crate(150, 470), crate(1076, 470),
      statue(640, 400), statue(180, 320), statue(1046, 320),
    ],
    soft: [hedge(90, 250, 44, 160), hedge(1146, 250, 44, 160), hedge(520, 560, 240, 44)],
    rugs: [{ x: 470, y: 70, w: 340, h: 170 }, { x: 90, y: 540, w: 300, h: 110 }, { x: 890, y: 540, w: 300, h: 110 }],
    paintings: [[150, 40], [1060, 40], [40, 470], [1196, 470]],
    lamps: [{ x: 640, y: 130, r: 150 }, { x: 210, y: 360, r: 140 }, { x: 1070, y: 360, r: 140 }, { x: 640, y: 580, r: 130 }],
    guards: [
      { path: [[470, 230], [810, 230], [810, 130], [470, 130]], speed: 66, kind: 'elite' },
      { path: [[120, 580], [120, 240], [255, 240], [255, 580]], speed: 62 },
      { path: [[1160, 240], [1160, 580], [1025, 580], [1025, 240]], speed: 62 },
      { path: [[460, 545], [820, 545], [820, 612], [460, 612]], speed: 70, kind: 'lantern' },
    ],
    cameras: [
      { x: 313, y: 360, base: 0, sweep: 0.85, speed: 0.65 },
      { x: 967, y: 360, base: Math.PI, sweep: 0.85, speed: 0.65 },
    ],
    lasers: [
      { x1: 600, y1: 326, x2: 680, y2: 326 },
      { x1: 430, y1: 496, x2: 850, y2: 496 },
    ],
    terminal: { x: 1160, y: 640 },
    decor: {
      windows: [210, 640, 1070],
      cases: [[420, 148, 'sword', 'MOONBLADE'], [860, 148, 'crown', 'STAR CROWN'], [210, 648, 'chalice', 'VOID CUP'], [1070, 648, 'egg', 'ECLIPSE EGG']],
      ropes: [[520, 262, 760, 262], [120, 470, 270, 470], [1010, 470, 1160, 470]],
      benches: [[180, 620, 0], [1100, 620, 0]],
      candelabra: [[380, 130], [900, 130], [380, 620], [900, 620]],
    },
    loot: [[640, 230], [140, 110], [1140, 110], [640, 640], [330, 640], [950, 640], [180, 640]],
  },
];
