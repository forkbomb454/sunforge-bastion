// The 18 towers, their upgrades, and the pairs that help each other.

export const SYNERGY_DEFS = [
  {
    id: 'thermal_fracture', name: 'Thermal Fracture', pair: ['cryomancer', 'pyromancer'], color: '#f28b3b',
    desc: 'Thermal hits on chilled/frozen enemies detonate brittle fractures (+25% bonus thermal damage).'
  },
  {
    id: 'kill_zone', name: 'Kill-Zone Telemetry', pair: ['commander', 'sniper'], color: '#3fd4c2',
    desc: 'Sniper in Commander aura gains +25% damage and guaranteed stealth lock.'
  },
  {
    id: 'conductive_corrosion', name: 'Conductive Corrosion', pair: ['alchemist', 'tesla'], color: '#f5cb3b',
    desc: 'Voltaic arcs deal +30% damage to poisoned enemies and refresh poison stacks.'
  },
  {
    id: 'automated_logistics', name: 'Automated Logistics', pair: ['engineer', 'refinery'], color: '#f2b830',
    desc: 'Refinery outputs +20% more gold and Engineer deploys turrets 20% faster.'
  },
  {
    id: 'temporal_ward', name: 'Temporal Ward', pair: ['chronomancer', 'medic'], color: '#5ad1f5',
    desc: 'Medic clears jams 40% faster, and Chrono-Freeze gets an extra burst.'
  },
  {
    id: 'guild_monopoly', name: 'Guild Monopoly', pair: ['refinery', 'trapper'], color: '#e6b84c',
    desc: 'Trapper mines and bounties yield +25% extra gold per detonation.'
  },
  {
    id: 'aerial_supremacy', name: 'Aerial Supremacy', pair: ['ranger', 'commander'], color: '#7ac460',
    desc: 'Ranger deals +35% damage against flying enemies and gains +18% fire rate.'
  },
  {
    id: 'execution_protocol', name: 'Execution Protocol', pair: ['assassin', 'alchemist'], color: '#e85d75',
    desc: 'Assassin deals +30% damage against poisoned/weakened enemies with +12% armor pierce.'
  },
  {
    id: 'prismatic_focus', name: 'Prismatic Focus', pair: ['sunweaver', 'cryomancer'], color: '#7ce8ff',
    desc: 'Refracted sunbeams deal +30% bonus damage to chilled/frozen targets.'
  },
  {
    id: 'seismic_artillery', name: 'Seismic Artillery', pair: ['warden', 'artillery'], color: '#f28b3b',
    desc: 'Artillery gains +18% splash radius and +28% damage against stunned or slowed enemies.'
  }
];

