// The 21 towers, their upgrades, and the pairs that help each other.
// Upgrade texts use fixed wording for numbers ("+12 damage", "Fires 25% faster"); the system test reads them and compares them with the code.

export const SYNERGY_DEFS = [
  {
    id: 'thermal_fracture', name: 'Hot and Cold', pair: ['cryomancer', 'pyromancer'], color: '#f28b3b',
    desc: 'The Fire Cat does 25% more damage to chilled and frozen enemies.'
  },
  {
    id: 'kill_zone', name: 'Clear Orders', pair: ['commander', 'sniper'], color: '#3fd4c2',
    desc: 'The Sniper Cat does 25% more damage, and its hits reveal stealth.'
  },
  {
    id: 'conductive_corrosion', name: 'Wet Lightning', pair: ['alchemist', 'tesla'], color: '#f5cb3b',
    desc: 'The Storm Cat does 30% more damage to poisoned enemies and keeps the poison going.'
  },
  {
    id: 'automated_logistics', name: 'Spare Parts', pair: ['engineer', 'refinery'], color: '#f2b830',
    desc: 'The Banker Cat earns 20% more gold, and the Builder Cat builds turrets in 20% less time.'
  },
  {
    id: 'temporal_ward', name: 'Steady Pulse', pair: ['chronomancer', 'medic'], color: '#5ad1f5',
    desc: 'The Medic Cat clears jams 40% sooner, and the Clock Cat’s Time Stop also does 200 damage to every enemy.'
  },
  {
    id: 'guild_monopoly', name: 'Side Business', pair: ['refinery', 'trapper'], color: '#e6b84c',
    desc: 'The Trapper Cat’s mines pay 25% more gold.'
  },
  {
    id: 'aerial_supremacy', name: 'Clear Skies', pair: ['ranger', 'commander'], color: '#7ac460',
    desc: 'The Archer Cat does 35% more damage to flyers and shoots 18% faster.'
  },
  {
    id: 'execution_protocol', name: 'Poisoned Claws', pair: ['assassin', 'alchemist'], color: '#e85d75',
    desc: 'The Cat does 30% more damage to poisoned or weakened enemies and ignores 12% more armor.'
  },
  {
    id: 'prismatic_focus', name: 'Morning Frost', pair: ['sunweaver', 'cryomancer'], color: '#7ce8ff',
    desc: 'The Sunbeam Cat does 30% more damage to chilled and frozen enemies.'
  },
  {
    id: 'seismic_artillery', name: 'Hold Them Still', pair: ['warden', 'artillery'], color: '#f28b3b',
    desc: 'The Rocket Cat’s blasts are 18% wider and do 28% more damage to stunned or slowed enemies.'
  }
];

const up = (name, cost, desc, apply) => ({ name, cost, desc, apply });
const most = (t, key, value) => { t[key] = Math.max(t[key] || 0, value); };

