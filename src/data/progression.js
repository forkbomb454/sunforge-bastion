// Talents, relics, achievements and colour sets.

export const TALENT_BRANCHES = [
  { id: 'offensive', name: 'Offensive', color: '#eb5e34', desc: 'Hit harder.' },
  { id: 'defensive', name: 'Defensive', color: '#3ec2f0', desc: 'Keep the core alive.' },
  { id: 'economic',  name: 'Economic',  color: '#f2b830', desc: 'Start richer and earn more.' },
  { id: 'support',   name: 'Support',   color: '#2bb5a8', desc: 'Reach further, last longer.' },
  { id: 'hero',      name: 'Hero',      color: '#e85d75', desc: 'Raise your hero faster.' },
  { id: 'tactical',  name: 'Tactical',  color: '#7ac460', desc: 'Bend the rules a little.' }
];

export const TALENT_DEFS = [
  // Offensive (5)
  { id: 'off_edge',    branch: 'offensive', name: 'Tempered Alloys',   maxRank: 3, cost: 20, costStep: 15, desc: '+5% base damage per rank for all towers.' },
  { id: 'off_pierce',  branch: 'offensive', name: 'Serrated Bolts',    maxRank: 2, cost: 25, costStep: 20, desc: '+1 pierce per rank on non-beam projectiles.' },
  { id: 'off_armor',   branch: 'offensive', name: 'Breech Protocol',   maxRank: 2, cost: 30, costStep: 25, desc: '+10% armor penetration per rank.' },
  { id: 'off_boss',    branch: 'offensive', name: 'Titan Doctrine',    maxRank: 2, cost: 35, costStep: 30, desc: '+12% damage against bosses and elites per rank.' },
  { id: 'off_crit',    branch: 'offensive', name: 'Precision Optics',  maxRank: 1, cost: 50, costStep: 0,  desc: 'Grants +8% critical strike chance (2x damage) everywhere.' },
  // Defensive (5)
  { id: 'def_ward',    branch: 'defensive', name: 'Aegis Ward Shield', maxRank: 3, cost: 20, costStep: 15, desc: '+15 ward per rank. Ward is lost before lives and refills.' },
  { id: 'def_lives',   branch: 'defensive', name: 'Reinforced Core',   maxRank: 2, cost: 25, costStep: 20, desc: '+20 starting lives per rank.' },
  { id: 'def_jam',     branch: 'defensive', name: 'Insulated Relays',  maxRank: 2, cost: 25, costStep: 20, desc: '-25% enemy jam and freeze duration on towers per rank.' },
  { id: 'def_spikes',  branch: 'defensive', name: 'Exit Razor-Mines',  maxRank: 1, cost: 35, costStep: 0,  desc: 'Starts every match with a 45-damage mine at each exit that goes off 4 times.' },
  { id: 'def_regen',   branch: 'defensive', name: 'Core Reconstruction', maxRank: 1, cost: 45, costStep: 0, desc: 'Restores +2 lives after every cleared round (not Survival).' },
  // Economic (5)
  { id: 'eco_gold',    branch: 'economic',  name: 'Bastion Stipend',   maxRank: 3, cost: 20, costStep: 15, desc: '+85 starting gold per rank.' },
  { id: 'eco_bounty',  branch: 'economic',  name: 'Salvage Rights',    maxRank: 2, cost: 25, costStep: 20, desc: '+6% kill gold per rank.' },
  { id: 'eco_sell',    branch: 'economic',  name: 'Broker Guild',      maxRank: 2, cost: 25, costStep: 15, desc: '+5% sell refund ratio per rank.' },
  { id: 'eco_bank',    branch: 'economic',  name: 'Compound Charter',  maxRank: 2, cost: 30, costStep: 25, desc: '+3% bank interest rate and +20% vault cap per rank.' },
  { id: 'eco_clear',   branch: 'economic',  name: 'Demolition Rebate', maxRank: 1, cost: 35, costStep: 0,  desc: '-40% cost to demolish map obstacles.' },
  // Support (5)
  { id: 'sup_range',   branch: 'support',   name: 'Surveyor Lenses',   maxRank: 3, cost: 20, costStep: 15, desc: '+5% attack range per rank.' },
  { id: 'sup_status',  branch: 'support',   name: 'Lingering Agents',  maxRank: 2, cost: 25, costStep: 20, desc: '+20% duration on burn, poison, slow and cryo per rank.' },
  { id: 'sup_syn',     branch: 'support',   name: 'Resonance Grid',    maxRank: 2, cost: 30, costStep: 20, desc: 'Synergies reach 25 further per rank.' },
  { id: 'sup_cd',      branch: 'support',   name: 'Rapid Conduits',    maxRank: 2, cost: 30, costStep: 25, desc: '-8% ability cooldowns per rank.' },
  { id: 'sup_map',     branch: 'support',   name: 'Civic Powerhouse',  maxRank: 1, cost: 40, costStep: 0,  desc: '-25% cooldown on interactive Map Mechanics.' },
  // Hero (5)
  { id: 'her_xp',      branch: 'hero',      name: 'Combat Chronicle',  maxRank: 3, cost: 20, costStep: 15, desc: '+18% hero XP earned per rank.' },
  { id: 'her_start',   branch: 'hero',      name: 'Vanguard Training', maxRank: 2, cost: 30, costStep: 25, desc: 'Your hero starts at level 2, or level 3 at rank 2.' },
  { id: 'her_cost',    branch: 'hero',      name: 'Honor Guard Grant', maxRank: 2, cost: 25, costStep: 15, desc: '-12% hero deployment and level-up gold cost per rank.' },
  { id: 'her_ab',      branch: 'hero',      name: 'Command Authority', maxRank: 2, cost: 30, costStep: 25, desc: '+15% hero active and ultimate power per rank.' },
  { id: 'her_aura',    branch: 'hero',      name: 'Inspiring Banner',  maxRank: 1, cost: 45, costStep: 0,  desc: 'Hero boosts attack speed of adjacent towers by +8%.' },
  // Tactical (5)
  { id: 'tac_speed',   branch: 'tactical',  name: 'Clockwork Oiling',  maxRank: 3, cost: 20, costStep: 15, desc: '+4% attack speed per rank.' },
  { id: 'tac_first',   branch: 'tactical',  name: 'First Volley',      maxRank: 1, cost: 30, costStep: 0,  desc: 'Your first Crossbow Fox in every match is free.' },
  { id: 'tac_elev',    branch: 'tactical',  name: 'High Ground Edge',  maxRank: 2, cost: 25, costStep: 20, desc: '+10% bonus damage on Elevated Pads per rank.' },
  { id: 'tac_cores',   branch: 'tactical',  name: 'Core Prospector',   maxRank: 2, cost: 30, costStep: 20, desc: '+15% Star-Cores earned from victories and bosses per rank.' },
  { id: 'tac_dual',    branch: 'tactical',  name: 'Dual Apex License', maxRank: 1, cost: 65, costStep: 0,  desc: 'You may own 2 of each tier 5 tower instead of one.' }
];

