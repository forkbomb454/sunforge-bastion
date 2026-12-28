// SUNFORGE: BASTION PROTOCOL — 6-Branch Talent Tree (30 Nodes), 26 Achievements (4 Secret) & Cosmetics

export const TALENT_BRANCHES = [
  { id: 'offensive', name: 'Offensive', color: '#eb5e34', desc: 'Sharpen damage, crits & armor penetration.' },
  { id: 'defensive', name: 'Defensive', color: '#3ec2f0', desc: 'Fortify the Sunforge Core & ward off jams.' },
  { id: 'economic',  name: 'Economic',  color: '#f2b830', desc: 'Grow starting gold, mint output & bank interest.' },
  { id: 'support',   name: 'Support',   color: '#2bb5a8', desc: 'Expand synergy ranges, auras & status duration.' },
  { id: 'hero',      name: 'Hero',      color: '#e85d75', desc: 'Accelerate Hero XP & active ability power.' },
  { id: 'tactical',  name: 'Tactical',  color: '#7ac460', desc: 'Unlock flexible cross-pathing & demolition perks.' }
];

export const TALENT_DEFS = [
  // Offensive (5)
  { id: 'off_edge',    branch: 'offensive', name: 'Tempered Alloys',   maxRank: 3, cost: 20, costStep: 15, desc: '+5% base damage per rank for all towers.' },
  { id: 'off_pierce',  branch: 'offensive', name: 'Serrated Bolts',    maxRank: 2, cost: 25, costStep: 20, desc: '+1 pierce per rank on non-beam projectiles.' },
  { id: 'off_armor',   branch: 'offensive', name: 'Breech Protocol',   maxRank: 2, cost: 30, costStep: 25, desc: '+10% armor penetration per rank.' },
  { id: 'off_boss',    branch: 'offensive', name: 'Titan Doctrine',    maxRank: 2, cost: 35, costStep: 30, desc: '+12% damage vs Bosses & Elites per rank.' },
  { id: 'off_crit',    branch: 'offensive', name: 'Precision Optics',  maxRank: 1, cost: 50, costStep: 0,  desc: 'Grants +8% critical strike chance (2x dmg) globally.' },
  // Defensive (5)
  { id: 'def_ward',    branch: 'defensive', name: 'Aegis Ward Shield', maxRank: 3, cost: 20, costStep: 15, desc: '+15 rechargeable blue Ward Shield lives per rank.' },
  { id: 'def_lives',   branch: 'defensive', name: 'Reinforced Core',   maxRank: 2, cost: 25, costStep: 20, desc: '+20 starting Core Lives per rank.' },
  { id: 'def_jam',     branch: 'defensive', name: 'Insulated Relays',  maxRank: 2, cost: 25, costStep: 20, desc: '-25% enemy Jam & Freeze duration on towers per rank.' },
  { id: 'def_spikes',  branch: 'defensive', name: 'Exit Razor-Mines',  maxRank: 1, cost: 35, costStep: 0,  desc: 'Auto-deploys a 35-dmg defensive mine pile at every lane exit.' },
  { id: 'def_regen',   branch: 'defensive', name: 'Core Reconstruction', maxRank: 1, cost: 45, costStep: 0, desc: 'Restores +2 Core Lives after every cleared wave (not Survival).' },
  // Economic (5)
  { id: 'eco_gold',    branch: 'economic',  name: 'Bastion Stipend',   maxRank: 3, cost: 20, costStep: 15, desc: '+85 starting Gold per rank.' },
  { id: 'eco_bounty',  branch: 'economic',  name: 'Salvage Rights',    maxRank: 2, cost: 25, costStep: 20, desc: '+6% kill Gold per rank.' },
  { id: 'eco_sell',    branch: 'economic',  name: 'Broker Guild',      maxRank: 2, cost: 25, costStep: 15, desc: '+5% sell refund ratio per rank.' },
  { id: 'eco_bank',    branch: 'economic',  name: 'Compound Charter',  maxRank: 2, cost: 30, costStep: 25, desc: '+3% Bank interest rate & +20% vault cap per rank.' },
  { id: 'eco_clear',   branch: 'economic',  name: 'Demolition Rebate', maxRank: 1, cost: 35, costStep: 0,  desc: '-40% cost to demolish map obstacles.' },
  // Support (5)
  { id: 'sup_range',   branch: 'support',   name: 'Surveyor Lenses',   maxRank: 3, cost: 20, costStep: 15, desc: '+5% attack range per rank.' },
  { id: 'sup_status',  branch: 'support',   name: 'Lingering Agents',  maxRank: 2, cost: 25, costStep: 20, desc: '+20% duration on Burn, Poison, Slow & Cryo per rank.' },
  { id: 'sup_syn',     branch: 'support',   name: 'Resonance Grid',    maxRank: 2, cost: 30, costStep: 20, desc: '+25px Synergy link radius per rank.' },
  { id: 'sup_cd',      branch: 'support',   name: 'Rapid Conduits',    maxRank: 2, cost: 30, costStep: 25, desc: '-8% ability cooldowns per rank.' },
  { id: 'sup_map',     branch: 'support',   name: 'Civic Powerhouse',  maxRank: 1, cost: 40, costStep: 0,  desc: '-25% cooldown on interactive Map Mechanics.' },
  // Hero (5)
  { id: 'her_xp',      branch: 'hero',      name: 'Combat Chronicle',  maxRank: 3, cost: 20, costStep: 15, desc: '+18% Hero XP earned per rank.' },
  { id: 'her_start',   branch: 'hero',      name: 'Vanguard Training', maxRank: 2, cost: 30, costStep: 25, desc: 'Your Hero deploys at Level 2 (Rank 1) or Level 3 (Rank 2).' },
  { id: 'her_cost',    branch: 'hero',      name: 'Honor Guard Grant', maxRank: 2, cost: 25, costStep: 15, desc: '-12% Hero deployment & level-up Gold cost per rank.' },
  { id: 'her_ab',      branch: 'hero',      name: 'Command Authority', maxRank: 2, cost: 30, costStep: 25, desc: '+15% Hero active & ultimate power per rank.' },
  { id: 'her_aura',    branch: 'hero',      name: 'Inspiring Banner',  maxRank: 1, cost: 45, costStep: 0,  desc: 'Hero boosts attack speed of adjacent towers by +8%.' },
  // Tactical (5)
  { id: 'tac_speed',   branch: 'tactical',  name: 'Clockwork Oiling',  maxRank: 3, cost: 20, costStep: 15, desc: '+4% attack speed per rank.' },
  { id: 'tac_first',   branch: 'tactical',  name: 'First Volley',      maxRank: 1, cost: 30, costStep: 0,  desc: 'Your first Vanguard Marksman every match is FREE.' },
  { id: 'tac_elev',    branch: 'tactical',  name: 'High Ground Edge',  maxRank: 2, cost: 25, costStep: 20, desc: '+10% bonus damage on Elevated Pads per rank.' },
  { id: 'tac_cores',   branch: 'tactical',  name: 'Core Prospector',   maxRank: 2, cost: 30, costStep: 20, desc: '+15% Star-Cores earned from victories & bosses per rank.' },
  { id: 'tac_dual',    branch: 'tactical',  name: 'Dual Apex License', maxRank: 1, cost: 65, costStep: 0,  desc: 'Permits TWO copies of each Tier-5 specialization per match!' }
];

