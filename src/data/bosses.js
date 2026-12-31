// The 5 bosses.

export const BOSS_DEFS = {
  kragmor: {
    id: 'kragmor', name: 'Kragmor', subtitle: 'The Iron Colossus',
    wave: 20, hp: 9500, shield: 1600, speed: 24, armor: 22, reward: 950, starCores: 18, radius: 38,
    color: '#474f59', accent: '#f07b32',
    weakness: 'Explosive and poison, which melt its armor',
    resistances: { kinetic: 0.65, explosive: 1.25 },
    phases: [
      { hpPct: 1.0, label: 'Iron March', desc: 'Advances steadily behind riveted front plating.' },
      { hpPct: 0.66, label: 'Seismic Slam', desc: 'Slams the ground, jamming nearby towers for 3.2s. Scrap Beetles pour out.' },
      { hpPct: 0.33, label: 'Overheated Core', desc: 'Drops its armor, speeds up by 45% and releases Magma Fiends.' }
    ],
    slamCooldown: 9.0, slamRange: 175, slamDur: 3.0,
    desc: 'A walking foundry. Its shockwaves jam towers, so keep a Medic Dog close and a Potion Frog to melt the armor.'
  },
  zephyrax: {
    id: 'zephyrax', name: 'Zephyrax', subtitle: 'The Storm Sovereign',
    wave: 40, hp: 18500, shield: 5200, speed: 34, armor: 12, reward: 1400, starCores: 25, radius: 36, flying: true,
    color: '#254c6b', accent: '#f5cb3b',
    weakness: 'Voltaic to break the shield, then the Sniper Owl',
    resistances: { explosive: 0.65, voltaic: 1.1 },
    phases: [
      { hpPct: 1.0, label: 'Gale Flight', desc: 'Soars over bends behind a recharging storm shield.' },
      { hpPct: 0.66, label: 'Cyclone Ward', desc: 'Raises a heavy shield and sends out Brass Hornets.' },
      { hpPct: 0.33, label: 'Tempest Dive', desc: 'Dives fast and jams towers with lightning.' }
    ],
    slamCooldown: 8.5, slamRange: 190, slamDur: 2.5,
    desc: 'It flies, and its shield recharges. You need towers that hit air and break shields.'
  },
  morvex: {
    id: 'morvex', name: 'Morvex', subtitle: 'The Brood Matriarch',
    wave: 60, hp: 32000, shield: 3000, speed: 22, armor: 14, regen: 65, reward: 1900, starCores: 32, radius: 40,
    color: '#3c5e31', accent: '#a8f05b',
    weakness: 'Poison, which stops it healing, and thermal',
    resistances: { cryo: 0.7, thermal: 1.2 },
    phases: [
      { hpPct: 1.0, label: 'Spore Tide', desc: 'Heals all the time and drops Blight Spores.' },
      { hpPct: 0.66, label: 'Burrow Sprint', desc: 'Charges at 2x speed and lets out Brood Carriers.' },
      { hpPct: 0.33, label: 'Swarm Frenzy', desc: 'Calls Mire Behemoths and heals in bursts.' }
    ],
    summonCooldown: 7.5,
    desc: 'A hive queen. She fills the road with young that heal themselves.'
  },
  null_prime: {
    id: 'null_prime', name: 'Null-Prime', subtitle: 'The Aether Architect',
    wave: 80, hp: 52000, shield: 14000, speed: 27, armor: 18, reward: 2600, starCores: 40, radius: 37, stealth: true,
    color: '#203b4a', accent: '#42f5d4',
    weakness: 'Stealth sight and mixed damage types',
    resistances: { arcane: 0.55 },
    phases: [
      { hpPct: 1.0, label: 'Phase Shroud', desc: 'Cloaks now and then and slips forward.' },
      { hpPct: 0.66, label: 'Mirror Decoys', desc: 'Sends decoys down the road to draw fire.' },
      { hpPct: 0.33, label: 'Singularity Core', desc: 'Restores its shield and blinks again and again.' }
    ],
    blinkCooldown: 9.5,
    desc: 'A stealthed trickster. Its decoys waste the shots of single-target towers.'
  },
  solaris_eclipse: {
    id: 'solaris_eclipse', name: 'Solaris Eclipse', subtitle: 'The Chrono-Dreadnought',
    wave: 100, hp: 110000, shield: 28000, speed: 21, armor: 28, reward: 5000, starCores: 65, radius: 44,
    color: '#382a20', accent: '#f5b82e',
    weakness: 'Mixed damage types, because its guard changes every 10s',
    resistances: {},
    phases: [
      { hpPct: 1.0, label: 'Alternating Aegis', desc: 'Every 10 seconds it guards against a different damage type.' },
      { hpPct: 0.66, label: 'Temporal Rupture', desc: 'Calls Iron Dirigibles and recharges both shields.' },
      { hpPct: 0.33, label: 'Eclipse Cataclysm', desc: 'Its guard changes faster, towers jam and Eclipse Harbingers arrive.' }
    ],
    aegisCycleSec: 10, slamCooldown: 10.5, slamRange: 220, slamDur: 2.8,
    desc: 'Armor, shields, jamming and a shifting guard in one machine.'
  }
};

export const BOSS_ORDER = ['kragmor', 'zephyrax', 'morvex', 'null_prime', 'solaris_eclipse'];
export const BOSS_LIST = BOSS_ORDER.map(id => BOSS_DEFS[id]);