export const TOWER_DEFS = {
  marksman: {
    id: 'marksman', name: 'Vanguard Marksman', short: 'Marksman', cat: 'ballistics', hotkey: '1',
    cost: 180, range: 132, rate: 1.55, dmg: 14, dmgType: 'kinetic', pierce: 2, projSpeed: 610,
    radius: 17, color: '#2b6cb0', accent: '#f5cb3b', desc: 'A steady rifleman. Cheap, and never a bad choice.',
    paths: [
      {
        name: 'Rapid Volley',
        tiers: [
          { name: 'Twin Springs', cost: 110, desc: '+28% attack speed.', apply: t => { t.rate *= 1.28; } },
          { name: 'Split Chamber', cost: 210, desc: 'Fires 2 angled bolts per volley.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.14; } },
          { name: 'Gatling Receiver', cost: 480, desc: 'Fires 3-bolt bursts at +35% fire rate.', apply: t => { t.multiShot = Math.max(t.multiShot, 3); t.rate *= 1.35; t.spread = 0.17; } },
          { name: 'Hyper-Spool', cost: 1150, desc: 'Fires 4 bolts, 40% faster. New ability: Overdrive Volley.', apply: t => { t.multiShot = 4; t.rate *= 1.4; t.abilityId = 'volley_surge'; } },
          { name: 'Apex Tempest Repeater', cost: 3400, desc: '6 piercing bolts at a time, at tremendous speed, with extra armor shred.', apply: t => { t.multiShot = 6; t.rate *= 1.55; t.dmg += 14; t.pierce += 2; t.armorPierce = Math.max(t.armorPierce, 0.35); t.spread = 0.22; } }
        ]
      },
      {
        name: 'Heavy Caliber',
        tiers: [
          { name: 'Barbed Bolts', cost: 120, desc: '+2 pierce and +6 damage.', apply: t => { t.pierce += 2; t.dmg += 6; } },
          { name: 'Scope Mount', cost: 230, desc: '+34 range and stealth detection.', apply: t => { t.range += 34; t.seeStealth = true; } },
          { name: 'Javelin Rounds', cost: 520, desc: 'High-mass bolts shred armor (+45% pierce) and deal +22 damage.', apply: t => { t.dmg += 22; t.pierce += 3; t.armorPierce = Math.max(t.armorPierce, 0.45); } },
          { name: 'Siege Lance', cost: 1280, desc: 'Crits every 4th shot for 2.5x damage; +35% against elites.', apply: t => { t.critChance = Math.max(t.critChance, 0.25); t.eliteBonus += 0.35; t.dmg += 26; } },
          { name: 'Solar Rail-Arbalest', cost: 3800, desc: 'Bolts break the sound barrier. Every hit sends out a shockwave.', apply: t => { t.dmg += 85; t.pierce += 8; t.armorPierce = 0.85; t.splashRadius = 42; t.dmgType = 'explosive'; t.projSpeed = 900; } }
        ]
      },
      {
        name: 'Skirmisher',
        tiers: [
          { name: 'Ricochet Tips', cost: 115, desc: 'Bolts bounce between nearby targets (+15% bolt speed).', apply: t => { t.ricochet = Math.max(t.ricochet, 2); t.projSpeed *= 1.15; } },
          { name: 'Tactical Sight', cost: 240, desc: 'Reveals stealth enemies within range and +12% gold on kill.', apply: t => { t.seeStealth = true; t.revealAura = true; t.killGoldBonus += 0.12; } },
          { name: 'Shrapnel Fan', cost: 510, desc: 'Hits split into 2 light secondary darts and +2 ricochets.', apply: t => { t.ricochet = Math.max(t.ricochet, 4); t.splitDarts = 2; t.dmg += 8; } },
          { name: 'Bounty Hunter', cost: 1220, desc: 'Deals +40% damage to marked/fast targets; +30% kill gold.', apply: t => { t.killGoldBonus += 0.30; t.eliteBonus += 0.25; t.range += 28; } },
          { name: 'Eclipse Fan-Master', cost: 3500, desc: 'Twin turrets at its sides never stop firing golden ricochets.', apply: t => { t.ricochet = 7; t.splitDarts = 4; t.multiShot = Math.max(t.multiShot, 3); t.rate *= 1.45; t.dmg += 30; t.seeStealth = true; t.revealAura = true; } }
        ]
      }
    ]
  },

  artillery: {
    id: 'artillery', name: 'Siege Artillery', short: 'Artillery', cat: 'ballistics', hotkey: '2',
    cost: 420, range: 162, rate: 0.62, dmg: 38, dmgType: 'explosive', pierce: 1, projSpeed: 380, splashRadius: 56,
    radius: 20, color: '#8f4f28', accent: '#f28b3b', desc: 'A mortar. Its shells hit groups and crack armor.',
    paths: [
      {
        name: 'Cluster Ordnance',
        tiers: [
          { name: 'Packed Powder', cost: 200, desc: '+18 splash radius and +12 damage.', apply: t => { t.splashRadius += 18; t.dmg += 12; } },
          { name: 'Sub-Munitions', cost: 380, desc: 'Shells burst into 3 bomblets on impact.', apply: t => { t.clusterCount = Math.max(t.clusterCount, 3); } },
          { name: 'Shockwave Mortar', cost: 780, desc: 'Heavy blast stuns non-bosses for 0.9s and +38 damage.', apply: t => { t.dmg += 38; t.stunDur = Math.max(t.stunDur, 0.9); t.splashRadius += 16; } },
          { name: 'Carpet Battery', cost: 1680, desc: '6 bomblets per shell. New ability: Rolling Barrage.', apply: t => { t.clusterCount = 6; t.rate *= 1.25; t.abilityId = 'carpet_barrage'; } },
          { name: 'Sovereign Sky-Howitzer', cost: 4800, desc: 'Each shell scatters 10 fire bomblets that break armor and shields.', apply: t => { t.clusterCount = 10; t.dmg += 140; t.splashRadius += 38; t.burnDps = Math.max(t.burnDps, 24); t.stunDur = Math.max(t.stunDur, 1.4); } }
        ]
      },
      {
        name: 'Bunker Buster',
        tiers: [
          { name: 'Shaped Charge', cost: 220, desc: '+45% bonus damage against armored and shielded.', apply: t => { t.armorPierce = Math.max(t.armorPierce, 0.55); t.eliteBonus += 0.25; } },
          { name: 'Long Tube', cost: 360, desc: '+50 range and faster shell velocity.', apply: t => { t.range += 50; t.projSpeed *= 1.35; } },
          { name: 'Titan Shells', cost: 860, desc: '+60% damage against elites and bosses; strips shields.', apply: t => { t.dmg += 55; t.eliteBonus += 0.60; t.shieldMult = Math.max(t.shieldMult, 1.8); } },
          { name: 'Seismic Cannon', cost: 1850, desc: 'Ignores armor completely and weakens blasted enemies (+25% damage taken).', apply: t => { t.armorPierce = 1.0; t.weakenDur = Math.max(t.weakenDur, 4.0); t.dmg += 70; } },
          { name: 'Colossus Siege Engine', cost: 5200, desc: 'Rail shells that hurt bosses most and strip shields in the blast.', apply: t => { t.dmg += 260; t.range += 90; t.eliteBonus += 1.0; t.shieldMult = 2.6; t.weakenStrong = true; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Napalm Battery',
        tiers: [
          { name: 'Thermal Fuse', cost: 190, desc: 'Blasts ignite enemies for 10 burn damage a second.', apply: t => { t.burnDps = Math.max(t.burnDps, 10); } },
          { name: 'Loader Crew', cost: 340, desc: '+30% fire rate and +10% projectile speed.', apply: t => { t.rate *= 1.3; t.projSpeed *= 1.1; } },
          { name: 'Scorch Craters', cost: 720, desc: 'Leaves burning pools on the ground for 3.5s.', apply: t => { t.poolType = 'fire'; t.poolDur = 3.5; t.poolDps = 26; } },
          { name: 'Airburst Flak', cost: 1550, desc: 'Hits flying enemies at +65% damage and reveals stealth on blast.', apply: t => { t.antiAirBonus += 0.65; t.seeStealth = true; t.revealOnHit = true; t.rate *= 1.25; } },
          { name: 'Inferno Star-Cannon', cost: 4500, desc: 'Rapid salvos turn the whole road into magma.', apply: t => { t.rate *= 1.65; t.dmg += 95; t.poolType = 'fire'; t.poolDur = 6.0; t.poolDps = 68; t.burnDps = 55; t.dmgType = 'thermal'; } }
        ]
      }
    ]
  },

  cryomancer: {
    id: 'cryomancer', name: 'Glacial Cryomancer', short: 'Cryo', cat: 'elemental', hotkey: '3',
    cost: 290, range: 112, rate: 0.92, dmg: 12, dmgType: 'cryo', pierce: 6, canPlaceWater: true,
    isPulse: true, slowFactor: 0.35, slowDur: 2.2,
    radius: 17, color: '#2b7a9e', accent: '#9ae8ff', desc: 'Pulses frost that slows and freezes groups. Can stand on water.',
    paths: [
      {
        name: 'Permafrost Shatter',
        tiers: [
          { name: 'Deep Chill', cost: 160, desc: 'Increases slow to 50% and chill duration +1.2s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.50); t.slowDur += 1.2; } },
          { name: 'Ice Shards', cost: 310, desc: 'Adds full 1.1s freeze on non-boss targets.', apply: t => { t.freezeDur = Math.max(t.freezeDur, 1.1); t.dmg += 10; } },
          { name: 'Brittle Fracture', cost: 680, desc: 'Frozen/chilled enemies take +50% kinetic and explosive damage.', apply: t => { t.brittleBonus = Math.max(t.brittleBonus, 0.50); t.freezeDur = Math.max(t.freezeDur, 1.5); } },
          { name: 'Glacier Spike', cost: 1450, desc: 'Spikes of ice hit frozen enemies anywhere. New ability: Frost Nova.', apply: t => { t.globalShatter = true; t.dmg += 35; t.abilityId = 'frost_nova'; } },
          { name: 'Winter Monarch Spire', cost: 4200, desc: 'A huge aura freezes even armored packs. Frozen enemies take 80% more damage.', apply: t => { t.range += 52; t.brittleBonus = 0.80; t.freezeDur = 2.4; t.dmg += 85; t.ignoreImmunity = true; t.rate *= 1.3; } }
        ]
      },
      {
        name: 'Arctic Tempest',
        tiers: [
          { name: 'Wide Gale', cost: 155, desc: '+28 aura radius.', apply: t => { t.range += 28; } },
          { name: 'Frostbite Wind', cost: 300, desc: 'Pulses strip shields and detect stealth.', apply: t => { t.seeStealth = true; t.shieldMult = Math.max(t.shieldMult, 1.5); } },
          { name: 'Blizzard Aura', cost: 640, desc: 'Continuous cold field slows enemies 62% and deals steady damage.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.62); t.rate *= 1.4; t.dmg += 14; } },
          { name: 'Cryo-Stasis', cost: 1500, desc: 'Bosses chilled +45% stronger and weakens all targets in range.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.bossChill = true; t.range += 26; } },
          { name: 'Absolute Borealis', cost: 4400, desc: 'Everything around it freezes and loses armor and stealth.', apply: t => { t.range += 60; t.slowFactor = 0.78; t.weakenStrong = true; t.dmg += 55; t.armorPierce = 0.7; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Icicle Lancer',
        tiers: [
          { name: 'Spear Cast', cost: 170, desc: 'Switches to high-velocity piercing cryo spears (+30 range).', apply: t => { t.isPulse = false; t.range += 38; t.projSpeed = 580; t.pierce = 4; t.dmg += 10; } },
          { name: 'Rapid Freeze', cost: 315, desc: '+35% fire rate.', apply: t => { t.rate *= 1.35; } },
          { name: 'Triple Lance', cost: 690, desc: 'Fires 3 homing-assisted icicles that crack flying armor.', apply: t => { t.multiShot = Math.max(t.multiShot, 3); t.spread = 0.16; t.antiAirBonus += 0.45; } },
          { name: 'Refraction Prism', cost: 1520, desc: 'Icicles shatter into 3 fragments on hit; +28 damage.', apply: t => { t.splitDarts = 3; t.dmg += 28; t.range += 30; } },
          { name: 'Sub-Zero Rail-Obelisk', cost: 4300, desc: 'Two piercing beams of cold cut across lanes and slow even titans.', apply: t => { t.multiShot = 5; t.dmg += 90; t.pierce = 10; t.freezeDur = Math.max(t.freezeDur, 1.4); t.ignoreImmunity = true; t.rate *= 1.4; } }
        ]
      }
    ]
  },

  engineer: {
    id: 'engineer', name: 'Brass Engineer', short: 'Engineer', cat: 'construct', hotkey: '4',
    cost: 380, range: 138, rate: 1.25, dmg: 13, dmgType: 'kinetic', pierce: 2, projSpeed: 540,
    turretCd: 6.8, maxTurrets: 2,
    radius: 18, color: '#9c6c22', accent: '#ffe169', desc: 'Builds small sentry turrets around itself.',
    paths: [
      {
        name: 'Sentry Foundry',
        tiers: [
          { name: 'Fast Assembly', cost: 180, desc: 'Builds turrets 25% faster (+1 max turret).', apply: t => { t.turretCd *= 0.75; t.maxTurrets += 1; } },
          { name: 'Dual Barrels', cost: 340, desc: 'Turrets gain +45% fire rate and +6 damage.', apply: t => { t.turretPower = (t.turretPower || 1) + 0.45; } },
          { name: 'Elemental Kits', cost: 780, desc: 'Spawns specialized cryo, voltaic and thermal turrets.', apply: t => { t.elementalTurrets = true; t.maxTurrets += 1; } },
          { name: 'Turret Fabricator', cost: 1650, desc: 'Up to 6 heavy turrets at once. New ability: Overclock Boost.', apply: t => { t.maxTurrets = Math.max(t.maxTurrets, 6); t.turretCd *= 0.7; t.abilityId = 'overclock'; } },
          { name: 'Grand Automaton Works', cost: 4900, desc: 'Builds plasma sentries with explosive, piercing beams.', apply: t => { t.maxTurrets = 8; t.turretPower = 3.2; t.turretCd = 2.8; t.elementalTurrets = true; t.dmg += 40; } }
        ]
      },
      {
        name: 'Field Mechanics',
        tiers: [
          { name: 'Riveter Range', cost: 165, desc: '+30 range and +2 pierce on rivet gun.', apply: t => { t.range += 30; t.pierce += 2; } },
          { name: 'De-Cloak Foam', cost: 330, desc: 'Strips stealth and sprays slowing foam onto enemies.', apply: t => { t.seeStealth = true; t.revealOnHit = true; t.slowFactor = Math.max(t.slowFactor, 0.30); t.slowDur = Math.max(t.slowDur, 2.2); } },
          { name: 'Overcharge Wrench', cost: 740, desc: 'Buffs adjacent towers +12% attack speed and repairs jams.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.12); t.antiJam = true; } },
          { name: 'Aegis Relay', cost: 1580, desc: 'Restores +4 ward per wave and strengthens buff aura to +22%.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.wardPerWave = (t.wardPerWave || 0) + 4; } },
          { name: 'Ultraboost Dynamo', cost: 4600, desc: 'Nearby towers gain 42% speed and 15% damage, and cannot be jammed.', apply: t => { t.auraSpeed = 0.42; t.auraDmg = Math.max(t.auraDmg, 0.15); t.range += 45; t.wardPerWave = (t.wardPerWave || 0) + 10; } }
        ]
      },
      {
        name: 'Scrap Harvester',
        tiers: [
          { name: 'Heavy Rivets', cost: 170, desc: '+10 damage and armor pierce 25%.', apply: t => { t.dmg += 10; t.armorPierce = Math.max(t.armorPierce, 0.25); } },
          { name: 'Magnet Drone', cost: 360, desc: 'Deploys a Scrap Drone that awards +25% bonus gold inside range.', apply: t => { t.harvesterBonus = (t.harvesterBonus || 0) + 0.25; } },
          { name: 'Nail Trap', cost: 720, desc: 'Periodically drops piercing steel caltrops onto the nearest lane.', apply: t => { t.dropMines = true; t.mineDmg = 45; t.mineCd = 4.2; } },
          { name: 'Salvage Rig', cost: 1620, desc: 'Generates +90 gold per wave and doubles trap payload.', apply: t => { t.waveGold += 90; t.mineDmg = 95; t.harvesterBonus += 0.25; } },
          { name: 'Bastion Foundry Titan', cost: 4700, desc: 'A walking harvester that drops cluster mines and earns 320 gold a wave.', apply: t => { t.waveGold += 320; t.mineDmg = 210; t.mineCd = 2.4; t.dmg += 70; t.maxTurrets += 2; } }
        ]
      }
    ]
  },

  alchemist: {
    id: 'alchemist', name: 'Plague Alchemist', short: 'Alchemist', cat: 'elemental', hotkey: '5',
    cost: 340, range: 132, rate: 0.88, dmg: 14, dmgType: 'arcane', pierce: 4, projSpeed: 420, splashRadius: 36,
    poisonDps: 9, poisonDur: 3.5,
    radius: 17, color: '#3b7a4b', accent: '#a8f05b', desc: 'Throws acid that melts armor and stops healing.',
    paths: [
      {
        name: 'Tonic Brewmaster',
        tiers: [
          { name: 'Potent Draught', cost: 190, desc: 'Periodically buffs nearest tower (+12% damage, +10% speed).', apply: t => { t.brewPower = 1; } },
          { name: 'Lead Dissolver', cost: 360, desc: 'Flasks strip enemy shields and weaken targets (+25% damage taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.2); t.shieldMult = 1.6; } },
          { name: 'War Stimulant', cost: 820, desc: 'Buffs nearby towers +20% damage, +18% speed and +18 range.', apply: t => { t.brewPower = 2; t.auraDmg = Math.max(t.auraDmg, 0.20); t.auraSpeed = Math.max(t.auraSpeed, 0.18); t.auraRange = Math.max(t.auraRange, 18); } },
          { name: 'Permanent Elixir', cost: 1900, desc: 'Stronger buff aura (+28% damage, +24% speed, armor pierce +20%).', apply: t => { t.brewPower = 3; t.auraDmg = Math.max(t.auraDmg, 0.28); t.auraSpeed = Math.max(t.auraSpeed, 0.24); t.auraPierce = 0.20; } },
          { name: 'Philosopher Catalyst', cost: 5100, desc: 'Nearby towers gain 50% damage, 35% speed and stealth sight.', apply: t => { t.auraDmg = 0.50; t.auraSpeed = 0.35; t.auraRange = 36; t.auraStealth = true; t.range += 40; } }
        ]
      },
      {
        name: 'Venom Chemist',
        tiers: [
          { name: 'Concentrated Acid', cost: 165, desc: '+8 poison damage a second and +1.5s duration.', apply: t => { t.poisonDps += 8; t.poisonDur += 1.5; } },
          { name: 'Wide Flasks', cost: 310, desc: '+22 splash radius and faster throws.', apply: t => { t.splashRadius += 22; t.rate *= 1.2; } },
          { name: 'Blight Puddles', cost: 720, desc: 'Flasks leave corrosive acid pools melting armor on the road.', apply: t => { t.poolType = 'acid'; t.poolDur = 4.0; t.poolDps = 22; } },
          { name: 'Plague Tonic', cost: 1580, desc: '+26 poison damage a second. New ability: Pandemic Surge.', apply: t => { t.poisonDps += 26; t.weakenStrong = true; t.abilityId = 'acid_surge'; } },
          { name: 'Sovereign Miasma', cost: 4400, desc: 'Poisoned enemies explode when they die and infect the rest.', apply: t => { t.poisonDps += 65; t.poolDur = 6.5; t.poolDps = 58; t.deathBlast = 75; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Gold Transmuter',
        tiers: [
          { name: 'Brass Dust', cost: 180, desc: 'Poisoned kills award +25% bonus gold.', apply: t => { t.killGoldBonus += 0.25; } },
          { name: 'Rapid Decant', cost: 325, desc: '+30% throw rate and +28 range.', apply: t => { t.rate *= 1.3; t.range += 28; } },
          { name: 'Lead-to-Gold', cost: 760, desc: 'Transmutes basic enemies into +18 instant bonus gold bursts.', apply: t => { t.transmuteGold = 18; t.killGoldBonus += 0.35; } },
          { name: 'Midas Flask', cost: 1640, desc: 'Hits grant gold on elites and doubles splash radius.', apply: t => { t.transmuteGold = 38; t.splashRadius += 28; t.dmg += 28; } },
          { name: 'Arch-Alchemist of Sol', cost: 4600, desc: 'Turns armor into gold and shatters what is left with arcane damage.', apply: t => { t.transmuteGold = 75; t.dmg += 110; t.armorPierce = 1.0; t.rate *= 1.5; t.weakenStrong = true; } }
        ]
      }
    ]
  },

  commander: {
    id: 'commander', name: 'Banner Commander', short: 'Commander', cat: 'tactical', hotkey: '6',
    cost: 520, range: 148, rate: 0, dmg: 0, dmgType: 'kinetic',
    auraRange: 10, auraSpeed: 0.14, auraDmg: 0.08,
    radius: 20, color: '#1f7a73', accent: '#f2b830', desc: 'Makes every tower around it better: speed, stealth sight, prices.',
    paths: [
      {
        name: 'War Logistics',
        tiers: [
          { name: 'Extended Banner', cost: 240, desc: '+36 command aura radius.', apply: t => { t.range += 36; } },
          { name: 'Drill Sergeants', cost: 440, desc: '+18% attack speed aura and +10% damage aura.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.24); t.auraDmg = Math.max(t.auraDmg, 0.14); } },
          { name: 'Primary Munitions', cost: 920, desc: 'Grants +2 pierce and +18% range to nearby Ballistic towers.', apply: t => { t.auraPierce = 2; t.auraRange = 28; } },
          { name: 'Grand War Horn', cost: 1950, desc: 'New ability, Rally Call: every tower fires 50% faster for 7s.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.30); t.abilityId = 'rally_call'; } },
          { name: 'Imperial Citadel Standard', cost: 5200, desc: 'Its aura gives 45% speed, 32% damage, 4 pierce and 40 range.', apply: t => { t.range += 60; t.auraSpeed = 0.45; t.auraDmg = 0.32; t.auraPierce = 4; t.auraRange = 40; } }
        ]
      },
      {
        name: 'Radar Intelligence',
        tiers: [
          { name: 'Signal Horn', cost: 230, desc: '+15% aura range and faster projectile speeds.', apply: t => { t.range += 22; t.auraRange = Math.max(t.auraRange, 22); } },
          { name: 'Eagle Radar', cost: 480, desc: 'Every tower in range gains full stealth detection.', apply: t => { t.auraStealth = true; t.seeStealth = true; } },
          { name: 'Phase Breaker', cost: 980, desc: 'Allows nearby towers to pierce elemental immunities.', apply: t => { t.auraIgnoreImm = true; } },
          { name: 'Aegis Shield Link', cost: 2100, desc: 'Halves jam duration on nearby towers and grants +15% ability cooldown reduction.', apply: t => { t.auraAntiJam = true; t.auraCdMult = 0.85; } },
          { name: 'Homeland Bastion Relay', cost: 5400, desc: 'Every tower on the map sees stealth, ignores jams and does 12% more to bosses.', apply: t => { t.auraIgnoreImm = true; t.auraStealth = true; t.auraAntiJam = true; t.globalStealth = true; t.auraDmg = Math.max(t.auraDmg, 0.25); } }
        ]
      },
      {
        name: 'Quartermaster',
        tiers: [
          { name: 'Bulk Discount', cost: 250, desc: 'Towers in range receive -10% upgrade cost discount.', apply: t => { t.auraDiscount = Math.max(t.auraDiscount, 0.10); } },
          { name: 'Guild Charter', cost: 460, desc: 'Increases upgrade discount to -18% and +10% kill gold.', apply: t => { t.auraDiscount = Math.max(t.auraDiscount, 0.18); t.auraGold = 0.10; } },
          { name: 'Tax Collector', cost: 940, desc: 'Generates +95 gold a wave for every 3 allied towers nearby.', apply: t => { t.townTax = 32; } },
          { name: 'Royal Mint Office', cost: 2050, desc: '+25% kill gold inside aura and +180 flat gold per wave.', apply: t => { t.auraGold = 0.25; t.waveGold += 180; } },
          { name: 'Golden Hegemony', cost: 5600, desc: 'Nearby Refineries earn 50% more, and it brings in 520 gold a wave itself.', apply: t => { t.waveGold += 520; t.auraGold = 0.45; t.auraDiscount = 0.24; t.townTax = 70; } }
        ]
      }
    ]
  },

  sniper: {
    id: 'sniper', name: 'Rail Sniper', short: 'Sniper', cat: 'ballistics', hotkey: '7',
    cost: 310, range: 980, rate: 0.68, dmg: 30, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    radius: 16, color: '#394f45', accent: '#f5cb3b', desc: 'Hits anything, anywhere on the map, at once.',
    paths: [
      {
        name: 'Anti-Titan Rail',
        tiers: [
          { name: 'Heavy Slugs', cost: 200, desc: '+28 damage and 40% armor pierce.', apply: t => { t.dmg += 28; t.armorPierce = Math.max(t.armorPierce, 0.40); } },
          { name: 'Thermal Scope', cost: 380, desc: 'Full stealth sight and +25% crit chance.', apply: t => { t.seeStealth = true; t.critChance = Math.max(t.critChance, 0.25); } },
          { name: 'Armor-Piercing Rail', cost: 940, desc: 'Ignores armor; +90 damage and +50% against elites.', apply: t => { t.dmg += 90; t.armorPierce = 1.0; t.eliteBonus += 0.50; } },
          { name: 'Maiming Shot', cost: 2200, desc: 'Stuns bosses/elites briefly and weakens target (+35% damage taken).', apply: t => { t.dmg += 140; t.stunDur = Math.max(t.stunDur, 1.4); t.weakenDur = Math.max(t.weakenDur, 4.0); } },
          { name: 'Titan-Killer Gauss', cost: 6400, desc: '520 damage a shot. Stuns and marks anything, even Solaris Eclipse.', apply: t => { t.dmg += 340; t.eliteBonus += 1.2; t.weakenStrong = true; t.ignoreImmunity = true; t.stunDur = 1.8; } }
        ]
      },
      {
        name: 'Shock Carbine',
        tiers: [
          { name: 'Night Optics', cost: 185, desc: 'Reveals stealth targets everywhere on hit.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Shrapnel Core', cost: 370, desc: 'Hits emit an explosive burst hitting 30px splash.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 36); t.dmgType = 'explosive'; } },
          { name: 'Bouncing Bullet', cost: 880, desc: 'Shots ricochet instantaneously to 3 more enemies.', apply: t => { t.ricochet = Math.max(t.ricochet, 3); t.dmg += 24; } },
          { name: 'Supply Drop', cost: 1950, desc: 'New ability, Tactical Air-Drop: 350 gold straight away.', apply: t => { t.ricochet = 5; t.abilityId = 'supply_drop'; } },
          { name: 'Elite Overwatcher', cost: 5200, desc: '7 explosive ricochets, 75% faster. All Snipers fire 22% faster.', apply: t => { t.ricochet = 7; t.rate *= 1.75; t.dmg += 55; t.splashRadius = 48; } }
        ]
      },
      {
        name: 'Auto-Marksman',
        tiers: [
          { name: 'Quick Bolt', cost: 195, desc: '+42% attack speed.', apply: t => { t.rate *= 1.42; } },
          { name: 'Stabilizer Bipod', cost: 360, desc: '+45% attack speed and faster target swap.', apply: t => { t.rate *= 1.45; } },
          { name: 'Semi-Auto Rifle', cost: 860, desc: '+60% speed and +18% crit chance.', apply: t => { t.rate *= 1.6; t.critChance = Math.max(t.critChance, 0.18); } },
          { name: 'Full-Auto Receiver', cost: 1920, desc: 'Doubles fire rate and adds bonus damage against low-health targets.', apply: t => { t.rate *= 1.85; t.executeMult = 1.45; } },
          { name: 'Sun-Fury Defender', cost: 5400, desc: 'Fully automatic. The fewer lives you have, the faster it fires.', apply: t => { t.rate *= 2.0; t.dmg += 42; t.armorPierce = 0.7; t.executeMult = 1.85; } }
        ]
      }
    ]
  },

  pyromancer: {
    id: 'pyromancer', name: 'Ember Pyromancer', short: 'Pyro', cat: 'elemental', hotkey: '8',
    cost: 320, range: 120, rate: 4.5, dmg: 6, dmgType: 'thermal', pierce: 4, isStream: true,
    burnDps: 8, burnDur: 3.0,
    radius: 17, color: '#a8361b', accent: '#ffba42', desc: 'Sweeps a stream of fire. The burn stacks.',
    paths: [
      {
        name: 'Dragon Breath',
        tiers: [
          { name: 'Hot Fuel', cost: 165, desc: '+10 burn damage a second and +25 range.', apply: t => { t.burnDps += 10; t.range += 25; } },
          { name: 'Napalm Gel', cost: 320, desc: 'Doubles flame pierce and +1.5s burn duration.', apply: t => { t.pierce += 4; t.burnDur += 1.5; } },
          { name: 'Wall of Flame', cost: 740, desc: 'Periodically ignites blazing pools across the lane.', apply: t => { t.poolType = 'fire'; t.poolDur = 4.2; t.poolDps = 28; } },
          { name: 'Solar Phoenix', cost: 1680, desc: 'Phoenix bursts. New ability: Meteor Shower.', apply: t => { t.dmg += 14; t.burnDps += 32; t.abilityId = 'meteor_shower'; } },
          { name: 'Sovereign Inferno', cost: 4800, desc: 'Three cones of magma melt armor and burn even fire-resistant enemies.', apply: t => { t.multiShot = 3; t.spread = 0.25; t.dmg += 26; t.burnDps = 85; t.poolDps = 75; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Sunbeam Prism',
        tiers: [
          { name: 'Focused Cone', cost: 175, desc: '+30% direct flame damage.', apply: t => { t.dmg *= 1.3; } },
          { name: 'Flash Blind', cost: 340, desc: 'Flames reveal stealth and slow burned enemies 18%.', apply: t => { t.seeStealth = true; t.revealOnHit = true; t.slowFactor = Math.max(t.slowFactor, 0.18); } },
          { name: 'Magma Lance', cost: 790, desc: 'Locks onto tough enemies with escalating heat beam (+200% ramp).', apply: t => { t.isBeam = true; t.dmg = 42; t.rate = 3.0; t.range += 40; } },
          { name: 'Crucible Ray', cost: 1820, desc: 'Armor-melting laser shreds shields and boss health rapidly.', apply: t => { t.dmg += 68; t.armorPierce = 0.9; t.eliteBonus += 0.55; } },
          { name: 'Helios Core Beam', cost: 5300, desc: 'A sunbeam that burns through boss shields and weakens whatever it touches.', apply: t => { t.dmg += 190; t.range += 70; t.weakenStrong = true; t.ignoreImmunity = true; t.eliteBonus += 0.85; } }
        ]
      },
      {
        name: 'Cinder Mortar',
        tiers: [
          { name: 'Spark Shot', cost: 160, desc: '+20 range and launches fireballs on impact.', apply: t => { t.range += 20; t.splashRadius = Math.max(t.splashRadius, 30); } },
          { name: 'Cinder Volley', cost: 330, desc: 'Fires twin ember orbs across range.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.18; } },
          { name: 'Ash Cloud', cost: 720, desc: 'Explosions apply weaken (+25% damage taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.burnDps += 14; } },
          { name: 'Pyre Ring', cost: 1620, desc: 'Emits radial ring of fire every 3s frying surrounding swarms.', apply: t => { t.fireRing = true; t.dmg += 18; t.pierce += 4; } },
          { name: 'Volcanic Archon', cost: 4600, desc: 'Rings of meteors, one after another. Best on crowded waves.', apply: t => { t.fireRing = true; t.multiShot = 4; t.splashRadius = 64; t.dmg += 52; t.burnDps += 50; } }
        ]
      }
    ]
  },

  tesla: {
    id: 'tesla', name: 'Tesla Coil', short: 'Tesla', cat: 'elemental', hotkey: '9',
    cost: 440, range: 130, rate: 1.05, dmg: 22, dmgType: 'voltaic', pierce: 1, canPlaceWater: true,
    chainCount: 4, isChain: true,
    radius: 18, color: '#2b4f78', accent: '#ffe169', desc: 'Lightning that jumps between enemies and does 2.2x damage to shields. Can stand on water.',
    paths: [
      {
        name: 'Chain Tempest',
        tiers: [
          { name: 'High Voltage', cost: 210, desc: '+2 chain bounces and +10 damage.', apply: t => { t.chainCount += 2; t.dmg += 10; } },
          { name: 'Arc Extender', cost: 390, desc: '+34 range and +20% attack speed.', apply: t => { t.range += 34; t.rate *= 1.2; } },
          { name: 'Superconductor', cost: 860, desc: 'Chains to 9 enemies and deals heavy shield shred.', apply: t => { t.chainCount = 9; t.dmg += 26; t.shieldMult = Math.max(t.shieldMult, 2.8); } },
          { name: 'Storm Spire', cost: 1880, desc: 'Hits stun briefly. New ability: Ball Lightning.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.45); t.abilityId = 'chain_surge'; } },
          { name: 'Zeus Sovereign Coil', cost: 5200, desc: 'Hits 16 targets, erases shields and strikes every flyer on the map.', apply: t => { t.chainCount = 16; t.dmg += 110; t.rate *= 1.4; t.globalAir = true; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'EMP Disruptor',
        tiers: [
          { name: 'Capacitor Bank', cost: 205, desc: 'Stuns non-bosses for 0.6s on chain hits.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.6); } },
          { name: 'Static Radar', cost: 375, desc: 'Detects stealth and cancels enemy shield healing.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Disruptor Surge', cost: 820, desc: 'Deals +70% damage against disruptors and strips shields instantly.', apply: t => { t.antiDisruptor = 1.7; t.dmg += 28; t.shieldMult = Math.max(t.shieldMult, 3.0); } },
          { name: 'Static Field', cost: 1760, desc: 'Pulses electric rings slowing nearby enemies 42%.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.42); t.slowDur = 2.0; t.range += 28; } },
          { name: 'Blackout Titan Coil', cost: 4900, desc: 'A wide EMP field switches off shields, jammers and stealth.', apply: t => { t.range += 60; t.stunDur = 1.3; t.weakenStrong = true; t.dmg += 85; t.auraAntiJam = true; } }
        ]
      },
      {
        name: 'Plasma Needle',
        tiers: [
          { name: 'Volt Step', cost: 195, desc: '+30% attack speed.', apply: t => { t.rate *= 1.3; } },
          { name: 'Twin Terminals', cost: 380, desc: 'Strikes 2 primary targets at once.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); } },
          { name: 'Magneto-Arc', cost: 840, desc: 'Ignores 60% armor and crits shielded enemies.', apply: t => { t.armorPierce = 0.60; t.dmg += 24; } },
          { name: 'Overload Core', cost: 1840, desc: '3 primary arcs with +40% crit chance.', apply: t => { t.multiShot = 3; t.critChance = 0.40; t.rate *= 1.25; } },
          { name: 'Aurora Rail-Array', cost: 5100, desc: '5 spears of lightning, very fast. Made for boss shields.', apply: t => { t.multiShot = 5; t.dmg += 95; t.rate *= 1.5; t.armorPierce = 1.0; t.eliteBonus += 0.65; } }
        ]
      }
    ]
  },

  refinery: {
    id: 'refinery', name: 'Solar Refinery', short: 'Refinery', cat: 'construct', hotkey: '0',
    cost: 680, range: 96, rate: 0, dmg: 0, dmgType: 'kinetic', canPlaceWater: true,
    isEconomy: true, waveGold: 95,
    radius: 21, color: '#9e7419', accent: '#ffe169', desc: 'Earns gold every wave. It does not fight.',
    paths: [
      {
        name: 'Minting Guild',
        tiers: [
          { name: 'Hot Crucibles', cost: 360, desc: '+65 gold per wave.', apply: t => { t.waveGold += 65; } },
          { name: 'Ingot Press', cost: 520, desc: '+85 gold per wave.', apply: t => { t.waveGold += 85; } },
          { name: 'Solar Smeltery', cost: 1450, desc: 'Drops high-value +340 gold a wave in glowing ingots.', apply: t => { t.waveGold += 340; } },
          { name: 'Bastion Treasury', cost: 3800, desc: '+680 gold a wave and +10 ward.', apply: t => { t.waveGold += 680; t.wardPerWave = 6; } },
          { name: 'Sunforge Central Mint', cost: 9200, desc: '1,850 gold a wave, and nearby Refineries earn 25% more.', apply: t => { t.waveGold += 1850; t.mintAura = 0.25; } }
        ]
      },
      {
        name: 'Compound Bank',
        tiers: [
          { name: 'Long Ledger', cost: 280, desc: '+30 gold a wave and +2% bank efficiency.', apply: t => { t.waveGold += 30; } },
          { name: 'Coin Vault', cost: 550, desc: 'Keeps its gold in a vault that grows 15% every wave.', apply: t => { t.isBank = true; t.bankBalance = t.bankBalance || 0; } },
          { name: 'Merchant Reserve', cost: 1400, desc: 'Expands vault cap to 12,000 and 18% interest/wave.', apply: t => { t.isBank = true; t.bankRate = 0.18; t.bankCap = 12000; } },
          { name: 'Sovereign Loan', cost: 3600, desc: 'New ability, Dividend Payout: 1,250 gold straight away.', apply: t => { t.isBank = true; t.bankCap = 18000; t.abilityId = 'bank_payout'; } },
          { name: 'Solarian Reserve', cost: 8800, desc: 'The vault holds 35,000, grows 24% a wave and pays out by itself.', apply: t => { t.isBank = true; t.bankRate = 0.24; t.bankCap = 35000; t.waveGold += 400; } }
        ]
      },
      {
        name: 'Auto-Salvager',
        tiers: [
          { name: 'Market Stall', cost: 290, desc: '+45 gold a wave and sells for +12% higher refund.', apply: t => { t.waveGold += 45; t.sellBonus = 0.12; } },
          { name: 'Scrap Magnet', cost: 560, desc: 'Boosts kill gold inside 170px by +22%.', apply: t => { t.auraGold = 0.22; t.range = 170; } },
          { name: 'Trade Exchange', cost: 1480, desc: '260 gold a wave, and 5 lives when you buy it.', apply: t => { t.waveGold += 260; t.grantLives = 5; } },
          { name: 'Sky Charter', cost: 3900, desc: '620 gold a wave, and every kill pays 20% more.', apply: t => { t.waveGold += 620; t.globalGoldMult = 0.20; } },
          { name: 'Grand Trade Citadel', cost: 9600, desc: '1,500 gold a wave and 15 ward for the core every wave.', apply: t => { t.waveGold += 1500; t.wardPerWave = 15; t.globalGoldMult = 0.35; } }
        ]
      }
    ]
  },

  // --- 6 UNLOCKABLE SPECIALIST TOWERS ---
  assassin: {
    id: 'assassin', name: 'Shadowblade Assassin', short: 'Assassin', cat: 'ballistics', hotkey: 'Q',
    cost: 370, range: 138, rate: 1.35, dmg: 34, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    seeStealth: true, critChance: 0.20,
    radius: 16, color: '#2b3642', accent: '#e85d75', desc: 'Sees stealth and lands heavy crits on single targets.',
    paths: [
      {
        name: 'Executioner',
        tiers: [
          { name: 'Honed Edge', cost: 195, desc: '+18 damage and +10% crit chance.', apply: t => { t.dmg += 18; t.critChance += 0.10; } },
          { name: 'Weakpoint Scan', cost: 390, desc: 'Marks enemies (+25% damage taken for 3.5s).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); } },
          { name: 'Vital Strike', cost: 860, desc: 'Deals +75% damage to elites, mini-bosses and bosses.', apply: t => { t.eliteBonus += 0.75; t.dmg += 35; } },
          { name: 'Headhunter', cost: 1850, desc: 'New ability, Mark for Death: an instant heavy blow to the strongest enemy.', apply: t => { t.executeMult = 1.9; t.abilityId = 'shadow_mark'; } },
          { name: 'Blade of the Eclipse', cost: 5200, desc: '45% of hits crit for 3x and ignore armor. A kill readies the next strike.', apply: t => { t.dmg += 185; t.critChance = 0.45; t.armorPierce = 1.0; t.eliteBonus += 1.1; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Twin Fang',
        tiers: [
          { name: 'Fleet Foot', cost: 185, desc: '+30% attack speed.', apply: t => { t.rate *= 1.3; } },
          { name: 'Thrown Kunai', cost: 360, desc: 'Throws 2 blades per volley.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.isHitscan = false; t.projSpeed = 680; } },
          { name: 'Venom Coating', cost: 790, desc: 'Blades apply 14 poison damage a second and stop healing.', apply: t => { t.poisonDps = Math.max(t.poisonDps, 14); t.poisonDur = 4.0; } },
          { name: 'Shadow Flurry', cost: 1740, desc: 'Throws 4 venom kunai at +30% speed.', apply: t => { t.multiShot = 4; t.rate *= 1.3; t.spread = 0.19; } },
          { name: 'Nightfall Cyclone', cost: 4800, desc: 'A fan of 7 poisoned, armor-piercing blades.', apply: t => { t.multiShot = 7; t.dmg += 48; t.poisonDps = 45; t.armorPierce = 0.7; t.rate *= 1.45; } }
        ]
      },
      {
        name: 'Contract Guild',
        tiers: [
          { name: 'Silent Step', cost: 175, desc: '+34 range and +20% kill gold.', apply: t => { t.range += 34; t.killGoldBonus += 0.20; } },
          { name: 'Shadow Snare', cost: 350, desc: 'Blinks/stealth targets hit take 40% slow.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.40); t.slowDur = 2.6; } },
          { name: 'Disruptor Slayer', cost: 810, desc: '+100% damage against disruptors and stealth units.', apply: t => { t.antiDisruptor = 2.0; t.revealOnHit = true; } },
          { name: 'Blood Contract', cost: 1760, desc: 'Eliminating elites awards +120 gold bonus.', apply: t => { t.transmuteGold = 45; t.killGoldBonus += 0.35; } },
          { name: 'Grandmaster Arbiter', cost: 4900, desc: 'Reaches the whole map, ignores cover and earns bounty gold.', apply: t => { t.range = 980; t.dmg += 110; t.killGoldBonus += 0.65; t.antiDisruptor = 2.5; } }
        ]
      }
    ]
  },

  medic: {
    id: 'medic', name: 'Aegis Field Medic', short: 'Medic', cat: 'tactical', hotkey: 'W',
    cost: 360, range: 155, rate: 0.9, dmg: 10, dmgType: 'arcane', pierce: 2,
    antiJam: true, cleanseCd: 3.5, wardPerWave: 3,
    radius: 17, color: '#2b8a82', accent: '#ffffff', desc: 'Clears jams from towers, refills ward and weakens enemies.',
    paths: [
      {
        name: 'Triage Sanctuary',
        tiers: [
          { name: 'Fast Cleanse', cost: 180, desc: 'Halves jam duration on towers and +32 aura range.', apply: t => { t.range += 32; t.cleanseCd *= 0.65; } },
          { name: 'Shield Relay', cost: 350, desc: '+6 rechargeable ward per wave.', apply: t => { t.wardPerWave += 6; } },
          { name: 'Life Surge', cost: 780, desc: 'Heals +2 lives after each wave (disabled in Survival).', apply: t => { t.healPerWave = (t.healPerWave || 0) + 2; } },
          { name: 'Sanctuary Dome', cost: 1680, desc: 'New ability, Aegis Restore: 15 ward, and every tower is cleared of jams.', apply: t => { t.auraAntiJam = true; t.wardPerWave += 10; t.abilityId = 'aegis_restore'; } },
          { name: 'Immortal Bastion Shrine', cost: 4600, desc: 'No tower can be jammed. 28 ward and 6 lives every wave.', apply: t => { t.globalAntiJam = true; t.wardPerWave += 28; t.healPerWave = (t.healPerWave || 0) + 6; t.range += 70; } }
        ]
      },
      {
        name: 'Combat Surgeon',
        tiers: [
          { name: 'Triage Pulse', cost: 175, desc: 'Fires cleansing arcs at allies (+14% attack speed buff).', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.14); } },
          { name: 'Bio-Dart', cost: 340, desc: 'Attacks apply weaken (+25% damage taken) and reveal stealth.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); t.seeStealth = true; } },
          { name: 'Stim Injector', cost: 790, desc: 'Boosts nearby towers +22% speed and +12% damage.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.auraDmg = Math.max(t.auraDmg, 0.12); } },
          { name: 'Adrenal Ward', cost: 1720, desc: 'Stops enemies healing. Towers in the aura fire 32% faster.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.32); t.poisonDps = 20; } },
          { name: 'Arch-Surgeon Nexus', cost: 4700, desc: 'Towers beside it gain 48% speed and 28% damage. Elites are weakened.', apply: t => { t.auraSpeed = 0.48; t.auraDmg = 0.28; t.weakenStrong = true; t.dmg += 45; } }
        ]
      },
      {
        name: 'Arcane Purifier',
        tiers: [
          { name: 'Null Beam', cost: 185, desc: '+14 arcane damage ignoring 50% armor.', apply: t => { t.dmg += 14; t.armorPierce = 0.5; } },
          { name: 'Cleanse Nova', cost: 360, desc: 'Pulses purge enemy shields and buffs inside range.', apply: t => { t.shieldMult = 2.0; t.isPulse = true; t.pierce = 6; } },
          { name: 'Searing Light', cost: 810, desc: 'Deals heavy damage against stealth and disruptors.', apply: t => { t.antiDisruptor = 1.9; t.dmg += 26; } },
          { name: 'Purification Beam', cost: 1780, desc: 'Strips elemental immunities and hits 10 targets per pulse.', apply: t => { t.pierce = 10; t.ignoreImmunity = true; t.dmg += 34; } },
          { name: 'Beacon of Solaria', cost: 4900, desc: 'Its light clears towers and burns off shields all over the map.', apply: t => { t.range += 65; t.dmg += 110; t.shieldMult = 3.0; t.ignoreImmunity = true; t.weakenStrong = true; } }
        ]
      }
    ]
  },

  summoner: {
    id: 'summoner', name: 'Rift Summoner', short: 'Summoner', cat: 'construct', hotkey: 'E',
    cost: 490, range: 150, rate: 0.72, dmg: 18, dmgType: 'arcane', pierce: 3, projSpeed: 480,
    summonType: 'golem', summonCd: 7.5, maxSummons: 2,
    radius: 19, color: '#2b5e66', accent: '#62f5df', desc: 'Sends golems, drakes and knights down the road to fight.',
    paths: [
      {
        name: 'Golem Warden',
        tiers: [
          { name: 'Dense Granite', cost: 240, desc: '+1 max Golem and tougher smash damage.', apply: t => { t.maxSummons += 1; t.summonPower = (t.summonPower || 1) + 0.35; } },
          { name: 'Runed Fists', cost: 460, desc: 'Golems slow and crack armor on slam.', apply: t => { t.summonArmorPierce = 0.5; t.summonSlow = true; } },
          { name: 'Obsidian Colossi', cost: 980, desc: 'Golems become obsidian, with 2x the power.', apply: t => { t.summonPower = (t.summonPower || 1) + 1.0; t.summonCd *= 0.8; } },
          { name: 'Titan Portal', cost: 2150, desc: 'New ability, Call Colossus: a giant walks the road for a while.', apply: t => { t.maxSummons += 2; t.abilityId = 'summon_titan'; } },
          { name: 'Monolith Gatekeeper', cost: 5400, desc: 'An army of golems that crushes bosses and splits up packs.', apply: t => { t.maxSummons = 7; t.summonPower = 4.2; t.summonCd = 4.0; t.dmg += 65; } }
        ]
      },
      {
        name: 'Sky Drake Caller',
        tiers: [
          { name: 'Winged Familiar', cost: 250, desc: 'Summons patrolling thermal drakes hunting flying enemies.', apply: t => { t.summonType = 'drake'; t.summonPower = (t.summonPower || 1) + 0.3; } },
          { name: 'Fire Breath', cost: 480, desc: 'Drakes ignite targets with burn stacks.', apply: t => { t.burnDps = Math.max(t.burnDps, 18); t.maxSummons += 1; } },
          { name: 'Elder Wyverns', cost: 1020, desc: 'Drakes gain lightning breath shredding shields.', apply: t => { t.summonPower = (t.summonPower || 1) + 1.1; t.shieldMult = 2.0; } },
          { name: 'Brood Nest', cost: 2200, desc: 'Keeps 5 drakes in the air.', apply: t => { t.maxSummons = 5; t.summonCd *= 0.72; } },
          { name: 'Sun-Drake Archon', cost: 5600, desc: 'Solar dragons cover the map in fire and lightning.', apply: t => { t.maxSummons = 7; t.summonPower = 4.5; t.ignoreImmunity = true; t.burnDps = 55; } }
        ]
      },
      {
        name: 'Rift Channeler',
        tiers: [
          { name: 'Echo Bolt', cost: 215, desc: '+18 arcane damage and +30 range.', apply: t => { t.dmg += 18; t.range += 30; } },
          { name: 'Soul Sight', cost: 420, desc: 'Summoner and minions detect stealth.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Dual Rift', cost: 920, desc: 'Fires twin arcane orbs that bounce to nearby enemies.', apply: t => { t.multiShot = 2; t.ricochet = 3; } },
          { name: 'Siphon Link', cost: 2050, desc: 'Summon hits award bonus gold and weaken enemies.', apply: t => { t.weakenDur = 3.5; t.killGoldBonus += 0.25; } },
          { name: 'Sovereign Riftmaster', cost: 5300, desc: 'Rifts stay open, raining piercing bolts and summoning faster.', apply: t => { t.multiShot = 4; t.ricochet = 5; t.dmg += 120; t.rate *= 1.5; t.ignoreImmunity = true; } }
        ]
      }
    ]
  },

  ranger: {
    id: 'ranger', name: 'Horizon Ranger', short: 'Ranger', cat: 'ballistics', hotkey: 'R',
    cost: 330, range: 175, rate: 1.45, dmg: 16, dmgType: 'kinetic', pierce: 3, projSpeed: 640,
    antiAirBonus: 0.40, seeStealth: true,
    radius: 17, color: '#45753b', accent: '#c9f25c', desc: 'A long-range archer. Best against flying and stealth.',
    paths: [
      {
        name: 'Sky Hunter',
        tiers: [
          { name: 'Fletched Broadheads', cost: 165, desc: '+50% damage against flying and +25 range.', apply: t => { t.antiAirBonus += 0.50; t.range += 25; } },
          { name: 'Twin Arrows', cost: 320, desc: 'Fires 2 rapid arrows per shot.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.12; } },
          { name: 'Flak Tips', cost: 720, desc: 'Arrows explode near flying enemies for 38px splash.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 38); t.dmg += 18; } },
          { name: 'Falcon Companion', cost: 1580, desc: 'Summons a patrolling falcon swooping fast and flying targets.', apply: t => { t.summonType = 'hawk'; t.maxSummons = 1; t.summonCd = 4.0; } },
          { name: 'Tempest Bow Sovereign', cost: 4500, desc: '5 homing arrows at a time. Airships and Zephyrax will not enjoy it.', apply: t => { t.multiShot = 5; t.antiAirBonus = 2.0; t.dmg += 70; t.homing = true; t.rate *= 1.4; } }
        ]
      },
      {
        name: 'Briar Tracker',
        tiers: [
          { name: 'Thorn Tips', cost: 160, desc: 'Arrows bleed/poison targets (10 a second).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 10); t.poisonDur = 3.5; } },
          { name: 'Entangling Shot', cost: 325, desc: 'Slows struck targets 35% for 2.2s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.35); t.slowDur = 2.2; } },
          { name: 'Bramble Patch', cost: 740, desc: 'Arrows sprout slowing thorn pools on the path.', apply: t => { t.poolType = 'bramble'; t.poolDur = 4.2; t.poolDps = 20; } },
          { name: 'Arrow Storm', cost: 1620, desc: 'New ability, Arrow Rain: arrows fall across the whole map.', apply: t => { t.rate *= 1.3; t.abilityId = 'arrow_rain'; } },
          { name: 'Verdant Sentinel', cost: 4600, desc: 'Vine arrows root whole groups and crush armor with poison brambles.', apply: t => { t.poolDps = 55; t.poisonDps = 45; t.pierce += 6; t.dmg += 68; t.armorPierce = 0.7; } }
        ]
      },
      {
        name: 'Horizon Scout',
        tiers: [
          { name: 'Eagle Eye', cost: 155, desc: '+45 range and +15% projectile speed.', apply: t => { t.range += 45; t.projSpeed *= 1.15; } },
          { name: 'Beacon Flare', cost: 310, desc: 'Grants stealth sight aura to nearby towers.', apply: t => { t.auraStealth = true; t.revealAura = true; } },
          { name: 'Swift Quiver', cost: 690, desc: '+45% fire rate and +15% crit chance.', apply: t => { t.rate *= 1.45; t.critChance += 0.15; } },
          { name: 'Homing Feathers', cost: 1540, desc: 'Arrows curve accurately after Blinking and Fast enemies.', apply: t => { t.homing = true; t.dmg += 24; t.eliteBonus += 0.35; } },
          { name: 'Dawnbreaker Outrider', cost: 4400, desc: 'Arrows seek 3 targets at once anywhere on the map and reveal stealth.', apply: t => { t.range = 640; t.multiShot = 3; t.homing = true; t.dmg += 75; t.rate *= 1.45; } }
        ]
      }
    ]
  },

  trapper: {
    id: 'trapper', name: 'Ironjaw Trapper', short: 'Trapper', cat: 'construct', hotkey: 'T',
    cost: 360, range: 135, rate: 0.7, dmg: 22, dmgType: 'explosive',
    dropMines: true, mineCd: 3.1, mineDmg: 42, maxMines: 8,
    radius: 18, color: '#6b4f35', accent: '#f07b32', desc: 'Lays mines and traps on the road.',
    paths: [
      {
        name: 'Minefield Saboteur',
        tiers: [
          { name: 'Shaped Mines', cost: 175, desc: '+28 mine damage and +3 max mines.', apply: t => { t.mineDmg += 28; t.maxMines += 3; } },
          { name: 'Fast Dispenser', cost: 340, desc: 'Deploys mines 30% faster.', apply: t => { t.mineCd *= 0.70; } },
          { name: 'Cluster Mines', cost: 760, desc: 'Detonations hit wide 62px blast and stun briefly.', apply: t => { t.mineRadius = 62; t.stunDur = Math.max(t.stunDur, 0.7); t.mineDmg += 45; } },
          { name: 'Satchel Barrage', cost: 1640, desc: 'New ability, Carpet Minefield: 8 mines at once.', apply: t => { t.maxMines += 6; t.abilityId = 'mine_field'; } },
          { name: 'Cataclysm Sapper', cost: 4700, desc: 'Plasma mines that ignore armor and hit bosses hard.', apply: t => { t.mineDmg = 460; t.mineRadius = 86; t.mineCd = 1.6; t.maxMines = 22; t.armorPierce = 1.0; } }
        ]
      },
      {
        name: 'Snap-Trap Guild',
        tiers: [
          { name: 'Bear Jaws', cost: 170, desc: 'Mines slow survivors 50% for 2.5s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.50); t.slowDur = 2.5; } },
          { name: 'Anti-Stealth Wire', cost: 325, desc: 'Traps trigger on stealth and strip cloak.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Armor Caltrops', cost: 740, desc: 'Shreds armor and applies poison (18 a second).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 18); t.armorPierce = 0.6; } },
          { name: 'Titan Snare', cost: 1680, desc: 'Deals +90% bonus damage against elites and mini-bosses.', apply: t => { t.eliteBonus += 0.90; t.weakenDur = 3.5; } },
          { name: 'Ironjaw Bastion', cost: 4800, desc: 'Jaws that weaken armored columns and stop them dead.', apply: t => { t.mineDmg += 190; t.stunDur = 1.6; t.weakenStrong = true; t.eliteBonus += 1.2; } }
        ]
      },
      {
        name: 'Bounty Smuggler',
        tiers: [
          { name: 'Coin Rig', cost: 190, desc: 'Detonated traps grant +8 bonus gold each.', apply: t => { t.trapGold = (t.trapGold || 0) + 8; } },
          { name: 'Wide Toss', cost: 340, desc: '+45 mine throw range.', apply: t => { t.range += 45; } },
          { name: 'Loot Box Trap', cost: 780, desc: '+22 gold per mine and +65 gold a wave.', apply: t => { t.trapGold += 22; t.waveGold += 65; } },
          { name: 'Syndicate Vault', cost: 1750, desc: '+190 gold a wave and mines hold 2 charges.', apply: t => { t.waveGold += 190; t.maxMines += 6; t.trapGold += 18; } },
          { name: 'Gilded Traplord', cost: 4950, desc: 'Mines that burst into gold, and 480 gold a wave.', apply: t => { t.waveGold += 480; t.trapGold += 55; t.mineDmg += 220; } }
        ]
      }
    ]
  },

  chronomancer: {
    id: 'chronomancer', name: 'Aether Chronomancer', short: 'Chrono', cat: 'tactical', hotkey: 'Y',
    cost: 560, range: 148, rate: 0.78, dmg: 18, dmgType: 'arcane', pierce: 8,
    isPulse: true, slowFactor: 0.38, slowDur: 2.6,
    radius: 19, color: '#1c6d75', accent: '#75f2e6', desc: 'Slows enemies, speeds up friends and turns back time.',
    paths: [
      {
        name: 'Temporal Stasis',
        tiers: [
          { name: 'Heavy Seconds', cost: 260, desc: 'Increases slow to 52% and +26 range.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.52); t.range += 26; } },
          { name: 'Echo Freeze', cost: 490, desc: 'Every 3rd pulse stuns non-bosses for 1.0s.', apply: t => { t.stunDur = Math.max(t.stunDur, 1.0); } },
          { name: 'Rewind Ripple', cost: 1050, desc: 'Periodically shoves non-boss enemies backwards down the lane.', apply: t => { t.knockback = Math.max(t.knockback, 36); } },
          { name: 'Chrono-Freeze', cost: 2250, desc: 'New ability, Chrono-Freeze: time stops for 4.5s.', apply: t => { t.abilityId = 'chrono_freeze'; t.slowFactor = 0.68; } },
          { name: 'Sovereign Hourglass', cost: 5800, desc: 'Rewinds even elites, and towers in its aura fire 35% faster.', apply: t => { t.range += 65; t.knockback = 70; t.slowFactor = 0.80; t.auraSpeed = Math.max(t.auraSpeed, 0.35); t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Haste Architect',
        tiers: [
          { name: 'Quickened Gears', cost: 245, desc: 'Accelerates nearby towers by +16% attack speed.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.16); } },
          { name: 'Slipstream', cost: 470, desc: 'Reduces ability cooldowns by 15% and +22% aura speed.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.auraCdMult = 0.85; } },
          { name: 'Second Wind', cost: 980, desc: 'Grants +15% range and jam resistance inside aura.', apply: t => { t.auraRange = 24; t.auraAntiJam = true; } },
          { name: 'Accelerated Era', cost: 2150, desc: 'Every ability recharges 20% faster, and towers in its aura fire 30% faster.', apply: t => { t.auraSpeed = 0.30; t.auraCdMult = 0.72; } },
          { name: 'Arch-Chronos Spire', cost: 5600, desc: 'Towers around it gain 50% speed and 22% damage, with 35% shorter cooldowns.', apply: t => { t.auraSpeed = 0.50; t.auraDmg = 0.22; t.auraCdMult = 0.65; t.range += 50; } }
        ]
      },
      {
        name: 'Entropy Weaver',
        tiers: [
          { name: 'Aged Plating', cost: 235, desc: 'Pulses erode armor and apply weaken (+25% damage taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.armorPierce = 0.5; } },
          { name: 'Time Glimpse', cost: 460, desc: 'Reveals stealth and damages shielded units +50%.', apply: t => { t.seeStealth = true; t.shieldMult = 1.5; } },
          { name: 'Decay Wave', cost: 960, desc: 'Pulses do +38 damage plus a share of the target’s health.', apply: t => { t.dmg += 38; t.pctHpDmg = 0.025; } },
          { name: 'Rift Collapse', cost: 2100, desc: 'Hits bosses harder and halves healing.', apply: t => { t.pctHpDmg = 0.045; t.eliteBonus += 0.5; t.poisonDps = 25; } },
          { name: 'Paradox Engine', cost: 5700, desc: 'Every pulse takes 8% of an enemy’s full health. Bosses are struck by time rifts instead.', apply: t => { t.pctHpDmg = 0.08; t.dmg += 140; t.weakenStrong = true; t.ignoreImmunity = true; t.rate *= 1.4; } }
        ]
      }
    ]
  },

  sunweaver: {
    id: 'sunweaver', name: 'Helios Sunweaver', short: 'Sunweaver', cat: 'elemental', hotkey: 'U',
    cost: 460, range: 165, rate: 2.2, dmg: 15, dmgType: 'thermal', isBeam: true, seeStealth: true,
    radius: 18, color: '#b86b1b', accent: '#fff099', desc: 'A prism that focuses sunlight. The longer the beam holds, the hotter it gets.',
    paths: [
      {
        name: 'Solar Crucible',
        tiers: [
          { name: 'Polished Lenses', cost: 220, desc: '+25% beam damage and faster ramp-up.', apply: t => { t.dmg *= 1.25; t.beamRampBonus = 0.5; } },
          { name: 'Searing Focus', cost: 430, desc: '50% armor pierce and ignites targets (16 burn damage a second).', apply: t => { t.armorPierce = Math.max(t.armorPierce, 0.50); t.burnDps = Math.max(t.burnDps, 16); } },
          { name: 'Refraction Lattice', cost: 920, desc: 'Locks onto 2 simultaneous targets with two beams.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); } },
          { name: 'Helios Flare', cost: 1960, desc: '+28 beam damage. New ability: Helios Flare.', apply: t => { t.dmg += 28; t.abilityId = 'solar_flare'; } },
          { name: 'Apex Star-Prism', cost: 5400, desc: 'Three beams that ignore armor and immunity.', apply: t => { t.multiShot = 3; t.dmg += 95; t.armorPierce = 1.0; t.ignoreImmunity = true; t.burnDps = 75; } }
        ]
      },
      {
        name: 'Light Conduit',
        tiers: [
          { name: 'Prism Relay', cost: 210, desc: '+38 solar beam range.', apply: t => { t.range += 38; } },
          { name: 'Purifying Ray', cost: 410, desc: 'Deals 1.8x to shields and applies purifying poison (14 a second).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 14); t.shieldMult = Math.max(t.shieldMult, 1.8); } },
          { name: 'Radiant Ward', cost: 880, desc: 'Buffs adjacent towers +15% fire rate and stealth sight.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.15); t.auraStealth = true; } },
          { name: 'Corona Matrix', cost: 1880, desc: 'Weakens hit enemies (+25% damage) and grants +18% damage aura.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 4.0); t.auraDmg = Math.max(t.auraDmg, 0.18); } },
          { name: 'Solarian Light-Beacon', cost: 5200, desc: 'Sees stealth everywhere. Nearby towers gain 34% speed and 28% damage, and what it hits is weakened.', apply: t => { t.range += 80; t.auraSpeed = 0.34; t.auraDmg = 0.28; t.globalStealth = true; t.weakenStrong = true; } }
        ]
      },
      {
        name: 'Mirage Weaver',
        tiers: [
          { name: 'Heat Shimmer', cost: 205, desc: 'Slows scorched enemies 28% for 2.0s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.28); t.slowDur = 2.0; } },
          { name: 'Sunspot Burst', cost: 420, desc: 'Beams erupt in 40px solar splash around target.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 40); } },
          { name: 'Golden Glare', cost: 860, desc: '+25% kill gold and strips stealth on hit.', apply: t => { t.killGoldBonus += 0.25; t.revealOnHit = true; } },
          { name: 'Blinding Nova', cost: 1820, desc: 'Adds 0.55s stun and emits periodic fiery rings.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.55); t.fireRing = true; } },
          { name: 'Crown of Noon', cost: 4950, desc: 'Wide blasts (68 across). Kills pay 55% more, and elites take 80% more damage.', apply: t => { t.splashRadius = 68; t.dmg += 85; t.killGoldBonus = 0.55; t.eliteBonus += 0.80; } }
        ]
      }
    ]
  },

  warden: {
    id: 'warden', name: 'Bulwark Seismic Warden', short: 'Warden', cat: 'tactical', hotkey: 'I',
    cost: 450, range: 128, rate: 0.82, dmg: 28, dmgType: 'explosive', pierce: 7,
    isPulse: true, knockback: 18,
    radius: 19, color: '#4a5568', accent: '#f5b82e', desc: 'Slams the ground. Knocks enemies back and breaks armor.',
    paths: [
      {
        name: 'Tectonic Hammer',
        tiers: [
          { name: 'Heavy Piston', cost: 215, desc: '+16 slam damage and stronger knockback.', apply: t => { t.dmg += 16; t.knockback += 8; } },
          { name: 'Fault Line', cost: 420, desc: 'Stuns non-bosses 0.75s and 45% armor pierce.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.75); t.armorPierce = Math.max(t.armorPierce, 0.45); } },
          { name: 'Aftershock Crater', cost: 910, desc: 'Slams leave molten craters and deal +34 damage.', apply: t => { t.poolType = 'fire'; t.poolDur = 3.2; t.poolDps = 26; t.dmg += 34; } },
          { name: 'Earthshaker', cost: 1920, desc: '+42 damage. New ability: Seismic Shock.', apply: t => { t.dmg += 42; t.abilityId = 'seismic_shock'; } },
          { name: 'Titan Hammer of Sol', cost: 5300, desc: 'Shockwaves crush armor, stun for 1.45s and hurt bosses.', apply: t => { t.dmg += 145; t.stunDur = 1.45; t.knockback = 52; t.armorPierce = 1.0; t.eliteBonus += 0.90; } }
        ]
      },
      {
        name: 'Bastion Aegis',
        tiers: [
          { name: 'Reinforced Plates', cost: 210, desc: '+28 aura radius and +4 ward per wave.', apply: t => { t.range += 28; t.wardPerWave = (t.wardPerWave || 0) + 4; } },
          { name: 'Shock Absorbers', cost: 405, desc: 'Immunity to jams and halves jam duration for allies.', apply: t => { t.antiJam = true; t.auraAntiJam = true; } },
          { name: 'Fortified Garrison', cost: 870, desc: '+16% damage aura and +6 additional ward a wave.', apply: t => { t.auraDmg = Math.max(t.auraDmg, 0.16); t.wardPerWave += 6; } },
          { name: 'Iron Curtain', cost: 1850, desc: 'Weakens slammed enemies and restores +2 lives per wave.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); t.healPerWave = (t.healPerWave || 0) + 2; } },
          { name: 'Unbreakable Citadel', cost: 5100, desc: 'No tower can be jammed. 24 ward a wave, and nearby towers gain 30% damage and 32 range.', apply: t => { t.globalAntiJam = true; t.wardPerWave = 24; t.auraDmg = 0.30; t.auraRange = 32; t.range += 55; } }
        ]
      },
      {
        name: 'Flak Thumper',
        tiers: [
          { name: 'Shrapnel Vents', cost: 205, desc: '+65% damage against flying and +4 pierce.', apply: t => { t.antiAirBonus += 0.65; t.pierce += 4; } },
          { name: 'Pressure Wave', cost: 395, desc: 'Slows slammed enemies 42% for 2.4s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.42); t.slowDur = 2.4; } },
          { name: 'Magnetic Slag', cost: 860, desc: '2.2x shield shred and detects stealth.', apply: t => { t.shieldMult = Math.max(t.shieldMult, 2.2); t.seeStealth = true; } },
          { name: 'Gravity Well', cost: 1800, desc: 'Heavy knockback (+24) and +35% slam rate.', apply: t => { t.knockback += 24; t.rate *= 1.35; } },
          { name: 'Maelstrom Crusher', cost: 4850, desc: 'Fast shockwaves hit 20 targets, slow them 70% and weaken them.', apply: t => { t.pierce = 20; t.rate *= 1.55; t.dmg += 85; t.slowFactor = 0.70; t.weakenStrong = true; } }
        ]
      }
    ]
  }
};

export const TOWER_ORDER = [
  'marksman', 'artillery', 'cryomancer', 'engineer', 'alchemist',
  'commander', 'sniper', 'pyromancer', 'tesla', 'refinery',
  'assassin', 'medic', 'summoner', 'ranger', 'trapper', 'chronomancer',
  'sunweaver', 'warden'
];

export const TOWER_LIST = TOWER_ORDER.map(id => TOWER_DEFS[id]);
