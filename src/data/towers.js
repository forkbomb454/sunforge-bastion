// SUNFORGE: BASTION PROTOCOL — 18 Original Towers × 3 Paths × 5 Tiers (270 Mechanical Upgrades) + 10 Synergies

export const SYNERGY_DEFS = [
  {
    id: 'thermal_fracture', name: 'Thermal Fracture', pair: ['cryomancer', 'pyromancer'], color: '#f28b3b',
    desc: 'Thermal hits on chilled/frozen foes detonate brittle fractures (+25% bonus thermal dmg).'
  },
  {
    id: 'kill_zone', name: 'Kill-Zone Telemetry', pair: ['commander', 'sniper'], color: '#3fd4c2',
    desc: 'Sniper in Commander aura gains +25% damage & guaranteed Stealth lock.'
  },
  {
    id: 'conductive_corrosion', name: 'Conductive Corrosion', pair: ['alchemist', 'tesla'], color: '#f5cb3b',
    desc: 'Voltaic arcs deal +30% damage to poisoned enemies and refresh poison stacks.'
  },
  {
    id: 'automated_logistics', name: 'Automated Logistics', pair: ['engineer', 'refinery'], color: '#f2b830',
    desc: 'Refinery outputs +20% more Gold & Engineer deploys turrets 20% faster.'
  },
  {
    id: 'temporal_ward', name: 'Temporal Ward', pair: ['chronomancer', 'medic'], color: '#5ad1f5',
    desc: 'Medic cleanses jams +40% faster & unlocks Chrono-Freeze synergy burst.'
  },
  {
    id: 'guild_monopoly', name: 'Guild Monopoly', pair: ['refinery', 'trapper'], color: '#e6b84c',
    desc: 'Trapper mines and bounties yield +25% extra Gold per detonation.'
  },
  {
    id: 'aerial_supremacy', name: 'Aerial Supremacy', pair: ['ranger', 'commander'], color: '#7ac460',
    desc: 'Ranger deals +35% damage vs Flying foes & gains +18% fire rate.'
  },
  {
    id: 'execution_protocol', name: 'Execution Protocol', pair: ['assassin', 'alchemist'], color: '#e85d75',
    desc: 'Assassin deals +30% dmg vs poisoned/weakened foes with +12% armor pierce.'
  },
  {
    id: 'prismatic_focus', name: 'Prismatic Focus', pair: ['sunweaver', 'cryomancer'], color: '#7ce8ff',
    desc: 'Refracted sunbeams deal +30% bonus damage to chilled/frozen targets.'
  },
  {
    id: 'seismic_artillery', name: 'Seismic Artillery', pair: ['warden', 'artillery'], color: '#f28b3b',
    desc: 'Artillery gains +18% splash radius & +28% damage vs stunned or slowed foes.'
  }
];

