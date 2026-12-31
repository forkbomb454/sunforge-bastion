// The 12 maps. Six of them are featured: they have bent roads, landmarks and scenery of their own (render/Scenery.js).

/**
 * A road through these corners, each [x, y, radius]. A radius bends the corner into an arc,
 * so what walks on the road turns exactly where the road is drawn to turn.
 */
function road(...pts) {
  const out = [];
  pts.forEach(([x, y, r = 0], i) => {
    const a = pts[i - 1], b = pts[i + 1];
    if (!r || !a || !b) { out.push({ x, y }); return; }
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const ax = (a[0] - x) / la, ay = (a[1] - y) / la, bx = (b[0] - x) / lb, by = (b[1] - y) / lb;
    const half = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) / 2, cut = Math.min(r / Math.tan(half), la * 0.5, lb * 0.5), rad = cut * Math.tan(half);
    const mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my), cx = x + (mx / ml) * rad / Math.sin(half), cy = y + (my / ml) * rad / Math.sin(half);
    const from = Math.atan2(y + ay * cut - cy, x + ax * cut - cx);
    let turn = Math.atan2(y + by * cut - cy, x + bx * cut - cx) - from;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const n = Math.max(2, Math.ceil(Math.abs(turn) / 0.2));
    for (let k = 0; k <= n; k++) { const q = from + turn * k / n; out.push({ x: +(cx + Math.cos(q) * rad).toFixed(2), y: +(cy + Math.sin(q) * rad).toFixed(2) }); }
  });
  return out;
}

