// SUNFORGE: BASTION PROTOCOL — 28 Original Hollow Swarm & Ironclad Enemy Variants

export const ENEMY_DEFS = {
  // --- Tier 1: Basic & Swift ---
  skitter: {
    id: 'skitter', name: 'Ash Skitter', tier: 1, tag: 'basic',
    hp: 14, speed: 62, armor: 0, shield: 0, reward: 6, lives: 1, radius: 10,
    color: '#e2703a', accent: '#d8be98', resistances: {},
    desc: 'Light scouting construct marching in tight packs.'
  },
  dartling: {
    id: 'dartling', name: 'Cinder Runner', tier: 1, tag: 'fast',
    hp: 16, speed: 112, armor: 0, shield: 0, reward: 7, lives: 1, radius: 9,
    color: '#ff5148', accent: '#ffcf70', resistances: { thermal: 0.75 },
    desc: 'Agile sprinter built to overwhelm slow artillery.'
  },
  bulwark: {
    id: 'bulwark', name: 'Scrap Beetle', tier: 1, tag: 'armored',
    hp: 20, speed: 46, armor: 5, shield: 0, reward: 3, lives: 2, radius: 12,
    splitInto: ['skitter'], color: '#5f8fd0', accent: '#b7c7d6', resistances: { kinetic: 0.7 },
    desc: 'Riveted shell blunts light kinetic shots. Crack it open and an Ash Skitter bolts out.'
  },
  glimmer: {
    id: 'glimmer', name: 'Ward Mote', tier: 1, tag: 'shielded',
    hp: 6, speed: 70, armor: 0, shield: 24, reward: 3, lives: 2, radius: 11,
    splitInto: ['dartling'], color: '#318ba8', accent: '#a8f0ff', resistances: {},
    desc: 'Recharging energy barrier wrapped around a Cinder Runner. Weak to Voltaic arcs.'
  },
  mossling: {
    id: 'mossling', name: 'Blight Spore', tier: 1, tag: 'regen',
    hp: 18, speed: 56, armor: 0, shield: 0, reward: 4, lives: 2, radius: 11,
    splitInto: ['skitter'], color: '#5cb83e', accent: '#b7ee7a', regen: 5, resistances: {},
    desc: 'Regrowing spore husk around an Ash Skitter. Poison stops the regrowth.'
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
    hp: 28, speed: 84, armor: 0, shield: 0, reward: 6, lives: 2, radius: 11, stealth: true,
    splitInto: ['dartling'], color: '#6d5cc4', accent: '#56e0cf', resistances: {},
    desc: 'Cloaked shell hiding a Cinder Runner. Requires Stealth Detection, Commander Radar, or Purifier.'
  },
  cluster_pod: {
    id: 'cluster_pod', name: 'Split Pod', tier: 2, tag: 'splitter',
    hp: 58, speed: 54, armor: 2, shield: 0, reward: 14, lives: 3, radius: 13,
    splitInto: ['skitter', 'skitter', 'skitter'], color: '#c98a35', accent: '#f5d27a', resistances: {},
    desc: 'Ruptures into 3 Ash Skitters when destroyed.'
  },
  ember_brute: {
    id: 'ember_brute', name: 'Magma Fiend', tier: 2, tag: 'resistant',
    hp: 63, speed: 58, armor: 3, shield: 0, reward: 2, lives: 3, radius: 14,
    splitInto: ['dartling', 'dartling'], color: '#b83c21', accent: '#ffb04f', resistances: { thermal: 0.0, cryo: 1.5 },
    desc: 'Immune to Thermal burn, vulnerable to Cryo shatter. Bursts into 2 Cinder Runners.'
  },
  frost_husk: {
    id: 'frost_husk', name: 'Rime Husk', tier: 2, tag: 'resistant',
    hp: 55, speed: 56, armor: 4, shield: 14, reward: 6, lives: 3, radius: 14,
    splitInto: ['glimmer'], color: '#6d99b8', accent: '#eef9ff', resistances: { cryo: 0.0, thermal: 1.5 },
    desc: 'Ice shell immune to Cryo, melts under Thermal fire. Shatters into a Ward Mote.'
  },
  arc_leech: {
    id: 'arc_leech', name: 'Arc Leech', tier: 2, tag: 'resistant',
    hp: 40, speed: 78, armor: 0, shield: 45, reward: 8, lives: 3, radius: 12,
    splitInto: ['glimmer'], color: '#3f5a78', accent: '#ffe169', resistances: { voltaic: 0.1, explosive: 1.3 },
    desc: 'Grounds Voltaic lightning into harmless static. Carries a Ward Mote inside.'
  },
  phase_blink: {
    id: 'phase_blink', name: 'Blink Shade', tier: 2, tag: 'stealth',
    hp: 28, speed: 92, armor: 0, shield: 30, reward: 6, lives: 3, radius: 11, stealth: true, phaseCd: 5.5,
    splitInto: ['veil_stalker'], color: '#3673d8', accent: '#62f5df', resistances: { arcane: 0.6 },
    desc: 'Stealthed runner that blinks forward along the route. Sheds into a Veil Stalker.'
  },

  // --- Tier 3: Disruptors & Heavy Armored ---
  iron_guard: {
    id: 'iron_guard', name: 'Ironclad Legionary', tier: 3, tag: 'armored',
    hp: 142, speed: 44, armor: 16, shield: 0, reward: 4, lives: 4, radius: 15,
    splitInto: ['bulwark', 'bulwark'], color: '#434f5c', accent: '#d99e32', resistances: { kinetic: 0.65, explosive: 1.15 },
    desc: 'Heavy siege plate. Shatters into 2 Scrap Beetles.'
  },
  emp_saboteur: {
    id: 'emp_saboteur', name: 'EMP Saboteur', tier: 3, tag: 'disruptor',
    hp: 118, speed: 72, armor: 4, shield: 70, reward: 14, lives: 4, radius: 13, disruptCd: 5.2, disruptDur: 2.8, disruptRange: 135,
    splitInto: ['dartling', 'dartling'], color: '#4b5a86', accent: '#f5b82e', resistances: { voltaic: 0.5 },
    desc: 'Pulses static that jams nearby towers. Counter with Field Medic! Ejects 2 Cinder Runners.'
  },
  frost_howler: {
    id: 'frost_howler', name: 'Frost-Howler', tier: 3, tag: 'disruptor',
    hp: 119, speed: 66, armor: 3, shield: 40, reward: 16, lives: 4, radius: 14, disruptCd: 6.0, disruptDur: 2.4, disruptRange: 120,
    splitInto: ['glimmer'], color: '#3f8fd4', accent: '#a8e6ff', resistances: { cryo: 0.25 },
    desc: 'Slows attack speed of nearby towers with freezing bellows. Holds a Ward Mote.'
  },
  siphon_priest: {
    id: 'siphon_priest', name: 'Siphon Priest', tier: 3, tag: 'disruptor',
    hp: 81, speed: 58, armor: 0, shield: 90, reward: 10, lives: 4, radius: 13, healerCd: 3.5, healerAmt: 42,
    splitInto: ['mossling', 'mossling'], color: '#2fa384', accent: '#8ef59d', resistances: { arcane: 0.5 },
    desc: 'Restores health and shield to nearby Hollow Swarm units. Bursts into 2 Blight Spores.'
  },
  sky_hornet: {
    id: 'sky_hornet', name: 'Brass Hornet', tier: 3, tag: 'flying',
    hp: 84, speed: 124, armor: 4, shield: 35, reward: 12, lives: 3, radius: 12, flying: true,
    splitInto: ['wisp_air'], color: '#9c7322', accent: '#ffe478', resistances: { explosive: 0.7 },
    desc: 'Fast armored drone streaking through airspace. Its casing drops a Gale Strider.'
  },
  hive_carrier: {
    id: 'hive_carrier', name: 'Brood Carrier', tier: 3, tag: 'splitter',
    hp: 260, speed: 46, armor: 8, shield: 0, reward: 32, lives: 5, radius: 16,
    splitInto: ['dartling', 'dartling', 'cluster_pod'], color: '#a45ac8', accent: '#eb8c34', resistances: {},
    desc: 'Armored transport releasing swift runners and split pods on death.'
  },
  thorn_regenerator: {
    id: 'thorn_regenerator', name: 'Verdigris Hulk', tier: 3, tag: 'regen',
    hp: 226, speed: 48, armor: 6, shield: 0, reward: 8, lives: 5, radius: 16, regen: 18,
    splitInto: ['mossling', 'mossling'], color: '#2c6b4d', accent: '#75e8a6', resistances: { kinetic: 0.8 },
    desc: 'Rapidly regrows damaged tissue. Poison shuts it down. Splits into 2 Blight Spores.'
  },

  // --- Tier 4: Elites & Mini-Bosses ---
  gilded_juggernaut: {
    id: 'gilded_juggernaut', name: 'Obsidian Juggernaut', tier: 4, tag: 'elite', elite: true,
    hp: 760, speed: 38, armor: 24, shield: 180, reward: 65, lives: 10, radius: 20,
    splitInto: ['iron_guard', 'iron_guard'], color: '#b9821c', accent: '#f2b830', resistances: { kinetic: 0.55 },
    desc: 'Elite armored siege walker splitting into two Legionaries.'
  },
  aether_valkyrie: {
    id: 'aether_valkyrie', name: 'Aether Valkyrie', tier: 4, tag: 'flying', elite: true,
    hp: 300, speed: 106, armor: 8, shield: 230, reward: 22, lives: 10, radius: 18, flying: true, stealth: true,
    splitInto: ['sky_hornet', 'sky_hornet'], color: '#244e5c', accent: '#56f0d8', resistances: { explosive: 0.5, thermal: 0.6 },
    desc: 'Stealthed flying elite with heavy energy shielding. Breaks into 2 Brass Hornets.'
  },
  plague_behemoth: {
    id: 'plague_behemoth', name: 'Mire Behemoth', tier: 4, tag: 'regen', elite: true,
    hp: 940, speed: 40, armor: 10, shield: 0, reward: 75, lives: 12, radius: 21, regen: 34,
    splitInto: ['thorn_regenerator', 'mossling', 'mossling'], color: '#5a9a2c', accent: '#c9f25c', resistances: { cryo: 0.7 },
    desc: 'Relentless regenerating brute immune to weak sustained fire.'
  },
  dread_mortar: {
    id: 'dread_mortar', name: 'Bastion Breaker', tier: 4, tag: 'disruptor', elite: true,
    hp: 400, speed: 36, armor: 20, shield: 150, reward: 36, lives: 12, radius: 20, disruptCd: 4.5, disruptDur: 3.4, disruptRange: 170,
    splitInto: ['iron_guard', 'iron_guard'], color: '#b5452f', accent: '#ff7043', resistances: { explosive: 0.5 },
    desc: 'Siege disruptor that jams whole clusters of towers. Breaks into 2 Legionaries.'
  },
  storm_drake: {
    id: 'storm_drake', name: 'Tempest Wyvern', tier: 4, tag: 'flying', elite: true,
    hp: 570, speed: 92, armor: 10, shield: 320, reward: 37, lives: 14, radius: 20, flying: true,
    splitInto: ['sky_hornet', 'sky_hornet'], color: '#3167d2', accent: '#ffe169', resistances: { voltaic: 0.25, thermal: 0.7 },
    desc: 'Thunder-armored sky beast with massive shields. Breaks into 2 Brass Hornets.'
  },
  mirror_wraith: {
    id: 'mirror_wraith', name: 'Prism Wraith', tier: 4, tag: 'stealth', elite: true,
    hp: 416, speed: 86, armor: 6, shield: 280, reward: 40, lives: 10, radius: 17, stealth: true, phaseCd: 6.5,
    splitInto: ['phase_blink', 'phase_blink'], color: '#c65fae', accent: '#f2e8cf', resistances: { arcane: 0.3, kinetic: 0.75 },
    desc: 'Blinking stealth phantom that shrugs off unpierced arcane blasts. Fractures into 2 Blink Shades.'
  },
  war_zeppelin: {
    id: 'war_zeppelin', name: 'Iron Dirigible', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 1950, speed: 30, armor: 22, shield: 450, reward: 140, lives: 22, radius: 27,
    splitInto: ['iron_guard', 'iron_guard', 'emp_saboteur', 'sky_hornet'],
    color: '#a8434f', accent: '#eb7a34', resistances: { kinetic: 0.7 },
    desc: 'Armored mini-boss airship carrying an assault squad inside.'
  },
  citadel_ram: {
    id: 'citadel_ram', name: 'Shatter-Ram Titan', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 3400, speed: 26, armor: 30, shield: 700, reward: 220, lives: 30, radius: 31,
    splitInto: ['gilded_juggernaut', 'dread_mortar'],
    color: '#8f5a35', accent: '#f5b82e', resistances: { explosive: 0.75, thermal: 0.75 },
    desc: 'Heavy siege ram mini-boss that absorbs entire barrages.'
  },
  void_reaver: {
    id: 'void_reaver', name: 'Eclipse Harbinger', tier: 4, tag: 'miniboss', elite: true, miniboss: true,
    hp: 2600, speed: 64, armor: 18, shield: 1100, reward: 240, lives: 30, radius: 26, stealth: true, flying: true,
    splitInto: ['aether_valkyrie', 'phase_blink', 'phase_blink'],
    color: '#6a3cc0', accent: '#42f5d4', resistances: { thermal: 0.5, cryo: 0.5 },
    desc: 'Stealthed high-speed aerial mini-boss. Demands radar + voltaic burst!'
  }
};

export const ENEMY_LIST = Object.values(ENEMY_DEFS);

/**
 * Full-stack totals for a layered enemy: its own shell plus every layer inside it.
 * A shell's hp/reward are deliberately only its own share, so total toughness and total gold
 * stay put when a foe is described as layers rather than one lump of health.
 */
export function getLayerTotals(id) {
  const d = ENEMY_DEFS[id];
  const sum = { hp: d.hp, shield: d.shield || 0, reward: d.reward, count: 1, depth: 1 };
  for (const cid of (d.splitInto || [])) {
    const c = getLayerTotals(cid);
    sum.hp += c.hp; sum.shield += c.shield; sum.reward += c.reward; sum.count += c.count;
    sum.depth = Math.max(sum.depth, c.depth + 1);
  }
  return sum;
}