export const TOWER_DEFS = {
  marksman: {
    id: 'marksman', name: 'Vanguard Marksman', short: 'Marksman', cat: 'ballistics', hotkey: '1',
    cost: 180, range: 132, rate: 1.55, dmg: 14, dmgType: 'kinetic', pierce: 2, projSpeed: 610,
    radius: 17, color: '#2b6cb0', accent: '#f5cb3b', desc: 'Versatile Solarian bolt rifleman. Cheap, crisp, and dependable.',
    paths: [
      {
        name: 'Rapid Volley',
        tiers: [
          { name: 'Twin Springs', cost: 110, desc: '+28% attack speed.', apply: t => { t.rate *= 1.28; } },
          { name: 'Split Chamber', cost: 210, desc: 'Fires 2 angled bolts per volley.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.14; } },
          { name: 'Gatling Receiver', cost: 480, desc: 'Fires 3-bolt bursts at +35% fire rate.', apply: t => { t.multiShot = Math.max(t.multiShot, 3); t.rate *= 1.35; t.spread = 0.17; } },
          { name: 'Hyper-Spool', cost: 1150, desc: 'Fires 4 bolts with +40% speed & unlocks Overdrive Volley.', apply: t => { t.multiShot = 4; t.rate *= 1.4; t.abilityId = 'volley_surge'; } },
          { name: 'Apex Tempest Repeater', cost: 3400, desc: 'T5: Fires 6 piercing hyper-bolts at blinding cadence with bonus armor shred.', apply: t => { t.multiShot = 6; t.rate *= 1.55; t.dmg += 14; t.pierce += 2; t.armorPierce = Math.max(t.armorPierce, 0.35); t.spread = 0.22; } }
        ]
      },
      {
        name: 'Heavy Caliber',
        tiers: [
          { name: 'Barbed Bolts', cost: 120, desc: '+2 pierce and +6 damage.', apply: t => { t.pierce += 2; t.dmg += 6; } },
          { name: 'Scope Mount', cost: 230, desc: '+34 range and Stealth detection.', apply: t => { t.range += 34; t.seeStealth = true; } },
          { name: 'Javelin Rounds', cost: 520, desc: 'High-mass bolts shred armor (+45% pierce) & deal +22 dmg.', apply: t => { t.dmg += 22; t.pierce += 3; t.armorPierce = Math.max(t.armorPierce, 0.45); } },
          { name: 'Siege Lance', cost: 1280, desc: 'Crits every 4th shot for 2.5x damage; massive +35% vs Elites.', apply: t => { t.critChance = Math.max(t.critChance, 0.25); t.eliteBonus += 0.35; t.dmg += 26; } },
          { name: 'Solar Rail-Arbalest', cost: 3800, desc: 'T5: Supersonic penetrating bolts deal explosive shockwaves along impact lines.', apply: t => { t.dmg += 85; t.pierce += 8; t.armorPierce = 0.85; t.splashRadius = 42; t.dmgType = 'explosive'; t.projSpeed = 900; } }
        ]
      },
      {
        name: 'Skirmisher',
        tiers: [
          { name: 'Ricochet Tips', cost: 115, desc: 'Bolts bounce between nearby targets (+15% proj speed).', apply: t => { t.ricochet = Math.max(t.ricochet, 2); t.projSpeed *= 1.15; } },
          { name: 'Tactical Sight', cost: 240, desc: 'Reveals Stealth enemies within range & +12% gold on kill.', apply: t => { t.seeStealth = true; t.revealAura = true; t.killGoldBonus += 0.12; } },
          { name: 'Shrapnel Fan', cost: 510, desc: 'Hits split into 2 light secondary darts & +2 ricochets.', apply: t => { t.ricochet = Math.max(t.ricochet, 4); t.splitDarts = 2; t.dmg += 8; } },
          { name: 'Bounty Hunter', cost: 1220, desc: 'Deals +40% dmg to marked/fast targets; +30% kill gold.', apply: t => { t.killGoldBonus += 0.30; t.eliteBonus += 0.25; t.range += 28; } },
          { name: 'Eclipse Fan-Master', cost: 3500, desc: 'T5: Autonomous twin flank turrets fire ricocheting golden bolts continuously.', apply: t => { t.ricochet = 7; t.splitDarts = 4; t.multiShot = Math.max(t.multiShot, 3); t.rate *= 1.45; t.dmg += 30; t.seeStealth = true; t.revealAura = true; } }
        ]
      }
    ]
  },

  artillery: {
    id: 'artillery', name: 'Siege Artillery', short: 'Artillery', cat: 'ballistics', hotkey: '2',
    cost: 420, range: 162, rate: 0.62, dmg: 38, dmgType: 'explosive', pierce: 1, projSpeed: 380, splashRadius: 56,
    radius: 20, color: '#8f4f28', accent: '#f28b3b', desc: 'Heavy mortar dealing explosive splash damage that cracks armor.',
    paths: [
      {
        name: 'Cluster Ordnance',
        tiers: [
          { name: 'Packed Powder', cost: 200, desc: '+18 splash radius & +12 damage.', apply: t => { t.splashRadius += 18; t.dmg += 12; } },
          { name: 'Sub-Munitions', cost: 380, desc: 'Shells burst into 3 bomblets on impact.', apply: t => { t.clusterCount = Math.max(t.clusterCount, 3); } },
          { name: 'Shockwave Mortar', cost: 780, desc: 'Heavy blast stuns non-bosses for 0.9s & +38 dmg.', apply: t => { t.dmg += 38; t.stunDur = Math.max(t.stunDur, 0.9); t.splashRadius += 16; } },
          { name: 'Carpet Battery', cost: 1680, desc: '6 bomblets per shell + unlocks Rolling Barrage ability.', apply: t => { t.clusterCount = 6; t.rate *= 1.25; t.abilityId = 'carpet_barrage'; } },
          { name: 'Sovereign Sky-Howitzer', cost: 4800, desc: 'T5: Massive shells scatter 10 incendiary bomblets shattering armor & shields.', apply: t => { t.clusterCount = 10; t.dmg += 140; t.splashRadius += 38; t.burnDps = Math.max(t.burnDps, 24); t.stunDur = Math.max(t.stunDur, 1.4); } }
        ]
      },
      {
        name: 'Bunker Buster',
        tiers: [
          { name: 'Shaped Charge', cost: 220, desc: '+45% bonus damage vs Armored & Shielded.', apply: t => { t.armorPierce = Math.max(t.armorPierce, 0.55); t.eliteBonus += 0.25; } },
          { name: 'Long Tube', cost: 360, desc: '+50 range and faster shell velocity.', apply: t => { t.range += 50; t.projSpeed *= 1.35; } },
          { name: 'Titan Shells', cost: 860, desc: '+60% damage vs Elites & Bosses; strips shields.', apply: t => { t.dmg += 55; t.eliteBonus += 0.60; t.shieldMult = Math.max(t.shieldMult, 1.8); } },
          { name: 'Seismic Cannon', cost: 1850, desc: 'Ignores armor completely & weakens blasted foes (+25% dmg taken).', apply: t => { t.armorPierce = 1.0; t.weakenDur = Math.max(t.weakenDur, 4.0); t.dmg += 70; } },
          { name: 'Colossus Siege Engine', cost: 5200, desc: 'T5: Fires devastating rail-shells that fracture bosses & strip shields in blasts.', apply: t => { t.dmg += 260; t.range += 90; t.eliteBonus += 1.0; t.shieldMult = 2.6; t.weakenStrong = true; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Napalm Battery',
        tiers: [
          { name: 'Thermal Fuse', cost: 190, desc: 'Blasts ignite enemies for 10 burn DPS.', apply: t => { t.burnDps = Math.max(t.burnDps, 10); } },
          { name: 'Loader Crew', cost: 340, desc: '+30% fire rate & +10% projectile speed.', apply: t => { t.rate *= 1.3; t.projSpeed *= 1.1; } },
          { name: 'Scorch Craters', cost: 720, desc: 'Leaves burning pools on the ground for 3.5s.', apply: t => { t.poolType = 'fire'; t.poolDur = 3.5; t.poolDps = 26; } },
          { name: 'Airburst Flak', cost: 1550, desc: 'Hits Flying foes at +65% damage & reveals Stealth on blast.', apply: t => { t.antiAirBonus += 0.65; t.seeStealth = true; t.revealOnHit = true; t.rate *= 1.25; } },
          { name: 'Inferno Star-Cannon', cost: 4500, desc: 'T5: Rapid-fire thermal salvos coat entire lanes in lasting magma pools.', apply: t => { t.rate *= 1.65; t.dmg += 95; t.poolType = 'fire'; t.poolDur = 6.0; t.poolDps = 68; t.burnDps = 55; t.dmgType = 'thermal'; } }
        ]
      }
    ]
  },

  cryomancer: {
    id: 'cryomancer', name: 'Glacial Cryomancer', short: 'Cryo', cat: 'elemental', hotkey: '3',
    cost: 290, range: 112, rate: 0.92, dmg: 12, dmgType: 'cryo', pierce: 6, canPlaceWater: true,
    isPulse: true, slowFactor: 0.35, slowDur: 2.2,
    radius: 17, color: '#2b7a9e', accent: '#9ae8ff', desc: 'Emits frost pulses slowing and freezing Hollow packs. Amphibious.',
    paths: [
      {
        name: 'Permafrost Shatter',
        tiers: [
          { name: 'Deep Chill', cost: 160, desc: 'Increases slow to 50% and chill duration +1.2s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.50); t.slowDur += 1.2; } },
          { name: 'Ice Shards', cost: 310, desc: 'Adds full 1.1s Freeze on non-boss targets.', apply: t => { t.freezeDur = Math.max(t.freezeDur, 1.1); t.dmg += 10; } },
          { name: 'Brittle Fracture', cost: 680, desc: 'Frozen/chilled enemies take +50% Kinetic & Explosive dmg.', apply: t => { t.brittleBonus = Math.max(t.brittleBonus, 0.50); t.freezeDur = Math.max(t.freezeDur, 1.5); } },
          { name: 'Glacier Spike', cost: 1450, desc: 'Launches piercing cryo spikes globally at frozen targets & unlocks Frost Nova.', apply: t => { t.globalShatter = true; t.dmg += 35; t.abilityId = 'frost_nova'; } },
          { name: 'Winter Monarch Spire', cost: 4200, desc: 'T5: Massive aura freezes armored packs solid & shatters them with +80% brittle vuln.', apply: t => { t.range += 52; t.brittleBonus = 0.80; t.freezeDur = 2.4; t.dmg += 85; t.ignoreImmunity = true; t.rate *= 1.3; } }
        ]
      },
      {
        name: 'Arctic Tempest',
        tiers: [
          { name: 'Wide Gale', cost: 155, desc: '+28 aura radius.', apply: t => { t.range += 28; } },
          { name: 'Frostbite Wind', cost: 300, desc: 'Pulses strip shields & detect Stealth.', apply: t => { t.seeStealth = true; t.shieldMult = Math.max(t.shieldMult, 1.5); } },
          { name: 'Blizzard Aura', cost: 640, desc: 'Continuous cold field slows foes 62% & deals steady DPS.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.62); t.rate *= 1.4; t.dmg += 14; } },
          { name: 'Cryo-Stasis', cost: 1500, desc: 'Bosses chilled +45% stronger & weakens all targets in range.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.bossChill = true; t.range += 26; } },
          { name: 'Absolute Borealis', cost: 4400, desc: 'T5: Freezes the battlefield around the spire while shredding armor & stealth.', apply: t => { t.range += 60; t.slowFactor = 0.78; t.weakenStrong = true; t.dmg += 55; t.armorPierce = 0.7; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Icicle Lancer',
        tiers: [
          { name: 'Spear Cast', cost: 170, desc: 'Switches to high-velocity piercing cryo spears (+30 range).', apply: t => { t.isPulse = false; t.range += 38; t.projSpeed = 580; t.pierce = 4; t.dmg += 10; } },
          { name: 'Rapid Freeze', cost: 315, desc: '+35% fire rate.', apply: t => { t.rate *= 1.35; } },
          { name: 'Triple Lance', cost: 690, desc: 'Fires 3 homing-assisted icicles that crack flying armor.', apply: t => { t.multiShot = Math.max(t.multiShot, 3); t.spread = 0.16; t.antiAirBonus += 0.45; } },
          { name: 'Refraction Prism', cost: 1520, desc: 'Icicles shatter into 3 fragments on hit; +28 dmg.', apply: t => { t.splitDarts = 3; t.dmg += 28; t.range += 30; } },
          { name: 'Sub-Zero Rail-Obelisk', cost: 4300, desc: 'T5: Twin piercing cryo beams cut across lanes slowing & shattering titans.', apply: t => { t.multiShot = 5; t.dmg += 90; t.pierce = 10; t.freezeDur = Math.max(t.freezeDur, 1.4); t.ignoreImmunity = true; t.rate *= 1.4; } }
        ]
      }
    ]
  },

  engineer: {
    id: 'engineer', name: 'Brass Engineer', short: 'Engineer', cat: 'construct', hotkey: '4',
    cost: 380, range: 138, rate: 1.25, dmg: 13, dmgType: 'kinetic', pierce: 2, projSpeed: 540,
    turretCd: 6.8, maxTurrets: 2,
    radius: 18, color: '#9c6c22', accent: '#ffe169', desc: 'Deploys automated brass sentry turrets around the battlefield.',
    paths: [
      {
        name: 'Sentry Foundry',
        tiers: [
          { name: 'Fast Assembly', cost: 180, desc: 'Builds turrets 25% faster (+1 max turret).', apply: t => { t.turretCd *= 0.75; t.maxTurrets += 1; } },
          { name: 'Dual Barrels', cost: 340, desc: 'Turrets gain +45% fire rate & +6 dmg.', apply: t => { t.turretPower = (t.turretPower || 1) + 0.45; } },
          { name: 'Elemental Kits', cost: 780, desc: 'Spawns specialized Cryo, Voltaic & Thermal turrets!', apply: t => { t.elementalTurrets = true; t.maxTurrets += 1; } },
          { name: 'Turret Fabricator', cost: 1650, desc: 'Up to 6 heavy turrets simultaneously; unlocks Overclock Boost.', apply: t => { t.maxTurrets = Math.max(t.maxTurrets, 6); t.turretCd *= 0.7; t.abilityId = 'overclock'; } },
          { name: 'Grand Automaton Works', cost: 4900, desc: 'T5: Constructs massive Plasma Sentries firing explosive piercing beams.', apply: t => { t.maxTurrets = 8; t.turretPower = 3.2; t.turretCd = 2.8; t.elementalTurrets = true; t.dmg += 40; } }
        ]
      },
      {
        name: 'Field Mechanics',
        tiers: [
          { name: 'Riveter Range', cost: 165, desc: '+30 range & +2 pierce on rivet gun.', apply: t => { t.range += 30; t.pierce += 2; } },
          { name: 'De-Cloak Foam', cost: 330, desc: 'Strips Stealth and sprays slowing foam onto enemies.', apply: t => { t.seeStealth = true; t.revealOnHit = true; t.slowFactor = Math.max(t.slowFactor, 0.30); t.slowDur = Math.max(t.slowDur, 2.2); } },
          { name: 'Overcharge Wrench', cost: 740, desc: 'Buffs adjacent towers +12% attack speed & repairs jams.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.12); t.antiJam = true; } },
          { name: 'Aegis Relay', cost: 1580, desc: 'Restores +4 Ward Shield per wave & strengthens buff aura to +22%.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.wardPerWave = (t.wardPerWave || 0) + 4; } },
          { name: 'Ultraboost Dynamo', cost: 4600, desc: 'T5: Aura supercharges nearby towers (+42% speed, +15% dmg) & nullifies jams.', apply: t => { t.auraSpeed = 0.42; t.auraDmg = Math.max(t.auraDmg, 0.15); t.range += 45; t.wardPerWave = (t.wardPerWave || 0) + 10; } }
        ]
      },
      {
        name: 'Scrap Harvester',
        tiers: [
          { name: 'Heavy Rivets', cost: 170, desc: '+10 damage and armor pierce 25%.', apply: t => { t.dmg += 10; t.armorPierce = Math.max(t.armorPierce, 0.25); } },
          { name: 'Magnet Drone', cost: 360, desc: 'Deploys a Scrap Drone that awards +25% bonus gold inside range.', apply: t => { t.harvesterBonus = (t.harvesterBonus || 0) + 0.25; } },
          { name: 'Nail Trap', cost: 720, desc: 'Periodically drops piercing steel caltrops onto the nearest lane.', apply: t => { t.dropMines = true; t.mineDmg = 45; t.mineCd = 4.2; } },
          { name: 'Salvage Rig', cost: 1620, desc: 'Generates +90 Gold per wave & doubles trap payload.', apply: t => { t.waveGold += 90; t.mineDmg = 95; t.harvesterBonus += 0.25; } },
          { name: 'Bastion Foundry Titan', cost: 4700, desc: 'T5: Massive walking Harvester drops cluster mines & yields +320 Gold/wave.', apply: t => { t.waveGold += 320; t.mineDmg = 210; t.mineCd = 2.4; t.dmg += 70; t.maxTurrets += 2; } }
        ]
      }
    ]
  },

  alchemist: {
    id: 'alchemist', name: 'Plague Alchemist', short: 'Alchemist', cat: 'elemental', hotkey: '5',
    cost: 340, range: 132, rate: 0.88, dmg: 14, dmgType: 'arcane', pierce: 4, projSpeed: 420, splashRadius: 36,
    poisonDps: 9, poisonDur: 3.5,
    radius: 17, color: '#3b7a4b', accent: '#a8f05b', desc: 'Hurls corrosive flasks that melt armor and suppress enemy regen.',
    paths: [
      {
        name: 'Tonic Brewmaster',
        tiers: [
          { name: 'Potent Draught', cost: 190, desc: 'Periodically buffs nearest tower (+12% dmg, +10% speed).', apply: t => { t.brewPower = 1; } },
          { name: 'Lead Dissolver', cost: 360, desc: 'Flasks strip enemy shields & weaken targets (+25% dmg taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.2); t.shieldMult = 1.6; } },
          { name: 'War Stimulant', cost: 820, desc: 'Buffs nearby towers +20% dmg, +18% speed & +18 range.', apply: t => { t.brewPower = 2; t.auraDmg = Math.max(t.auraDmg, 0.20); t.auraSpeed = Math.max(t.auraSpeed, 0.18); t.auraRange = Math.max(t.auraRange, 18); } },
          { name: 'Permanent Elixir', cost: 1900, desc: 'Stronger buff aura (+28% dmg, +24% speed, armor pierce +20%).', apply: t => { t.brewPower = 3; t.auraDmg = Math.max(t.auraDmg, 0.28); t.auraSpeed = Math.max(t.auraSpeed, 0.24); t.auraPierce = 0.20; } },
          { name: 'Philosopher Catalyst', cost: 5100, desc: 'T5: Apex elixir grants nearby towers +50% dmg, +35% speed, & Stealth sight.', apply: t => { t.auraDmg = 0.50; t.auraSpeed = 0.35; t.auraRange = 36; t.auraStealth = true; t.range += 40; } }
        ]
      },
      {
        name: 'Venom Chemist',
        tiers: [
          { name: 'Concentrated Acid', cost: 165, desc: '+8 poison DPS and +1.5s duration.', apply: t => { t.poisonDps += 8; t.poisonDur += 1.5; } },
          { name: 'Wide Flasks', cost: 310, desc: '+22 splash radius & faster throws.', apply: t => { t.splashRadius += 22; t.rate *= 1.2; } },
          { name: 'Blight Puddles', cost: 720, desc: 'Flasks leave corrosive acid pools melting armor on the road.', apply: t => { t.poolType = 'acid'; t.poolDur = 4.0; t.poolDps = 22; } },
          { name: 'Plague Tonic', cost: 1580, desc: 'Unlocks Pandemic Surge ability & +26 poison DPS.', apply: t => { t.poisonDps += 26; t.weakenStrong = true; t.abilityId = 'acid_surge'; } },
          { name: 'Sovereign Miasma', cost: 4400, desc: 'T5: Lethal viral clouds chain-explode on enemy death melting whole waves.', apply: t => { t.poisonDps += 65; t.poolDur = 6.5; t.poolDps = 58; t.deathBlast = 75; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Gold Transmuter',
        tiers: [
          { name: 'Brass Dust', cost: 180, desc: 'Poisoned kills award +25% bonus gold.', apply: t => { t.killGoldBonus += 0.25; } },
          { name: 'Rapid Decant', cost: 325, desc: '+30% throw rate & +28 range.', apply: t => { t.rate *= 1.3; t.range += 28; } },
          { name: 'Lead-to-Gold', cost: 760, desc: 'Transmutes basic foes into +18 instant bonus gold bursts.', apply: t => { t.transmuteGold = 18; t.killGoldBonus += 0.35; } },
          { name: 'Midas Flask', cost: 1640, desc: 'Hits grant gold on Elites & doubles splash radius.', apply: t => { t.transmuteGold = 38; t.splashRadius += 28; t.dmg += 28; } },
          { name: 'Arch-Alchemist of Sol', cost: 4600, desc: 'T5: Gilded barrage turns armor into pure gold and deals massive Arcane shatter.', apply: t => { t.transmuteGold = 75; t.dmg += 110; t.armorPierce = 1.0; t.rate *= 1.5; t.weakenStrong = true; } }
        ]
      }
    ]
  },

  commander: {
    id: 'commander', name: 'Banner Commander', short: 'Commander', cat: 'tactical', hotkey: '6',
    cost: 520, range: 148, rate: 0, dmg: 0, dmgType: 'kinetic',
    auraRange: 10, auraSpeed: 0.14, auraDmg: 0.08,
    radius: 20, color: '#1f7a73', accent: '#f2b830', desc: 'Command standard amplifying all nearby towers with radar, speed & economy.',
    paths: [
      {
        name: 'War Logistics',
        tiers: [
          { name: 'Extended Banner', cost: 240, desc: '+36 command aura radius.', apply: t => { t.range += 36; } },
          { name: 'Drill Sergeants', cost: 440, desc: '+18% attack speed aura & +10% dmg aura.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.24); t.auraDmg = Math.max(t.auraDmg, 0.14); } },
          { name: 'Primary Munitions', cost: 920, desc: 'Grants +2 pierce & +18% range to nearby Ballistic towers.', apply: t => { t.auraPierce = 2; t.auraRange = 28; } },
          { name: 'Grand War Horn', cost: 1950, desc: 'Unlocks Rally Call ability (+50% global speed burst for 7s!).', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.30); t.abilityId = 'rally_call'; } },
          { name: 'Imperial Citadel Standard', cost: 5200, desc: 'T5: Massive aura grants +45% speed, +32% dmg, +4 pierce & +40 range.', apply: t => { t.range += 60; t.auraSpeed = 0.45; t.auraDmg = 0.32; t.auraPierce = 4; t.auraRange = 40; } }
        ]
      },
      {
        name: 'Radar Intelligence',
        tiers: [
          { name: 'Signal Horn', cost: 230, desc: '+15% aura range & faster projectile speeds.', apply: t => { t.range += 22; t.auraRange = Math.max(t.auraRange, 22); } },
          { name: 'Eagle Radar', cost: 480, desc: 'Every tower in range gains full Stealth detection!', apply: t => { t.auraStealth = true; t.seeStealth = true; } },
          { name: 'Phase Breaker', cost: 980, desc: 'Allows nearby towers to pierce elemental immunities!', apply: t => { t.auraIgnoreImm = true; } },
          { name: 'Aegis Shield Link', cost: 2100, desc: 'Halves jam duration on nearby towers & grants +15% ability CD reduction.', apply: t => { t.auraAntiJam = true; t.auraCdMult = 0.85; } },
          { name: 'Homeland Bastion Relay', cost: 5400, desc: 'T5: Global Stealth sight, jam immunity, & permanent +12% boss dmg for allies.', apply: t => { t.auraIgnoreImm = true; t.auraStealth = true; t.auraAntiJam = true; t.globalStealth = true; t.auraDmg = Math.max(t.auraDmg, 0.25); } }
        ]
      },
      {
        name: 'Quartermaster',
        tiers: [
          { name: 'Bulk Discount', cost: 250, desc: 'Towers in range receive -10% upgrade cost discount.', apply: t => { t.auraDiscount = Math.max(t.auraDiscount, 0.10); } },
          { name: 'Guild Charter', cost: 460, desc: 'Increases upgrade discount to -18% & +10% kill gold.', apply: t => { t.auraDiscount = Math.max(t.auraDiscount, 0.18); t.auraGold = 0.10; } },
          { name: 'Tax Collector', cost: 940, desc: 'Generates +95 Gold/wave for every 3 allied towers nearby.', apply: t => { t.townTax = 32; } },
          { name: 'Royal Mint Office', cost: 2050, desc: '+25% kill gold inside aura & +180 flat Gold per wave.', apply: t => { t.auraGold = 0.25; t.waveGold += 180; } },
          { name: 'Golden Hegemony', cost: 5600, desc: 'T5: Absorbs nearby Mint income multiplier (+50%) & floods +520 Gold/wave.', apply: t => { t.waveGold += 520; t.auraGold = 0.45; t.auraDiscount = 0.24; t.townTax = 70; } }
        ]
      }
    ]
  },

  sniper: {
    id: 'sniper', name: 'Rail Sniper', short: 'Sniper', cat: 'ballistics', hotkey: '7',
    cost: 310, range: 980, rate: 0.68, dmg: 30, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    radius: 16, color: '#394f45', accent: '#f5cb3b', desc: 'Infinite-range marksman delivering instant precision strikes anywhere.',
    paths: [
      {
        name: 'Anti-Titan Rail',
        tiers: [
          { name: 'Heavy Slugs', cost: 200, desc: '+28 damage & 40% armor pierce.', apply: t => { t.dmg += 28; t.armorPierce = Math.max(t.armorPierce, 0.40); } },
          { name: 'Thermal Scope', cost: 380, desc: 'Full Stealth sight & +25% crit chance.', apply: t => { t.seeStealth = true; t.critChance = Math.max(t.critChance, 0.25); } },
          { name: 'Armor-Piercing Rail', cost: 940, desc: 'Ignores armor; +90 dmg & +50% vs Elites.', apply: t => { t.dmg += 90; t.armorPierce = 1.0; t.eliteBonus += 0.50; } },
          { name: 'Maiming Shot', cost: 2200, desc: 'Stuns bosses/elites briefly & weakens target (+35% dmg taken).', apply: t => { t.dmg += 140; t.stunDur = Math.max(t.stunDur, 1.4); t.weakenDur = Math.max(t.weakenDur, 4.0); } },
          { name: 'Titan-Killer Gauss', cost: 6400, desc: 'T5: Devastating 520-dmg gauss slugs stun & mark even Solaris Eclipse.', apply: t => { t.dmg += 340; t.eliteBonus += 1.2; t.weakenStrong = true; t.ignoreImmunity = true; t.stunDur = 1.8; } }
        ]
      },
      {
        name: 'Shock Carbine',
        tiers: [
          { name: 'Night Optics', cost: 185, desc: 'Reveals Stealth targets globally on hit.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Shrapnel Core', cost: 370, desc: 'Hits emit an explosive burst hitting 30px splash.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 36); t.dmgType = 'explosive'; } },
          { name: 'Bouncing Bullet', cost: 880, desc: 'Shots ricochet instantaneously to 3 more enemies.', apply: t => { t.ricochet = Math.max(t.ricochet, 3); t.dmg += 24; } },
          { name: 'Supply Drop', cost: 1950, desc: 'Unlocks Tactical Air-Drop (+350 instant Gold!).', apply: t => { t.ricochet = 5; t.abilityId = 'supply_drop'; } },
          { name: 'Elite Overwatcher', cost: 5200, desc: 'T5: Chains 7 explosive rounds at +75% speed & boosts global Snipers +22% rate.', apply: t => { t.ricochet = 7; t.rate *= 1.75; t.dmg += 55; t.splashRadius = 48; } }
        ]
      },
      {
        name: 'Auto-Marksman',
        tiers: [
          { name: 'Quick Bolt', cost: 195, desc: '+42% attack speed.', apply: t => { t.rate *= 1.42; } },
          { name: 'Stabilizer Bipod', cost: 360, desc: '+45% attack speed & faster target swap.', apply: t => { t.rate *= 1.45; } },
          { name: 'Semi-Auto Rifle', cost: 860, desc: '+60% speed & +18% crit chance.', apply: t => { t.rate *= 1.6; t.critChance = Math.max(t.critChance, 0.18); } },
          { name: 'Full-Auto Receiver', cost: 1920, desc: 'Doubles fire rate & adds bonus damage vs low-HP targets.', apply: t => { t.rate *= 1.85; t.executeMult = 1.45; } },
          { name: 'Sun-Fury Defender', cost: 5400, desc: 'T5: Blistering hyper-auto rifle accelerates as the Core takes damage.', apply: t => { t.rate *= 2.0; t.dmg += 42; t.armorPierce = 0.7; t.executeMult = 1.85; } }
        ]
      }
    ]
  },

  pyromancer: {
    id: 'pyromancer', name: 'Ember Pyromancer', short: 'Pyro', cat: 'elemental', hotkey: '8',
    cost: 320, range: 120, rate: 4.5, dmg: 6, dmgType: 'thermal', pierce: 4, isStream: true,
    burnDps: 8, burnDur: 3.0,
    radius: 17, color: '#a8361b', accent: '#ffba42', desc: 'Projects sweeping streams of liquid flame stacking Thermal burn.',
    paths: [
      {
        name: 'Dragon Breath',
        tiers: [
          { name: 'Hot Fuel', cost: 165, desc: '+10 burn DPS & +25 range.', apply: t => { t.burnDps += 10; t.range += 25; } },
          { name: 'Napalm Gel', cost: 320, desc: 'Doubles flame pierce & +1.5s burn duration.', apply: t => { t.pierce += 4; t.burnDur += 1.5; } },
          { name: 'Wall of Flame', cost: 740, desc: 'Periodically ignites blazing pools across the lane.', apply: t => { t.poolType = 'fire'; t.poolDur = 4.2; t.poolDps = 28; } },
          { name: 'Solar Phoenix', cost: 1680, desc: 'Summons fiery phoenix bursts & unlocks Meteor Shower.', apply: t => { t.dmg += 14; t.burnDps += 32; t.abilityId = 'meteor_shower'; } },
          { name: 'Sovereign Inferno', cost: 4800, desc: 'T5: Triple sweeping magma cones melt armor & ignite even fire-resistant foes.', apply: t => { t.multiShot = 3; t.spread = 0.25; t.dmg += 26; t.burnDps = 85; t.poolDps = 75; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Sunbeam Prism',
        tiers: [
          { name: 'Focused Cone', cost: 175, desc: '+30% direct flame damage.', apply: t => { t.dmg *= 1.3; } },
          { name: 'Flash Blind', cost: 340, desc: 'Flames reveal Stealth & slow burned foes 18%.', apply: t => { t.seeStealth = true; t.revealOnHit = true; t.slowFactor = Math.max(t.slowFactor, 0.18); } },
          { name: 'Magma Lance', cost: 790, desc: 'Locks onto tough foes with escalating heat beam (+200% ramp).', apply: t => { t.isBeam = true; t.dmg = 42; t.rate = 3.0; t.range += 40; } },
          { name: 'Crucible Ray', cost: 1820, desc: 'Armor-melting laser shreds shields & Boss HP rapidly.', apply: t => { t.dmg += 68; t.armorPierce = 0.9; t.eliteBonus += 0.55; } },
          { name: 'Helios Core Beam', cost: 5300, desc: 'T5: Orbital-grade sunbeam burns through Boss shields & weakens all struck.', apply: t => { t.dmg += 190; t.range += 70; t.weakenStrong = true; t.ignoreImmunity = true; t.eliteBonus += 0.85; } }
        ]
      },
      {
        name: 'Cinder Mortar',
        tiers: [
          { name: 'Spark Shot', cost: 160, desc: '+20 range & launches fireballs on impact.', apply: t => { t.range += 20; t.splashRadius = Math.max(t.splashRadius, 30); } },
          { name: 'Cinder Volley', cost: 330, desc: 'Fires twin ember orbs across range.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.18; } },
          { name: 'Ash Cloud', cost: 720, desc: 'Explosions apply Weaken (+25% dmg taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.burnDps += 14; } },
          { name: 'Pyre Ring', cost: 1620, desc: 'Emits radial ring of fire every 3s frying surrounding swarms.', apply: t => { t.fireRing = true; t.dmg += 18; t.pierce += 4; } },
          { name: 'Volcanic Archon', cost: 4600, desc: 'T5: Endless meteor rings & burning explosions devastate dense waves.', apply: t => { t.fireRing = true; t.multiShot = 4; t.splashRadius = 64; t.dmg += 52; t.burnDps += 50; } }
        ]
      }
    ]
  },

  tesla: {
    id: 'tesla', name: 'Tesla Coil', short: 'Tesla', cat: 'elemental', hotkey: '9',
    cost: 440, range: 130, rate: 1.05, dmg: 22, dmgType: 'voltaic', pierce: 1, canPlaceWater: true,
    chainCount: 4, isChain: true,
    radius: 18, color: '#2b4f78', accent: '#ffe169', desc: 'Arcs high-voltage lightning between targets. Deals 2.2x damage to Shields. Amphibious.',
    paths: [
      {
        name: 'Chain Tempest',
        tiers: [
          { name: 'High Voltage', cost: 210, desc: '+2 chain bounces and +10 dmg.', apply: t => { t.chainCount += 2; t.dmg += 10; } },
          { name: 'Arc Extender', cost: 390, desc: '+34 range and +20% attack speed.', apply: t => { t.range += 34; t.rate *= 1.2; } },
          { name: 'Superconductor', cost: 860, desc: 'Chains to 9 foes & deals massive shield shred.', apply: t => { t.chainCount = 9; t.dmg += 26; t.shieldMult = Math.max(t.shieldMult, 2.8); } },
          { name: 'Storm Spire', cost: 1880, desc: 'Unlocks Ball Lightning ability & stuns briefly.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.45); t.abilityId = 'chain_surge'; } },
          { name: 'Zeus Sovereign Coil', cost: 5200, desc: 'T5: 16-target storm arcs erase shields & strike every flying target globally.', apply: t => { t.chainCount = 16; t.dmg += 110; t.rate *= 1.4; t.globalAir = true; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'EMP Disruptor',
        tiers: [
          { name: 'Capacitor Bank', cost: 205, desc: 'Stuns non-bosses for 0.6s on chain hits.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.6); } },
          { name: 'Static Radar', cost: 375, desc: 'Detects Stealth & cancels enemy shield regen.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Disruptor Surge', cost: 820, desc: 'Deals +70% dmg vs Disruptors & strips shields instantly.', apply: t => { t.antiDisruptor = 1.7; t.dmg += 28; t.shieldMult = Math.max(t.shieldMult, 3.0); } },
          { name: 'Static Field', cost: 1760, desc: 'Pulses electric rings slowing nearby foes 42%.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.42); t.slowDur = 2.0; t.range += 28; } },
          { name: 'Blackout Titan Coil', cost: 4900, desc: 'T5: Massive EMP aura shuts down enemy shields, jams & stealth across lanes.', apply: t => { t.range += 60; t.stunDur = 1.3; t.weakenStrong = true; t.dmg += 85; t.auraAntiJam = true; } }
        ]
      },
      {
        name: 'Plasma Needle',
        tiers: [
          { name: 'Volt Step', cost: 195, desc: '+30% attack speed.', apply: t => { t.rate *= 1.3; } },
          { name: 'Twin Terminals', cost: 380, desc: 'Strikes 2 primary targets simultaneously.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); } },
          { name: 'Magneto-Arc', cost: 840, desc: 'Ignores 60% armor & crits shielded foes.', apply: t => { t.armorPierce = 0.60; t.dmg += 24; } },
          { name: 'Overload Core', cost: 1840, desc: '3 primary arcs with +40% crit chance.', apply: t => { t.multiShot = 3; t.critChance = 0.40; t.rate *= 1.25; } },
          { name: 'Aurora Rail-Array', cost: 5100, desc: 'T5: 5 devastating lightning spears tear through Boss shields at extreme speed.', apply: t => { t.multiShot = 5; t.dmg += 95; t.rate *= 1.5; t.armorPierce = 1.0; t.eliteBonus += 0.65; } }
        ]
      }
    ]
  },

  refinery: {
    id: 'refinery', name: 'Solar Refinery', short: 'Refinery', cat: 'construct', hotkey: '0',
    cost: 680, range: 96, rate: 0, dmg: 0, dmgType: 'kinetic', canPlaceWater: true,
    isEconomy: true, waveGold: 95,
    radius: 21, color: '#9e7419', accent: '#ffe169', desc: 'Generates steady Gold every wave. Upgrade to Mints, Banks or Auto-Foundries.',
    paths: [
      {
        name: 'Minting Guild',
        tiers: [
          { name: 'Hot Crucibles', cost: 360, desc: '+65 Gold per wave.', apply: t => { t.waveGold += 65; } },
          { name: 'Ingot Press', cost: 520, desc: '+85 Gold per wave.', apply: t => { t.waveGold += 85; } },
          { name: 'Solar Smeltery', cost: 1450, desc: 'Drops high-value +340 Gold/wave in glowing ingots.', apply: t => { t.waveGold += 340; } },
          { name: 'Bastion Treasury', cost: 3800, desc: 'Massive +680 Gold/wave & +10 Ward Shield.', apply: t => { t.waveGold += 680; t.wardPerWave = 6; } },
          { name: 'Sunforge Central Mint', cost: 9200, desc: 'T5: Supreme treasury generates +1,850 Gold/wave & +25% to nearby Refineries!', apply: t => { t.waveGold += 1850; t.mintAura = 0.25; } }
        ]
      },
      {
        name: 'Compound Bank',
        tiers: [
          { name: 'Long Ledger', cost: 280, desc: '+30 Gold/wave & +2% bank efficiency.', apply: t => { t.waveGold += 30; } },
          { name: 'Coin Vault', cost: 550, desc: 'Holds gold inside a compound-interest Vault (15%/wave!).', apply: t => { t.isBank = true; t.bankBalance = t.bankBalance || 0; } },
          { name: 'Merchant Reserve', cost: 1400, desc: 'Expands vault cap to 12,000 & 18% interest/wave.', apply: t => { t.isBank = true; t.bankRate = 0.18; t.bankCap = 12000; } },
          { name: 'Sovereign Loan', cost: 3600, desc: 'Unlocks Dividend Payout ability (+1,250 Gold instant!).', apply: t => { t.isBank = true; t.bankCap = 18000; t.abilityId = 'bank_payout'; } },
          { name: 'Solarian Reserve', cost: 8800, desc: 'T5: Vault cap 35,000 at 24% interest/wave & auto-collects safely!', apply: t => { t.isBank = true; t.bankRate = 0.24; t.bankCap = 35000; t.waveGold += 400; } }
        ]
      },
      {
        name: 'Auto-Salvager',
        tiers: [
          { name: 'Market Stall', cost: 290, desc: '+45 Gold/wave & sells for +12% higher refund.', apply: t => { t.waveGold += 45; t.sellBonus = 0.12; } },
          { name: 'Scrap Magnet', cost: 560, desc: 'Boosts kill Gold inside 170px by +22%.', apply: t => { t.auraGold = 0.22; t.range = 170; } },
          { name: 'Trade Exchange', cost: 1480, desc: 'Passive +260 Gold/wave + grants +5 Core Lives when built!', apply: t => { t.waveGold += 260; t.grantLives = 5; } },
          { name: 'Sky Charter', cost: 3900, desc: 'Passive +620 Gold/wave + +20% global kill bounty.', apply: t => { t.waveGold += 620; t.globalGoldMult = 0.20; } },
          { name: 'Grand Trade Citadel', cost: 9600, desc: 'T5: Auto-collects +1,500 Gold/wave & shields the Core (+15 Ward/wave).', apply: t => { t.waveGold += 1500; t.wardPerWave = 15; t.globalGoldMult = 0.35; } }
        ]
      }
    ]
  },

  // --- 6 UNLOCKABLE SPECIALIST TOWERS ---
  assassin: {
    id: 'assassin', name: 'Shadowblade Assassin', short: 'Assassin', cat: 'ballistics', hotkey: 'Q',
    cost: 370, range: 138, rate: 1.35, dmg: 34, dmgType: 'kinetic', pierce: 1, isHitscan: true,
    seeStealth: true, critChance: 0.20,
    radius: 16, color: '#2b3642', accent: '#e85d75', desc: 'Stealth-seeing executioner specializing in crits & high-value targets.',
    paths: [
      {
        name: 'Executioner',
        tiers: [
          { name: 'Honed Edge', cost: 195, desc: '+18 dmg & +10% crit chance.', apply: t => { t.dmg += 18; t.critChance += 0.10; } },
          { name: 'Weakpoint Scan', cost: 390, desc: 'Marks enemies (+25% dmg taken for 3.5s).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); } },
          { name: 'Vital Strike', cost: 860, desc: 'Deals +75% dmg to Elites, Mini-Bosses & Bosses.', apply: t => { t.eliteBonus += 0.75; t.dmg += 35; } },
          { name: 'Headhunter', cost: 1850, desc: 'Unlocks Mark for Death (instant heavy strike on Strongest!).', apply: t => { t.executeMult = 1.9; t.abilityId = 'shadow_mark'; } },
          { name: 'Blade of the Eclipse', cost: 5200, desc: 'T5: 45% crit chance (3x), ignores armor, shreds bosses & resets speed on kill.', apply: t => { t.dmg += 185; t.critChance = 0.45; t.armorPierce = 1.0; t.eliteBonus += 1.1; t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Twin Fang',
        tiers: [
          { name: 'Fleet Foot', cost: 185, desc: '+30% attack speed.', apply: t => { t.rate *= 1.3; } },
          { name: 'Thrown Kunai', cost: 360, desc: 'Throws 2 blades per volley.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.isHitscan = false; t.projSpeed = 680; } },
          { name: 'Venom Coating', cost: 790, desc: 'Blades apply 14 DPS Poison suppressing regen.', apply: t => { t.poisonDps = Math.max(t.poisonDps, 14); t.poisonDur = 4.0; } },
          { name: 'Shadow Flurry', cost: 1740, desc: 'Throws 4 venom kunai at +30% speed.', apply: t => { t.multiShot = 4; t.rate *= 1.3; t.spread = 0.19; } },
          { name: 'Nightfall Cyclone', cost: 4800, desc: 'T5: Endless fan of 7 armor-piercing poisoned blades tearing waves apart.', apply: t => { t.multiShot = 7; t.dmg += 48; t.poisonDps = 45; t.armorPierce = 0.7; t.rate *= 1.45; } }
        ]
      },
      {
        name: 'Contract Guild',
        tiers: [
          { name: 'Silent Step', cost: 175, desc: '+34 range & +20% kill gold.', apply: t => { t.range += 34; t.killGoldBonus += 0.20; } },
          { name: 'Shadow Snare', cost: 350, desc: 'Blinks/stealth targets hit take 40% slow.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.40); t.slowDur = 2.6; } },
          { name: 'Disruptor Slayer', cost: 810, desc: '+100% damage vs Disruptors & Stealth units.', apply: t => { t.antiDisruptor = 2.0; t.revealOnHit = true; } },
          { name: 'Blood Contract', cost: 1760, desc: 'Eliminating Elites awards +120 Gold bonus.', apply: t => { t.transmuteGold = 45; t.killGoldBonus += 0.35; } },
          { name: 'Grandmaster Arbiter', cost: 4900, desc: 'T5: Strikes across the whole map ignoring cover, printing bounty gold.', apply: t => { t.range = 980; t.dmg += 110; t.killGoldBonus += 0.65; t.antiDisruptor = 2.5; } }
        ]
      }
    ]
  },

  medic: {
    id: 'medic', name: 'Aegis Field Medic', short: 'Medic', cat: 'tactical', hotkey: 'W',
    cost: 360, range: 155, rate: 0.9, dmg: 10, dmgType: 'arcane', pierce: 2,
    antiJam: true, cleanseCd: 3.5, wardPerWave: 3,
    radius: 17, color: '#2b8a82', accent: '#ffffff', desc: 'Cleanses tower Jams & Freezes, restores Ward Shield, and weakens foes.',
    paths: [
      {
        name: 'Triage Sanctuary',
        tiers: [
          { name: 'Fast Cleanse', cost: 180, desc: 'Halves jam duration on towers & +32 aura range.', apply: t => { t.range += 32; t.cleanseCd *= 0.65; } },
          { name: 'Shield Relay', cost: 350, desc: '+6 rechargeable Ward Shield per wave.', apply: t => { t.wardPerWave += 6; } },
          { name: 'Life Surge', cost: 780, desc: 'Heals +2 Core Lives after each wave (disabled in Survival).', apply: t => { t.healPerWave = (t.healPerWave || 0) + 2; } },
          { name: 'Sanctuary Dome', cost: 1680, desc: 'Unlocks Aegis Restoration (+15 Ward & cleanses ALL towers globally!).', apply: t => { t.auraAntiJam = true; t.wardPerWave += 10; t.abilityId = 'aegis_restore'; } },
          { name: 'Immortal Bastion Shrine', cost: 4600, desc: 'T5: Global jam immunity, +28 Ward/wave & +6 Core Lives/wave.', apply: t => { t.globalAntiJam = true; t.wardPerWave += 28; t.healPerWave = (t.healPerWave || 0) + 6; t.range += 70; } }
        ]
      },
      {
        name: 'Combat Surgeon',
        tiers: [
          { name: 'Triage Pulse', cost: 175, desc: 'Fires cleansing arcs at allies (+14% attack speed buff).', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.14); } },
          { name: 'Bio-Dart', cost: 340, desc: 'Attacks apply Weaken (+25% dmg taken) & reveal Stealth.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); t.seeStealth = true; } },
          { name: 'Stim Injector', cost: 790, desc: 'Boosts nearby towers +22% speed & +12% dmg.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.auraDmg = Math.max(t.auraDmg, 0.12); } },
          { name: 'Adrenal Ward', cost: 1720, desc: 'Strips enemy healing/regen & +32% aura speed.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.32); t.poisonDps = 20; } },
          { name: 'Arch-Surgeon Nexus', cost: 4700, desc: 'T5: Hyper-charges adjacent towers (+48% speed, +28% dmg) & neutralizes Elites.', apply: t => { t.auraSpeed = 0.48; t.auraDmg = 0.28; t.weakenStrong = true; t.dmg += 45; } }
        ]
      },
      {
        name: 'Arcane Purifier',
        tiers: [
          { name: 'Null Beam', cost: 185, desc: '+14 Arcane damage ignoring 50% armor.', apply: t => { t.dmg += 14; t.armorPierce = 0.5; } },
          { name: 'Cleanse Nova', cost: 360, desc: 'Pulses purge enemy shields & buffs inside range.', apply: t => { t.shieldMult = 2.0; t.isPulse = true; t.pierce = 6; } },
          { name: 'Searing Light', cost: 810, desc: 'Deals heavy damage vs Stealth & Disruptors.', apply: t => { t.antiDisruptor = 1.9; t.dmg += 26; } },
          { name: 'Purification Beam', cost: 1780, desc: 'Strips elemental immunities & hits 10 targets per pulse.', apply: t => { t.pierce = 10; t.ignoreImmunity = true; t.dmg += 34; } },
          { name: 'Beacon of Solaria', cost: 4900, desc: 'T5: Blinding purifying light cleanses towers & incinerates Hollow shields globally.', apply: t => { t.range += 65; t.dmg += 110; t.shieldMult = 3.0; t.ignoreImmunity = true; t.weakenStrong = true; } }
        ]
      }
    ]
  },

  summoner: {
    id: 'summoner', name: 'Rift Summoner', short: 'Summoner', cat: 'construct', hotkey: 'E',
    cost: 490, range: 150, rate: 0.72, dmg: 18, dmgType: 'arcane', pierce: 3, projSpeed: 480,
    summonType: 'golem', summonCd: 7.5, maxSummons: 2,
    radius: 19, color: '#2b5e66', accent: '#62f5df', desc: 'Conjures armored Stone Golems, Drakes & Rift Knights onto lanes.',
    paths: [
      {
        name: 'Golem Warden',
        tiers: [
          { name: 'Dense Granite', cost: 240, desc: '+1 max Golem & tougher smash dmg.', apply: t => { t.maxSummons += 1; t.summonPower = (t.summonPower || 1) + 0.35; } },
          { name: 'Runed Fists', cost: 460, desc: 'Golems slow & crack armor on slam.', apply: t => { t.summonArmorPierce = 0.5; t.summonSlow = true; } },
          { name: 'Obsidian Colossi', cost: 980, desc: 'Upgrades summons to heavy Obsidian Golems (+2x power).', apply: t => { t.summonPower = (t.summonPower || 1) + 1.0; t.summonCd *= 0.8; } },
          { name: 'Titan Portal', cost: 2150, desc: 'Unlocks Call of the Colossus ability (spawns giant temporary Titan!).', apply: t => { t.maxSummons += 2; t.abilityId = 'summon_titan'; } },
          { name: 'Monolith Gatekeeper', cost: 5400, desc: 'T5: Summons an army of unstoppable Golems crushing Bosses & splitting packs.', apply: t => { t.maxSummons = 7; t.summonPower = 4.2; t.summonCd = 4.0; t.dmg += 65; } }
        ]
      },
      {
        name: 'Sky Drake Caller',
        tiers: [
          { name: 'Winged Familiar', cost: 250, desc: 'Summons patrolling Thermal Drakes hunting Flying foes.', apply: t => { t.summonType = 'drake'; t.summonPower = (t.summonPower || 1) + 0.3; } },
          { name: 'Fire Breath', cost: 480, desc: 'Drakes ignite targets with burn stacks.', apply: t => { t.burnDps = Math.max(t.burnDps, 18); t.maxSummons += 1; } },
          { name: 'Elder Wyverns', cost: 1020, desc: 'Drakes gain lightning breath shredding shields.', apply: t => { t.summonPower = (t.summonPower || 1) + 1.1; t.shieldMult = 2.0; } },
          { name: 'Brood Nest', cost: 2200, desc: 'Maintains 5 simultaneous hunting Drakes.', apply: t => { t.maxSummons = 5; t.summonCd *= 0.72; } },
          { name: 'Sun-Drake Archon', cost: 5600, desc: 'T5: Majestic solar dragons blanket the entire map in thermal & voltaic fire.', apply: t => { t.maxSummons = 7; t.summonPower = 4.5; t.ignoreImmunity = true; t.burnDps = 55; } }
        ]
      },
      {
        name: 'Rift Channeler',
        tiers: [
          { name: 'Echo Bolt', cost: 215, desc: '+18 Arcane dmg & +30 range.', apply: t => { t.dmg += 18; t.range += 30; } },
          { name: 'Soul Sight', cost: 420, desc: 'Summoner & minions detect Stealth.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Dual Rift', cost: 920, desc: 'Fires twin arcane orbs that bounce to nearby enemies.', apply: t => { t.multiShot = 2; t.ricochet = 3; } },
          { name: 'Siphon Link', cost: 2050, desc: 'Summon hits award bonus Gold & weaken foes.', apply: t => { t.weakenDur = 3.5; t.killGoldBonus += 0.25; } },
          { name: 'Sovereign Riftmaster', cost: 5300, desc: 'T5: Opens permanent arcane rifts showering piercing bolts & rapid summons.', apply: t => { t.multiShot = 4; t.ricochet = 5; t.dmg += 120; t.rate *= 1.5; t.ignoreImmunity = true; } }
        ]
      }
    ]
  },

  ranger: {
    id: 'ranger', name: 'Horizon Ranger', short: 'Ranger', cat: 'ballistics', hotkey: 'R',
    cost: 330, range: 175, rate: 1.45, dmg: 16, dmgType: 'kinetic', pierce: 3, projSpeed: 640,
    antiAirBonus: 0.40, seeStealth: true,
    radius: 17, color: '#45753b', accent: '#c9f25c', desc: 'Agile long-range marksman excelling vs Flying & Stealth invaders.',
    paths: [
      {
        name: 'Sky Hunter',
        tiers: [
          { name: 'Fletched Broadheads', cost: 165, desc: '+50% dmg vs Flying & +25 range.', apply: t => { t.antiAirBonus += 0.50; t.range += 25; } },
          { name: 'Twin Arrows', cost: 320, desc: 'Fires 2 rapid arrows per shot.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); t.spread = 0.12; } },
          { name: 'Flak Tips', cost: 720, desc: 'Arrows explode near Flying foes for 38px splash.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 38); t.dmg += 18; } },
          { name: 'Falcon Companion', cost: 1580, desc: 'Summons a patrolling Falcon swooping fast & flying targets!', apply: t => { t.summonType = 'hawk'; t.maxSummons = 1; t.summonCd = 4.0; } },
          { name: 'Tempest Bow Sovereign', cost: 4500, desc: 'T5: Fires 5 homing sky-breaker arrows shredding airships & Zephyrax.', apply: t => { t.multiShot = 5; t.antiAirBonus = 2.0; t.dmg += 70; t.homing = true; t.rate *= 1.4; } }
        ]
      },
      {
        name: 'Briar Tracker',
        tiers: [
          { name: 'Thorn Tips', cost: 160, desc: 'Arrows bleed/poison targets (10 DPS).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 10); t.poisonDur = 3.5; } },
          { name: 'Entangling Shot', cost: 325, desc: 'Slows struck targets 35% for 2.2s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.35); t.slowDur = 2.2; } },
          { name: 'Bramble Patch', cost: 740, desc: 'Arrows sprout slowing thorn pools on the path.', apply: t => { t.poolType = 'bramble'; t.poolDur = 4.2; t.poolDps = 20; } },
          { name: 'Arrow Storm', cost: 1620, desc: 'Unlocks Volley Rain covering the whole screen!', apply: t => { t.rate *= 1.3; t.abilityId = 'arrow_rain'; } },
          { name: 'Verdant Sentinel', cost: 4600, desc: 'T5: Piercing vine-arrows root swarms & crush armor with toxic brambles.', apply: t => { t.poolDps = 55; t.poisonDps = 45; t.pierce += 6; t.dmg += 68; t.armorPierce = 0.7; } }
        ]
      },
      {
        name: 'Horizon Scout',
        tiers: [
          { name: 'Eagle Eye', cost: 155, desc: '+45 range & +15% projectile speed.', apply: t => { t.range += 45; t.projSpeed *= 1.15; } },
          { name: 'Beacon Flare', cost: 310, desc: 'Grants Stealth sight aura to nearby towers.', apply: t => { t.auraStealth = true; t.revealAura = true; } },
          { name: 'Swift Quiver', cost: 690, desc: '+45% fire rate & +15% crit chance.', apply: t => { t.rate *= 1.45; t.critChance += 0.15; } },
          { name: 'Homing Feathers', cost: 1540, desc: 'Arrows curve accurately after Blinking & Fast enemies.', apply: t => { t.homing = true; t.dmg += 24; t.eliteBonus += 0.35; } },
          { name: 'Dawnbreaker Outrider', cost: 4400, desc: 'T5: Global-range seeking arrows light up Stealth & strike 3 targets simultaneously.', apply: t => { t.range = 640; t.multiShot = 3; t.homing = true; t.dmg += 75; t.rate *= 1.45; } }
        ]
      }
    ]
  },

  trapper: {
    id: 'trapper', name: 'Ironjaw Trapper', short: 'Trapper', cat: 'construct', hotkey: 'T',
    cost: 360, range: 135, rate: 0.7, dmg: 22, dmgType: 'explosive',
    dropMines: true, mineCd: 3.1, mineDmg: 42, maxMines: 8,
    radius: 18, color: '#6b4f35', accent: '#f07b32', desc: 'Deploys proximity mines, acid snares & gold-bounty traps on lanes.',
    paths: [
      {
        name: 'Minefield Saboteur',
        tiers: [
          { name: 'Shaped Mines', cost: 175, desc: '+28 mine damage & +3 max mines.', apply: t => { t.mineDmg += 28; t.maxMines += 3; } },
          { name: 'Fast Dispenser', cost: 340, desc: 'Deploys mines 30% faster.', apply: t => { t.mineCd *= 0.70; } },
          { name: 'Cluster Mines', cost: 760, desc: 'Detonations hit wide 62px blast & stun briefly.', apply: t => { t.mineRadius = 62; t.stunDur = Math.max(t.stunDur, 0.7); t.mineDmg += 45; } },
          { name: 'Satchel Barrage', cost: 1640, desc: 'Unlocks Carpet Minefield ability (drops 8 mines immediately!).', apply: t => { t.maxMines += 6; t.abilityId = 'mine_field'; } },
          { name: 'Cataclysm Sapper', cost: 4700, desc: 'T5: Massive plasma mines obliterate Bosses & ignore armor completely.', apply: t => { t.mineDmg = 460; t.mineRadius = 86; t.mineCd = 1.6; t.maxMines = 22; t.armorPierce = 1.0; } }
        ]
      },
      {
        name: 'Snap-Trap Guild',
        tiers: [
          { name: 'Bear Jaws', cost: 170, desc: 'Mines slow survivors 50% for 2.5s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.50); t.slowDur = 2.5; } },
          { name: 'Anti-Stealth Wire', cost: 325, desc: 'Traps trigger on Stealth & strip cloak.', apply: t => { t.seeStealth = true; t.revealOnHit = true; } },
          { name: 'Armor Caltrops', cost: 740, desc: 'Shreds armor & applies poison (18 DPS).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 18); t.armorPierce = 0.6; } },
          { name: 'Titan Snare', cost: 1680, desc: 'Deals +90% bonus damage vs Elites & Mini-Bosses.', apply: t => { t.eliteBonus += 0.90; t.weakenDur = 3.5; } },
          { name: 'Ironjaw Bastion', cost: 4800, desc: 'T5: Unbreakable jaws weaken & halt entire armored columns cold.', apply: t => { t.mineDmg += 190; t.stunDur = 1.6; t.weakenStrong = true; t.eliteBonus += 1.2; } }
        ]
      },
      {
        name: 'Bounty Smuggler',
        tiers: [
          { name: 'Coin Rig', cost: 190, desc: 'Detonated traps grant +8 bonus gold each.', apply: t => { t.trapGold = (t.trapGold || 0) + 8; } },
          { name: 'Wide Toss', cost: 340, desc: '+45 mine throw range.', apply: t => { t.range += 45; } },
          { name: 'Loot Box Trap', cost: 780, desc: '+22 bonus gold per mine + +65 Gold/wave.', apply: t => { t.trapGold += 22; t.waveGold += 65; } },
          { name: 'Syndicate Vault', cost: 1750, desc: '+190 Gold/wave & mines hold 2 charges.', apply: t => { t.waveGold += 190; t.maxMines += 6; t.trapGold += 18; } },
          { name: 'Gilded Traplord', cost: 4950, desc: 'T5: Golden shrapnel mines explode for huge cash payouts & +480 Gold/wave.', apply: t => { t.waveGold += 480; t.trapGold += 55; t.mineDmg += 220; } }
        ]
      }
    ]
  },

  chronomancer: {
    id: 'chronomancer', name: 'Aether Chronomancer', short: 'Chrono', cat: 'tactical', hotkey: 'Y',
    cost: 560, range: 148, rate: 0.78, dmg: 18, dmgType: 'arcane', pierce: 8,
    isPulse: true, slowFactor: 0.38, slowDur: 2.6,
    radius: 19, color: '#1c6d75', accent: '#75f2e6', desc: 'Warps enemy timeflow, accelerates allied cooldowns & rewinds threats.',
    paths: [
      {
        name: 'Temporal Stasis',
        tiers: [
          { name: 'Heavy Seconds', cost: 260, desc: 'Increases slow to 52% & +26 range.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.52); t.range += 26; } },
          { name: 'Echo Freeze', cost: 490, desc: 'Every 3rd pulse stuns non-bosses for 1.0s.', apply: t => { t.stunDur = Math.max(t.stunDur, 1.0); } },
          { name: 'Rewind Ripple', cost: 1050, desc: 'Periodically shoves non-boss enemies backwards down the lane!', apply: t => { t.knockback = Math.max(t.knockback, 36); } },
          { name: 'Chrono-Freeze', cost: 2250, desc: 'Unlocks Chrono-Freeze ability (freezes battlefield time for 4.5s!).', apply: t => { t.abilityId = 'chrono_freeze'; t.slowFactor = 0.68; } },
          { name: 'Sovereign Hourglass', cost: 5800, desc: 'T5: Massive aura bends time, rewinds elites, & boosts allies +35% speed.', apply: t => { t.range += 65; t.knockback = 70; t.slowFactor = 0.80; t.auraSpeed = Math.max(t.auraSpeed, 0.35); t.ignoreImmunity = true; } }
        ]
      },
      {
        name: 'Haste Architect',
        tiers: [
          { name: 'Quickened Gears', cost: 245, desc: 'Accelerates nearby towers by +16% attack speed.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.16); } },
          { name: 'Slipstream', cost: 470, desc: 'Reduces ability cooldowns by 15% & +22% aura speed.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.22); t.auraCdMult = 0.85; } },
          { name: 'Second Wind', cost: 980, desc: 'Grants +15% range & jam resistance inside aura.', apply: t => { t.auraRange = 24; t.auraAntiJam = true; } },
          { name: 'Accelerated Era', cost: 2150, desc: 'Global cooldown speedup (+20% faster abilities) & +30% speed aura.', apply: t => { t.auraSpeed = 0.30; t.auraCdMult = 0.72; } },
          { name: 'Arch-Chronos Spire', cost: 5600, desc: 'T5: Supercharges surrounding army (+50% speed, -35% CD, +22% dmg).', apply: t => { t.auraSpeed = 0.50; t.auraDmg = 0.22; t.auraCdMult = 0.65; t.range += 50; } }
        ]
      },
      {
        name: 'Entropy Weaver',
        tiers: [
          { name: 'Aged Plating', cost: 235, desc: 'Pulses erode armor & apply Weaken (+25% dmg taken).', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.0); t.armorPierce = 0.5; } },
          { name: 'Time Glimpse', cost: 460, desc: 'Reveals Stealth & damages shielded units +50%.', apply: t => { t.seeStealth = true; t.shieldMult = 1.5; } },
          { name: 'Decay Wave', cost: 960, desc: 'Deals heavy percentage-scaled Arcane pulses (+38 dmg).', apply: t => { t.dmg += 38; t.pctHpDmg = 0.025; } },
          { name: 'Rift Collapse', cost: 2100, desc: 'Pulls extra damage vs Bosses & halves enemy regen.', apply: t => { t.pctHpDmg = 0.045; t.eliteBonus += 0.5; t.poisonDps = 25; } },
          { name: 'Paradox Engine', cost: 5700, desc: 'T5: Tears 8% max HP off non-bosses & blasts bosses with relentless time-rifts.', apply: t => { t.pctHpDmg = 0.08; t.dmg += 140; t.weakenStrong = true; t.ignoreImmunity = true; t.rate *= 1.4; } }
        ]
      }
    ]
  },

  sunweaver: {
    id: 'sunweaver', name: 'Helios Sunweaver', short: 'Sunweaver', cat: 'elemental', hotkey: 'U',
    cost: 460, range: 165, rate: 2.2, dmg: 15, dmgType: 'thermal', isBeam: true, seeStealth: true,
    radius: 18, color: '#b86b1b', accent: '#fff099', desc: 'Focusing prism array projecting escalating solar beams that melt armor and expose Stealth.',
    paths: [
      {
        name: 'Solar Crucible',
        tiers: [
          { name: 'Polished Lenses', cost: 220, desc: '+25% beam damage & faster ramp-up.', apply: t => { t.dmg *= 1.25; t.beamRampBonus = 0.5; } },
          { name: 'Searing Focus', cost: 430, desc: '50% armor pierce & ignites targets (16 burn DPS).', apply: t => { t.armorPierce = Math.max(t.armorPierce, 0.50); t.burnDps = Math.max(t.burnDps, 16); } },
          { name: 'Refraction Lattice', cost: 920, desc: 'Locks onto 2 simultaneous targets with twin sunbeams.', apply: t => { t.multiShot = Math.max(t.multiShot, 2); } },
          { name: 'Helios Flare', cost: 1960, desc: '+28 beam dmg & unlocks Helios Flare global shield-breaker.', apply: t => { t.dmg += 28; t.abilityId = 'solar_flare'; } },
          { name: 'Apex Star-Prism', cost: 5400, desc: 'T5: Triple penetrating solar beams ignore armor & elemental immunity.', apply: t => { t.multiShot = 3; t.dmg += 95; t.armorPierce = 1.0; t.ignoreImmunity = true; t.burnDps = 75; } }
        ]
      },
      {
        name: 'Light Conduit',
        tiers: [
          { name: 'Prism Relay', cost: 210, desc: '+38 solar beam range.', apply: t => { t.range += 38; } },
          { name: 'Purifying Ray', cost: 410, desc: 'Deals 1.8x to shields & applies purifying poison (14 DPS).', apply: t => { t.poisonDps = Math.max(t.poisonDps, 14); t.shieldMult = Math.max(t.shieldMult, 1.8); } },
          { name: 'Radiant Ward', cost: 880, desc: 'Buffs adjacent towers +15% fire rate & Stealth sight.', apply: t => { t.auraSpeed = Math.max(t.auraSpeed, 0.15); t.auraStealth = true; } },
          { name: 'Corona Matrix', cost: 1880, desc: 'Weakens hit enemies (+25% dmg) & grants +18% dmg aura.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 4.0); t.auraDmg = Math.max(t.auraDmg, 0.18); } },
          { name: 'Solarian Light-Beacon', cost: 5200, desc: 'T5: Global Stealth sight, +34% speed & +28% dmg aura, strong weaken.', apply: t => { t.range += 80; t.auraSpeed = 0.34; t.auraDmg = 0.28; t.globalStealth = true; t.weakenStrong = true; } }
        ]
      },
      {
        name: 'Mirage Weaver',
        tiers: [
          { name: 'Heat Shimmer', cost: 205, desc: 'Slows scorched enemies 28% for 2.0s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.28); t.slowDur = 2.0; } },
          { name: 'Sunspot Burst', cost: 420, desc: 'Beams erupt in 40px solar splash around target.', apply: t => { t.splashRadius = Math.max(t.splashRadius, 40); } },
          { name: 'Golden Glare', cost: 860, desc: '+25% kill Gold & strips Stealth on hit.', apply: t => { t.killGoldBonus += 0.25; t.revealOnHit = true; } },
          { name: 'Blinding Nova', cost: 1820, desc: 'Adds 0.55s stun & emits periodic fiery rings.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.55); t.fireRing = true; } },
          { name: 'Crown of Noon', cost: 4950, desc: 'T5: Wide 68px blazing explosions, +55% kill Gold & +80% vs Elites.', apply: t => { t.splashRadius = 68; t.dmg += 85; t.killGoldBonus = 0.55; t.eliteBonus += 0.80; } }
        ]
      }
    ]
  },

  warden: {
    id: 'warden', name: 'Bulwark Seismic Warden', short: 'Warden', cat: 'tactical', hotkey: 'I',
    cost: 450, range: 128, rate: 0.82, dmg: 28, dmgType: 'explosive', pierce: 7,
    isPulse: true, knockback: 18,
    radius: 19, color: '#4a5568', accent: '#f5b82e', desc: 'Hydraulic bastion slamming seismic shockwaves that knock back & shatter armor.',
    paths: [
      {
        name: 'Tectonic Hammer',
        tiers: [
          { name: 'Heavy Piston', cost: 215, desc: '+16 slam damage & stronger knockback.', apply: t => { t.dmg += 16; t.knockback += 8; } },
          { name: 'Fault Line', cost: 420, desc: 'Stuns non-bosses 0.75s & 45% armor pierce.', apply: t => { t.stunDur = Math.max(t.stunDur, 0.75); t.armorPierce = Math.max(t.armorPierce, 0.45); } },
          { name: 'Aftershock Crater', cost: 910, desc: 'Slams leave molten craters & deal +34 dmg.', apply: t => { t.poolType = 'fire'; t.poolDur = 3.2; t.poolDps = 26; t.dmg += 34; } },
          { name: 'Earthshaker', cost: 1920, desc: '+42 dmg & unlocks Seismic Shock global quake.', apply: t => { t.dmg += 42; t.abilityId = 'seismic_shock'; } },
          { name: 'Titan Hammer of Sol', cost: 5300, desc: 'T5: Massive tectonic shockwaves crush armor, stun 1.45s & shred Bosses.', apply: t => { t.dmg += 145; t.stunDur = 1.45; t.knockback = 52; t.armorPierce = 1.0; t.eliteBonus += 0.90; } }
        ]
      },
      {
        name: 'Bastion Aegis',
        tiers: [
          { name: 'Reinforced Plates', cost: 210, desc: '+28 aura radius & +4 Ward Shield per wave.', apply: t => { t.range += 28; t.wardPerWave = (t.wardPerWave || 0) + 4; } },
          { name: 'Shock Absorbers', cost: 405, desc: 'Immunity to jams & halves jam duration for allies.', apply: t => { t.antiJam = true; t.auraAntiJam = true; } },
          { name: 'Fortified Garrison', cost: 870, desc: '+16% dmg aura & +6 additional Ward Shield/wave.', apply: t => { t.auraDmg = Math.max(t.auraDmg, 0.16); t.wardPerWave += 6; } },
          { name: 'Iron Curtain', cost: 1850, desc: 'Weakens slammed foes & restores +2 Lives per wave.', apply: t => { t.weakenDur = Math.max(t.weakenDur, 3.5); t.healPerWave = (t.healPerWave || 0) + 2; } },
          { name: 'Unbreakable Citadel', cost: 5100, desc: 'T5: Global jam immunity, +24 Ward/wave, +30% dmg & +32 range aura.', apply: t => { t.globalAntiJam = true; t.wardPerWave = 24; t.auraDmg = 0.30; t.auraRange = 32; t.range += 55; } }
        ]
      },
      {
        name: 'Flak Thumper',
        tiers: [
          { name: 'Shrapnel Vents', cost: 205, desc: '+65% dmg vs Flying & +4 pierce.', apply: t => { t.antiAirBonus += 0.65; t.pierce += 4; } },
          { name: 'Pressure Wave', cost: 395, desc: 'Slows slammed enemies 42% for 2.4s.', apply: t => { t.slowFactor = Math.max(t.slowFactor, 0.42); t.slowDur = 2.4; } },
          { name: 'Magnetic Slag', cost: 860, desc: '2.2x shield shred & detects Stealth.', apply: t => { t.shieldMult = Math.max(t.shieldMult, 2.2); t.seeStealth = true; } },
          { name: 'Gravity Well', cost: 1800, desc: 'Heavy knockback (+24) & +35% slam rate.', apply: t => { t.knockback += 24; t.rate *= 1.35; } },
          { name: 'Maelstrom Crusher', cost: 4850, desc: 'T5: Rapid 20-target shockwaves slow 70% & apply strong weaken.', apply: t => { t.pierce = 20; t.rate *= 1.55; t.dmg += 85; t.slowFactor = 0.70; t.weakenStrong = true; } }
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
