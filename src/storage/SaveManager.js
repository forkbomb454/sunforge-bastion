// SUNFORGE: BASTION PROTOCOL — Persistent Profile, Unlocks, Talents, History & Mid-Run Save/Load

import { ACCOUNT_XP_PER_LEVEL } from '../config/balance.js';

const PROFILE_KEY = 'sunforge_bastion_profile_v1';
const MATCH_KEY = 'sunforge_bastion_match_v1';

// Safe memory fallback when running headless in Node.js or restricted WebView
const memoryStore = new Map();
function getStore() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch (_) {}
  return {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => memoryStore.set(k, String(v)),
    removeItem: (k) => memoryStore.delete(k)
  };
}

export const STARTER_TOWERS = [
  'marksman', 'artillery', 'cryomancer', 'engineer', 'alchemist',
  'commander', 'sniper', 'pyromancer', 'tesla', 'refinery'
];

export const STARTER_HEROES = [
  'vance', 'lyra', 'kaelith', 'orin'
];

export const STARTER_MAPS = [
  'sunlit_gate', 'amber_bridge', 'whisper_orchard',
  'quarry_switch', 'frost_canyon', 'clockwork_plaza'
];

export function createDefaultProfile() {
  return {
    version: 1,
    xp: 0,
    level: 1,
    starCores: 120,           // Starting meta-currency to experiment with Talents/Unlocks
    totalStarCoresEarned: 120,
    unlockedTowers: [...STARTER_TOWERS],
    unlockedHeroes: [...STARTER_HEROES],
    unlockedMaps: [...STARTER_MAPS],
    talents: {},              // talentId -> rank (0..maxRank)
    achievements: {},         // achId -> timestamp
    cosmetics: {
      owned: ['brass_classic'],
      equipped: 'brass_classic'
    },
    mastery: {},              // towerId -> total damage dealt lifetime
    medals: {},               // mapId -> { modeId: true }
    completedChallenges: {},  // 'daily:YYYY-MM-DD' / 'weekly:YYYY-Www' -> true
    stats: {
      matchesPlayed: 0,
      victories: 0,
      defeats: 0,
      highestWave: 0,
      totalKills: 0,
      totalDamage: 0,
      totalGoldEarned: 0,
      bossesDefeated: 0,
      obstaclesCleared: 0,
      synergiesTriggered: 0,
      abilitiesUsed: 0
    },
    matchHistory: [],         // newest first, max 25 entries
    settings: {
      masterVol: 0.80,
      musicVol: 0.42,
      sfxVol: 0.78,
      haptics: true,
      particles: 'high',      // low | med | high
      damageNumbers: true,
      autoStartWave: false,
      unlockAll: false,       // Allows testing every tower/hero/map anytime
      muted: false,
      smooth: true,           // Android app: up to 120 Hz instead of 60
      screen: 'auto',         // Android app: auto | landscape | portrait
      lang: 'en'              // 'en' | 'ar'
    }
  };
}

export class SaveManager {
  constructor() {
    this.profile = this.loadProfile();
  }

  loadProfile() {
    const store = getStore();
    try {
      const raw = store.getItem(PROFILE_KEY);
      if (!raw) return createDefaultProfile();
      const parsed = JSON.parse(raw);
      const base = createDefaultProfile();
      return {
        ...base,
        ...parsed,
        stats: { ...base.stats, ...(parsed.stats || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) },
        cosmetics: { ...base.cosmetics, ...(parsed.cosmetics || {}) }
      };
    } catch (_) {
      return createDefaultProfile();
    }
  }

  saveProfile() {
    try {
      getStore().setItem(PROFILE_KEY, JSON.stringify(this.profile));
    } catch (_) {}
  }

  resetProfile() {
    this.profile = createDefaultProfile();
    this.saveProfile();
    this.clearSavedMatch();
    return this.profile;
  }

  saveMatch(snapshot) {
    try {
      getStore().setItem(MATCH_KEY, JSON.stringify({
        savedAt: Date.now(),
        data: snapshot
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  loadMatch() {
    try {
      const raw = getStore().getItem(MATCH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.data ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  hasSavedMatch() {
    return !!this.loadMatch();
  }

  clearSavedMatch() {
    try { getStore().removeItem(MATCH_KEY); } catch (_) {}
  }

  isTowerUnlocked(id) {
    return this.profile.settings.unlockAll || this.profile.unlockedTowers.includes(id);
  }

  isHeroUnlocked(id) {
    return this.profile.settings.unlockAll || this.profile.unlockedHeroes.includes(id);
  }

  isMapUnlocked(id) {
    return this.profile.settings.unlockAll || this.profile.unlockedMaps.includes(id);
  }

  addAccountXP(amount) {
    const p = this.profile;
    p.xp += Math.max(0, Math.round(amount));
    let leveledUp = false;
    while (p.xp >= ACCOUNT_XP_PER_LEVEL(p.level)) {
      p.xp -= ACCOUNT_XP_PER_LEVEL(p.level);
      p.level++;
      p.starCores += 25;
      p.totalStarCoresEarned += 25;
      leveledUp = true;
    }
    this.saveProfile();
    return leveledUp;
  }

  addStarCores(amount) {
    const amt = Math.round(amount);
    if (amt <= 0) return;
    this.profile.starCores += amt;
    this.profile.totalStarCoresEarned += amt;
    this.saveProfile();
  }

  spendStarCores(amount) {
    if (this.profile.starCores < amount) return false;
    this.profile.starCores -= amount;
    this.saveProfile();
    return true;
  }

  getTalentRank(id) {
    return this.profile.talents[id] || 0;
  }

  resetTalents(talentDefs) {
    let refund = 0;
    for (const def of talentDefs) {
      const rank = this.profile.talents[def.id] || 0;
      for (let r = 0; r < rank; r++) {
        refund += def.cost + r * (def.costStep || 0);
      }
    }
    this.profile.talents = {};
    this.profile.starCores += refund;
    this.saveProfile();
    return refund;
  }

  recordMatch(entry) {
    const p = this.profile;
    p.stats.matchesPlayed++;
    if (entry.victory) p.stats.victories++;
    else p.stats.defeats++;
    if (entry.wave > p.stats.highestWave) p.stats.highestWave = entry.wave;
    p.stats.totalKills += entry.kills || 0;
    p.stats.totalDamage += Math.round(entry.damage || 0);
    p.stats.totalGoldEarned += Math.round(entry.goldEarned || 0);
    p.stats.bossesDefeated += entry.bossesDefeated || 0;

    if (entry.victory && entry.mapId && entry.modeId) {
      if (!p.medals[entry.mapId]) p.medals[entry.mapId] = {};
      p.medals[entry.mapId][entry.modeId] = true;
    }

    p.matchHistory.unshift({
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      mapName: entry.mapName,
      modeName: entry.modeName,
      heroName: entry.heroName,
      wave: entry.wave,
      victory: entry.victory,
      kills: entry.kills || 0,
      damage: Math.round(entry.damage || 0)
    });
    if (p.matchHistory.length > 25) p.matchHistory.length = 25;
    this.saveProfile();
  }
}