export const UNLOCK_SHOP = {
  towers: [
    { id: 'assassin',     cost: 45, name: 'Shadowblade Assassin' },
    { id: 'medic',        cost: 45, name: 'Aegis Field Medic' },
    { id: 'summoner',     cost: 60, name: 'Rift Summoner' },
    { id: 'ranger',       cost: 40, name: 'Horizon Ranger' },
    { id: 'trapper',      cost: 45, name: 'Ironjaw Trapper' },
    { id: 'chronomancer', cost: 70, name: 'Aether Chronomancer' },
    { id: 'sunweaver',    cost: 55, name: 'Helios Sunweaver' },
    { id: 'warden',       cost: 50, name: 'Bulwark Seismic Warden' }
  ],
  heroes: [
    { id: 'tinker7',  cost: 65, name: 'Tinker-7' },
    { id: 'vespera',  cost: 65, name: 'Vespera Nightveil' },
    { id: 'zephyr',   cost: 75, name: 'Zephyr Stormcaller' },
    { id: 'malakor',  cost: 90, name: 'Malakor the Chronosmith' }
  ],
  maps: [
    { id: 'verdant_bayou',    cost: 40, name: 'Emerald Sinkhole' },
    { id: 'sunken_ruins',     cost: 45, name: 'Sunken Observatory' },
    { id: 'obsidian_caldera', cost: 50, name: 'Obsidian Caldera' },
    { id: 'tri_bastion',      cost: 65, name: 'Tri-Gate Citadel' },
    { id: 'aether_circuit',   cost: 70, name: 'Aether Conduit Grid' },
    { id: 'crown_eclipse',    cost: 85, name: 'Crown of the Eclipse' }
  ]
};

