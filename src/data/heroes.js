// The 8 heroes.

export const HERO_DEFS = {
  vance: {
    id: 'vance', name: 'Marshal Vance', title: 'Bastion Tactician', role: 'Helps other towers',
    cost: 580, range: 148, rate: 1.45, dmg: 20, dmgType: 'kinetic', pierce: 3, projSpeed: 620,
    color: '#225d8a', accent: '#f5cb3b',
    passive: 'Towers beside him fire 10% faster, rising to 28% at level 20.',
    abilities: [
      { id: 'vance_volley', name: 'Rally Volley', unlockLv: 3, cd: 22, desc: 'For 6s Vance and nearby towers fire 55% faster.' },
      { id: 'vance_barrage', name: 'Concussion Barrage', unlockLv: 7, cd: 30, desc: 'Shells the strongest enemy and all around it, and stuns them for 1.8s.' },
      { id: 'vance_ult', name: 'Aegis Command', unlockLv: 10, cd: 52, isUlt: true, desc: 'Restores 16 ward, clears every jam and makes all towers fire 50% faster for 8s.' }
    ],
    signature: { name: 'Marshal’s Lance', unlockLv: 5, every: 5, desc: 'Every 5th shot is a lance that goes through everything in line for 2.5 times his damage.' },
    levelMilestones: {
      1: 'Shoots bolts. Towers beside him fire 10% faster.',
      3: 'New ability: Rally Volley.',
      5: 'Sees stealth. Every 5th shot is a lance.',
      6: '2 bolts at a time.',
      7: 'New ability: Concussion Barrage.',
      8: 'Nearby towers do 10% more damage.',
      10: 'New ability: Aegis Command. His bolts ignore 45% of armor.',
      12: '+32 damage.',
      13: '3 bolts at a time.',
      15: 'Bolts burst 36 wide. Nearby towers do 20% more damage.',
      20: '4 bolts at a time, and Aegis Command makes all towers twice as fast.'
    },
    lines: { place: 'Hold this line.', ability: 'All together now.', level: 'We learn as we go.', win: 'Well held, everyone.' },
    applyLevel(h, lv) {
      h.dmg = 20 + (lv - 1) * 6 + (lv >= 12 ? 32 : 0) + (lv >= 20 ? 55 : 0);
      h.rate = 1.45 + (lv - 1) * 0.06;
      h.range = 148 + (lv - 1) * 3.5;
      h.pierce = 3 + Math.floor(lv / 4);
      h.multiShot = lv >= 20 ? 4 : (lv >= 13 ? 3 : (lv >= 6 ? 2 : 1));
      h.auraSpeed = 0.10 + (lv - 1) * 0.0095;
      h.auraDmg = lv >= 15 ? 0.20 : (lv >= 8 ? 0.10 : 0);
      h.seeStealth = lv >= 5;
      h.splashRadius = lv >= 15 ? 36 : 0;
      h.armorPierce = lv >= 10 ? 0.45 : 0;
    }
  },

  lyra: {
    id: 'lyra', name: 'Lyra Frostspire', title: 'Glacial Archon', role: 'Freezes groups',
    cost: 620, range: 142, rate: 1.05, dmg: 18, dmgType: 'cryo', pierce: 6, projSpeed: 540,
    slowFactor: 0.42, slowDur: 2.5,
    color: '#2b7a9e', accent: '#aef0ff',
    passive: 'Her orbs go through 6 enemies and slow them by 44%. From level 3 they freeze.',
    abilities: [
      { id: 'lyra_lance', name: 'Glacial Lance', unlockLv: 3, cd: 20, desc: 'Spears of ice hit 8 enemies and freeze them for 2.2s. Bosses only slow down.' },
      { id: 'lyra_nova', name: 'Shatter Nova', unlockLv: 7, cd: 30, desc: 'Every cold enemy bursts for heavy cryo damage, and so does everything near her.' },
      { id: 'lyra_ult', name: 'Absolute Zero', unlockLv: 10, cd: 55, isUlt: true, desc: 'Freezes every enemy on the map for 4.5s. Bosses slow down instead.' }
    ],
    signature: { name: 'Snowburst', unlockLv: 5, every: 4, desc: 'Every 4th shot also bursts into snow, hits everything 70 around it and freezes for 1s.' },
    levelMilestones: {
      1: 'Throws orbs of cold that slow by 44%.',
      3: 'New ability: Glacial Lance. Her orbs freeze for 0.9s.',
      5: 'Sees stealth. Every 4th shot bursts into snow.',
      6: 'Orbs freeze for 1.4s.',
      7: 'New ability: Shatter Nova.',
      10: 'New ability: Absolute Zero. Cold enemies take 60% more kinetic and explosive damage.',
      11: '2 orbs at a time.',
      15: '+36 damage. Her cold also works on enemies immune to it.',
      20: '3 orbs at a time, and cold enemies take 85% more kinetic and explosive damage.'
    },
    lines: { place: 'Quiet as snow.', ability: 'Stand still.', level: 'Colder now.', win: 'The road is white again.' },
    applyLevel(h, lv) {
      h.dmg = 18 + (lv - 1) * 5.5 + (lv >= 15 ? 36 : 0) + (lv >= 20 ? 60 : 0);
      h.rate = 1.05 + (lv - 1) * 0.045;
      h.range = 142 + (lv - 1) * 3.5;
      h.slowFactor = Math.min(0.75, 0.42 + lv * 0.016);
      h.freezeDur = lv >= 6 ? 1.4 : (lv >= 3 ? 0.9 : 0);
      h.brittleBonus = lv >= 20 ? 0.85 : (lv >= 10 ? 0.60 : 0.45);
      h.multiShot = lv >= 20 ? 3 : (lv >= 11 ? 2 : 1);
      h.seeStealth = lv >= 5;
      h.ignoreImmunity = lv >= 15;
    }
  },

  kaelith: {
    id: 'kaelith', name: 'Kaelith Sun-Pyre', title: 'Phoenix Warden', role: 'Burns groups and bosses',
    cost: 640, range: 148, rate: 1.15, dmg: 26, dmgType: 'thermal', pierce: 4, projSpeed: 480, splashRadius: 42,
    burnDps: 14, burnDur: 3.5,
    color: '#b83c21', accent: '#ffc44d',
    passive: 'Her fireballs burst and set groups alight, and the burn stacks.',
    abilities: [
      { id: 'kaelith_flare', name: 'Ember Flare', unlockLv: 3, cd: 20, desc: 'Burns everything in a wide ring around her and reveals stealth.' },
      { id: 'kaelith_meteor', name: 'Cinder Meteor', unlockLv: 7, cd: 32, desc: 'Drops 3 meteors on the strongest enemies. Each leaves a pool of lava.' },
      { id: 'kaelith_ult', name: 'Solar Supernova', unlockLv: 10, cd: 54, isUlt: true, desc: 'Burns every enemy on the map, even those immune to fire.' }
    ],
    signature: { name: 'Firebreak', unlockLv: 5, every: 5, desc: 'Every 5th shot is a line of fire for 1.5 times her damage that leaves flames on the ground.' },
    levelMilestones: {
      1: 'Throws fireballs that burst and burn.',
      3: 'New ability: Ember Flare.',
      5: 'Every 5th shot is a line of fire.',
      7: 'New ability: Cinder Meteor.',
      9: 'Fireballs leave pools of lava.',
      10: 'New ability: Solar Supernova. She sees stealth.',
      12: '2 fireballs at a time.',
      14: 'Burns even enemies immune to fire.',
      20: '3 fireballs at a time that burn for 124 a second.'
    },
    lines: { place: 'Somebody mentioned a fire?', ability: 'Burn bright.', level: 'Hotter still.', win: 'Only embers left.' },
    applyLevel(h, lv) {
      h.dmg = 26 + (lv - 1) * 7.5 + (lv >= 20 ? 85 : 0);
      h.rate = 1.15 + (lv - 1) * 0.05;
      h.range = 148 + (lv - 1) * 3.0;
      h.burnDps = 14 + lv * 3.5 + (lv >= 20 ? 40 : 0);
      h.splashRadius = 42 + lv * 1.5;
      h.poolType = lv >= 9 ? 'fire' : null;
      h.poolDur = lv >= 9 ? 3.5 : 0;
      h.poolDps = lv >= 9 ? 18 + lv * 2.4 : 0;
      h.multiShot = lv >= 20 ? 3 : (lv >= 12 ? 2 : 1);
      h.ignoreImmunity = lv >= 14;
      h.seeStealth = lv >= 10;
    }
  },

  orin: {
    id: 'orin', name: 'Orin Iron-Tide', title: 'Guild Treasurer', role: 'Earns gold, repairs the core',
    cost: 560, range: 138, rate: 1.25, dmg: 18, dmgType: 'kinetic', pierce: 3, projSpeed: 560,
    waveGold: 55,
    color: '#9e7419', accent: '#f7e07e',
    passive: 'Earns 55 gold a round and 16 more with every level. Kills near him pay 15% more.',
    abilities: [
      { id: 'orin_mint', name: 'War Bond Mint', unlockLv: 3, cd: 28, desc: 'Mints 224 gold on the spot, and 28 more with every level after the third.' },
      { id: 'orin_triage', name: 'Triage Pulse', unlockLv: 7, cd: 34, desc: 'Restores 12 ward and 3 lives, and clears jams. No lives in Survival.' },
      { id: 'orin_ult', name: 'Golden Citadel', unlockLv: 10, cd: 58, isUlt: true, desc: 'For 9s every kill pays double. All towers fire 50% faster for 6s.' }
    ],
    signature: { name: 'Toll Stomp', unlockLv: 5, every: 6, desc: 'Every 6th shot is a stomp that stuns everything 60 around its target for 0.8s and pays 8 gold.' },
    levelMilestones: {
      1: 'Earns 55 gold a round. Kills near him pay 15% more.',
      3: 'New ability: War Bond Mint.',
      5: 'Every 6th shot is a stomp that stuns and pays 8 gold.',
      7: 'New ability: Triage Pulse.',
      10: 'New ability: Golden Citadel.',
      12: 'Kills near him pay 30% more.',
      15: 'Upgrades of nearby towers cost 15% less.',
      20: 'Earns 429 gold a round, and his shots burst 40 wide.'
    },
    lines: { place: 'This spot will pay.', ability: 'Paid in full.', level: 'A good return.', win: 'The books are balanced.' },
    applyLevel(h, lv) {
      h.dmg = 18 + (lv - 1) * 5 + (lv >= 20 ? 45 : 0);
      h.rate = 1.25 + (lv - 1) * 0.05;
      h.range = 138 + (lv - 1) * 3.0;
      h.waveGold = 55 + (lv - 1) * 16 + (lv >= 20 ? 70 : 0);
      h.auraGold = 0.15 + (lv >= 12 ? 0.15 : 0);
      h.auraDiscount = lv >= 15 ? 0.15 : 0;
      h.splashRadius = lv >= 20 ? 40 : 0;
      h.killGoldBonus = 0.15 + lv * 0.02;
    }
  },

  tinker7: {
    id: 'tinker7', name: 'Tinker-7', title: 'Automaton Savant', role: 'Builds turrets',
    cost: 660, range: 152, rate: 1.5, dmg: 16, dmgType: 'voltaic', pierce: 3, projSpeed: 600,
    summonType: 'turret_bot', summonCd: 8.0, maxSummons: 2,
    color: '#7a5c29', accent: '#69f0e0',
    passive: 'Builds small arc bots beside the road. Their lightning does 2.2 times damage to shields.',
    abilities: [
      { id: 'tinker_bot', name: 'Deploy Arc-Bot', unlockLv: 3, cd: 20, desc: 'Sets down 2 strong arc bots beside the road.' },
      { id: 'tinker_over', name: 'Overclock Grid', unlockLv: 7, cd: 30, desc: 'Nearby towers fire 55% faster for 7s, and their jams are cleared.' },
      { id: 'tinker_ult', name: 'Titan Automaton', unlockLv: 10, cd: 56, isUlt: true, desc: 'Builds a giant automaton that marches up the road for 18s.' }
    ],
    signature: { name: 'Discharge', unlockLv: 5, every: 5, desc: 'Every 5th shot is a shock that runs through 5 enemies for twice its damage.' },
    levelMilestones: {
      1: 'Shoots sparks and builds up to 2 arc bots.',
      3: 'New ability: Deploy Arc-Bot.',
      5: 'Every 5th shot is a shock through 5 enemies.',
      6: 'Up to 3 arc bots.',
      7: 'New ability: Overclock Grid. It sees stealth.',
      8: 'Jams on nearby towers last half as long.',
      10: 'New ability: Titan Automaton.',
      12: 'Shoots lightning that jumps, and up to 4 arc bots.',
      15: 'Arc bots ignore 50% of armor.',
      20: 'Up to 6 arc bots.'
    },
    lines: { place: 'Unit seven, on duty.', ability: 'Current rising.', level: 'Parts upgraded.', win: 'All systems quiet.' },
    applyLevel(h, lv) {
      h.dmg = 16 + (lv - 1) * 5.2 + (lv >= 20 ? 48 : 0);
      h.rate = 1.5 + (lv - 1) * 0.055;
      h.range = 152 + (lv - 1) * 3.0;
      h.maxSummons = lv >= 20 ? 6 : (lv >= 12 ? 4 : (lv >= 6 ? 3 : 2));
      h.summonPower = 1.0 + lv * 0.14;
      h.chainCount = lv >= 12 ? 4 : 2;
      h.isChain = lv >= 12;
      h.summonArmorPierce = lv >= 15 ? 0.5 : 0;
      h.auraAntiJam = lv >= 8;
      h.seeStealth = lv >= 7;
    }
  },

  vespera: {
    id: 'vespera', name: 'Vespera Nightveil', title: 'Eclipse Blade', role: 'Hunts bosses and stealth',
    cost: 680, range: 210, rate: 1.4, dmg: 32, dmgType: 'arcane', pierce: 2, isHitscan: true,
    seeStealth: true, critChance: 0.25,
    color: '#203242', accent: '#56f0d8',
    passive: 'Sees stealth. One in four of her strikes crits for double damage, and she hits elites and bosses harder.',
    abilities: [
      { id: 'vespera_mark', name: 'Shadow Mark', unlockLv: 3, cd: 18, desc: 'Reveals all stealth. The strongest enemy takes 45% more damage for 6s.' },
      { id: 'vespera_blink', name: 'Phantom Blink', unlockLv: 7, cd: 28, desc: 'Strikes the 6 strongest enemies on the map at once.' },
      { id: 'vespera_ult', name: 'Eclipse Guillotine', unlockLv: 10, cd: 50, isUlt: true, desc: 'One enormous blow to the strongest enemy. It first strips 25% of its shield.' }
    ],
    signature: { name: 'Three Shadows', unlockLv: 5, every: 4, desc: 'Every 4th strike also hits the 3 strongest enemies on the map for 1.5 times her damage.' },
    levelMilestones: {
      1: 'Strikes at once, sees stealth and crits.',
      3: 'New ability: Shadow Mark.',
      5: 'Every 4th strike also hits the 3 strongest enemies on the map.',
      7: 'New ability: Phantom Blink.',
      10: 'New ability: Eclipse Guillotine.',
      15: 'Ignores 80% of armor and poisons for 36 a second.',
      20: 'Strikes anywhere on the map, and 55% of her strikes crit.'
    },
    lines: { place: 'You did not see me.', ability: 'Look behind you.', level: 'Sharper.', win: 'Lights out.' },
    applyLevel(h, lv) {
      h.dmg = 32 + (lv - 1) * 11 + (lv >= 20 ? 110 : 0);
      h.rate = 1.4 + (lv - 1) * 0.05;
      h.range = lv >= 20 ? 1250 : 210 + (lv - 1) * 12;
      h.critChance = Math.min(0.55, 0.25 + lv * 0.015);
      h.armorPierce = lv >= 15 ? 0.8 : 0.35;
      h.poisonDps = lv >= 15 ? 36 : 0;
      h.eliteBonus = 0.25 + lv * 0.04;
      h.ignoreImmunity = lv >= 20;
    }
  },

  zephyr: {
    id: 'zephyr', name: 'Zephyr Stormcaller', title: 'Skybreaker', role: 'Beats flyers and shields',
    cost: 700, range: 170, rate: 1.25, dmg: 24, dmgType: 'voltaic', isChain: true, chainCount: 5,
    antiAirBonus: 0.60,
    color: '#28527a', accent: '#f5cb3b',
    passive: 'His lightning jumps between 5 enemies. 64% more damage to flyers, and best against shields.',
    abilities: [
      { id: 'zephyr_arc', name: 'Tempest Arc', unlockLv: 3, cd: 20, desc: 'Lightning strikes the 10 strongest enemies.' },
      { id: 'zephyr_vortex', name: 'Static Vortex', unlockLv: 7, cd: 30, desc: 'Drags enemies back, slows them by 62% and takes 45% off their shields. Bosses and flyers are not moved.' },
      { id: 'zephyr_ult', name: 'Skybreaker Storm', unlockLv: 10, cd: 54, isUlt: true, desc: 'Lightning falls all over the map for 8s and breaks shields.' }
    ],
    signature: { name: 'Thunderclap', unlockLv: 5, every: 5, desc: 'Every 5th strike brings down thunder that hits everything 60 around its target for 2.5 times his damage.' },
    levelMilestones: {
      1: 'Lightning that jumps between 5 enemies.',
      3: 'New ability: Tempest Arc. Lightning jumps once more.',
      5: 'Every 5th strike brings down thunder.',
      7: 'New ability: Static Vortex.',
      8: 'Sees stealth.',
      10: 'New ability: Skybreaker Storm. His lightning stuns for 0.5s.',
      14: 'Reaches flyers anywhere on the map.',
      20: 'Lightning hits 14 enemies and does 150% more damage to flyers.'
    },
    lines: { place: 'Good wind up here.', ability: 'Mind your ears.', level: 'The wind picks up.', win: 'Clear skies.' },
    applyLevel(h, lv) {
      h.dmg = 24 + (lv - 1) * 7.2 + (lv >= 20 ? 75 : 0);
      h.rate = 1.25 + (lv - 1) * 0.045;
      h.range = 170 + (lv - 1) * 4.0;
      h.chainCount = lv >= 20 ? 14 : 5 + Math.floor(lv / 3);
      h.antiAirBonus = 0.60 + lv * 0.045;
      h.globalAir = lv >= 14;
      h.stunDur = lv >= 10 ? 0.5 : 0;
      h.shieldMult = 2.6;
      h.seeStealth = lv >= 8;
    }
  },

  malakor: {
    id: 'malakor', name: 'Malakor', title: 'The Chronosmith', role: 'Slows time, recharges abilities',
    cost: 760, range: 162, rate: 0.98, dmg: 26, dmgType: 'arcane', pierce: 6, isPulse: true,
    slowFactor: 0.40, slowDur: 2.6,
    color: '#1f6e78', accent: '#7cf5e6',
    passive: 'Every ability recharges in 15% less time, 30% at level 20. Nearby towers fire 12% faster.',
    abilities: [
      { id: 'malakor_haste', name: 'Haste Dial', unlockLv: 3, cd: 24, desc: 'Takes 5s off every tower and hero ability, and all towers fire 50% faster for 5s.' },
      { id: 'malakor_rewind', name: 'Rewind Rift', unlockLv: 7, cd: 34, desc: 'Sends every enemy back the way it came. Bosses and flyers are not moved.' },
      { id: 'malakor_ult', name: 'Grand Stasis', unlockLv: 10, cd: 62, isUlt: true, desc: 'Stops time for every enemy for 5.5s. Bosses slow down by 60%.' }
    ],
    signature: { name: 'Turn Back', unlockLv: 5, every: 4, desc: 'Every 4th pulse pushes everything it hits 60 back down the road. Bosses and flyers stand firm.' },
    levelMilestones: {
      1: 'Pulses that slow by 42%.',
      3: 'New ability: Haste Dial.',
      5: 'Every 4th pulse pushes enemies back.',
      6: 'Sees stealth.',
      7: 'New ability: Rewind Rift.',
      10: 'New ability: Grand Stasis.',
      12: 'Every pulse pushes enemies 32 back.',
      15: 'Pulses also take 3.5% of an enemy’s full health.',
      16: 'Hurts even enemies immune to arcane damage.',
      20: 'Nearby towers fire 25% faster, and abilities recharge in 30% less time.'
    },
    lines: { place: 'There is always time.', ability: 'Not yet.', level: 'Another hour gained.', win: 'Right on time.' },
    applyLevel(h, lv) {
      h.dmg = 26 + (lv - 1) * 8 + (lv >= 20 ? 85 : 0);
      h.rate = 0.98 + (lv - 1) * 0.04;
      h.range = 162 + (lv - 1) * 3.5;
      h.slowFactor = Math.min(0.75, 0.40 + lv * 0.017);
      h.globalCdBonus = 0.15 + (lv - 1) * 0.008;
      h.pctHpDmg = lv >= 15 ? 0.035 : 0;
      h.knockback = lv >= 12 ? 32 : 0;
      h.auraSpeed = lv >= 20 ? 0.25 : 0.12;
      h.seeStealth = lv >= 6;
      h.ignoreImmunity = lv >= 16;
    }
  }
};

export const HERO_ORDER = [
  'vance', 'lyra', 'kaelith', 'orin', 'tinker7', 'vespera', 'zephyr', 'malakor'
];

export const HERO_LIST = HERO_ORDER.map(id => HERO_DEFS[id]);

/** The next level that brings something new, for the hero panel: { level, text }, or null at the end. */
export function nextHeroReward(defId, level) {
  const list = HERO_DEFS[defId]?.levelMilestones || {};
  const next = Object.keys(list).map(Number).filter(l => l > level).sort((a, b) => a - b)[0];
  return next ? { level: next, text: list[next] } : null;
}