/** Player level at which each tower joins the shop. */
export const TOWER_LEVELS = {
  marksman: 1, hedgehog: 1, artillery: 1, cryomancer: 2, sniper: 3, engineer: 4, pyromancer: 5,
  refinery: 6, tesla: 7, gunboat: 8, alchemist: 9, commander: 10, pilot: 11, ranger: 12, trapper: 13,
  assassin: 14, medic: 15, warden: 16, sunweaver: 17, summoner: 18, chronomancer: 19
};

/** Tower XP that opens tiers 1 to 5 of a path. Opened once, an upgrade stays open in every later match. */
export const UPGRADE_XP = [20, 60, 250, 900, 3000];

export const UNLOCK_SHOP = {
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
  { id: 'brass_classic', name: 'Solarian Brass',    cost: 0,  trail: '#f5cb3b', ring: '#eab308', desc: 'Bronze tracers, golden rings.' },
  { id: 'verdigris',     name: 'Verdigris Patrol',  cost: 35, trail: '#3fd4c2', ring: '#2bb5a8', desc: 'Weathered copper green.' },
  { id: 'ember_forge',   name: 'Ember Forge',       cost: 50, trail: '#f26a3b', ring: '#eb5e34', desc: 'Hot orange sparks.' },
  { id: 'frost_steel',   name: 'Glacial Steel',     cost: 50, trail: '#5ad1f5', ring: '#3ec2f0', desc: 'Pale blue ice.' },
  { id: 'ivory_royal',   name: 'Royal Ivory',       cost: 85, trail: '#fff7e0', ring: '#f7d66b', desc: 'Ivory with a gold edge.' }
];