export const COSMETIC_SKINS = [
  { id: 'brass_classic', name: 'Solarian Brass',    cost: 0,  trail: '#f5cb3b', ring: '#eab308', desc: 'Classic sunlit bronze tracers & golden command rings.' },
  { id: 'verdigris',     name: 'Verdigris Patrol',  cost: 35, trail: '#3fd4c2', ring: '#2bb5a8', desc: 'Oxidized teal-mint kinetic trails & aura rings.' },
  { id: 'ember_forge',   name: 'Ember Forge',       cost: 50, trail: '#f26a3b', ring: '#eb5e34', desc: 'Molten coral-orange sparks and heated brass rings.' },
  { id: 'frost_steel',   name: 'Glacial Steel',     cost: 50, trail: '#5ad1f5', ring: '#3ec2f0', desc: 'Crisp pale-blue arctic traces and ice halos.' },
  { id: 'ivory_royal',   name: 'Royal Ivory',       cost: 85, trail: '#fff7e0', ring: '#f7d66b', desc: 'Ceremonial alabaster & gilded royal sun-trails.' }
];

export const ACHIEVEMENT_DEFS = [
  { id: 'first_blood',    name: 'First Volley',        cores: 10, desc: 'Defeat your first 25 Hollow enemies.' },
  { id: 'wave_10',        name: 'Line Holds Firm',     cores: 15, desc: 'Reach Wave 10 in any match.' },
  { id: 'wave_20',        name: 'Colossus Witness',    cores: 20, desc: 'Reach Wave 20 and face Kragmor.' },
  { id: 'wave_40',        name: 'Bastion Victor',      cores: 30, desc: 'Complete Standard Wave 40.' },
  { id: 'wave_60',        name: 'Sovereign Slayer',    cores: 40, desc: 'Reach Wave 60.' },
  { id: 'wave_80',        name: 'Aether Breaker',      cores: 50, desc: 'Reach Wave 80.' },
  { id: 'wave_100',       name: 'Eclipse Conqueror',   cores: 75, desc: 'Reach Wave 100 and challenge Solaris Eclipse.' },
  { id: 'first_t5',       name: 'Apex Forged',         cores: 25, desc: 'Upgrade any tower to Tier 5.' },
  { id: 'triple_t5',      name: 'Council of Titans',   cores: 40, desc: 'Have 3 Tier-5 towers active simultaneously.' },
  { id: 'hero_lv10',      name: 'Ultimate Awakened',   cores: 20, desc: 'Level a Hero to Level 10.' },
  { id: 'hero_lv20',      name: 'Living Legend',       cores: 40, desc: 'Level a Hero to maximum Level 20.' },
  { id: 'syn_first',      name: 'Combined Arms',       cores: 15, desc: 'Activate your first Tower Synergy.' },
  { id: 'syn_three',      name: 'Grand Strategy',      cores: 30, desc: 'Run 3 distinct Synergies in a single match.' },
  { id: 'boss_1',         name: 'Iron Breaker',        cores: 25, desc: 'Defeat any Major Boss.' },
  { id: 'boss_5',         name: 'Titan Hunter',        cores: 60, desc: 'Defeat 5 Major Bosses lifetime.' },
  { id: 'kills_1000',     name: 'Swarm Scourge',       cores: 25, desc: 'Defeat 1,000 enemies lifetime.' },
  { id: 'kills_10000',    name: 'Wall of Solaria',     cores: 60, desc: 'Defeat 10,000 enemies lifetime.' },
  { id: 'gold_50k',       name: 'Master Treasurer',    cores: 30, desc: 'Earn 50,000 Gold lifetime.' },
  { id: 'hard_win',       name: 'Steel Discipline',    cores: 45, desc: 'Win a match on Hard mode.' },
  { id: 'boss_rush_win',  name: 'Gauntlet Survivor',   cores: 55, desc: 'Clear all 5 bosses in Boss Rush.' },
  { id: 'talent_5',       name: 'Scholar of War',      cores: 20, desc: 'Invest 5 total ranks in the Talent Tree.' },
  { id: 'map_mech_5',     name: 'Field Engineer',      cores: 20, desc: 'Activate interactive Map Mechanics 5 times.' },
  // 4 Secret Achievements!
  { id: 'secret_demo',    name: 'Demolition Crew',     cores: 30, secret: true, desc: 'Clear 2 map obstacles in a single match.' },
  { id: 'secret_untouch', name: 'Untouchable Core',    cores: 50, secret: true, desc: 'Win a match without losing a single Core Life.' },
  { id: 'secret_gilded',  name: 'Gilded Overkill',     cores: 40, secret: true, desc: 'Hold over 15,000 unspent Gold during combat.' },
  { id: 'secret_chrono',  name: 'Chrono Paradox',      cores: 45, secret: true, desc: 'Pair Aether Chronomancer with Field Medic & trigger Chrono-Freeze.' }
];