export const MAPS = [
  // ================= BEGINNER (3) =================
  {
    id: 'sunlit_gate', name: 'Sunlit Gate', tier: 'Beginner', biome: 'meadow', featured: true, weather: 'pollen',
    bg: '#5ca84c', bgAccent: '#468a38', bgLight: '#7ac460',
    pathOuter: '#996f43', pathInner: '#e6cb99', trackWidth: 44,
    water: { x: 814, y: 416, rx: 120, ry: 67 },
    paths: [road(
      [-24, 165], [284, 165, 34], [284, 312, 34], [82, 312, 34], [82, 530, 38], [448, 530, 38], [448, 152, 38],
      [880, 152, 38], [880, 300, 38], [638, 300, 34], [638, 530, 38], [985, 530]
    )],
    elevatedPads: [{ x: 362, y: 206, r: 26 }, { x: 690, y: 223, r: 26 }],
    obstacles: [
      { id: 'sg_rock1', x: 200, y: 420, r: 24, cost: 120, salvageGold: 90, label: 'Moss Boulder' },
      { id: 'sg_rock2', x: 545, y: 250, r: 22, cost: 140, salvageGold: 110, label: 'Old Cairn' }
    ],
    trees: [
      { x: 362, y: 414, r: 41, kind: 'belltower', label: 'The bell tower' }, { x: 906, y: 76, r: 50, kind: 'windmill', label: 'The windmill' }, { x: 32, y: 430, r: 27, kind: 'cottage', label: 'The cottage' },
      { x: 42, y: 240, r: 22 }, { x: 352, y: 66, r: 20 }, { x: 640, y: 72, r: 21 }, { x: 934, y: 236, r: 20 }
    ],
    mechanic: { id: 'sun_bell', name: 'Sun Bell', cd: 28, desc: 'Rings the gate bell. Towers fire 20% faster and see stealth for 6s.' }
  },
  {
    id: 'amber_bridge', name: 'Amber Riverbank', tier: 'Beginner', biome: 'river', featured: true, weather: 'pollen',
    bg: '#55a659', bgAccent: '#3d8244', bgLight: '#76c473',
    pathOuter: '#8d6e4c', pathInner: '#ead5ac', trackWidth: 44,
    water: { x: 480, y: 300, rx: 88, ry: 430 },
    paths: [road(
      [-24, 155], [320, 155, 50], [320, 262, 50], [650, 262, 54], [650, 152, 54], [866, 152, 60], [866, 405, 60],
      [105, 405, 58], [105, 530, 58], [985, 530]
    )],
    elevatedPads: [{ x: 752, y: 304, r: 26 }, { x: 340, y: 334, r: 26 }],
    obstacles: [
      { id: 'ab_crate', x: 244, y: 467, r: 24, cost: 130, salvageGold: 135, label: 'Timber Wreck' },
      { id: 'ab_stone', x: 758, y: 222, r: 22, cost: 150, salvageGold: 110, label: 'River Stone' }
    ],
    trees: [
      { x: 624, y: 333, r: 40, kind: 'mill', label: 'The mill' }, { x: 84, y: 238, r: 38, kind: 'barn', label: 'The barn' }, { x: 42, y: 466, r: 30, kind: 'fishhut', label: 'The fishing hut' },
      { x: 926, y: 462, r: 20 }, { x: 920, y: 80, r: 25 }, { x: 46, y: 348, r: 20 }, { x: 646, y: 74, r: 21 }
    ],
    mechanic: { id: 'waterwheel', name: 'Mill Sluice', cd: 26, desc: 'Opens the sluice. Enemies slow by 45% and you collect 65 gold.' }
  },
  {
    id: 'whisper_orchard', name: 'Whispering Orchard', tier: 'Beginner', biome: 'autumn', weather: 'leaves',
    bg: '#8a9c40', bgAccent: '#6f7e2d', bgLight: '#b3be5c',
    pathOuter: '#7d5636', pathInner: '#e0bc8b', trackWidth: 44,
    water: { x: 205, y: 175, rx: 72, ry: 52 },
    paths: [[
      { x: -24, y: 360 }, { x: 215, y: 360 }, { x: 215, y: 495 }, { x: 465, y: 495 },
      { x: 465, y: 115 }, { x: 345, y: 115 }, { x: 345, y: 270 }, { x: 765, y: 270 },
      { x: 765, y: 130 }, { x: 865, y: 130 }, { x: 865, y: 470 }, { x: 985, y: 470 }
    ]],
    elevatedPads: [{ x: 610, y: 195, r: 26 }, { x: 625, y: 380, r: 26 }],
    obstacles: [
      { id: 'wo_cart', x: 350, y: 410, r: 24, cost: 110, salvageGold: 130, label: 'Harvest Cart' },
      { id: 'wo_stump', x: 680, y: 430, r: 22, cost: 130, salvageGold: 95, label: 'Ancient Stump' }
    ],
    trees: [{ x: 75, y: 120, r: 26 }, { x: 70, y: 500, r: 24 }, { x: 605, y: 72, r: 24 }, { x: 785, y: 540, r: 22 }],
    mechanic: { id: 'harvest_gust', name: 'Amber Gust', cd: 25, desc: 'A gust blows enemies back down the orchard road. Bosses stand firm.' }
  },

  // ================= INTERMEDIATE (3) =================
  {
    id: 'quarry_switch', name: 'Shifting Basalt Quarry', tier: 'Intermediate', biome: 'canyon', weather: 'dust',
    bg: '#c7884e', bgAccent: '#9e6634', bgLight: '#dfa46c',
    pathOuter: '#734a28', pathInner: '#f0cfa0', trackWidth: 42,
    water: { x: 775, y: 475, rx: 74, ry: 48 },
    dynamicGate: true, // Switches active lane every wave!
    paths: [
      [
        { x: -24, y: 150 }, { x: 320, y: 150 }, { x: 320, y: 265 },
        { x: 650, y: 265 }, { x: 650, y: 150 }, { x: 985, y: 150 }
      ],
      [
        { x: -24, y: 455 }, { x: 320, y: 455 }, { x: 320, y: 340 },
        { x: 650, y: 340 }, { x: 650, y: 455 }, { x: 985, y: 455 }
      ]
    ],
    elevatedPads: [{ x: 485, y: 302, r: 28 }, { x: 175, y: 302, r: 26 }],
    obstacles: [
      { id: 'qs_boulder1', x: 485, y: 120, r: 24, cost: 175, salvageGold: 130, label: 'Basalt Slab' },
      { id: 'qs_boulder2', x: 485, y: 485, r: 24, cost: 175, salvageGold: 130, label: 'Basalt Slab' }
    ],
    trees: [{ x: 75, y: 65, r: 20 }, { x: 890, y: 65, r: 22 }, { x: 75, y: 545, r: 22 }],
    mechanic: { id: 'quarry_gate', name: 'Switch Gate', cd: 10, desc: 'Throws the track switch to the next lane and stuns every enemy for 1s.' }
  },
  {
    id: 'frost_canyon', name: 'Frostspine Canyon', tier: 'Intermediate', biome: 'alpine', featured: true, weather: 'snow',
    bg: '#b8d7e8', bgAccent: '#90b6cc', bgLight: '#deeff8',
    pathOuter: '#5b7e96', pathInner: '#edf6fc', trackWidth: 42,
    water: { x: 96, y: 278, rx: 132, ry: 80 },
    paths: [road(
      [-24, 152], [300, 152, 60], [424, 264, 60], [640, 264, 60], [760, 152, 60], [878, 152, 62], [878, 382, 62],
      [280, 382, 60], [146, 450, 50], [146, 528, 46], [985, 528]
    )],
    elevatedPads: [{ x: 768, y: 264, r: 26 }, { x: 532, y: 323, r: 24 }],
    obstacles: [
      { id: 'fc_ice1', x: 286, y: 455, r: 22, cost: 180, salvageGold: 125, label: 'Glacier Spire' },
      { id: 'fc_ice2', x: 334, y: 284, r: 22, cost: 180, salvageGold: 125, label: 'Frost Cairn' }
    ],
    trees: [
      { x: 903, y: 58, r: 50, kind: 'cornice', label: 'The snow peak' }, { x: 536, y: 104, r: 66, kind: 'ridge', label: 'The ridge' }, { x: 58, y: 462, r: 40, kind: 'hut', label: 'The hut' },
      { x: 46, y: 562, r: 20 }, { x: 630, y: 138, r: 22 }, { x: 440, y: 150, r: 21 }, { x: 934, y: 452, r: 22 }, { x: 560, y: 456, r: 18 }
    ],
    mechanic: { id: 'avalanche', name: 'Avalanche', cd: 34, desc: 'Buries the canyon in snow. Everything but bosses freezes for 3.2s.' }
  },
  {
    id: 'clockwork_plaza', name: 'Clockwork Plaza', tier: 'Intermediate', biome: 'brass', featured: true, weather: 'sparks',
    bg: '#8a8272', bgAccent: '#6b6457', bgLight: '#aba28f',
    pathOuter: '#543c21', pathInner: '#d8b982', trackWidth: 42,
    water: { x: 480, y: 273, rx: 102, ry: 74 },
    paths: [road(
      [-24, 248], [168, 248, 30], [272, 150, 50], [696, 150, 50], [806, 254, 50], [806, 410, 50], [696, 530, 50], [276, 530, 50],
      [158, 448, 40], [158, 396, 26], [985, 396]
    )],
    elevatedPads: [{ x: 741, y: 330, r: 26 }, { x: 314, y: 463, r: 25 }, { x: 236, y: 330, r: 25 }],
    obstacles: [
      { id: 'cp_gear1', x: 684, y: 462, r: 22, cost: 200, salvageGold: 165, label: 'Seized Piston' },
      { id: 'cp_gear2', x: 886, y: 308, r: 24, cost: 190, salvageGold: 155, label: 'Brass Crate' }
    ],
    trees: [
      { x: 886, y: 98, r: 66, kind: 'workshop', label: 'The workshop' }, { x: 64, y: 522, r: 54, kind: 'boiler', label: 'The boiler house' },
      { x: 896, y: 520, r: 48, kind: 'townhouse', label: 'The town house' }, { x: 60, y: 326, r: 20 }, { x: 796, y: 534, r: 18 }, { x: 70, y: 176, r: 20 }
    ],
    mechanic: { id: 'steam_vent', name: 'Steam Surge', cd: 30, desc: 'Vents hot steam that takes 60% off every shield and burns every enemy.' }
  },

  // ================= ADVANCED (3) =================
  {
    id: 'verdant_bayou', name: 'Emerald Sinkhole', tier: 'Advanced', biome: 'bayou', weather: 'spores',
    bg: '#3f7859', bgAccent: '#2b5740', bgLight: '#5c9c77',
    pathOuter: '#423626', pathInner: '#b5a779', trackWidth: 40,
    water: { x: 480, y: 300, rx: 95, ry: 72 },
    paths: [
      [{ x: -24, y: 120 }, { x: 650, y: 120 }, { x: 650, y: 295 }, { x: 985, y: 295 }],
      [{ x: -24, y: 480 }, { x: 650, y: 480 }, { x: 650, y: 305 }, { x: 985, y: 305 }]
    ],
    elevatedPads: [{ x: 255, y: 298, r: 28 }, { x: 800, y: 185, r: 26 }],
    obstacles: [
      { id: 'vb_root1', x: 165, y: 215, r: 24, cost: 210, salvageGold: 150, label: 'Sunken Root' },
      { id: 'vb_root2', x: 165, y: 385, r: 24, cost: 210, salvageGold: 150, label: 'Sunken Root' }
    ],
    trees: [{ x: 75, y: 55, r: 22 }, { x: 880, y: 75, r: 24 }, { x: 890, y: 470, r: 24 }],
    mechanic: { id: 'spore_cloud', name: 'Acid Mist', cd: 32, desc: 'Poisons every enemy with 2 stacks, melting armor and stopping healing.' }
  },
  {
    id: 'sunken_ruins', name: 'Sunken Observatory', tier: 'Advanced', biome: 'ruins', weather: 'pollen',
    bg: '#508264', bgAccent: '#39634a', bgLight: '#73a884',
    pathOuter: '#78663e', pathInner: '#d4c392', trackWidth: 40,
    water: { x: 790, y: 305, rx: 76, ry: 90 },
    paths: [[
      { x: -24, y: 520 }, { x: 160, y: 520 }, { x: 160, y: 110 }, { x: 420, y: 110 },
      { x: 420, y: 455 }, { x: 635, y: 455 }, { x: 635, y: 130 }, { x: 985, y: 130 }
    ]],
    elevatedPads: [{ x: 290, y: 280, r: 28 }, { x: 528, y: 285, r: 28 }],
    obstacles: [
      { id: 'sr_pillar1', x: 290, y: 195, r: 22, cost: 220, salvageGold: 180, label: 'Ruined Pillar' },
      { id: 'sr_pillar2', x: 528, y: 370, r: 22, cost: 220, salvageGold: 180, label: 'Gold Obelisk' }
    ],
    trees: [{ x: 70, y: 95, r: 24 }, { x: 70, y: 310, r: 22 }, { x: 895, y: 500, r: 26 }],
    mechanic: { id: 'solar_lens', name: 'Solar Lens', cd: 36, desc: 'Turns a sunbeam on the strongest enemy for heavy arcane damage.' }
  },
  {
    id: 'obsidian_caldera', name: 'Obsidian Caldera', tier: 'Advanced', biome: 'volcano', featured: true, weather: 'embers',
    bg: '#4e3c3c', bgAccent: '#362727', bgLight: '#6e524a',
    pathOuter: '#c2541d', pathInner: '#593d3b', trackWidth: 40,
    water: { x: 510, y: 298, rx: 104, ry: 86, lava: true },
    paths: [road(
      [-24, 463], [345, 463, 60], [630, 178, 60], [786, 178, 60], [878, 268, 60], [878, 348, 60], [786, 438, 60], [655, 438, 60],
      [367, 150, 60], [186, 150, 60], [92, 240, 60], [92, 545, 46], [985, 545]
    )],
    elevatedPads: [{ x: 788, y: 308, r: 27 }, { x: 156, y: 404, r: 26 }],
    obstacles: [
      { id: 'oc_vent1', x: 226, y: 252, r: 24, cost: 240, salvageGold: 185, label: 'Sulfur Crust' },
      { id: 'oc_vent2', x: 524, y: 456, r: 22, cost: 240, salvageGold: 185, label: 'Obsidian Shard' }
    ],
    trees: [
      { x: 878, y: 90, r: 74, kind: 'volcano', label: 'The volcano' }, { x: 34, y: 338, r: 34, kind: 'spires', label: 'The basalt columns' }, { x: 512, y: 96, r: 48, kind: 'spires', label: 'The basalt columns' },
      { x: 690, y: 100, r: 21 }, { x: 928, y: 462, r: 22 }
    ],
    mechanic: { id: 'eruption', name: 'Caldera Vent', cd: 38, desc: 'Sets every enemy on the ground alight.' }
  },

  // ================= EXPERT (3) =================
  {
    id: 'tri_bastion', name: 'Tri-Gate Citadel', tier: 'Expert', biome: 'citadel', featured: true, weather: 'rain',
    bg: '#59636e', bgAccent: '#424a54', bgLight: '#778491',
    pathOuter: '#333b45', pathInner: '#b5aa94', trackWidth: 38,
    water: { x: 650, y: 655, rx: 490, ry: 172 },
    paths: [
      road([-24, 150], [336, 150, 60], [440, 232, 50], [440, 300, 40], [610, 300, 60], [700, 212, 60], [985, 212]),
      road([-24, 300], [610, 300, 60], [700, 212, 60], [985, 212]),
      road([-24, 464], [330, 464, 60], [440, 378, 50], [440, 300, 40], [610, 300, 60], [700, 212, 60], [985, 212])
    ],
    elevatedPads: [{ x: 562, y: 226, r: 27 }, { x: 560, y: 374, r: 27 }],
    obstacles: [
      { id: 'tb_wall1', x: 240, y: 226, r: 24, cost: 260, salvageGold: 190, label: 'Rubble Barricade' },
      { id: 'tb_wall2', x: 240, y: 382, r: 24, cost: 260, salvageGold: 190, label: 'Rubble Barricade' }
    ],
    trees: [
      { x: 936, y: 346, r: 26, kind: 'wall', label: 'The wall' }, { x: 936, y: 474, r: 26, kind: 'wall', label: 'The wall' }, { x: 936, y: 92, r: 24, kind: 'wall', label: 'The wall' },
      { x: 912, y: 146, r: 42, kind: 'bastion', label: 'The wall' }, { x: 912, y: 284, r: 42, kind: 'bastion', label: 'The wall' }, { x: 912, y: 408, r: 42, kind: 'bastion', label: 'The wall' },
      { x: 905, y: 46, r: 46, kind: 'keep', label: 'The keep' },
      { x: 17, y: 113, r: 17, kind: 'gatepost', label: 'The gate' }, { x: 17, y: 187, r: 17, kind: 'gatepost', label: 'The gate' }, { x: 17, y: 263, r: 17, kind: 'gatepost', label: 'The gate' }, { x: 17, y: 337, r: 17, kind: 'gatepost', label: 'The gate' }, { x: 17, y: 427, r: 17, kind: 'gatepost', label: 'The gate' }, { x: 17, y: 501, r: 17, kind: 'gatepost', label: 'The gate' },
      { x: 48, y: 226, r: 22, kind: 'brazier', label: 'The brazier' }, { x: 48, y: 382, r: 22, kind: 'brazier', label: 'The brazier' }, { x: 772, y: 92, r: 30, kind: 'statue', label: 'The statue' }
    ],
    mechanic: { id: 'bastion_mortar', name: 'Wall Barrage', cd: 36, desc: 'The wall cannons shell and stun enemies at all 3 gates.' }
  },
  {
    id: 'aether_circuit', name: 'Aether Conduit Grid', tier: 'Expert', biome: 'conduit', weather: 'sparks',
    bg: '#2c4654', bgAccent: '#1f333d', bgLight: '#3f6375',
    pathOuter: '#249184', pathInner: '#d8f5f0', trackWidth: 38,
    water: null,
    paths: [
      [{ x: 480, y: -24 }, { x: 480, y: 220 }, { x: 200, y: 220 }, { x: 200, y: 420 }, { x: 480, y: 420 }, { x: 480, y: 624 }],
      [{ x: -24, y: 300 }, { x: 760, y: 300 }, { x: 760, y: 120 }, { x: 985, y: 120 }]
    ],
    elevatedPads: [{ x: 340, y: 140, r: 26 }, { x: 625, y: 395, r: 26 }, { x: 340, y: 495, r: 26 }],
    obstacles: [
      { id: 'ac_pylon1', x: 625, y: 205, r: 22, cost: 260, salvageGold: 220, label: 'Dead Relay' },
      { id: 'ac_pylon2', x: 105, y: 155, r: 22, cost: 260, salvageGold: 220, label: 'Capacitor Crate' }
    ],
    trees: [],
    mechanic: { id: 'grid_emp', name: 'Grid EMP', cd: 32, desc: 'Breaks every enemy shield and stuns jammers.' }
  },
  {
    id: 'crown_eclipse', name: 'Crown of the Eclipse', tier: 'Expert', biome: 'eclipse', weather: 'embers',
    bg: '#40342e', bgAccent: '#2b221e', bgLight: '#5e4b40',
    pathOuter: '#c9932c', pathInner: '#2e2926', trackWidth: 38,
    water: { x: 480, y: 300, rx: 72, ry: 72, lava: true },
    paths: [
      [{ x: -24, y: 120 }, { x: 280, y: 120 }, { x: 280, y: 480 }, { x: 680, y: 480 }, { x: 680, y: 120 }, { x: 985, y: 120 }],
      [{ x: 985, y: 480 }, { x: 760, y: 480 }, { x: 760, y: 210 }, { x: 200, y: 210 }, { x: 200, y: 390 }, { x: -24, y: 390 }]
    ],
    elevatedPads: [{ x: 480, y: 135, r: 28 }, { x: 480, y: 540, r: 26 }],
    obstacles: [
      { id: 'ce_ob1', x: 105, y: 295, r: 22, cost: 280, salvageGold: 240, label: 'Sun Pillar' },
      { id: 'ce_ob2', x: 855, y: 295, r: 22, cost: 280, salvageGold: 240, label: 'Moon Pillar' }
    ],
    trees: [],
    mechanic: { id: 'eclipse_rewind', name: 'Chrono Pulse', cd: 40, desc: 'Sends enemies back the way they came and makes towers 50% faster for 5s. Bosses are not moved.' }
  }
];

export const MAP_MAP = Object.fromEntries(MAPS.map(m => [m.id, m]));