export const ACHIEVEMENT_DEFS = [
  { id: 'first_blood',    name: 'First Volley',        cores: 10, desc: 'Defeat your first 25 Hollow enemies.' },
  { id: 'wave_10',        name: 'Line Holds Firm',     cores: 15, desc: 'Reach round 10 in any match.' },
  { id: 'wave_20',        name: 'Colossus Witness',    cores: 20, desc: 'Reach round 20 and face Kragmor.' },
  { id: 'wave_40',        name: 'Bastion Victor',      cores: 30, desc: 'Win a match of 40 rounds or more.' },
  { id: 'wave_60',        name: 'Sovereign Slayer',    cores: 40, desc: 'Reach round 60.' },
  { id: 'wave_80',        name: 'Aether Breaker',      cores: 50, desc: 'Reach round 80.' },
  { id: 'wave_100',       name: 'Eclipse Conqueror',   cores: 75, desc: 'Reach round 100 and meet Solaris Eclipse.' },
  { id: 'first_t5',       name: 'Apex Forged',         cores: 25, desc: 'Upgrade any tower to tier 5.' },
  { id: 'triple_t5',      name: 'Council of Titans',   cores: 40, desc: 'Have 3 tier 5 towers at the same time.' },
  { id: 'hero_lv10',      name: 'Ultimate Awakened',   cores: 20, desc: 'Take a hero to level 10.' },
  { id: 'hero_lv20',      name: 'Living Legend',       cores: 40, desc: 'Take a hero to level 20.' },
  { id: 'syn_first',      name: 'Combined Arms',       cores: 15, desc: 'Get your first synergy.' },
  { id: 'syn_three',      name: 'Grand Strategy',      cores: 30, desc: 'Have 3 different synergies in one match.' },
  { id: 'boss_1',         name: 'Iron Breaker',        cores: 25, desc: 'Defeat a boss.' },
  { id: 'boss_5',         name: 'Titan Hunter',        cores: 60, desc: 'Defeat 5 bosses in total.' },
  { id: 'kills_1000',     name: 'Swarm Scourge',       cores: 25, desc: 'Defeat 1,000 enemies in total.' },
  { id: 'kills_10000',    name: 'Wall of Solaria',     cores: 60, desc: 'Defeat 10,000 enemies in total.' },
  { id: 'gold_50k',       name: 'Master Treasurer',    cores: 30, desc: 'Earn 50,000 gold in total.' },
  { id: 'hard_win',       name: 'Steel Discipline',    cores: 45, desc: 'Win on Hard.' },
  { id: 'boss_rush_win',  name: 'Gauntlet Survivor',   cores: 55, desc: 'Beat all 5 bosses in Boss Rush.' },
  { id: 'talent_5',       name: 'Scholar of War',      cores: 20, desc: 'Learn 5 talent ranks.' },
  { id: 'map_mech_5',     name: 'Field Engineer',      cores: 20, desc: 'Use the map device 5 times.' },
  // 4 Secret Achievements!
  { id: 'secret_demo',    name: 'Demolition Crew',     cores: 30, secret: true, desc: 'Clear 2 obstacles in one match.' },
  { id: 'secret_untouch', name: 'Untouchable Core',    cores: 50, secret: true, desc: 'Win without losing a life.' },
  { id: 'secret_gilded',  name: 'Gilded Overkill',     cores: 40, secret: true, desc: 'Hold more than 15,000 gold during a round.' },
  { id: 'secret_chrono',  name: 'Chrono Paradox',      cores: 45, secret: true, desc: 'Use Time Stop with a Medic Dog close to the Clock Tortoise.' }
];

export const RELIC_DEFS = [
  { id: 'relic_catalyst',   name: 'Cryo-Thermal Catalyst', color: '#f28b3b', desc: '+25% thermal and cryo damage.' },
  { id: 'relic_voltaic',    name: 'Arc Overcharger',       color: '#f5cb3b', desc: '+2 chain lightning jumps and +25% voltaic damage.' },
  { id: 'relic_munitions',  name: 'Serrated Munitions',    color: '#e6dcc5', desc: '+15% kinetic/explosive damage and +15% armor pierce.' },
  { id: 'relic_bounty',     name: 'Guild Signet',          color: '#ffe169', desc: '+18% kill gold and +65 gold per cleared round.' },
  { id: 'relic_architect',  name: 'Master Blueprints',     color: '#5ad1f5', desc: 'Tower upgrades cost 12% less.' },
  { id: 'relic_ward',       name: 'Aegis Core Battery',    color: '#3fd4c2', desc: '+25 instant ward and +5 ward per round.' },
  { id: 'relic_venom',      name: 'Corrosive Alembics',    color: '#a8f05b', desc: '+30% burn and poison damage and +20% status duration.' },
  { id: 'relic_haste',      name: 'Chrono Ratchet',        color: '#75f2e6', desc: '-18% cooldown on every ability.' },
  { id: 'relic_crit',       name: 'Eagle Telemetry',       color: '#ffcf70', desc: '+10% global crit chance and tier 3+ towers see stealth.' },
  { id: 'relic_titan',      name: 'Titan-Bane Cores',      color: '#e85d75', desc: '+25% damage against elites and bosses.' },
  { id: 'relic_summon',     name: 'Automaton Dynamo',      color: '#d99e32', desc: '+35% damage for summons, sentries and mines.' },
  { id: 'relic_highground', name: 'Surveyor Standard',     color: '#7ac460', desc: '+12% range and +10% fire rate for every tower.' }
];
