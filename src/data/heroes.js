// The 8 heroes.

export const HERO_DEFS = {
  vance: {
    id: 'vance', name: 'Marshal Vance', title: 'Bastion Tactician', role: 'Helps other towers',
    cost: 580, range: 148, rate: 1.45, dmg: 20, dmgType: 'kinetic', pierce: 3, projSpeed: 620,
    color: '#225d8a', accent: '#f5cb3b',
    passive: 'Towers beside him fire 10% faster, rising to 28% at level 20.',
    abilities: [
      { id: 'vance_volley', name: 'Rally Volley', unlockLv: 3, cd: 22, desc: 'For 6s nearby towers fire 35% faster and Vance shoots two arrows at a time.' },
      { id: 'vance_barrage', name: 'Concussion Barrage', unlockLv: 7, cd: 30, desc: 'Shells the thickest group and stuns it for 1.8s.' },
      { id: 'vance_ult', name: 'Aegis Command', unlockLv: 10, cd: 52, isUlt: true, desc: 'Restores 16 ward, clears every jam and makes all towers fire 40% faster for 8s.' }
    ],
    levelMilestones: {
      1: 'Bolt rifle. Towers beside him fire 10% faster.',
      3: 'Unlocks Rally Volley (level 3 active).',
      5: 'Arrows gain stealth sight and +2 pierce.',
      7: 'Unlocks Concussion Barrage (level 7 active).',
      10: 'Unlocks Aegis Command Ultimate.',
      15: 'Explosive bolt tips and +20% aura damage.',
      20: '4-shot volleys, +28% aura speed, Ultimate empowers +60% speed.'
    },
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
    passive: 'Her shots chill whole groups. Frozen enemies take 45% more kinetic and explosive damage.',
    abilities: [
      { id: 'lyra_lance', name: 'Glacial Lance', unlockLv: 3, cd: 20, desc: 'Throws a spear of ice that freezes everything in a long line, except bosses.' },
      { id: 'lyra_nova', name: 'Shatter Nova', unlockLv: 7, cd: 30, desc: 'Every chilled enemy bursts for heavy cryo damage.' },
      { id: 'lyra_ult', name: 'Absolute Zero', unlockLv: 10, cd: 55, isUlt: true, desc: 'Freezes every enemy on the map and chills bosses for 4.5s.' }
    ],
    levelMilestones: {
      1: 'Chilling frost orbs and brittle amplification.',
      3: 'Unlocks Glacial Lance (level 3).',
      5: 'Reveals stealth enemies hit by frost.',
      7: 'Unlocks Shatter Nova (level 7).',
      10: 'Unlocks Absolute Zero Ultimate.',
      15: 'Attacks ignore cryo immunity and shatter armor.',
      20: '3 homing frost orbs, +85% brittle bonus, heavy Shatter damage.'
    },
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
    passive: 'Sets groups alight, and the burn stacks. From level 9 she leaves pools of magma.',
    abilities: [
      { id: 'kaelith_flare', name: 'Ember Flare', unlockLv: 3, cd: 20, desc: 'Burns a wide ring of enemies and strips their stealth.' },
      { id: 'kaelith_meteor', name: 'Cinder Meteor', unlockLv: 7, cd: 32, desc: 'Drops 3 meteors on the thickest groups. Each leaves a pool of lava.' },
      { id: 'kaelith_ult', name: 'Solar Supernova', unlockLv: 10, cd: 54, isUlt: true, desc: 'Burns everything on the map, bosses worst of all.' }
    ],
    levelMilestones: {
      1: 'Explosive fireballs and stacking thermal burn.',
      3: 'Unlocks Ember Flare (level 3).',
      7: 'Unlocks Cinder Meteor (level 7).',
      9: 'Shots leave lasting magma pools.',
      10: 'Unlocks Solar Supernova Ultimate.',
      14: 'Pierces Thermal immunity & burns bosses harder.',
      20: 'Twin meteors on every attack and 120 burn damage a second.'
    },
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
    passive: 'Pays bonus gold every wave. Kills near him are worth 15% more.',
    abilities: [
      { id: 'orin_mint', name: 'War Bond Mint', unlockLv: 3, cd: 28, desc: 'Mints gold on the spot. The higher his level, the more he makes.' },
      { id: 'orin_triage', name: 'Triage Pulse', unlockLv: 7, cd: 34, desc: 'Restores 12 ward and 3 lives, and clears jams. No lives in Survival.' },
      { id: 'orin_ult', name: 'Golden Citadel', unlockLv: 10, cd: 58, isUlt: true, desc: 'For 9s every kill pays double and all towers fire 25% faster.' }
    ],
    levelMilestones: {
      1: 'Generates 55 gold a wave and +15% nearby bounty.',
      3: 'Unlocks War Bond Mint (level 3).',
      7: 'Unlocks Triage Pulse (level 7).',
      10: 'Unlocks Golden Citadel Ultimate.',
      15: 'Adjacent towers receive -15% upgrade discount.',
      20: '+420 gold a wave and heavy gilded shrapnel blasts.'
    },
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
    passive: 'Builds small Arc-Bots that tear off shields and jam the jammers.',
    abilities: [
      { id: 'tinker_bot', name: 'Deploy Arc-Bot', unlockLv: 3, cd: 20, desc: 'Sets down 2 overcharged voltaic sentries beside the track.' },
      { id: 'tinker_over', name: 'Overclock Grid', unlockLv: 7, cd: 30, desc: 'Nearby towers fire 45% faster for 7s, and jams are cleared.' },
      { id: 'tinker_ult', name: 'Titan Automaton', unlockLv: 10, cd: 56, isUlt: true, desc: 'Builds a siege automaton that fires plasma for 18s.' }
    ],
    levelMilestones: {
      1: 'Voltaic rivet beam and autonomous Arc-Bots.',
      3: 'Unlocks Deploy Arc-Bot (level 3).',
      7: 'Unlocks Overclock Grid (level 7).',
      10: 'Unlocks Titan Automaton Ultimate.',
      15: 'Arc-Bots gain armor-piercing rockets.',
      20: 'Up to 6 simultaneous elite drones and chain lightning.'
    },
    applyLevel(h, lv) {
      h.dmg = 16 + (lv - 1) * 5.2 + (lv >= 20 ? 48 : 0);
      h.rate = 1.5 + (lv - 1) * 0.055;
      h.range = 152 + (lv - 1) * 3.0;
      h.maxSummons = lv >= 20 ? 6 : (lv >= 12 ? 4 : (lv >= 6 ? 3 : 2));
      h.summonPower = 1.0 + lv * 0.14;
      h.chainCount = lv >= 12 ? 4 : 2;
      h.isChain = lv >= 12;
      h.auraAntiJam = lv >= 8;
      h.seeStealth = lv >= 7;
    }
  },

  vespera: {
    id: 'vespera', name: 'Vespera Nightveil', title: 'Eclipse Blade', role: 'Hunts bosses and stealth',
    cost: 680, range: 210, rate: 1.4, dmg: 32, dmgType: 'arcane', pierce: 2, isHitscan: true,
    seeStealth: true, critChance: 0.25,
    color: '#203242', accent: '#56f0d8',
    passive: 'Sees stealth anywhere on the map. Her crits hit marked bosses harder.',
    abilities: [
      { id: 'vespera_mark', name: 'Shadow Mark', unlockLv: 3, cd: 18, desc: 'Marks the strongest enemy to take 45% more damage for 6s, and reveals all stealth.' },
      { id: 'vespera_blink', name: 'Phantom Blink', unlockLv: 7, cd: 28, desc: 'Strikes the 6 healthiest enemies on the map at once.' },
      { id: 'vespera_ult', name: 'Eclipse Guillotine', unlockLv: 10, cd: 50, isUlt: true, desc: 'One enormous arcane blow against a boss or elite. Also strips 25% of its shield.' }
    ],
    levelMilestones: {
      1: 'Sees stealth and crits high-value targets.',
      3: 'Unlocks Shadow Mark (level 3).',
      7: 'Unlocks Phantom Blink (level 7).',
      10: 'Unlocks Eclipse Guillotine Ultimate.',
      15: 'Attacks apply poison and pierce 80% armor.',
      20: 'Infinite range, 55% crit chance, ignores all immunity.'
    },
    applyLevel(h, lv) {
      h.dmg = 32 + (lv - 1) * 11 + (lv >= 20 ? 110 : 0);
      h.rate = 1.4 + (lv - 1) * 0.05;
      h.range = lv >= 20 ? 980 : 210 + (lv - 1) * 12;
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
    passive: 'His lightning jumps between enemies. Best against flyers and shields.',
    abilities: [
      { id: 'zephyr_arc', name: 'Tempest Arc', unlockLv: 3, cd: 20, desc: 'Lightning strikes the 10 strongest enemies.' },
      { id: 'zephyr_vortex', name: 'Static Vortex', unlockLv: 7, cd: 30, desc: 'Drags enemies back, slows them and strips their shields. Bosses hold firm.' },
      { id: 'zephyr_ult', name: 'Skybreaker Storm', unlockLv: 10, cd: 54, isUlt: true, desc: 'Lightning falls all over the map for 8s. Hardest on airships and bosses.' }
    ],
    levelMilestones: {
      1: '5-chain lightning bolts and +60% anti-air damage.',
      3: 'Unlocks Tempest Arc (level 3).',
      7: 'Unlocks Static Vortex (level 7).',
      10: 'Unlocks Skybreaker Storm Ultimate.',
      14: 'Strikes Flying foes anywhere on the map!',
      20: '14-target lightning arcs, +150% against shields and air.'
    },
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
    passive: 'Every ability recharges 15–30% faster while he is on the field.',
    abilities: [
      { id: 'malakor_haste', name: 'Haste Dial', unlockLv: 3, cd: 24, desc: 'Takes 5 seconds off every tower and hero cooldown and speeds up your towers.' },
      { id: 'malakor_rewind', name: 'Rewind Rift', unlockLv: 7, cd: 34, desc: 'Sends every enemy back the way it came. Bosses are not moved.' },
      { id: 'malakor_ult', name: 'Grand Stasis', unlockLv: 10, cd: 62, isUlt: true, desc: 'Stops time for every enemy for 5.5s. Bosses are slowed 60%.' }
    ],
    levelMilestones: {
      1: 'Temporal pulses and -15% allied ability cooldowns.',
      3: 'Unlocks Haste Dial (level 3).',
      7: 'Unlocks Rewind Rift (level 7).',
      10: 'Unlocks Grand Stasis Ultimate.',
      15: 'Attacks deal bonus % max-health entropy damage.',
      20: '-30% cooldowns, heavy rewind and +25% aura speed.'
    },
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