export const RELIC_DEFS = [
  { id: 'relic_catalyst',   name: 'Cryo-Thermal Catalyst', icon: '🔥', color: '#f28b3b', desc: '+25% Thermal & Cryo damage globally.' },
  { id: 'relic_voltaic',    name: 'Arc Overcharger',       icon: '⚡', color: '#f5cb3b', desc: '+2 chain lightning jumps & +25% Voltaic damage.' },
  { id: 'relic_munitions',  name: 'Serrated Munitions',    icon: '⚙️', color: '#e6dcc5', desc: '+15% Kinetic/Explosive dmg & +15% armor pierce.' },
  { id: 'relic_bounty',     name: 'Guild Signet',          icon: '💰', color: '#ffe169', desc: '+18% kill Gold & +65 Gold per cleared wave.' },
  { id: 'relic_architect',  name: 'Master Blueprints',     icon: '📐', color: '#5ad1f5', desc: '-12% tower upgrade costs across the map.' },
  { id: 'relic_ward',       name: 'Aegis Core Battery',    icon: '🛡️', color: '#3fd4c2', desc: '+25 instant Ward Shield & +5 Ward Shield per wave.' },
  { id: 'relic_venom',      name: 'Corrosive Alembics',    icon: '🧪', color: '#a8f05b', desc: '+30% Burn & Poison damage and +20% status duration.' },
  { id: 'relic_haste',      name: 'Chrono Ratchet',        icon: '⏳', color: '#75f2e6', desc: '-18% cooldown on all Hero, Tower & Map abilities.' },
  { id: 'relic_crit',       name: 'Eagle Telemetry',       icon: '🎯', color: '#ffcf70', desc: '+10% global crit chance & Tier 3+ towers see Stealth.' },
  { id: 'relic_titan',      name: 'Titan-Bane Cores',      icon: '⚔️', color: '#e85d75', desc: '+25% damage vs Elites, Mini-Bosses & Major Bosses.' },
  { id: 'relic_summon',     name: 'Automaton Dynamo',      icon: '🤖', color: '#d99e32', desc: '+35% damage for Summons, Sentries & Trapper Mines.' },
  { id: 'relic_highground', name: 'Surveyor Standard',     icon: '🚩', color: '#7ac460', desc: '+12% attack range & +10% fire rate globally.' }
];