export const TOWER_DEFS = {
  marksman: {
    id: 'marksman', name: 'Crossbow Cat', short: 'Crossbow', role: 'Basic shooter', cat: 'ballistics',
    cost: 180, range: 132, rate: 1.55, dmg: 14, dmgType: 'kinetic', pierce: 2, projSpeed: 610,
    radius: 17, color: '#2b6cb0', accent: '#f5cb3b', desc: 'Shoots bolts at one enemy after another. Cheap, and never a bad choice.',
    paths: [
      {
        name: 'Rapid Volley',
        tiers: [
          up('Twin Springs', 110, 'Fires 28% faster.', t => { t.rate *= 1.28; }),
          up('Split Chamber', 210, 'Shoots 2 bolts at a time.', t => { t.multiShot = 2; }),
          up('Gatling Receiver', 480, 'Shoots 3 bolts at a time and winds up: the longer it fires, the faster it gets, up to 60% extra.', t => { t.multiShot = 3; t.spoolMax = 0.6; t.spread = 0.17; }),
          up('Hyper-Spool', 1150, 'Shoots 4 bolts at a time. Fires 40% faster. New ability: Overdrive Volley.', t => { t.multiShot = 4; t.rate *= 1.4; t.abilityId = 'volley_surge'; }),
          up('Apex Tempest Repeater', 3400, '6 bolts at a time, +14 damage, pierces 2 more, ignores 35% of armor. Fires 55% faster. Every 8th volley also sends 18 bolts in all directions.', t => { t.multiShot = 6; t.rate *= 1.55; t.dmg += 14; t.pierce += 2; most(t, 'armorPierce', 0.35); t.spread = 0.22; t.special = { every: 8, kind: 'fan', count: 18, mult: 1.2, look: 'bolt' }; })
        ]
      },
      {
        name: 'Heavy Bolts',
        tiers: [
          up('Barbed Bolts', 120, '+6 damage. Pierces 2 more.', t => { t.pierce += 2; t.dmg += 6; }),
          up('Scope Mount', 230, '+34 range. Sees stealth.', t => { t.range += 34; t.seeStealth = true; }),
          up('Javelin Bolts', 520, '+22 damage. Pierces 3 more and ignores 45% of armor.', t => { t.dmg += 22; t.pierce += 3; most(t, 'armorPierce', 0.45); }),
          up('Siege Lance', 1280, '+26 damage, and 35% more damage to elites and bosses. Every 4th shot is a lance that goes through everything in line for 2.5 times the damage.', t => { t.eliteBonus += 0.35; t.dmg += 26; t.special = { every: 4, kind: 'lance', mult: 2.5, len: 420, color: '#ffe9a0' }; }),
          up('Solar Rail-Arbalest', 3800, '+85 damage. Pierces 8 more and ignores 85% of armor. Every hit bursts 42 wide.', t => { t.dmg += 85; t.pierce += 8; t.armorPierce = 0.85; t.splashRadius = 42; t.dmgType = 'explosive'; t.projSpeed = 900; })
        ]
      },
      {
        name: 'Trick Shots',
        tiers: [
          up('Ricochet Tips', 115, 'Bolts bounce to 2 more enemies and fly 15% faster.', t => { t.ricochet = 2; t.projSpeed *= 1.15; }),
          up('Tactical Sight', 240, 'Sees stealth and shares that with towers in its range. Its kills pay 12% more.', t => { t.seeStealth = true; t.revealAura = true; t.killGoldBonus += 0.12; }),
          up('Shrapnel Fan', 510, '+8 damage. Bolts bounce 4 times and split into 2 splinters.', t => { t.ricochet = 4; t.splitDarts = 2; t.dmg += 8; }),
          up('Bounty Hunter', 1220, '+28 range, and 40% more damage to fast or weakened enemies. Its kills pay 30% more.', t => { t.killGoldBonus += 0.30; t.huntBonus = 0.40; t.range += 28; }),
          up('Eclipse Fan-Master', 3500, '+30 damage, 3 bolts at a time that bounce 7 times. Fires 45% faster. Two small crossbows beside it shoot on their own.', t => { t.ricochet = 7; t.splitDarts = 4; most(t, 'multiShot', 3); t.rate *= 1.45; t.dmg += 30; t.sideGuns = { n: 2, rate: 2.6, mult: 0.7 }; })
        ]
      }
    ]
  },

  hedgehog: {
    id: 'hedgehog', name: 'Needle Cat', short: 'Needles', role: 'Needles in every direction', cat: 'ballistics',
    cost: 210, range: 82, rate: 1.0, dmg: 13, dmgType: 'kinetic', pierce: 2, projSpeed: 430, isRadial: true, quills: 8,
    radius: 16, color: '#8a6a4a', accent: '#f3dcb4', desc: 'Shoots 8 needles in every direction at once. Short reach, so put it where the road bends.',
    paths: [
      {
        name: 'Hot Coat',
        tiers: [
          up('Sharp Needles', 110, '+6 damage.', t => { t.dmg += 6; }),
          up('Thick Coat', 230, 'Shoots 12 needles at a time.', t => { t.quills = 12; }),
          up('Ember Needles', 540, '+6 damage. Needles are red hot and burn for 14 a second.', t => { t.dmg += 6; most(t, 'burnDps', 14); }),
          up('Walking Bonfire', 1450, '+20 range. Fire burns around it all the time and does 50 damage a second to everything in range.', t => { t.range += 20; t.field = { kind: 'fire', dps: 50, type: 'thermal' }; }),
          up('Furnace Heart', 4300, '+30 damage, +36 range. Fires 30% faster. The fire around it does 210 damage a second, even to enemies immune to fire.', t => { t.dmg += 30; t.range += 36; t.rate *= 1.3; t.ignoreImmunity = true; t.field = { kind: 'fire', dps: 210, type: 'thermal' }; })
        ]
      },
      {
        name: 'Quick Shiver',
        tiers: [
          up('Itchy Back', 120, 'Fires 25% faster.', t => { t.rate *= 1.25; }),
          up('Nervous Twitch', 240, 'Fires 30% faster.', t => { t.rate *= 1.3; }),
          up('Never Still', 580, '+7 damage. Shoots 14 needles at a time. Fires 25% faster.', t => { t.dmg += 7; t.quills = 14; t.rate *= 1.25; }),
          up('Bristle Burst', 1400, '+10 damage. New ability: Needle Storm.', t => { t.dmg += 10; t.abilityId = 'quill_storm'; }),
          up('Endless Bristle', 4100, '20 needles at a time, +38 damage, ignores 40% of armor. Fires 70% faster.', t => { t.quills = 20; t.dmg += 38; t.rate *= 1.7; t.armorPierce = 0.4; })
        ]
      },
      {
        name: 'Long Barbs',
        tiers: [
          up('Long Needles', 100, '+24 range.', t => { t.range += 24; }),
          up('Barbed Tips', 240, 'Pierces 2 more.', t => { t.pierce += 2; }),
          up('Sticky Barbs', 560, 'Slows by 30% and poisons for 10 a second.', t => { most(t, 'slowFactor', 0.30); t.slowDur = 1.6; t.poisonDps = 10; }),
          up('Springy Needles', 1350, '+14 damage. Needles bounce to 2 more enemies. Sees stealth.', t => { t.dmg += 14; t.ricochet = 2; t.seeStealth = true; }),
          up('Great Bristleback', 4000, '+34 damage, +50 range. Every 4th burst sends 8 spines across the whole map for double damage. They go through everything.', t => { t.dmg += 34; t.range += 50; t.special = { every: 4, kind: 'spines', count: 8, mult: 2, color: '#ffe2b0' }; })
        ]
      }
    ]
  },

  artillery: {
    id: 'artillery', name: 'Rocket Cat', short: 'Rocket', role: 'Rockets that hit groups', cat: 'ballistics',
    cost: 420, range: 162, rate: 0.62, dmg: 38, dmgType: 'explosive', pierce: 1, projSpeed: 380, splashRadius: 56,
    radius: 20, color: '#8f4f28', accent: '#f28b3b', desc: 'Fires rockets that burst and hit everything close by.',
    paths: [
      {
        name: 'Cluster Rockets',
        tiers: [
          up('Packed Powder', 200, '+12 damage. Blasts are 18 wider.', t => { t.splashRadius += 18; t.dmg += 12; }),
          up('Bomblets', 380, 'Rockets burst into 3 bomblets.', t => { t.clusterCount = 3; }),
          up('Shockwave Warhead', 780, '+38 damage. Blasts are 16 wider and stun for 0.9s.', t => { t.dmg += 38; most(t, 'stunDur', 0.9); t.splashRadius += 16; }),
          up('Carpet Battery', 1680, '6 bomblets from every rocket. Fires 25% faster. New ability: Rolling Barrage.', t => { t.clusterCount = 6; t.rate *= 1.25; t.abilityId = 'carpet_barrage'; }),
          up('Sky-High Salvo', 4800, '+140 damage, 10 bomblets, burns for 24 a second. Blasts are 38 wider and stun for 1.4s.', t => { t.clusterCount = 10; t.dmg += 140; t.splashRadius += 38; most(t, 'burnDps', 24); most(t, 'stunDur', 1.4); })
        ]
      },
      {
        name: 'Bunker Buster',
        tiers: [
          up('Shaped Charge', 220, '45% more damage to armored or shielded enemies, and ignores 55% of armor.', t => { most(t, 'armorPierce', 0.55); t.armoredBonus = 0.45; }),
          up('Long Tube', 360, '+50 range. Rockets fly 35% faster.', t => { t.range += 50; t.projSpeed *= 1.35; }),
          up('Titan Rockets', 860, '+55 damage, 60% more damage to elites and bosses, and 1.8 times damage to shields.', t => { t.dmg += 55; t.eliteBonus += 0.60; most(t, 'shieldMult', 1.8); }),
          up('Seismic Rocket', 1850, '+70 damage. Ignores all armor. Enemies it hits take 25% more damage for 4s.', t => { t.armorPierce = 1.0; most(t, 'weakenDur', 4.0); t.dmg += 70; }),
          up('Colossus Launcher', 5200, '+260 damage, +90 range, 100% more damage to elites and bosses. Rockets go through 4 enemies and burst at each one.', t => { t.dmg += 260; t.range += 90; t.eliteBonus += 1.0; t.shieldMult = 2.6; t.weakenStrong = true; t.ignoreImmunity = true; t.pierce = 4; t.projSpeed *= 1.6; })
        ]
      },
      {
        name: 'Napalm Battery',
        tiers: [
          up('Hot Fuse', 190, 'Blasts burn for 10 a second.', t => { most(t, 'burnDps', 10); }),
          up('Second Loader', 340, 'Fires 30% faster. Rockets fly 10% faster.', t => { t.rate *= 1.3; t.projSpeed *= 1.1; }),
          up('Scorch Craters', 720, 'Leaves fire on the ground for 3.5s that does 26 damage a second.', t => { t.poolType = 'fire'; t.poolDur = 3.5; t.poolDps = 26; }),
          up('Airburst Flak', 1550, 'Fires 25% faster, and 65% more damage to flyers. Sees stealth.', t => { t.antiAirBonus += 0.65; t.seeStealth = true; t.rate *= 1.25; }),
          up('Inferno Star-Launcher', 4500, '+95 damage, burns for 55 a second. Fires 65% faster. Fire on the ground lasts 6s and does 68 damage a second.', t => { t.rate *= 1.65; t.dmg += 95; t.poolDur = 6.0; t.poolDps = 68; t.burnDps = 55; t.dmgType = 'thermal'; })
        ]
      }
    ]
  },

  cryomancer: {
    id: 'cryomancer', name: 'Ice Cat', short: 'Ice', role: 'Slows and freezes', cat: 'elemental',
    cost: 290, range: 112, rate: 0.92, dmg: 12, dmgType: 'cryo', pierce: 6, canPlaceWater: true,
    isPulse: true, slowFactor: 0.35, slowDur: 2.2,
    radius: 17, color: '#2b7a9e', accent: '#9ae8ff', desc: 'Blows cold in a circle and slows everything it touches. Can stand on water.',
    paths: [
      {
        name: 'Deep Freeze',
        tiers: [
          up('Deep Chill', 160, 'Slows by 50%, for 1.2s longer.', t => { most(t, 'slowFactor', 0.50); t.slowDur += 1.2; }),
          up('Ice Shards', 310, '+10 damage. Freezes for 1.1s. Bosses only slow down.', t => { most(t, 'freezeDur', 1.1); t.dmg += 10; }),
          up('Brittle Ice', 680, 'Freezes for 1.5s. Cold enemies take 50% more kinetic and explosive damage.', t => { most(t, 'brittleBonus', 0.50); most(t, 'freezeDur', 1.5); }),
          up('Glacier Spike', 1450, '+35 damage. Every 3rd pulse drives ice spikes into up to 8 cold enemies anywhere on the map. New ability: Frost Nova.', t => { t.special = { every: 3, kind: 'spikes', count: 8, mult: 1.6 }; t.dmg += 35; t.abilityId = 'frost_nova'; }),
          up('Winter Monarch', 4200, '+85 damage, +52 range. Fires 30% faster. Freezes for 2.4s, and cold enemies take 80% more kinetic and explosive damage.', t => { t.range += 52; t.brittleBonus = 0.80; t.freezeDur = 2.4; t.dmg += 85; t.ignoreImmunity = true; t.rate *= 1.3; })
        ]
      },
      {
        name: 'Arctic Wind',
        tiers: [
          up('Wide Gale', 155, '+28 range.', t => { t.range += 28; }),
          up('Frostbite Wind', 300, 'Sees stealth, and 1.5 times damage to shields.', t => { t.seeStealth = true; most(t, 'shieldMult', 1.5); }),
          up('Blizzard', 640, '+14 damage. Snow blows around it all the time: slows by 62% and does 14 damage a second.', t => { most(t, 'slowFactor', 0.62); t.dmg += 14; t.field = { kind: 'blizzard', dps: 14, type: 'cryo', slow: 0.62 }; }),
          up('Bitter Cold', 1500, '+26 range. Enemies in the snow take 25% more damage, and their shields do not grow back.', t => { t.range += 26; t.field = { kind: 'blizzard', dps: 24, type: 'cryo', slow: 0.62, weaken: true, shieldLock: true }; }),
          up('Absolute Borealis', 4400, '+55 damage, +60 range. Slows by 78%, freezes for 0.8s and ignores 70% of armor. Enemies in the snow lose their stealth and take 45% more damage.', t => { t.range += 60; t.slowFactor = 0.78; t.freezeDur = Math.max(t.freezeDur, 0.8); t.dmg += 55; t.armorPierce = 0.7; t.ignoreImmunity = true; t.weakenStrong = true; t.field = { kind: 'blizzard', dps: 80, type: 'cryo', slow: 0.78, weakenStrong: true, shieldLock: true, reveal: true }; })
        ]
      },
      {
        name: 'Icicle Thrower',
        tiers: [
          up('Spear Cast', 170, '+10 damage, +38 range. Throws icicles that go through 4 enemies instead of blowing cold.', t => { t.isPulse = false; t.range += 38; t.projSpeed = 580; t.pierce = 4; t.dmg += 10; }),
          up('Rapid Freeze', 315, 'Fires 35% faster.', t => { t.rate *= 1.35; }),
          up('Triple Icicle', 690, 'Throws 3 icicles at a time, and 45% more damage to flyers.', t => { t.multiShot = 3; t.spread = 0.16; t.antiAirBonus += 0.45; }),
          up('Splinter Ice', 1520, '+28 damage, +30 range. Icicles break into 3 splinters.', t => { t.splitDarts = 3; t.dmg += 28; t.range += 30; }),
          up('Sub-Zero Beams', 4300, '+90 damage. Fires 40% faster. Two beams of cold cut through every enemy in line and freeze for 1.4s.', t => { t.dmg += 90; t.lineBeams = 2; most(t, 'freezeDur', 1.4); t.ignoreImmunity = true; t.rate *= 1.4; })
        ]
      }
    ]
  },

  engineer: {
    id: 'engineer', name: 'Builder Cat', short: 'Builder', role: 'Builds turrets', cat: 'construct',
    cost: 380, range: 138, rate: 1.25, dmg: 13, dmgType: 'kinetic', pierce: 2, projSpeed: 540,
    turretCd: 6.8, maxTurrets: 2,
    radius: 18, color: '#9c6c22', accent: '#ffe169', desc: 'Shoots rivets and builds up to 2 small turrets beside the road.',
    paths: [
      {
        name: 'Turret Workshop',
        tiers: [
          up('Fast Assembly', 180, 'Turrets take 25% less time to build, and 1 more can stand.', t => { t.turretCd *= 0.75; t.maxTurrets += 1; }),
          up('Dual Barrels', 340, 'Turrets shoot 45% faster and do 6 more damage.', t => { t.turretRate *= 1.45; t.turretDmg += 6; }),
          up('Elemental Kits', 780, 'Builds three kinds, 1 more at a time: frost turrets slow, arc turrets jump to two more enemies, ember turrets burn.', t => { t.elementalTurrets = true; t.maxTurrets += 1; }),
          up('Turret Factory', 1650, 'Up to 6 turrets, built in 30% less time. New ability: Overclock Boost.', t => { most(t, 'maxTurrets', 6); t.turretCd *= 0.7; t.abilityId = 'overclock'; }),
          up('Grand Automaton Works', 4900, '+40 damage. Up to 8 plasma turrets. They do 2.4 times the damage, and their shots burst 44 wide.', t => { t.maxTurrets = 8; t.turretPower = 2.4; t.turretCd = 2.8; t.turretSplash = 44; t.dmg += 40; })
        ]
      },
      {
        name: 'Field Repairs',
        tiers: [
          up('Longer Rivets', 165, '+30 range. Pierces 2 more.', t => { t.range += 30; t.pierce += 2; }),
          up('Paint Sprayer', 330, 'Sees stealth. Slows by 30%.', t => { t.seeStealth = true; most(t, 'slowFactor', 0.30); most(t, 'slowDur', 2.2); }),
          up('Big Wrench', 740, 'Nearby towers fire 12% faster, and it clears their jams.', t => { most(t, 'auraSpeed', 0.12); t.antiJam = true; t.cleanses = true; }),
          up('Ward Relay', 1580, '+4 ward a round. Nearby towers fire 22% faster.', t => { most(t, 'auraSpeed', 0.22); t.wardPerWave += 4; }),
          up('Ultraboost Dynamo', 4600, '+45 range, +10 ward a round. Nearby towers fire 42% faster, do 15% more damage and cannot be jammed.', t => { t.auraSpeed = 0.42; most(t, 'auraDmg', 0.15); t.range += 45; t.wardPerWave += 10; t.auraNoJam = true; })
        ]
      },
      {
        name: 'Scrap Collector',
        tiers: [
          up('Heavy Rivets', 170, '+10 damage. Ignores 25% of armor.', t => { t.dmg += 10; most(t, 'armorPierce', 0.25); }),
          up('Magnet Drone', 360, 'A drone circles it, and every kill in its range pays 25% more.', t => { t.harvesterBonus = 0.25; t.hasDrone = true; }),
          up('Nail Trap', 720, 'Drops nails on the road every 4.2s that do 45 damage.', t => { t.dropMines = true; t.mineDmg = 45; t.mineCd = 4.2; }),
          up('Salvage Rig', 1620, '90 more gold a round. Nails do 95 damage, and kills in range pay 50% more.', t => { t.waveGold += 90; t.mineDmg = 95; t.harvesterBonus = 0.50; }),
          up('Walking Harvester', 4700, '+70 damage, 320 more gold a round. A machine walks up and down the road and drops cluster mines that do 210 damage.', t => { t.waveGold += 320; t.mineDmg = 210; t.dmg += 70; t.harvester = true; })
        ]
      }
    ]
  },

  alchemist: {
    id: 'alchemist', name: 'Potion Cat', short: 'Potion', role: 'Acid and potions', cat: 'elemental',
    cost: 340, range: 132, rate: 0.88, dmg: 14, dmgType: 'arcane', pierce: 2, projSpeed: 420, splashRadius: 36,
    poisonDps: 9, poisonDur: 3.5,
    radius: 17, color: '#3b7a4b', accent: '#a8f05b', desc: 'Throws acid that poisons groups, softens armor and stops healing.',
    paths: [
      {
        name: 'Tonic Brewer',
        tiers: [
          up('Potent Draught', 190, 'Every 7s it throws a tonic to a nearby tower: 12% more damage and 10% more speed for 12s.', t => { t.tonic = { cd: 7, dur: 12, dmg: 0.12, speed: 0.10 }; }),
          up('Shield Dissolver', 360, 'Enemies it hits take 25% more damage for 3.2s, and 1.6 times damage to shields.', t => { most(t, 'weakenDur', 3.2); t.shieldMult = 1.6; }),
          up('War Stimulant', 820, 'Nearby towers do 20% more damage, fire 18% faster and reach 18 further.', t => { most(t, 'auraDmg', 0.20); most(t, 'auraSpeed', 0.18); most(t, 'auraRange', 18); }),
          up('Permanent Elixir', 1900, 'Nearby towers do 28% more damage, fire 24% faster and ignore 20% more armor.', t => { most(t, 'auraDmg', 0.28); most(t, 'auraSpeed', 0.24); t.auraArmor = 0.20; }),
          up('Grand Brewmaster', 5100, '+40 range. Nearby towers do 50% more damage, fire 35% faster, reach 36 further and see stealth.', t => { t.auraDmg = 0.50; t.auraSpeed = 0.35; t.auraRange = 36; t.auraStealth = true; t.range += 40; })
        ]
      },
      {
        name: 'Strong Acid',
        tiers: [
          up('Concentrated Acid', 165, 'Poisons for 17 a second, 1.5s longer.', t => { t.poisonDps = 17; t.poisonDur += 1.5; }),
          up('Wide Flasks', 310, 'Fires 20% faster. Splashes are 22 wider.', t => { t.splashRadius += 22; t.rate *= 1.2; }),
          up('Acid Puddles', 720, 'Leaves acid on the road for 4s that does 22 damage a second.', t => { t.poolType = 'acid'; t.poolDur = 4.0; t.poolDps = 22; }),
          up('Plague Tonic', 1580, 'Poisons for 43 a second, and enemies it hits take 45% more damage. New ability: Pandemic Surge.', t => { t.poisonDps = 43; t.weakenStrong = true; t.abilityId = 'acid_surge'; }),
          up('Sovereign Miasma', 4400, 'Poisons for 108 a second. Enemies it defeats burst for 75 damage and poison their neighbours. Puddles last 6.5s and do 58 damage a second.', t => { t.poisonDps = 108; t.poolDur = 6.5; t.poolDps = 58; t.deathBlast = 75; t.ignoreImmunity = true; })
        ]
      },
      {
        name: 'Gold Maker',
        tiers: [
          up('Brass Dust', 180, 'Its kills pay 25% more.', t => { t.killGoldBonus += 0.25; }),
          up('Rapid Decant', 325, '+28 range. Fires 30% faster.', t => { t.rate *= 1.3; t.range += 28; }),
          up('Lead to Gold', 760, 'One in three enemies it hits drops 8 extra gold. Its kills pay 35% more.', t => { t.transmuteGold = 8; t.killGoldBonus += 0.35; }),
          up('Midas Flask', 1640, '+28 damage. Splashes are 28 wider. One in three enemies drops 16 extra gold, and elites always do.', t => { t.transmuteGold = 16; t.transmuteElite = true; t.splashRadius += 28; t.dmg += 28; }),
          up('Golden Formula', 4600, '+110 damage. Fires 50% faster and ignores all armor. One in three enemies drops 30 extra gold. What it hits takes 45% more damage.', t => { t.transmuteGold = 30; t.dmg += 110; t.armorPierce = 1.0; t.rate *= 1.5; t.weakenStrong = true; })
        ]
      }
    ]
  },

  commander: {
    id: 'commander', name: 'Captain Cat', short: 'Captain', role: 'Makes nearby towers better', cat: 'tactical',
    cost: 520, range: 148, rate: 0, dmg: 0, dmgType: 'kinetic',
    auraRange: 10, auraSpeed: 0.14, auraDmg: 0.08,
    radius: 20, color: '#1f7a73', accent: '#f2b830', desc: 'Does not fight. Towers in its range fire 14% faster and do 8% more damage.',
    paths: [
      {
        name: 'Drill',
        tiers: [
          up('Tall Banner', 240, '+36 range.', t => { t.range += 36; }),
          up('Drill Sergeants', 440, 'Nearby towers fire 24% faster and do 14% more damage.', t => { most(t, 'auraSpeed', 0.24); most(t, 'auraDmg', 0.14); }),
          up('Better Ammunition', 920, 'Shots, pulses and lightning of nearby towers hit 2 more enemies. Nearby towers reach 28 further.', t => { t.auraPierce = 2; most(t, 'auraRange', 28); }),
          up('Grand War Horn', 1950, 'Nearby towers fire 30% faster. New ability: Rally Call.', t => { most(t, 'auraSpeed', 0.30); t.abilityId = 'rally_call'; }),
          up('Imperial Standard', 5200, '+60 range. Nearby towers fire 45% faster, do 32% more damage, hit 4 more enemies a shot and reach 40 further.', t => { t.range += 60; t.auraSpeed = 0.45; t.auraDmg = 0.32; t.auraPierce = 4; t.auraRange = 40; })
        ]
      },
      {
        name: 'Lookout',
        tiers: [
          up('Signal Horn', 230, '+22 range. Shots from nearby towers fly 25% faster and reach 22 further.', t => { t.range += 22; most(t, 'auraRange', 22); t.auraProjSpeed = 0.25; }),
          up('Long Radar', 480, 'Nearby towers see stealth.', t => { t.auraStealth = true; t.seeStealth = true; }),
          up('Every Trick', 980, 'Nearby towers can hurt enemies that are immune to their damage.', t => { t.auraIgnoreImm = true; }),
          up('Shield Link', 2100, 'Jams on nearby towers last half as long, and their abilities recharge in 15% less time.', t => { t.auraAntiJam = true; t.auraCdMult = 0.85; }),
          up('Homeland Relay', 5400, 'Every tower on the map sees stealth, cannot be jammed and does 12% more damage to bosses. Nearby towers do 25% more damage.', t => { t.globalStealth = true; t.globalAntiJam = true; t.globalBossDmg = 0.12; most(t, 'auraDmg', 0.25); })
        ]
      },
      {
        name: 'Quartermaster',
        tiers: [
          up('Bulk Discount', 250, 'Upgrades of nearby towers cost 10% less.', t => { most(t, 'auraDiscount', 0.10); }),
          up('Guild Charter', 460, 'Upgrades of nearby towers cost 18% less, and kills in range pay 10% more.', t => { most(t, 'auraDiscount', 0.18); t.auraGold = 0.10; }),
          up('Tax Collector', 940, 'Earns 30 gold a round for every tower in its range.', t => { t.townTax = 30; }),
          up('Royal Mint Office', 2050, '180 more gold a round. Kills in range pay 25% more.', t => { t.auraGold = 0.25; t.waveGold += 180; }),
          up('Golden Command', 5600, '520 more gold a round, and 60 for every tower in range. Nearby Banker Cats earn 50% more, kills pay 45% more and upgrades cost 24% less.', t => { t.waveGold += 520; t.auraGold = 0.45; t.auraDiscount = 0.24; t.townTax = 60; t.mintAura = 0.50; })
        ]
      }
    ]
  },

  sniper: {
    id: 'sniper', name: 'Sniper Cat', short: 'Sniper', role: 'Hits anywhere on the map', cat: 'ballistics',
    cost: 310, range: 1250, rate: 0.68, dmg: 30, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    radius: 16, color: '#394f45', accent: '#f5cb3b', desc: 'Hits one enemy at a time, anywhere on the map, at once.',
    paths: [
      {
        name: 'Big Game Rifle',
        tiers: [
          up('Heavy Slugs', 200, '+28 damage. Ignores 40% of armor.', t => { t.dmg += 28; most(t, 'armorPierce', 0.40); }),
          up('Night Scope', 380, 'Sees stealth. 25% of hits crit for double damage.', t => { t.seeStealth = true; most(t, 'critChance', 0.25); }),
          up('Armor-Piercing Rounds', 940, '+90 damage, ignores all armor, and 50% more damage to elites and bosses.', t => { t.dmg += 90; t.armorPierce = 1.0; t.eliteBonus += 0.50; }),
          up('Maiming Shot', 2200, '+140 damage. Stuns for 1.4s, bosses for less. Enemies it hits take 25% more damage for 4s.', t => { t.dmg += 140; most(t, 'stunDur', 1.4); most(t, 'weakenDur', 4.0); }),
          up('Titan-Killer', 6400, '+200 damage, 100% more damage to elites and bosses, and stuns for 1.8s. The shot goes through everything in line, and what it hits takes 45% more damage.', t => { t.dmg += 200; t.eliteBonus += 1.0; t.weakenStrong = true; t.ignoreImmunity = true; t.stunDur = 1.8; t.lineBeams = 1; t.lineMult = 1; })
        ]
      },
      {
        name: 'Bouncing Shots',
        tiers: [
          up('Bright Eyes', 185, 'Sees stealth, and its hits reveal stealth to every tower.', t => { t.seeStealth = true; t.revealOnHit = true; }),
          up('Shrapnel Core', 370, 'Hits burst 36 wide.', t => { most(t, 'splashRadius', 36); t.dmgType = 'explosive'; }),
          up('Bouncing Bullet', 880, '+24 damage. Shots bounce to 3 more enemies.', t => { most(t, 'ricochet', 3); t.dmg += 24; }),
          up('Supply Drop', 1950, 'Shots bounce to 5 more enemies. New ability: Air-Drop.', t => { t.ricochet = 5; t.abilityId = 'supply_drop'; }),
          up('League of Snipers', 5200, '+55 damage. Fires 75% faster and bounces to 7 more enemies. Hits burst 48 wide, and all Sniper Cats shoot 22% faster.', t => { t.ricochet = 7; t.rate *= 1.75; t.dmg += 55; t.splashRadius = 48; t.kindSpeed = 0.22; })
        ]
      },
      {
        name: 'Rapid Rifle',
        tiers: [
          up('Quick Bolt', 195, 'Fires 42% faster.', t => { t.rate *= 1.42; }),
          up('Steady Branch', 360, 'Fires 45% faster.', t => { t.rate *= 1.45; }),
          up('Three-Round Burst', 860, '+12 damage. Fires 3 quick shots at a time with a longer pause between bursts. 18% of hits crit for double damage.', t => { t.dmg += 12; t.burst = 3; t.rate *= 0.54; most(t, 'critChance', 0.18); }),
          up('Full-Auto Receiver', 1920, 'Fires 85% faster, and 45% more damage to enemies below 45% health.', t => { t.rate *= 1.85; t.executeMult = 1.45; }),
          up('Last Stand Rifle', 5400, '+110 damage. Fires 100% faster and ignores 70% of armor. The fewer lives you have, the faster it fires.', t => { t.rate *= 2.0; t.dmg += 110; t.armorPierce = 0.7; t.executeMult = 1.45; })
        ]
      }
    ]
  },

  pyromancer: {
    id: 'pyromancer', name: 'Fire Cat', short: 'Fire', role: 'Short-range fire', cat: 'elemental',
    cost: 320, range: 120, rate: 4.5, dmg: 6, dmgType: 'thermal', pierce: 4, isStream: true,
    burnDps: 8, burnDur: 3.0,
    radius: 17, color: '#a8361b', accent: '#ffba42', desc: 'Breathes a stream of fire at close range. The burn stacks.',
    paths: [
      {
        name: 'Dragon Breath',
        tiers: [
          up('Hot Fuel', 165, '+25 range. Burns for 18 a second.', t => { t.burnDps = 18; t.range += 25; }),
          up('Sticky Fire', 320, 'Pierces 4 more, and burns last 1.5s longer.', t => { t.pierce += 4; t.burnDur += 1.5; }),
          up('Wall of Flame', 740, 'Leaves fire on the road for 4.2s that does 28 damage a second.', t => { t.poolType = 'fire'; t.poolDur = 4.2; t.poolDps = 28; }),
          up('Solar Phoenix', 1680, '+14 damage. Burns for 50 a second. A phoenix flies out and hunts along the road. New ability: Meteor Shower.', t => { t.dmg += 14; t.burnDps = 50; t.summonType = 'drake'; t.summonLook = 'phoenix'; t.maxSummons = 1; t.summonCd = 3; t.summonPower = 2.4; t.abilityId = 'meteor_shower'; }),
          up('Sovereign Inferno', 4800, '+26 damage. Breathes 4 flames at a time that burn for 85 a second, even enemies immune to fire. Fire on the road does 75 damage a second.', t => { t.multiShot = 3; t.spread = 0.25; t.dmg += 26; t.burnDps = 85; t.poolDps = 75; t.ignoreImmunity = true; t.summonPower = 6; })
        ]
      },
      {
        name: 'Fire Beam',
        tiers: [
          up('Focused Breath', 175, '30% more damage a shot.', t => { t.dmg *= 1.3; }),
          up('Flash Blind', 340, 'Sees stealth. Slows by 18%.', t => { t.seeStealth = true; most(t, 'slowFactor', 0.18); t.slowDur = 2.0; }),
          up('Magma Lance', 790, '+40 range. Breathes a beam 3 times a second for 42 damage. It gets up to 3 times as strong the longer it holds one enemy.', t => { t.isBeam = true; t.dmg = 42; t.rate = 3.0; t.range += 40; }),
          up('Crucible Ray', 1820, '+68 damage, ignores 90% of armor, and 55% more damage to elites and bosses. The beam goes through every enemy in line.', t => { t.dmg += 68; t.armorPierce = 0.9; t.eliteBonus += 0.55; t.beamPierce = true; }),
          up('Heart of the Sun', 5300, '+190 damage, +70 range, and 85% more damage to elites and bosses. What it hits takes 45% more damage.', t => { t.dmg += 190; t.range += 70; t.weakenStrong = true; t.ignoreImmunity = true; t.eliteBonus += 0.85; })
        ]
      },
      {
        name: 'Fireballs',
        tiers: [
          up('Spark Shot', 160, '+20 range. Flames burst 30 wide.', t => { t.range += 20; most(t, 'splashRadius', 30); }),
          up('Cinder Volley', 330, 'Breathes 3 flames at a time.', t => { most(t, 'multiShot', 2); }),
          up('Ash Cloud', 720, 'Burns for 22 a second, and enemies it hits take 25% more damage for 3s.', t => { most(t, 'weakenDur', 3.0); most(t, 'burnDps', 22); }),
          up('Pyre Ring', 1620, '+18 damage. Pierces 4 more. Every 3s a ring of fire hits everything in range for 2.5 times its damage.', t => { t.fireRing = true; t.dmg += 18; t.pierce += 4; }),
          up('Volcano', 4600, '+20 damage. Breathes 5 flames that burst 42 wide and burn for 72 a second. Every 3s, 5 meteors fall on enemies in range for twice its damage.', t => { t.multiShot = 4; t.splashRadius = 42; t.dmg += 20; t.burnDps = 72; t.meteors = 5; })
        ]
      }
    ]
  },

  tesla: {
    id: 'tesla', name: 'Storm Cat', short: 'Storm', role: 'Lightning that jumps', cat: 'elemental',
    cost: 440, range: 130, rate: 1.05, dmg: 22, dmgType: 'voltaic', pierce: 1, canPlaceWater: true,
    chainCount: 4, isChain: true,
    radius: 18, color: '#2b4f78', accent: '#ffe169', desc: 'Lightning that jumps between 4 enemies and does 2.2 times damage to shields. Can stand on water.',
    paths: [
      {
        name: 'Chain Storm',
        tiers: [
          up('High Voltage', 210, '+10 damage. Lightning jumps to 2 more enemies.', t => { t.chainCount += 2; t.dmg += 10; }),
          up('Long Arcs', 390, '+34 range. Fires 20% faster.', t => { t.range += 34; t.rate *= 1.2; }),
          up('Superconductor', 860, '+26 damage. Lightning hits 9 enemies and does 2.8 times damage to shields.', t => { t.chainCount = 9; t.dmg += 26; most(t, 'shieldMult', 2.8); }),
          up('Thunderhead', 1880, 'Stuns for 0.45s. New ability: Ball Lightning.', t => { most(t, 'stunDur', 0.45); t.abilityId = 'chain_surge'; }),
          up('Sky-Wide Storm', 5200, '+110 damage. Fires 40% faster and hits 16 enemies. Reaches flyers anywhere on the map.', t => { t.chainCount = 16; t.dmg += 110; t.rate *= 1.4; t.globalAir = true; t.ignoreImmunity = true; })
        ]
      },
      {
        name: 'Static Fur',
        tiers: [
          up('Stored Charge', 205, 'Stuns for 0.6s. Bosses for less.', t => { most(t, 'stunDur', 0.6); }),
          up('Static Radar', 375, 'Sees stealth, and shields it hits do not grow back for 10s.', t => { t.seeStealth = true; t.shieldLock = true; }),
          up('Disruptor Surge', 820, '+28 damage, 70% more damage to jammers and stealth, and 3 times damage to shields.', t => { t.antiDisruptor = 1.7; t.dmg += 28; most(t, 'shieldMult', 3.0); }),
          up('Static Field', 1760, '+28 range. The air around it crackles: slows by 42% and does 30 damage a second.', t => { t.range += 28; t.field = { kind: 'static', dps: 30, type: 'voltaic', slow: 0.42 }; }),
          up('Blackout', 4900, '+85 damage, +60 range. Stuns for 1.3s. In its range shields go out, slowly on bosses, jammers fall silent and stealth fails. Enemies there take 45% more damage.', t => { t.range += 60; t.stunDur = 1.3; t.dmg += 85; t.field = { kind: 'static', dps: 90, type: 'voltaic', slow: 0.42, emp: true, reveal: true, weakenStrong: true }; })
        ]
      },
      {
        name: 'Fast Sparks',
        tiers: [
          up('Quick Spark', 195, 'Fires 30% faster.', t => { t.rate *= 1.3; }),
          up('Twin Horns', 380, 'Shoots 2 bolts at a time, each at its own enemy.', t => { most(t, 'multiShot', 2); }),
          up('Magnet Arc', 840, '+24 damage. Ignores 60% of armor and always crits shielded enemies.', t => { t.armorPierce = 0.60; t.dmg += 24; t.shieldCrit = true; }),
          up('Overload Core', 1840, 'Shoots 3 bolts at a time. Fires 25% faster. 40% of hits crit for double damage.', t => { t.multiShot = 3; t.critChance = 0.40; t.rate *= 1.25; }),
          up('Aurora Array', 5100, '+95 damage, 5 bolts at a time, ignores all armor, and 65% more damage to elites and bosses. Fires 50% faster.', t => { t.multiShot = 5; t.dmg += 95; t.rate *= 1.5; t.armorPierce = 1.0; t.eliteBonus += 0.65; })
        ]
      }
    ]
  },

  refinery: {
    id: 'refinery', name: 'Banker Cat', short: 'Banker', role: 'Makes gold', cat: 'construct',
    cost: 680, range: 96, rate: 0, dmg: 0, dmgType: 'kinetic', canPlaceWater: true,
    isEconomy: true, waveGold: 95,
    radius: 21, color: '#9e7419', accent: '#ffe169', desc: 'Earns 95 gold every round. It does not fight.',
    paths: [
      {
        name: 'Mint',
        tiers: [
          up('Hot Crucibles', 360, '65 more gold a round.', t => { t.waveGold += 65; }),
          up('Coin Press', 520, '85 more gold a round.', t => { t.waveGold += 85; }),
          up('Solar Smeltery', 1450, '340 more gold a round.', t => { t.waveGold += 340; }),
          up('Treasury', 3800, '680 more gold a round and +10 ward a round.', t => { t.waveGold += 680; t.wardPerWave += 10; }),
          up('Central Mint', 9200, '1,850 more gold a round, and nearby Banker Cats earn 25% more.', t => { t.waveGold += 1850; t.mintAura = 0.25; })
        ]
      },
      {
        name: 'Vault',
        tiers: [
          up('Long Ledger', 280, '30 more gold a round.', t => { t.waveGold += 30; }),
          up('Coin Vault', 550, 'Puts in 85 extra gold a round and keeps it all in a vault that grows 15% every round. Empty it when you like. It holds 5,000.', t => { t.isBank = true; }),
          up('Merchant Reserve', 1400, 'The vault grows 18% a round and holds 12,000.', t => { t.bankRate = 0.18; t.bankCap = 12000; }),
          up('Sovereign Loan', 3600, 'The vault holds 18,000. New ability: Dividend.', t => { t.bankCap = 18000; t.abilityId = 'bank_payout'; }),
          up('Dragon’s Hoard', 8800, '400 more gold a round. The vault holds 35,000, grows 24% a round and pays out by itself when it is full.', t => { t.bankRate = 0.24; t.bankCap = 35000; t.waveGold += 400; t.autoPay = true; })
        ]
      },
      {
        name: 'Market',
        tiers: [
          up('Market Stall', 290, '45 more gold a round, and it sells for 12% more of its price.', t => { t.waveGold += 45; t.sellBonus = 0.12; }),
          up('Scrap Magnet', 560, 'Its range grows to 170, and kills in range pay 22% more.', t => { t.auraGold = 0.22; t.range = 170; }),
          up('Trade Exchange', 1480, '260 more gold a round, and 5 lives when you buy it.', t => { t.waveGold += 260; t.grantLives = 5; }),
          up('Sky Charter', 3900, '620 more gold a round, and every kill on the map pays 20% more.', t => { t.waveGold += 620; t.globalGoldMult = 0.20; }),
          up('Grand Trade Palace', 9600, '1,500 more gold a round, +15 ward a round, and every kill on the map pays 35% more.', t => { t.waveGold += 1500; t.wardPerWave += 15; t.globalGoldMult = 0.35; })
        ]
      }
    ]
  },

  assassin: {
    id: 'assassin', name: 'Ninja Cat', short: 'Ninja', role: 'Fast blades, sees stealth', cat: 'ballistics',
    cost: 370, range: 138, rate: 1.35, dmg: 34, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    seeStealth: true, critChance: 0.20,
    radius: 16, color: '#2b3642', accent: '#e85d75', desc: 'Sees stealth and strikes one enemy at a time. 20% of hits crit for double damage.',
    paths: [
      {
        name: 'Hunter',
        tiers: [
          up('Honed Claws', 195, '+18 damage, and 10% more hits crit.', t => { t.dmg += 18; t.critChance += 0.10; }),
          up('Weak Points', 390, 'Enemies it hits take 25% more damage for 3.5s.', t => { most(t, 'weakenDur', 3.5); }),
          up('Vital Strike', 860, '+35 damage, and 75% more damage to elites and bosses.', t => { t.eliteBonus += 0.75; t.dmg += 35; }),
          up('Headhunter', 1850, '90% more damage to enemies below 45% health. New ability: Mark for Death.', t => { t.executeMult = 1.9; t.abilityId = 'shadow_mark'; }),
          up('Blade of the Eclipse', 5200, '+185 damage, ignores all armor, and 110% more damage to elites and bosses. 45% of hits crit for triple damage. A kill readies the next strike.', t => { t.dmg += 185; t.critChance = 0.45; t.armorPierce = 1.0; t.eliteBonus += 1.1; t.ignoreImmunity = true; })
        ]
      },
      {
        name: 'Throwing Blades',
        tiers: [
          up('Light Feet', 185, 'Fires 30% faster.', t => { t.rate *= 1.3; }),
          up('Thrown Blades', 360, 'Throws 2 blades at a time.', t => { t.multiShot = 2; t.isHitscan = false; t.projSpeed = 680; }),
          up('Venom Coating', 790, 'Poisons for 14 a second, which stops most healing.', t => { most(t, 'poisonDps', 14); t.poisonDur = 4.0; }),
          up('Shadow Flurry', 1740, 'Throws 4 blades at a time. Fires 30% faster.', t => { t.multiShot = 4; t.rate *= 1.3; t.spread = 0.19; }),
          up('Nightfall Cyclone', 4800, '+48 damage, 7 blades at a time, poisons for 45 a second and ignores 70% of armor. Fires 45% faster. Every 4th throw adds a ring of 14 blades.', t => { t.multiShot = 7; t.dmg += 48; t.poisonDps = 45; t.armorPierce = 0.7; t.rate *= 1.45; t.special = { every: 4, kind: 'fan', count: 14, mult: 1.5, look: 'blade' }; })
        ]
      },
      {
        name: 'Bounty Cat',
        tiers: [
          up('Silent Step', 175, '+34 range. Its kills pay 20% more.', t => { t.range += 34; t.killGoldBonus += 0.20; }),
          up('Shadow Snare', 350, 'Slows by 40% for 2.6s.', t => { most(t, 'slowFactor', 0.40); t.slowDur = 2.6; }),
          up('Saboteur Slayer', 810, '100% more damage to jammers and stealth.', t => { t.antiDisruptor = 2.0; }),
          up('Blood Contract', 1760, '120 gold for every elite or boss it defeats. Its other kills pay 35% more.', t => { t.eliteBounty = 120; t.killGoldBonus += 0.35; }),
          up('Grandmaster', 4900, '+190 damage. Fires 70% faster and strikes anywhere on the map. 150% more damage to jammers and stealth, and its kills pay 65% more.', t => { t.range = 1250; t.dmg += 190; t.rate *= 1.7; t.killGoldBonus += 0.65; t.antiDisruptor = 2.5; })
        ]
      }
    ]
  },

  medic: {
    id: 'medic', name: 'Medic Cat', short: 'Medic', role: 'Clears jams, guards lives', cat: 'tactical',
    cost: 360, range: 155, rate: 0.9, dmg: 10, dmgType: 'arcane', pierce: 2,
    antiJam: true, cleanses: true, cleanseCd: 3.5, wardPerWave: 3,
    radius: 17, color: '#2b8a82', accent: '#ffffff', desc: 'Clears jams from nearby towers, cannot be jammed, and adds 3 ward a round. Ward is lost before lives.',
    paths: [
      {
        name: 'First Aid',
        tiers: [
          up('Quick Paws', 180, '+32 range. Clears jams every 2.3s instead of every 3.5s.', t => { t.range += 32; t.cleanseCd = 2.3; }),
          up('Shield Relay', 350, '+6 ward a round.', t => { t.wardPerWave += 6; }),
          up('Warm Soup', 780, '+2 lives a round. Not in Survival.', t => { t.healPerWave += 2; }),
          up('Sanctuary Dome', 1680, '+10 ward a round. Jams on nearby towers last half as long. New ability: Aegis Restore.', t => { t.auraAntiJam = true; t.wardPerWave += 10; t.abilityId = 'aegis_restore'; }),
          up('Shrine of Nine Lives', 4600, '+70 range, +28 ward a round, +6 lives a round. No tower on the map can be jammed.', t => { t.globalAntiJam = true; t.wardPerWave += 28; t.healPerWave += 6; t.range += 70; })
        ]
      },
      {
        name: 'Pep Talk',
        tiers: [
          up('Happy Barks', 175, 'Nearby towers fire 14% faster.', t => { most(t, 'auraSpeed', 0.14); }),
          up('Keen Nose', 340, 'Sees stealth. Enemies it hits take 25% more damage for 3.5s.', t => { most(t, 'weakenDur', 3.5); t.seeStealth = true; }),
          up('Treats for All', 790, 'Nearby towers fire 22% faster and do 12% more damage.', t => { most(t, 'auraSpeed', 0.22); most(t, 'auraDmg', 0.12); }),
          up('Bitter Medicine', 1720, 'Nearby towers fire 32% faster. Poisons for 20 a second, which stops most healing.', t => { most(t, 'auraSpeed', 0.32); t.poisonDps = 20; }),
          up('Best Friend', 4700, '+45 damage. Nearby towers fire 48% faster and do 28% more damage. What it hits takes 45% more damage.', t => { t.auraSpeed = 0.48; t.auraDmg = 0.28; t.weakenStrong = true; t.dmg += 45; })
        ]
      },
      {
        name: 'Clean Light',
        tiers: [
          up('Bright Lamp', 185, '+14 damage. Ignores 50% of armor.', t => { t.dmg += 14; t.armorPierce = 0.5; }),
          up('Cleansing Pulse', 360, 'Pulses in a circle and hits 4 more enemies, with 2 times damage to shields.', t => { t.shieldMult = 2.0; t.isPulse = true; t.pierce += 4; }),
          up('Searing Light', 810, '+26 damage, and 90% more damage to jammers and stealth.', t => { t.antiDisruptor = 1.9; t.dmg += 26; }),
          up('Pure Beam', 1780, '+34 damage. Hits 4 more enemies, even those immune to arcane damage.', t => { t.pierce += 4; t.ignoreImmunity = true; t.dmg += 34; }),
          up('Beacon of Morning', 4900, '+110 damage, +65 range, 3 times damage to shields. Its light clears jams and burns 12% off every shield each second, all over the map.', t => { t.range += 65; t.dmg += 110; t.shieldMult = 3.0; t.weakenStrong = true; t.globalCleanse = true; t.field = { kind: 'light', global: true, shieldBurn: 0.12 }; })
        ]
      }
    ]
  },

  summoner: {
    id: 'summoner', name: 'Wizard Cat', short: 'Wizard', role: 'Magic and summoned helpers', cat: 'construct',
    cost: 490, range: 150, rate: 0.72, dmg: 18, dmgType: 'arcane', pierce: 3, projSpeed: 480,
    summonType: 'golem', summonCd: 7.5, maxSummons: 2,
    radius: 19, color: '#2b5e66', accent: '#62f5df', desc: 'Throws magic and calls up to 2 stone golems that walk up the road and fight.',
    paths: [
      {
        name: 'Stone Golems',
        tiers: [
          up('Dense Granite', 240, '1 more golem, and they do 35% more damage.', t => { t.maxSummons += 1; t.summonPower += 0.35; }),
          up('Heavy Fists', 460, 'Golems slam the ground: they hit everything 46 around the blow, slow it by 35% and ignore 50% of armor.', t => { t.summonArmorPierce = 0.5; t.summonSlow = 0.35; t.summonSlam = 46; }),
          up('Obsidian Golems', 980, 'Golems do 2 times the damage and come in 20% less time.', t => { t.summonPower *= 2; t.summonCd *= 0.8; }),
          up('Titan Portal', 2150, '2 more golems. New ability: Call Colossus.', t => { t.maxSummons += 2; t.abilityId = 'summon_titan'; }),
          up('Golem Army', 5400, '+65 damage. Up to 7 golems, one every 4s, and they do 1.6 times the damage.', t => { t.maxSummons = 7; t.summonPower *= 1.6; t.summonCd = 4.0; t.dmg += 65; })
        ]
      },
      {
        name: 'Drakes',
        tiers: [
          up('Winged Friend', 250, 'Calls fire drakes instead of golems. They fly after enemies and do 30% more damage.', t => { t.summonType = 'drake'; t.summonPower += 0.3; }),
          up('Fire Breath', 480, '1 more drake. Drakes burn for 18 a second.', t => { t.summonBurn = 18; t.maxSummons += 1; }),
          up('Elder Wyverns', 1020, 'Drakes breathe through every enemy in line. They do 85% more damage, and 2 times that to shields.', t => { t.summonPower *= 1.85; t.summonShield = 2.0; t.summonBreath = true; }),
          up('Brood Nest', 2200, 'Up to 5 drakes, called in 28% less time.', t => { t.maxSummons = 5; t.summonCd *= 0.72; }),
          up('Sun-Drake Archon', 5600, 'Up to 7 drakes that burn for 55 a second and do 3 times the damage, even to enemies immune to fire.', t => { t.maxSummons = 7; t.summonPower *= 3; t.ignoreImmunity = true; t.summonBurn = 55; })
        ]
      },
      {
        name: 'Rift Magic',
        tiers: [
          up('Echo Bolt', 215, '+18 damage, +30 range.', t => { t.dmg += 18; t.range += 30; }),
          up('Soul Sight', 420, 'Sees stealth, and its hits reveal stealth to every tower.', t => { t.seeStealth = true; t.revealOnHit = true; }),
          up('Dual Orbs', 920, 'Throws 2 orbs at a time that bounce to 3 more enemies.', t => { t.multiShot = 2; t.ricochet = 3; }),
          up('Siphon Link', 2050, 'Its kills pay 25% more. Enemies hit by it or its helpers take 25% more damage for 3.5s.', t => { t.weakenDur = 3.5; t.killGoldBonus += 0.25; t.summonWeaken = 3.5; }),
          up('Riftmaster', 5300, '+120 damage, 4 orbs at a time that bounce to 5 more enemies. Fires 50% faster. Opens rifts on the road that keep shooting, and helpers come in 40% less time.', t => { t.multiShot = 4; t.ricochet = 5; t.dmg += 120; t.rate *= 1.5; t.ignoreImmunity = true; t.rifts = 3; t.summonCd *= 0.6; })
        ]
      }
    ]
  },

  ranger: {
    id: 'ranger', name: 'Archer Cat', short: 'Archer', role: 'Bow, best against flyers', cat: 'ballistics',
    cost: 330, range: 175, rate: 1.45, dmg: 16, dmgType: 'kinetic', pierce: 3, projSpeed: 640,
    antiAirBonus: 0.40, seeStealth: true,
    radius: 17, color: '#45753b', accent: '#c9f25c', desc: 'A long-range archer that sees stealth and does 40% more damage to flyers.',
    paths: [
      {
        name: 'Sky Hunter',
        tiers: [
          up('Broad Arrowheads', 165, '+25 range, and 50% more damage to flyers.', t => { t.antiAirBonus += 0.50; t.range += 25; }),
          up('Twin Arrows', 320, 'Shoots 2 arrows at a time.', t => { most(t, 'multiShot', 2); t.spread = 0.12; }),
          up('Flak Tips', 720, '+18 damage. Arrows burst 38 wide.', t => { most(t, 'splashRadius', 38); t.dmg += 18; }),
          up('Falcon Friend', 1580, 'A falcon flies out and swoops on the leading enemy for 84 damage.', t => { t.summonType = 'hawk'; t.maxSummons = 1; t.summonCd = 4.0; t.summonPower = 3.5; }),
          up('Tempest Bow', 4500, '+70 damage, 5 arrows at a time that follow their target, and 110% more damage to flyers. Fires 40% faster.', t => { t.multiShot = 5; t.antiAirBonus += 1.1; t.dmg += 70; t.homing = true; t.rate *= 1.4; })
        ]
      },
      {
        name: 'Briar Arrows',
        tiers: [
          up('Thorn Tips', 160, 'Poisons for 10 a second.', t => { most(t, 'poisonDps', 10); t.poisonDur = 3.5; }),
          up('Tangling Shot', 325, 'Slows by 35% for 2.2s.', t => { most(t, 'slowFactor', 0.35); t.slowDur = 2.2; }),
          up('Bramble Patch', 740, 'Arrows grow brambles on the road for 4.2s that slow and do 20 damage a second.', t => { t.poolType = 'bramble'; t.poolDur = 4.2; t.poolDps = 20; }),
          up('Arrow Storm', 1620, 'Fires 30% faster. New ability: Arrow Rain.', t => { t.rate *= 1.3; t.abilityId = 'arrow_rain'; }),
          up('Old Forest', 4600, '+68 damage, pierces 6 more, ignores 70% of armor and poisons for 45 a second. Vines hold enemies: stuns for 1.1s. Brambles do 55 damage a second.', t => { t.poolDps = 55; t.poisonDps = 45; t.pierce += 6; t.dmg += 68; t.armorPierce = 0.7; t.stunDur = 1.1; })
        ]
      },
      {
        name: 'Far Sight',
        tiers: [
          up('Sharp Eye', 155, '+45 range. Arrows fly 15% faster.', t => { t.range += 45; t.projSpeed *= 1.15; }),
          up('Beacon Flare', 310, 'Towers in its range see stealth too.', t => { t.auraStealth = true; }),
          up('Swift Quiver', 690, 'Shoots 3 quick arrows one after another with a longer pause between bursts. 15% of hits crit for double damage.', t => { t.burst = 3; t.rate *= 0.5; t.critChance += 0.15; }),
          up('Homing Arrows', 1540, '+24 damage, and 35% more damage to elites and bosses. Arrows follow their target.', t => { t.homing = true; t.dmg += 24; t.eliteBonus += 0.35; }),
          up('Dawnbreaker', 4400, '+75 damage, 3 arrows at a time. Its range grows to 640. Fires 45% faster.', t => { t.range = 640; t.multiShot = 3; t.dmg += 75; t.rate *= 1.45; })
        ]
      }
    ]
  },

  trapper: {
    id: 'trapper', name: 'Trapper Cat', short: 'Trapper', role: 'Mines on the road', cat: 'construct',
    cost: 360, range: 135, rate: 0.7, dmg: 22, dmgType: 'explosive',
    dropMines: true, mineCd: 3.1, mineDmg: 42, maxMines: 8,
    radius: 18, color: '#6b4f35', accent: '#f07b32', desc: 'Lays a mine on the road every 3.1s, up to 8, and shoots what gets close.',
    paths: [
      {
        name: 'Minefield',
        tiers: [
          up('Shaped Mines', 175, 'Mines do 28 more damage, and 3 more fit on the road.', t => { t.mineDmg += 28; t.maxMines += 3; }),
          up('Fast Digger', 340, 'Lays mines in 30% less time.', t => { t.mineCd *= 0.70; }),
          up('Cluster Mines', 760, 'Mines do 45 more damage and burst 62 wide. Stuns for 0.7s.', t => { t.mineRadius = 62; most(t, 'stunDur', 0.7); t.mineDmg += 45; }),
          up('Satchel Barrage', 1640, '6 more mines fit on the road. New ability: Carpet Minefield.', t => { t.maxMines += 6; t.abilityId = 'mine_field'; }),
          up('Cataclysm Mines', 4700, 'Lays a mine every 1.6s, up to 22. They do 460 damage, burst 86 wide, ignore all armor and do 100% more damage to elites and bosses.', t => { t.mineDmg = 460; t.mineRadius = 86; t.mineCd = 1.6; t.maxMines = 22; t.armorPierce = 1.0; t.eliteBonus += 1.0; })
        ]
      },
      {
        name: 'Snap Traps',
        tiers: [
          up('Iron Jaws', 170, 'Slows by 50% for 2.5s.', t => { most(t, 'slowFactor', 0.50); t.slowDur = 2.5; }),
          up('Trip Wire', 325, 'Sees stealth, and its mines go off under stealthed enemies.', t => { t.seeStealth = true; t.revealOnHit = true; }),
          up('Rusty Spikes', 740, 'Poisons for 18 a second and ignores 60% of armor.', t => { most(t, 'poisonDps', 18); t.armorPierce = 0.6; }),
          up('Titan Snare', 1680, '90% more damage to elites and bosses. Enemies it hits take 25% more damage for 3.5s.', t => { t.eliteBonus += 0.90; t.weakenDur = 3.5; }),
          up('Jaws of the Deep', 4800, 'Mines do 190 more damage, and 120% more damage to elites and bosses. Stuns for 1.6s, and what it hits takes 45% more damage.', t => { t.mineDmg += 190; t.stunDur = 1.6; t.weakenStrong = true; t.eliteBonus += 1.2; })
        ]
      },
      {
        name: 'Coin Traps',
        tiers: [
          up('Coin Rig', 190, 'Every mine that goes off pays 5 gold.', t => { t.trapGold = 5; }),
          up('Long Throw', 340, '+45 range.', t => { t.range += 45; }),
          up('Loot Boxes', 780, '65 more gold a round. Every mine pays 12 gold.', t => { t.trapGold = 12; t.waveGold += 65; }),
          up('Double Charge', 1750, '190 more gold a round. Mines go off twice and pay 18 gold each time. 6 more fit on the road.', t => { t.waveGold += 190; t.maxMines += 6; t.trapGold = 18; t.mineCharges = 2; }),
          up('Golden Trapper', 4950, '480 more gold a round. Mines do 220 more damage and pay 40 gold each time.', t => { t.waveGold += 480; t.trapGold = 40; t.mineDmg += 220; })
        ]
      }
    ]
  },

  chronomancer: {
    id: 'chronomancer', name: 'Clock Cat', short: 'Clock', role: 'Slows time', cat: 'tactical',
    cost: 560, range: 148, rate: 0.78, dmg: 18, dmgType: 'arcane', pierce: 8,
    isPulse: true, slowFactor: 0.38, slowDur: 2.6,
    radius: 19, color: '#1c6d75', accent: '#75f2e6', desc: 'Every tick of its shell slows up to 8 enemies by 38%.',
    paths: [
      {
        name: 'Slow Time',
        tiers: [
          up('Heavy Seconds', 260, '+26 range. Slows by 52%.', t => { most(t, 'slowFactor', 0.52); t.range += 26; }),
          up('Echo Tick', 490, 'Every 3rd pulse stuns for 1s. Bosses for less.', t => { t.special = { every: 3, kind: 'stun', stun: 1.0 }; }),
          up('Rewind Ripple', 1050, 'Pulses push enemies 36 back down the road. Bosses stand firm.', t => { most(t, 'knockback', 36); }),
          up('Time Stop', 2250, 'Slows by 62%. New ability: Time Stop.', t => { t.abilityId = 'chrono_freeze'; t.slowFactor = 0.62; }),
          up('Great Hourglass', 5800, '+65 range. Slows by 70% and pushes enemies 70 back. Nearby towers fire 35% faster.', t => { t.range += 65; t.knockback = 70; t.slowFactor = 0.70; most(t, 'auraSpeed', 0.35); t.ignoreImmunity = true; })
        ]
      },
      {
        name: 'Fast Friends',
        tiers: [
          up('Quick Gears', 245, 'Nearby towers fire 16% faster.', t => { most(t, 'auraSpeed', 0.16); }),
          up('Slipstream', 470, 'Nearby towers fire 22% faster, and their abilities recharge in 15% less time.', t => { most(t, 'auraSpeed', 0.22); t.auraCdMult = 0.85; }),
          up('Second Wind', 980, 'Nearby towers reach 24 further, and jams on them last half as long.', t => { t.auraRange = 24; t.auraAntiJam = true; }),
          up('Extra Hours', 2150, 'Nearby towers fire 30% faster, and their abilities recharge in 28% less time.', t => { most(t, 'auraSpeed', 0.30); t.auraCdMult = 0.72; }),
          up('Keeper of Time', 5600, '+50 range. Nearby towers fire 50% faster and do 22% more damage, and their abilities recharge in 35% less time.', t => { t.auraSpeed = 0.50; t.auraDmg = 0.22; t.auraCdMult = 0.65; t.range += 50; })
        ]
      },
      {
        name: 'Old Age',
        tiers: [
          up('Rust', 235, 'Ignores 50% of armor. Enemies it hits take 25% more damage for 3s.', t => { most(t, 'weakenDur', 3.0); t.armorPierce = 0.5; }),
          up('Time Glimpse', 460, 'Sees stealth, and 1.5 times damage to shields.', t => { t.seeStealth = true; t.shieldMult = 1.5; }),
          up('Decay Wave', 960, '+38 damage, plus 2.5% of an enemy’s full health a pulse. Bosses lose a seventh of that.', t => { t.dmg += 38; t.pctHpDmg = 0.025; }),
          up('Crumble', 2100, 'Takes 4.5% of full health a pulse, and 50% more damage to elites and bosses. Poisons for 25 a second.', t => { t.pctHpDmg = 0.045; t.eliteBonus += 0.5; t.poisonDps = 25; }),
          up('End of Days', 5700, '+140 damage, plus 8% of full health a pulse. Fires 40% faster. What it hits takes 45% more damage.', t => { t.pctHpDmg = 0.08; t.dmg += 140; t.weakenStrong = true; t.ignoreImmunity = true; t.rate *= 1.4; })
        ]
      }
    ]
  },

  sunweaver: {
    id: 'sunweaver', name: 'Sunbeam Cat', short: 'Sunbeam', role: 'Beam that grows hotter', cat: 'elemental',
    cost: 460, range: 165, rate: 2.2, dmg: 15, dmgType: 'thermal', isBeam: true, seeStealth: true,
    radius: 18, color: '#b86b1b', accent: '#fff099', desc: 'A beam of sunlight that gets up to 3 times as strong the longer it holds one enemy. Sees stealth.',
    paths: [
      {
        name: 'Hot Beam',
        tiers: [
          up('Polished Lens', 220, '25% more damage a shot, and the beam heats up faster.', t => { t.dmg *= 1.25; t.beamRampBonus = 0.5; }),
          up('Searing Focus', 430, 'Ignores 50% of armor and burns for 16 a second.', t => { most(t, 'armorPierce', 0.50); most(t, 'burnDps', 16); }),
          up('Split Light', 920, 'Holds 2 enemies at a time with 2 beams.', t => { most(t, 'multiShot', 2); }),
          up('High Noon', 1960, '+28 damage. New ability: Solar Flare.', t => { t.dmg += 28; t.abilityId = 'solar_flare'; }),
          up('Morning Star', 5400, '+95 damage, 3 beams at a time, ignores all armor and burns for 75 a second, even enemies immune to fire.', t => { t.multiShot = 3; t.dmg += 95; t.armorPierce = 1.0; t.ignoreImmunity = true; t.burnDps = 75; })
        ]
      },
      {
        name: 'Wake-Up Call',
        tiers: [
          up('High Perch', 210, '+38 range.', t => { t.range += 38; }),
          up('Purifying Ray', 410, '1.8 times damage to shields. Poisons for 14 a second.', t => { most(t, 'poisonDps', 14); most(t, 'shieldMult', 1.8); }),
          up('First Light', 880, 'Nearby towers fire 15% faster and see stealth.', t => { most(t, 'auraSpeed', 0.15); t.auraStealth = true; }),
          up('Golden Comb', 1880, 'Nearby towers do 18% more damage. Enemies it hits take 25% more damage for 4s.', t => { most(t, 'weakenDur', 4.0); most(t, 'auraDmg', 0.18); }),
          up('Beacon of Dawn', 5200, '+80 range. Every tower on the map sees stealth. Nearby towers fire 34% faster and do 28% more damage, and what it hits takes 45% more damage.', t => { t.range += 80; t.auraSpeed = 0.34; t.auraDmg = 0.28; t.globalStealth = true; t.weakenStrong = true; })
        ]
      },
      {
        name: 'Glare',
        tiers: [
          up('Heat Shimmer', 205, 'Slows by 28% for 2s.', t => { most(t, 'slowFactor', 0.28); t.slowDur = 2.0; }),
          up('Sunspot Burst', 420, 'The beam bursts 40 wide.', t => { most(t, 'splashRadius', 40); }),
          up('Golden Glare', 860, '+8 damage. Its kills pay 25% more.', t => { t.killGoldBonus += 0.25; t.dmg += 8; }),
          up('Blinding Light', 1820, 'Stuns for 0.55s. Every 3s a ring of fire hits everything in range for 2.5 times its damage.', t => { most(t, 'stunDur', 0.55); t.fireRing = true; }),
          up('Crown of Noon', 4950, '+85 damage, and 80% more damage to elites and bosses. The beam bursts 68 wide. Its kills pay 30% more.', t => { t.splashRadius = 68; t.dmg += 85; t.killGoldBonus += 0.30; t.eliteBonus += 0.80; })
        ]
      }
    ]
  },

  warden: {
    id: 'warden', name: 'Hammer Cat', short: 'Hammer', role: 'Ground slams, pushes back', cat: 'tactical',
    cost: 450, range: 128, rate: 0.82, dmg: 28, dmgType: 'explosive', pierce: 7,
    isPulse: true, knockback: 18,
    radius: 19, color: '#4a5568', accent: '#f5b82e', desc: 'Slams the ground, hits up to 7 enemies and pushes them back.',
    paths: [
      {
        name: 'Big Hammer',
        tiers: [
          up('Heavy Head', 215, '+16 damage. Pushes 8 further.', t => { t.dmg += 16; t.knockback += 8; }),
          up('Fault Line', 420, 'Stuns for 0.75s and ignores 45% of armor.', t => { most(t, 'stunDur', 0.75); most(t, 'armorPierce', 0.45); }),
          up('Molten Craters', 910, '+34 damage. Every slam leaves two craters on the road for 3.2s that do 26 damage a second.', t => { t.poolType = 'fire'; t.poolDur = 3.2; t.poolDps = 26; t.dmg += 34; }),
          up('Earthshaker', 1920, '+42 damage. New ability: Earthquake.', t => { t.dmg += 42; t.abilityId = 'seismic_shock'; }),
          up('Titan Hammer', 5300, '+145 damage, ignores all armor, and 90% more damage to elites and bosses. Stuns for 1.45s and pushes enemies 52 back.', t => { t.dmg += 145; t.stunDur = 1.45; t.knockback = 52; t.armorPierce = 1.0; t.eliteBonus += 0.90; t.poolDps = 60; })
        ]
      },
      {
        name: 'Thick Skin',
        tiers: [
          up('Reinforced Plates', 210, '+28 range, +4 ward a round.', t => { t.range += 28; t.wardPerWave += 4; }),
          up('Shock Absorbers', 405, 'Cannot be jammed, and jams on nearby towers last half as long.', t => { t.antiJam = true; t.auraAntiJam = true; }),
          up('Strong Garrison', 870, '+6 ward a round. Nearby towers do 16% more damage.', t => { most(t, 'auraDmg', 0.16); t.wardPerWave += 6; }),
          up('Iron Curtain', 1850, '+2 lives a round. Enemies it hits take 25% more damage for 3.5s.', t => { most(t, 'weakenDur', 3.5); t.healPerWave += 2; }),
          up('Unbreakable', 5100, '+55 range, +14 ward a round. No tower on the map can be jammed. Nearby towers do 30% more damage and reach 32 further.', t => { t.globalAntiJam = true; t.wardPerWave += 14; t.auraDmg = 0.30; t.auraRange = 32; t.range += 55; })
        ]
      },
      {
        name: 'Shockwaves',
        tiers: [
          up('Flying Gravel', 205, 'Hits 4 more enemies, and 65% more damage to flyers.', t => { t.antiAirBonus += 0.65; t.pierce += 4; }),
          up('Pressure Wave', 395, 'Slows by 42% for 2.4s.', t => { most(t, 'slowFactor', 0.42); t.slowDur = 2.4; }),
          up('Magnetic Hammer', 860, 'Sees stealth, and 2.2 times damage to shields.', t => { most(t, 'shieldMult', 2.2); t.seeStealth = true; }),
          up('Gravity Well', 1800, 'Fires 35% faster. Pushes 24 further.', t => { t.knockback += 24; t.rate *= 1.35; }),
          up('Maelstrom', 4850, '+85 damage. Hits 9 more enemies. Fires 55% faster. Slows by 70%, and what it hits takes 45% more damage.', t => { t.pierce += 9; t.rate *= 1.55; t.dmg += 85; t.slowFactor = 0.70; t.weakenStrong = true; })
        ]
      }
    ]
  },

  gunboat: {
    id: 'gunboat', name: 'Gunboat Cat', short: 'Gunboat', role: 'Boat with guns, water only', cat: 'ballistics',
    cost: 460, range: 172, rate: 1.3, dmg: 20, dmgType: 'kinetic', pierce: 3, projSpeed: 560, multiShot: 2, spread: 0.06,
    canPlaceWater: true, waterOnly: true,
    radius: 21, color: '#a4552f', accent: '#ffe9c2', desc: 'A river boat with 2 guns and a long reach. It only floats on water.',
    paths: [
      {
        name: 'Deck Guns',
        tiers: [
          up('Oiled Guns', 190, 'Fires 25% faster.', t => { t.rate *= 1.25; }),
          up('Grapeshot', 370, 'Shoots 4 shots at a time.', t => { t.multiShot = 4; t.spread = 0.09; }),
          up('Swivel Guns', 900, 'Two small guns on deck shoot on their own at whatever they like.', t => { t.sideGuns = { n: 2, rate: 2.2, mult: 1.0 }; }),
          up('Paddle Frigate', 2000, '+22 damage. Pierces 2 more. Fires 40% faster.', t => { t.dmg += 22; t.pierce += 2; t.rate *= 1.4; }),
          up('River Queen', 5400, '+44 damage, 6 shots at a time, and 4 swivel guns. Fires 50% faster.', t => { t.dmg += 44; t.multiShot = 6; t.rate *= 1.5; t.sideGuns = { n: 4, rate: 3.0, mult: 1.0 }; })
        ]
      },
      {
        name: 'Big Cannon',
        tiers: [
          up('Bow Cannon', 240, 'Every 3rd volley adds a cannonball that does 3 times the damage and bursts 50 wide.', t => { t.special = { every: 3, kind: 'shell', count: 1, mult: 3, splash: 50 }; }),
          up('Iron Shot', 410, '+10 damage. Ignores 40% of armor.', t => { t.dmg += 10; most(t, 'armorPierce', 0.4); }),
          up('Twin Cannons', 960, 'Every 2nd volley adds two cannonballs that do 3 times the damage and burst 60 wide.', t => { t.special = { every: 2, kind: 'shell', count: 2, mult: 3, splash: 60 }; }),
          up('Broadside', 2100, '+20 damage. New ability: Broadside.', t => { t.dmg += 20; t.abilityId = 'broadside'; }),
          up('Ironclad', 5600, '+55 damage, and 80% more damage to elites and bosses. Every volley adds two cannonballs that do 3 times the damage and burst 84 wide. Stuns for 0.8s.', t => { t.dmg += 55; t.eliteBonus += 0.8; t.stunDur = 0.8; t.special = { every: 1, kind: 'shell', count: 2, mult: 3, splash: 84 }; })
        ]
      },
      {
        name: 'River Trade',
        tiers: [
          up('Lookout Mast', 180, '+35 range. Sees stealth.', t => { t.range += 35; t.seeStealth = true; }),
          up('Fish Market', 420, '60 more gold a round.', t => { t.waveGold += 60; }),
          up('Trade Route', 1150, '190 more gold a round. Upgrades of nearby towers cost 8% less.', t => { t.waveGold += 190; t.auraDiscount = 0.08; }),
          up('Harbour Bell', 2300, '220 more gold a round. Nearby towers fire 20% faster.', t => { t.waveGold += 220; t.auraSpeed = 0.20; }),
          up('Flagship', 5400, '+60 range, 480 more gold a round. Nearby towers fire 32% faster, do 22% more damage and see stealth.', t => { t.range += 60; t.waveGold += 480; t.auraSpeed = 0.32; t.auraDmg = 0.22; t.auraStealth = true; })
        ]
      }
    ]
  },

  pilot: {
    id: 'pilot', name: 'Pilot Cat', short: 'Pilot', role: 'Plane that circles and shoots', cat: 'construct',
    cost: 780, range: 118, rate: 2.0, dmg: 22, dmgType: 'kinetic', pierce: 3, projSpeed: 640,
    isPlane: true, flightR: 105, planeSpeed: 165,
    radius: 22, color: '#c8d4dc', accent: '#e2574a', desc: 'Its plane circles the runway and shoots at whatever is near the plane.',
    paths: [
      {
        name: 'More Guns',
        tiers: [
          up('Second Gun', 320, 'Shoots 2 shots at a time.', t => { t.multiShot = 2; }),
          up('Fast Belts', 430, 'Fires 30% faster.', t => { t.rate *= 1.3; }),
          up('Wing Guns', 1100, 'Every 3rd volley fires 12 shots in all directions as well.', t => { t.special = { every: 3, kind: 'burst', count: 12, mult: 1 }; }),
          up('Dive Ace', 2400, '+14 damage. Fires 25% faster. New ability: Strafing Run.', t => { t.dmg += 14; t.rate *= 1.25; t.abilityId = 'strafe_run'; }),
          up('Sky Fortress', 6500, '+42 damage, 4 shots at a time, ignores 50% of armor. Fires 45% faster. Every 2nd volley fires 18 shots in all directions as well.', t => { t.dmg += 42; t.multiShot = 4; t.rate *= 1.45; t.armorPierce = 0.5; t.special = { every: 2, kind: 'burst', count: 18, mult: 1 }; })
        ]
      },
      {
        name: 'Bomb Bay',
        tiers: [
          up('Small Bombs', 350, 'Drops a bomb on enemies below every 2.2s that does 60 damage and bursts 46 wide.', t => { t.bombs = { cd: 2.2, dmg: 60, r: 46 }; }),
          up('Quick Release', 430, 'Drops a bomb every 1.5s.', t => { t.bombs = { cd: 1.5, dmg: 60, r: 46 }; }),
          up('Fire Bombs', 1150, 'Bombs do 110 damage and leave fire for 3.5s that does 30 damage a second.', t => { t.bombs = { cd: 1.5, dmg: 110, r: 50, fire: 30 }; }),
          up('Carpet Run', 2600, 'Bombs do 180 damage and burst 60 wide. New ability: Bombing Run.', t => { t.bombs = { cd: 1.4, dmg: 180, r: 60, fire: 40 }; t.abilityId = 'bomb_run'; }),
          up('Sunfall Bomber', 6800, 'Drops a bomb every 1s that does 460 damage and bursts 88 wide, and 60% more damage to elites and bosses.', t => { t.bombs = { cd: 1.0, dmg: 460, r: 88, fire: 90 }; t.eliteBonus += 0.6; })
        ]
      },
      {
        name: 'Clever Flying',
        tiers: [
          up('Goggles', 240, '+20 range. Sees stealth.', t => { t.range += 20; t.seeStealth = true; }),
          up('Tail Wind', 380, 'Flies 25% faster, in a circle 45 wider.', t => { t.planeSpeed *= 1.25; t.flightR += 45; }),
          up('Autopilot', 950, '+20 damage. The plane leaves its circle and follows the enemies it aims for, anywhere on the map.', t => { t.dmg += 20; t.autopilot = true; }),
          up('Homing Shots', 2100, '+30 damage. Fires 50% faster. Shots follow their target.', t => { t.dmg += 30; t.rate *= 1.5; t.homing = true; }),
          up('Wing Leader', 6200, '+75 damage. Two more planes fly beside it with the same guns.', t => { t.dmg += 75; t.wingmen = 2; })
        ]
      }
    ]
  }
};

/** Shop order: the order in which the towers unlock. */
export const TOWER_ORDER = [
  'marksman', 'hedgehog', 'artillery', 'cryomancer', 'sniper', 'engineer', 'pyromancer', 'refinery', 'tesla', 'gunboat',
  'alchemist', 'commander', 'pilot', 'ranger', 'trapper', 'assassin', 'medic', 'warden', 'sunweaver', 'summoner', 'chronomancer'
];

// Keys follow the shop: 1 to 0, then the free letters (F, M and P already do something else)
'1234567890QWERTYUIOAS'.split('').forEach((key, i) => { TOWER_DEFS[TOWER_ORDER[i]].hotkey = key; });

export const TOWER_LIST = TOWER_ORDER.map(id => TOWER_DEFS[id]);
