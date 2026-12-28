// SUNFORGE: BASTION PROTOCOL — 8 Original Heroes (20 Levels Each, Passive + 2 Active + 1 Ultimate)

export const HERO_DEFS = {
  vance: {
    id: 'vance', name: 'Marshal Vance', title: 'Bastion Tactician', role: 'Buffer & Volley Leader',
    cost: 580, range: 148, rate: 1.45, dmg: 20, dmgType: 'kinetic', pierce: 3, projSpeed: 620,
    color: '#225d8a', accent: '#f5cb3b',
    passive: 'Inspires adjacent towers (+10% speed, scaling to +28% at Lv20).',
    abilities: [
      { id: 'vance_volley', name: 'Rally Volley', unlockLv: 3, cd: 22, icon: '🎯', desc: 'Nearby towers fire +35% faster & Vance unleashes twin burst arrows for 6s.' },
      { id: 'vance_barrage', name: 'Concussion Barrage', unlockLv: 7, cd: 30, icon: '💥', desc: 'Bombards strongest cluster dealing explosive AoE & 1.8s stun.' },
      { id: 'vance_ult', name: 'Aegis Command', unlockLv: 10, cd: 52, isUlt: true, icon: '🛡️', desc: 'Restores +16 Ward Shield, cleanses jams, & boosts ALL towers +40% speed for 8s.' }
    ],
    levelMilestones: {
      1: 'Precision bolt rifle & +10% adjacent tower speed aura.',
      3: 'Unlocks Rally Volley (Lv3 active).',
      5: 'Arrows gain Stealth sight & +2 pierce.',
      7: 'Unlocks Concussion Barrage (Lv7 active).',
      10: 'Unlocks Aegis Command Ultimate.',
      15: 'Explosive bolt tips & +20% aura damage.',
      20: 'Apex Marshal: 4-shot volleys, +28% aura speed, Ultimate empowers +60% speed!'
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
    id: 'lyra', name: 'Lyra Frostspire', title: 'Glacial Archon', role: 'Freeze & Brittle Control',
    cost: 620, range: 142, rate: 1.05, dmg: 18, dmgType: 'cryo', pierce: 6, projSpeed: 540,
    slowFactor: 0.42, slowDur: 2.5,
    color: '#2b7a9e', accent: '#aef0ff',
    passive: 'Chills entire clusters; frozen targets take +45% Kinetic & Explosive dmg.',
    abilities: [
      { id: 'lyra_lance', name: 'Glacial Lance', unlockLv: 3, cd: 20, icon: '🧊', desc: 'Fires a piercing arctic spear freezing non-bosses in a long line.' },
      { id: 'lyra_nova', name: 'Shatter Nova', unlockLv: 7, cd: 30, icon: '❄️', desc: 'Detonates every chilled enemy for heavy burst Cryo damage.' },
      { id: 'lyra_ult', name: 'Absolute Zero', unlockLv: 10, cd: 55, isUlt: true, icon: '🌨️', desc: 'Freezes every enemy across the battlefield & chills bosses for 4.5s!' }
    ],
    levelMilestones: {
      1: 'Chilling frost orbs & brittle amplification.',
      3: 'Unlocks Glacial Lance (Lv3).',
      5: 'Reveals Stealth enemies hit by frost.',
      7: 'Unlocks Shatter Nova (Lv7).',
      10: 'Unlocks Absolute Zero Ultimate.',
      15: 'Attacks ignore Cryo immunity & shatter armor.',
      20: 'Apex Archon: 3 homing frost orbs, +85% brittle bonus, massive Shatter damage.'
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
    id: 'kaelith', name: 'Kaelith Sun-Pyre', title: 'Phoenix Warden', role: 'Thermal AoE & Boss Burn',
    cost: 640, range: 148, rate: 1.15, dmg: 26, dmgType: 'thermal', pierce: 4, projSpeed: 480, splashRadius: 42,
    burnDps: 14, burnDur: 3.5,
    color: '#b83c21', accent: '#ffc44d',
    passive: 'Ignites clusters in stacking liquid flame; leaves magma pools from Lv9.',
    abilities: [
      { id: 'kaelith_flare', name: 'Ember Flare', unlockLv: 3, cd: 20, icon: '🔥', desc: 'Scorches enemies in a wide ring, stripping Stealth & applying burn.' },
      { id: 'kaelith_meteor', name: 'Cinder Meteor', unlockLv: 7, cd: 32, icon: '☄️', desc: 'Calls down 3 meteors on dense targets creating blazing lava pools.' },
      { id: 'kaelith_ult', name: 'Solar Supernova', unlockLv: 10, cd: 54, isUlt: true, icon: '☀️', desc: 'Engulfs the entire screen in purging solar fire & heavy boss burn!' }
    ],
    levelMilestones: {
      1: 'Explosive fireballs & stacking Thermal burn.',
      3: 'Unlocks Ember Flare (Lv3).',
      7: 'Unlocks Cinder Meteor (Lv7).',
      9: 'Shots leave lasting magma pools.',
      10: 'Unlocks Solar Supernova Ultimate.',
      14: 'Pierces Thermal immunity & burns bosses harder.',
      20: 'Apex Phoenix: Twin meteors on every attack & 120 burn DPS!'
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
    id: 'orin', name: 'Orin Iron-Tide', title: 'Guild Treasurer', role: 'Economy & Core Repair',
    cost: 560, range: 138, rate: 1.25, dmg: 18, dmgType: 'kinetic', pierce: 3, projSpeed: 560,
    waveGold: 55,
    color: '#9e7419', accent: '#f7e07e',
    passive: 'Generates bonus Gold every wave and grants +15% kill bounty nearby.',
    abilities: [
      { id: 'orin_mint', name: 'War Bond Mint', unlockLv: 3, cd: 28, icon: '💰', desc: 'Instantly mints Gold scaling with Hero level!' },
      { id: 'orin_triage', name: 'Triage Pulse', unlockLv: 7, cd: 34, icon: '💚', desc: 'Restores +12 Ward Shield, +3 Lives (not Survival) & cleanses jams.' },
      { id: 'orin_ult', name: 'Golden Citadel', unlockLv: 10, cd: 58, isUlt: true, icon: '👑', desc: 'Doubles ALL kill gold & grants +25% fire rate globally for 9s!' }
    ],
    levelMilestones: {
      1: 'Generates 55 Gold/wave & +15% nearby bounty.',
      3: 'Unlocks War Bond Mint (Lv3).',
      7: 'Unlocks Triage Pulse (Lv7).',
      10: 'Unlocks Golden Citadel Ultimate.',
      15: 'Adjacent towers receive -15% upgrade discount.',
      20: 'Apex Treasurer: +420 Gold/wave & heavy gilded shrapnel blasts!'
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
    id: 'tinker7', name: 'Tinker-7', title: 'Automaton Savant', role: 'Drone & Turret Artificer',
    cost: 660, range: 152, rate: 1.5, dmg: 16, dmgType: 'voltaic', pierce: 3, projSpeed: 600,
    summonType: 'turret_bot', summonCd: 8.0, maxSummons: 2,
    color: '#7a5c29', accent: '#69f0e0',
    passive: 'Deploys autonomous Arc-Bots that shred enemy shields & jam disruptors.',
    abilities: [
      { id: 'tinker_bot', name: 'Deploy Arc-Bot', unlockLv: 3, cd: 20, icon: '🤖', desc: 'Instantly spawns 2 overcharged voltaic sentries near the track.' },
      { id: 'tinker_over', name: 'Overclock Grid', unlockLv: 7, cd: 30, icon: '⚡', desc: 'Boosts nearby towers +45% attack speed & cleanses jams for 7s.' },
      { id: 'tinker_ult', name: 'Titan Automaton', unlockLv: 10, cd: 56, isUlt: true, icon: '🦾', desc: 'Deploys a towering Siege Automaton unleashing plasma barrages for 18s!' }
    ],
    levelMilestones: {
      1: 'Voltaic rivet beam & autonomous Arc-Bots.',
      3: 'Unlocks Deploy Arc-Bot (Lv3).',
      7: 'Unlocks Overclock Grid (Lv7).',
      10: 'Unlocks Titan Automaton Ultimate.',
      15: 'Arc-Bots gain armor-piercing rockets.',
      20: 'Apex Savant: Up to 6 simultaneous elite drones & chain lightning.'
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
    id: 'vespera', name: 'Vespera Nightveil', title: 'Eclipse Blade', role: 'Boss Execution & Stealth',
    cost: 680, range: 210, rate: 1.4, dmg: 32, dmgType: 'arcane', pierce: 2, isHitscan: true,
    seeStealth: true, critChance: 0.25,
    color: '#203242', accent: '#56f0d8',
    passive: 'Global stealth detector; deals bonus crit execution dmg vs marked Bosses.',
    abilities: [
      { id: 'vespera_mark', name: 'Shadow Mark', unlockLv: 3, cd: 18, icon: '👁️', desc: 'Marks strongest target (+45% dmg taken for 6s) & reveals all Stealth.' },
      { id: 'vespera_blink', name: 'Phantom Blink', unlockLv: 7, cd: 28, icon: '🗡️', desc: 'Slashes the 6 highest-HP enemies across the map instantaneously.' },
      { id: 'vespera_ult', name: 'Eclipse Guillotine', unlockLv: 10, cd: 50, isUlt: true, icon: '🌑', desc: 'Executes a catastrophic Arcane strike vs Boss/Elite + shreds 25% of target shield!' }
    ],
    levelMilestones: {
      1: 'Sees Stealth & crits high-value targets.',
      3: 'Unlocks Shadow Mark (Lv3).',
      7: 'Unlocks Phantom Blink (Lv7).',
      10: 'Unlocks Eclipse Guillotine Ultimate.',
      15: 'Attacks apply Poison & pierce 80% armor.',
      20: 'Apex Blade: Infinite range, 55% crit chance, ignores all immunity!'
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
    id: 'zephyr', name: 'Zephyr Stormcaller', title: 'Skybreaker', role: 'Anti-Air Voltaic Storm',
    cost: 700, range: 170, rate: 1.25, dmg: 24, dmgType: 'voltaic', isChain: true, chainCount: 5,
    antiAirBonus: 0.60,
    color: '#28527a', accent: '#f5cb3b',
    passive: 'Calls down chain lightning annihilating Flying packs & energy shields.',
    abilities: [
      { id: 'zephyr_arc', name: 'Tempest Arc', unlockLv: 3, cd: 20, icon: '🌩️', desc: 'Smites the 10 strongest enemies with chained Voltaic bolts.' },
      { id: 'zephyr_vortex', name: 'Static Vortex', unlockLv: 7, cd: 30, icon: '🌀', desc: 'Pulls back & slows non-boss enemies while stripping shields.' },
      { id: 'zephyr_ult', name: 'Skybreaker Storm', unlockLv: 10, cd: 54, isUlt: true, icon: '⛈️', desc: 'Summons relentless global lightning strikes for 8s shredding airships & bosses!' }
    ],
    levelMilestones: {
      1: '5-chain lightning bolts & +60% anti-air damage.',
      3: 'Unlocks Tempest Arc (Lv3).',
      7: 'Unlocks Static Vortex (Lv7).',
      10: 'Unlocks Skybreaker Storm Ultimate.',
      14: 'Strikes Flying foes anywhere on the map!',
      20: 'Apex Stormcaller: 14-target lightning arcs, +150% vs shields & air!'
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
    id: 'malakor', name: 'Malakor', title: 'The Chronosmith', role: 'Time Control & Cooldowns',
    cost: 760, range: 162, rate: 0.98, dmg: 26, dmgType: 'arcane', pierce: 6, isPulse: true,
    slowFactor: 0.40, slowDur: 2.6,
    color: '#1f6e78', accent: '#7cf5e6',
    passive: 'Bends time around the Bastion, reducing allied ability cooldowns by 15–30%.',
    abilities: [
      { id: 'malakor_haste', name: 'Haste Dial', unlockLv: 3, cd: 24, icon: '⏩', desc: 'Shaves 5 seconds off ALL tower & hero ability cooldowns & boosts speed!' },
      { id: 'malakor_rewind', name: 'Rewind Rift', unlockLv: 7, cd: 34, icon: '⏪', desc: 'Rewinds every non-boss enemy backwards down their lane!' },
      { id: 'malakor_ult', name: 'Grand Stasis', unlockLv: 10, cd: 62, isUlt: true, icon: '⏳', desc: 'Freezes time for ALL enemies (including bosses chilled 60%) for 5.5s!' }
    ],
    levelMilestones: {
      1: 'Temporal pulses & -15% allied ability cooldowns.',
      3: 'Unlocks Haste Dial (Lv3).',
      7: 'Unlocks Rewind Rift (Lv7).',
      10: 'Unlocks Grand Stasis Ultimate.',
      15: 'Attacks deal bonus % max-HP entropy damage.',
      20: 'Apex Chronosmith: -30% global CD, massive rewind & +25% aura speed!'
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
