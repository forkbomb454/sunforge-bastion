// SUNFORGE: BASTION PROTOCOL — 5 Multi-Phase Major Bosses

export const BOSS_DEFS = {
  kragmor: {
    id: 'kragmor', name: 'Kragmor', subtitle: 'The Iron Colossus',
    wave: 20, hp: 9500, shield: 1600, speed: 24, armor: 22, reward: 950, starCores: 18, radius: 38,
    color: '#474f59', accent: '#f07b32',
    weakness: 'Explosive & Poison (armor melt)',
    resistances: { kinetic: 0.65, explosive: 1.25 },
    phases: [
      { hpPct: 1.0, label: 'Iron March', desc: 'Advances steadily behind riveted front plating.' },
      { hpPct: 0.66, label: 'Seismic Slam', desc: 'Jams nearby towers for 3.2s & spawns Scrap Beetles!' },
      { hpPct: 0.33, label: 'Overheated Core', desc: 'Enrages (+45% speed), drops armor, & unleashes Magma Fiends!' }
    ],
    slamCooldown: 9.0, slamRange: 175, slamDur: 3.0,
    desc: 'Towering foundry titan whose shockwaves disrupt undefended gunlines. Counter with Field Medic & Alchemist!'
  },
  zephyrax: {
    id: 'zephyrax', name: 'Zephyrax', subtitle: 'The Storm Sovereign',
    wave: 40, hp: 18500, shield: 5200, speed: 34, armor: 12, reward: 1400, starCores: 25, radius: 36, flying: true,
    color: '#254c6b', accent: '#f5cb3b',
    weakness: 'Voltaic Shield-Break & Precision Railguns',
    resistances: { explosive: 0.65, voltaic: 1.1 },
    phases: [
      { hpPct: 1.0, label: 'Gale Flight', desc: 'Soars over bends behind a recharging storm shield.' },
      { hpPct: 0.66, label: 'Cyclone Ward', desc: 'Activates heavy energy barrier & deploys Brass Hornets!' },
      { hpPct: 0.33, label: 'Tempest Dive', desc: 'High-speed dive with periodic lightning tower jams!' }
    ],
    slamCooldown: 8.5, slamRange: 190, slamDur: 2.5,
    desc: 'Airborne sovereign demanding strong anti-air coverage and rapid shield shredding.'
  },
  morvex: {
    id: 'morvex', name: 'Morvex', subtitle: 'The Brood Matriarch',
    wave: 60, hp: 32000, shield: 3000, speed: 22, armor: 14, regen: 65, reward: 1900, starCores: 32, radius: 40,
    color: '#3c5e31', accent: '#a8f05b',
    weakness: 'Poison (blocks regen) & Thermal AoE',
    resistances: { cryo: 0.7, thermal: 1.2 },
    phases: [
      { hpPct: 1.0, label: 'Spore Tide', desc: 'Regenerates continuously & births Blight Spores.' },
      { hpPct: 0.66, label: 'Burrow Sprint', desc: 'Surges forward at 2x speed and erupts with Brood Carriers!' },
      { hpPct: 0.33, label: 'Swarm Frenzy', desc: 'Unleashes Mire Behemoths and massive regen bursts.' }
    ],
    summonCooldown: 7.5,
    desc: 'Biomechanical hive queen that floods lanes with regenerating offspring.'
  },
  null_prime: {
    id: 'null_prime', name: 'Null-Prime', subtitle: 'The Aether Architect',
    wave: 80, hp: 52000, shield: 14000, speed: 27, armor: 18, reward: 2600, starCores: 40, radius: 37, stealth: true,
    color: '#203b4a', accent: '#42f5d4',
    weakness: 'Stealth Radar + Diverse Damage Types',
    resistances: { arcane: 0.55 },
    phases: [
      { hpPct: 1.0, label: 'Phase Shroud', desc: 'Periodically cloaks and shifts forward along the lane.' },
      { hpPct: 0.66, label: 'Mirror Decoys', desc: 'Splits holographic clones down the path to distract targeting.' },
      { hpPct: 0.33, label: 'Singularity Core', desc: 'Restores massive Aether shields & blinks repeatedly!' }
    ],
    blinkCooldown: 9.5,
    desc: 'Cunning stealthed architect spawning decoys to bait single-target snipers.'
  },
  solaris_eclipse: {
    id: 'solaris_eclipse', name: 'Solaris Eclipse', subtitle: 'The Chrono-Dreadnought',
    wave: 100, hp: 110000, shield: 28000, speed: 21, armor: 28, reward: 5000, starCores: 65, radius: 44,
    color: '#382a20', accent: '#f5b82e',
    weakness: 'Multi-Elemental Army (Cycles Aegis every 10s)',
    resistances: {},
    phases: [
      { hpPct: 1.0, label: 'Alternating Aegis', desc: 'Cycles elemental immunity shields every 10 seconds.' },
      { hpPct: 0.66, label: 'Temporal Rupture', desc: 'Summons Iron Dirigibles & recharges twin Chrono shields!' },
      { hpPct: 0.33, label: 'Eclipse Cataclysm', desc: 'Final stand: rapid Aegis shifts, tower jams, & Eclipse Harbingers!' }
    ],
    aegisCycleSec: 10, slamCooldown: 10.5, slamRange: 220, slamDur: 2.8,
    desc: 'Supreme apex dreadnought uniting armor, regenerating shields, disruption, and elemental shifting.'
  }
};

export const BOSS_ORDER = ['kragmor', 'zephyrax', 'morvex', 'null_prime', 'solaris_eclipse'];
export const BOSS_LIST = BOSS_ORDER.map(id => BOSS_DEFS[id]);
