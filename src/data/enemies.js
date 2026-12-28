// SUNFORGE: BASTION PROTOCOL — 28 Original Hollow Swarm & Ironclad Enemy Variants

export const ENEMY_DEFS = {
  // --- Tier 1: Basic & Swift ---
  skitter: {
    id: 'skitter', name: 'Ash Skitter', tier: 1, tag: 'basic',
    hp: 14, speed: 62, armor: 0, shield: 0, reward: 6, lives: 1, radius: 10,
    color: '#7f6250', accent: '#d8be98', resistances: {},
    desc: 'Light scouting construct marching in tight packs.'
  },
  dartling: {
    id: 'dartling', name: 'Cinder Runner', tier: 1, tag: 'fast',
    hp: 16, speed: 112, armor: 0, shield: 0, reward: 7, lives: 1, radius: 9,
    color: '#d95d39', accent: '#ffcf70', resistances: { thermal: 0.75 },
    desc: 'Agile sprinter built to overwhelm slow artillery.'
  },
  bulwark: {
    id: 'bulwark', name: 'Scrap Beetle', tier: 1, tag: 'armored',
    hp: 34, speed: 46, armor: 5, shield: 0, reward: 9, lives: 2, radius: 12,
    color: '#5a6875', accent: '#b7c7d6', resistances: { kinetic: 0.7 },
    desc: 'Riveted shell blunts light kinetic shots. Use Explosive or Poison.'
  },
  glimmer: {
    id: 'glimmer', name: 'Ward Mote', tier: 1, tag: 'shielded',
    hp: 18, speed: 70, armor: 0, shield: 28, reward: 10, lives: 2, radius: 11,
    color: '#318ba8', accent: '#a8f0ff', resistances: {},
    desc: 'Carries a recharging energy barrier. Weak to Voltaic arcs.'
  },
  mossling: {
    id: 'mossling', name: 'Blight Spore', tier: 1, tag: 'regen',
    hp: 32, speed: 56, armor: 0, shield: 0, reward: 10, lives: 2, radius: 11,
    color: '#4e8a45', accent: '#b7ee7a', regen: 5, resistances: {},
    desc: 'Regenerates health unless suppressed by Poison or concentrated fire.'
  },

  // --- Tier 2: Tactical & Elemental ---
  wisp_air: {
    id: 'wisp_air', name: 'Gale Strider', tier: 2, tag: 'flying',
    hp: 36, speed: 88, armor: 0, shield: 0, reward: 12, lives: 2, radius: 11, flying: true,
    color: '#4da3c9', accent: '#e6f7ff', resistances: { explosive: 0.6 },
    desc: 'Airborne glider that ignores terrain bends and flies straight toward the Core.'
  },
  veil_stalker: {
    id: 'veil_stalker', name: 'Veil Stalker', tier: 2, tag: 'stealth',
    hp: 44, speed: 84, armor: 0, shield: 0, reward: 13, lives: 2, radius: 11, stealth: true,
    color: '#364454', accent: '#56e0cf', resistances: {},
    desc: 'Cloaked infiltrator. Requires Stealth Detection, Commander Radar, or Purifier.'
  },
  cluster_pod: {
    id: 'cluster_pod', name: 'Split Pod', tier: 2, tag: 'splitter',
    hp: 58, speed: 54, armor: 2, shield: 0, reward: 14, lives: 3, radius: 13,
    splitInto: ['skitter', 'skitter', 'skitter'], color: '#8f6c2e', accent: '#f5d27a', resistances: {},
    desc: 'Ruptures into 3 Ash Skitters when destroyed.'
  },
  ember_brute: {
    id: 'ember_brute', name: 'Magma Fiend', tier: 2, tag: 'resistant',
    hp: 95, speed: 58, armor: 3, shield: 0, reward: 16, lives: 3, radius: 14,
    color: '#b83c21', accent: '#ffb04f', resistances: { thermal: 0.0, cryo: 1.5 },
    desc: 'Completely immune to Thermal burn. Vulnerable to Cryo shatter.'
  },
  frost_husk: {
    id: 'frost_husk', name: 'Rime Husk', tier: 2, tag: 'resistant',
    hp: 95, speed: 56, armor: 4, shield: 20, reward: 16, lives: 3, radius: 14,
    color: '#6d99b8', accent: '#eef9ff', resistances: { cryo: 0.0, thermal: 1.5 },
    desc: 'Immune to Cryo freeze & chill. Melts quickly under Thermal fire.'
  },
  arc_leech: {
    id: 'arc_leech', name: 'Arc Leech', tier: 2, tag: 'resistant',
    hp: 76, speed: 78, armor: 0, shield: 55, reward: 18, lives: 3, radius: 12,
    color: '#3f5a78', accent: '#ffe169', resistances: { voltaic: 0.1, explosive: 1.3 },
    desc: 'Grounds Voltaic lightning into harmless static.'
  },
  phase_blink: {
    id: 'phase_blink', name: 'Blink Shade', tier: 2, tag: 'stealth',
    hp: 72, speed: 92, armor: 0, shield: 30, reward: 19, lives: 3, radius: 11, stealth: true, phaseCd: 5.5,
    color: '#2e4654', accent: '#62f5df', resistances: { arcane: 0.6 },
    desc: 'Stealthed runner that periodically blinks forward along the route.'
  },

  // --- Tier 3: Disruptors & Heavy Armored ---
  iron_guard: {
    id: 'iron_guard', name: 'Ironclad Legionary', tier: 3, tag: 'armored',
    hp: 210, speed: 44, armor: 16, shield: 0, reward: 22, lives: 4, radius: 15,
    color: '#434f5c', accent: '#d99e32', resistances: { kinetic: 0.65, explosive: 1.15 },
    desc: 'Heavy siege infantry with thick plate armor.'
  },
  emp_saboteur: {
    id: 'emp_saboteur', name: 'EMP Saboteur', tier: 3, tag: 'disruptor',
    hp: 150, speed: 72, armor: 4, shield: 70, reward: 28, lives: 4, radius: 13, disruptCd: 5.2, disruptDur: 2.8, disruptRange: 135,
    color: '#2c3d4f', accent: '#f5b82e', resistances: { voltaic: 0.5 },
    desc: 'Pulses electromagnetic static jamming nearby towers. Counter with Field Medic!'
  },
  frost_howler: {
    id: 'frost_howler', name: 'Frost-Howler', tier: 3, tag: 'disruptor',
    hp: 165, speed: 66, armor: 3, shield: 40, reward: 26, lives: 4, radius: 14, disruptCd: 6.0, disruptDur: 2.4, disruptRange: 120,
    color: '#3f6e8c', accent: '#a8e6ff', resistances: { cryo: 0.25 },
    desc: 'Slows attack speed of nearby towers with freezing bellows.'
  },
  siphon_priest: {
    id: 'siphon_priest', name: 'Siphon Priest', tier: 3, tag: 'disruptor',
    hp: 145, speed: 58, armor: 0, shield: 90, reward: 30, lives: 4, radius: 13, healerCd: 3.5, healerAmt: 42,
    color: '#4c5749', accent: '#8ef59d', resistances: { arcane: 0.5 },
    desc: 'Restores health and shield to nearby Hollow Swarm units.'
  },
  sky_hornet: {
    id: 'sky_hornet', name: 'Brass Hornet', tier: 3, tag: 'flying',
    hp: 120, speed: 124, armor: 4, shield: 35, reward: 24, lives: 3, radius: 12, flying: true,
    color: '#9c7322', accent: '#ffe478', resistances: { explosive: 0.7 },
    desc: 'Fast armored drone streaking straight through airspace.'
  },
  hive_carrier: {
    id: 'hive_carrier', name: 'Brood Carrier', tier: 3, tag: 'splitter',
    hp: 260, speed: 46, armor: 8, shield: 0, reward: 32, lives: 5, radius: 16,
    splitInto: ['dartling', 'dartling', 'cluster_pod'], color: '#6b5333', accent: '#eb8c34', resistances: {},
    desc: 'Armored transport releasing swift runners and split pods on death.'
  },
  thorn_regenerator: {
    id: 'thorn_regenerator', name: 'Verdigris Hulk', tier: 3, tag: 'regen',
    hp: 290, speed: 48, armor: 6, shield: 0, reward: 28, lives: 5, radius: 16, regen: 18,
    color: '#2c6b4d', accent: '#75e8a6', resistances: { kinetic: 0.8 },
    desc: 'Rapidly regrows damaged tissue. Poison shuts regeneration down.'
  },

  // --- Tier 4: Elites & Mini-Bosses ---
  gilded_juggernaut: {
    id: 'gilded_juggernaut', name: 'Obsidian Juggernaut', tier: 4, tag: 'elite', elite: true,
    hp: 760, speed: 38, armor: 24, shield: 180, reward: 65, lives: 10, radius: 20,
    splitInto: ['iron_guard', 'iron_guard'], color: '#2b323d', accent: '#f2b830', resistances: { kinetic: 0.55 },
    desc: 'Elite armored siege walker splitting into two Legionaries.'
  },
  aether_valkyrie: {
    id: 'aether_valkyrie', name: 'Aether Valkyrie', tier: 4, tag: 'flying', elite: true,
    hp: 580, speed: 106, armor: 8, shield: 260, reward: 70, lives: 10, radius: 18, flying: true, stealth: true,
    color: '#244e5c', accent: '#56f0d8', resistances: { explosive: 0.5, thermal: 0.6 },
    desc: 'Stealthed flying elite with heavy energy shielding.'
  },
  plague_behemoth: {
    id: 'plague_behemoth', name: 'Mire Behemoth', tier: 4, tag: 'regen', elite: true,
    hp: 940, speed: 40, armor: 10, shield: 0, reward: 75, lives: 12, radius: 21, regen: 34,
    splitInto: ['thorn_regenerator', 'mossling', 'mossling'], color: '#395c2d', accent: '#c9f25c', resistances: { cryo: 0.7 },
    desc: 'Relentless regenerating brute immune to weak sustained fire.'
  },
  dread_mortar: {
    id: 'dread_mortar', name: 'Bastion Breaker', tier: 4, tag: 'disruptor', elite: true,
    hp: 820, speed: 36, armor: 20, shield: 150, reward: 80, lives: 12, radius: 20, disruptCd: 4.5, disruptDur: 3.4, disruptRange: 170,
    color: '#4f3834', accent: '#ff7043', resistances: { explosive: 0.5 },
    desc: 'Siege disruptor that jams whole clusters of towers while advancing.'
  },
  storm_drake: {
    id: 'storm_drake', name: 'Tempest Wyvern', tier: 4, tag: 'flying', elite: true,
    hp: 880, speed: 92, armor: 10, shield: 320, reward: 85, lives: 14, radius: 20, flying: true,
    color: '#2a4a6e', accent: '#ffe169', resistances: { voltaic: 0.25, thermal: 0.7 },
    desc: 'Thunder-armored sky beast carrying massive shield plating.'
  },
  mirror_wraith: {
    id: 'mirror_wraith', name: 'Prism Wraith', tier: 4, tag: 'stealth', elite: true,
    hp: 620, speed: 86, armor: 6, shield: 280, reward: 78, lives: 10, radius: 17, stealth: true, phaseCd: 6.5,
    color: '#42525e', accent: '#f2e8cf', resistances: { arcane: 0.3, kinetic: 0.75 },
    desc: 'Blinking stealth phantom that shrugs off unpierced arcane blasts.'
  },
  war_zeppelin: {
    id: 'war_zeppelin', name: 'Iron Dirigible', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 1950, speed: 30, armor: 22, shield: 450, reward: 140, lives: 22, radius: 27,
    splitInto: ['iron_guard', 'iron_guard', 'emp_saboteur', 'sky_hornet'],
    color: '#34404d', accent: '#eb7a34', resistances: { kinetic: 0.7 },
    desc: 'Armored mini-boss airship carrying an assault squad inside.'
  },
  citadel_ram: {
    id: 'citadel_ram', name: 'Shatter-Ram Titan', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 3400, speed: 26, armor: 30, shield: 700, reward: 220, lives: 30, radius: 31,
    splitInto: ['gilded_juggernaut', 'dread_mortar'],
    color: '#52342c', accent: '#f5b82e', resistances: { explosive: 0.75, thermal: 0.75 },
    desc: 'Heavy siege ram mini-boss that absorbs entire barrages.'
  },
  void_reaver: {
    id: 'void_reaver', name: 'Eclipse Harbinger', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 2600, speed: 64, armor: 18, shield: 1100, reward: 240, lives: 30, radius: 26, stealth: true, flying: true,
    splitInto: ['aether_valkyrie', 'phase_blink', 'phase_blink'],
    color: '#1f2b38', accent: '#42f5d4', resistances: { thermal: 0.5, cryo: 0.5 },
    desc: 'Stealthed high-speed aerial mini-boss. Demands radar + voltaic burst!'
  }
};

export const ENEMY_LIST = Object.values(ENEMY_DEFS);
