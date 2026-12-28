// SUNFORGE: BASTION PROTOCOL — 12 Original Maps (Multi-Path, Obstacles, Elevated/Water Pads, Interactive Mechanics)

export const MAPS = [
  // ================= BEGINNER (3) =================
  {
    id: 'sunlit_gate', name: 'Sunlit Gate', tier: 'Beginner', biome: 'meadow', weather: 'pollen',
    bg: '#5ca84c', bgAccent: '#468a38', bgLight: '#7ac460',
    pathOuter: '#996f43', pathInner: '#e6cb99', trackWidth: 44,
    water: { x: 715, y: 420, rx: 92, ry: 60 },
    paths: [[
      { x: -24, y: 145 }, { x: 265, y: 145 }, { x: 265, y: 455 }, { x: 115, y: 455 },
      { x: 115, y: 275 }, { x: 540, y: 275 }, { x: 540, y: 120 }, { x: 820, y: 120 },
      { x: 820, y: 290 }, { x: 430, y: 290 }, { x: 430, y: 500 }, { x: 985, y: 500 }
    ]],
    elevatedPads: [{ x: 355, y: 195, r: 26 }, { x: 675, y: 205, r: 26 }],
    obstacles: [
      { id: 'ob1', x: 685, y: 195, r: 0, hidden: true },
      { id: 'sg_rock1', x: 355, y: 380, r: 24, cost: 120, salvageGold: 90, label: 'Moss Boulder' },
      { id: 'sg_rock2', x: 590, y: 190, r: 22, cost: 140, salvageGold: 110, label: 'Old Cairn' }
    ].filter(o => !o.hidden),
    trees: [{ x: 65, y: 65, r: 22 }, { x: 445, y: 68, r: 22 }, { x: 900, y: 78, r: 24 }, { x: 905, y: 375, r: 24 }, { x: 58, y: 535, r: 24 }],
    mechanic: { id: 'sun_bell', name: 'Sun Bell', icon: '🔔', cd: 28, desc: 'Strikes the gate bell: +20% fire rate & reveals Stealth for 6s.' }
  },
  {
    id: 'amber_bridge', name: 'Amber Riverbank', tier: 'Beginner', biome: 'river', weather: 'pollen',
    bg: '#55a659', bgAccent: '#3d8244', bgLight: '#76c473',
    pathOuter: '#8d6e4c', pathInner: '#ead5ac', trackWidth: 44,
    water: { x: 480, y: 300, rx: 86, ry: 210 },
    paths: [[
      { x: -24, y: 115 }, { x: 315, y: 115 }, { x: 315, y: 230 }, { x: 660, y: 230 },
      { x: 660, y: 115 }, { x: 860, y: 115 }, { x: 860, y: 470 }, { x: 635, y: 470 },
      { x: 635, y: 375 }, { x: 250, y: 375 }, { x: 250, y: 510 }, { x: 985, y: 510 }
    ]],
    elevatedPads: [{ x: 185, y: 245, r: 26 }, { x: 760, y: 300, r: 26 }],
    obstacles: [
      { id: 'ab_crate', x: 155, y: 425, r: 24, cost: 130, salvageGold: 135, label: 'Timber Wreck' },
      { id: 'ab_stone', x: 745, y: 170, r: 22, cost: 150, salvageGold: 110, label: 'River Stone' }
    ],
    trees: [{ x: 68, y: 60, r: 22 }, { x: 910, y: 65, r: 24 }, { x: 70, y: 540, r: 24 }, { x: 915, y: 410, r: 20 }],
    mechanic: { id: 'waterwheel', name: 'Mill Sluice', icon: '💧', cd: 26, desc: 'Flushes the river: slows enemies 45% & awards +65 gold.' }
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
    mechanic: { id: 'harvest_gust', name: 'Amber Gust', icon: '🍃', cd: 25, desc: 'Pushes non-boss foes backwards along the orchard road.' }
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
    mechanic: { id: 'quarry_gate', name: 'Switch Gate', icon: '🚧', cd: 10, desc: 'Flips active quarry track switch & stuns nearby foes briefly.' }
  },
  {
    id: 'frost_canyon', name: 'Frostspine Canyon', tier: 'Intermediate', biome: 'alpine', weather: 'snow',
    bg: '#b8d7e8', bgAccent: '#90b6cc', bgLight: '#deeff8',
    pathOuter: '#5b7e96', pathInner: '#edf6fc', trackWidth: 42,
    water: { x: 185, y: 450, rx: 80, ry: 55 },
    paths: [[
      { x: -24, y: 120 }, { x: 480, y: 120 }, { x: 480, y: 245 }, { x: 145, y: 245 },
      { x: 145, y: 365 }, { x: 815, y: 365 }, { x: 815, y: 170 }, { x: 640, y: 170 },
      { x: 640, y: 500 }, { x: 985, y: 500 }
    ]],
    elevatedPads: [{ x: 320, y: 182, r: 25 }, { x: 725, y: 265, r: 25 }],
    obstacles: [
      { id: 'fc_ice1', x: 390, y: 465, r: 24, cost: 180, salvageGold: 125, label: 'Glacier Spire' },
      { id: 'fc_ice2', x: 540, y: 460, r: 22, cost: 180, salvageGold: 125, label: 'Frost Cairn' }
    ],
    trees: [{ x: 72, y: 62, r: 22 }, { x: 905, y: 78, r: 24 }, { x: 905, y: 385, r: 22 }],
    mechanic: { id: 'avalanche', name: 'Avalanche', icon: '❄️', cd: 34, desc: 'Chills/freezes every non-boss enemy across the canyon for 3.2s!' }
  },
  {
    id: 'clockwork_plaza', name: 'Clockwork Plaza', tier: 'Intermediate', biome: 'brass', weather: 'sparks',
    bg: '#8a8272', bgAccent: '#6b6457', bgLight: '#aba28f',
    pathOuter: '#543c21', pathInner: '#d8b982', trackWidth: 42,
    water: { x: 480, y: 300, rx: 58, ry: 58 },
    paths: [[
      { x: -24, y: 220 }, { x: 205, y: 220 }, { x: 205, y: 95 }, { x: 755, y: 95 },
      { x: 755, y: 505 }, { x: 205, y: 505 }, { x: 205, y: 380 }, { x: 985, y: 380 }
    ]],
    elevatedPads: [{ x: 335, y: 240, r: 27 }, { x: 625, y: 240, r: 27 }, { x: 335, y: 440, r: 24 }],
    obstacles: [
      { id: 'cp_gear1', x: 625, y: 440, r: 24, cost: 200, salvageGold: 165, label: 'Seized Piston' },
      { id: 'cp_gear2', x: 875, y: 215, r: 24, cost: 190, salvageGold: 155, label: 'Brass Crate' }
    ],
    trees: [{ x: 72, y: 80, r: 20 }, { x: 895, y: 80, r: 20 }, { x: 75, y: 525, r: 20 }],
    mechanic: { id: 'steam_vent', name: 'Steam Surge', icon: '⚙️', cd: 30, desc: 'Blasts superheated steam stripping shields & dealing Thermal AoE.' }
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
    mechanic: { id: 'spore_cloud', name: 'Acid Mist', icon: '☣️', cd: 32, desc: 'Poisons all enemies (2 stacks) melting armor & regeneration.' }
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
    mechanic: { id: 'solar_lens', name: 'Solar Lens', icon: '☀️', cd: 36, desc: 'Focuses a sunbeam on the strongest enemy for massive Arcane damage!' }
  },
  {
    id: 'obsidian_caldera', name: 'Obsidian Caldera', tier: 'Advanced', biome: 'volcano', weather: 'embers',
    bg: '#4e3c3c', bgAccent: '#362727', bgLight: '#6e524a',
    pathOuter: '#c2541d', pathInner: '#593d3b', trackWidth: 40,
    water: { x: 480, y: 300, rx: 88, ry: 72, lava: true },
    paths: [[
      { x: -24, y: 295 }, { x: 225, y: 295 }, { x: 225, y: 115 }, { x: 725, y: 115 },
      { x: 725, y: 485 }, { x: 225, y: 485 }, { x: 225, y: 305 }, { x: 105, y: 305 },
      { x: 105, y: 550 }, { x: 985, y: 550 }
    ]],
    elevatedPads: [{ x: 325, y: 205, r: 26 }, { x: 635, y: 395, r: 26 }],
    obstacles: [
      { id: 'oc_vent1', x: 325, y: 395, r: 24, cost: 240, salvageGold: 185, label: 'Sulfur Crust' },
      { id: 'oc_vent2', x: 855, y: 260, r: 24, cost: 240, salvageGold: 185, label: 'Obsidian Shard' }
    ],
    trees: [{ x: 85, y: 78, r: 22 }, { x: 885, y: 80, r: 22 }],
    mechanic: { id: 'eruption', name: 'Caldera Vent', icon: '🌋', cd: 38, desc: 'Ignites every ground enemy with heavy Thermal burn stacks!' }
  },

  // ================= EXPERT (3) =================
  {
    id: 'tri_bastion', name: 'Tri-Gate Citadel', tier: 'Expert', biome: 'citadel', weather: 'rain',
    bg: '#59636e', bgAccent: '#424a54', bgLight: '#778491',
    pathOuter: '#333b45', pathInner: '#b5aa94', trackWidth: 38,
    water: { x: 480, y: 525, rx: 110, ry: 42 },
    paths: [
      [{ x: -24, y: 110 }, { x: 420, y: 110 }, { x: 420, y: 300 }, { x: 985, y: 300 }],
      [{ x: -24, y: 300 }, { x: 985, y: 300 }],
      [{ x: -24, y: 465 }, { x: 420, y: 465 }, { x: 420, y: 300 }, { x: 985, y: 300 }]
    ],
    elevatedPads: [{ x: 580, y: 205, r: 28 }, { x: 580, y: 395, r: 28 }],
    obstacles: [
      { id: 'tb_wall1', x: 240, y: 205, r: 24, cost: 260, salvageGold: 190, label: 'Rubble Barricade' },
      { id: 'tb_wall2', x: 240, y: 385, r: 24, cost: 260, salvageGold: 190, label: 'Rubble Barricade' }
    ],
    trees: [{ x: 875, y: 75, r: 20 }, { x: 875, y: 505, r: 20 }],
    mechanic: { id: 'bastion_mortar', name: 'Wall Barrage', icon: '💣', cd: 36, desc: 'Citadel cannons bombard all 3 gates dealing explosive AoE & stun!' }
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
    mechanic: { id: 'grid_emp', name: 'Grid EMP', icon: '⚡', cd: 32, desc: 'Shatters every enemy shield on the grid & stuns disruptors!' }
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
    mechanic: { id: 'eclipse_rewind', name: 'Chrono Pulse', icon: '⏳', cd: 40, desc: 'Rewinds non-boss foes backwards & grants global +30% speed for 5s!' }
  }
];

export const MAP_MAP = Object.fromEntries(MAPS.map(m => [m.id, m]));
