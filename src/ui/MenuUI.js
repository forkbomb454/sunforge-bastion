// SUNFORGE: BASTION PROTOCOL — Main Menu, Campaign/Map/Mode Select, Hero Hall, Talent Tree, Shop, Profile, Codex & Settings

import { ACCOUNT_XP_PER_LEVEL, DAMAGE_META } from '../config/balance.js';
import { tr, UI_TEXT } from '../config/i18n.js';
import { MAPS } from '../data/maps.js';
import { GAME_MODES, getDailyChallenge, getWeeklyChallenge } from '../data/modes.js';
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { TOWER_LIST, SYNERGY_DEFS } from '../data/towers.js';
import { ENEMY_LIST } from '../data/enemies.js';
import { BOSS_LIST } from '../data/bosses.js';
import { TALENT_BRANCHES, TALENT_DEFS, UNLOCK_SHOP, COSMETIC_SKINS, ACHIEVEMENT_DEFS } from '../data/progression.js';
import { paintPortrait, paintEnemyPortrait } from '../render/UnitRenderer.js';

function makeMapSvg(map) {
  const lanes = map.paths.map(pts => {
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${map.pathOuter}" stroke-width="${map.trackWidth + 6}" stroke-linecap="round" stroke-linejoin="round"/>` +
           `<path d="${d}" fill="none" stroke="${map.pathInner}" stroke-width="${map.trackWidth - 6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  const water = map.water
    ? `<ellipse cx="${map.water.x}" cy="${map.water.y}" rx="${map.water.rx}" ry="${map.water.ry}" fill="${map.water.lava ? '#e85824' : '#2a85a8'}" opacity="0.88"/>`
    : '';
  return `<svg class="map-svg" viewBox="0 0 960 600" preserveAspectRatio="xMidYMid slice" style="background:${map.bg}">${water}${lanes}</svg>`;
}

export class MenuUI {
  constructor(root, saveMgr, sound, callbacks) {
    this.root = root;
    this.saveMgr = saveMgr;
    this.sound = sound;
    this.cb = callbacks; // { onStartMatch, onContinueMatch, onSettingsChanged, onNotify }
    this.selectedMap = MAPS[0].id;
    this.selectedMode = GAME_MODES[0].id;
    this.selectedHero = HERO_LIST[0].id;
    this.mapTierFilter = 'All';
    this.activeModal = null; // null | play | heroes | talents | profile | codex | settings
    this.codexTab = 'towers';
    this.talentTab = 'tree'; // tree | shop | cosmetics
  }

  renderMainMenu() {
    this.activeModal = null;
    const p = this.saveMgr.profile;
    const lang = p.settings.lang || 'en';
    const xpNeed = ACCOUNT_XP_PER_LEVEL(p.level);
    const xpPct = Math.min(100, Math.round((p.xp / Math.max(1, xpNeed)) * 100));
    const hasSave = this.saveMgr.hasSavedMatch();
    const daily = getDailyChallenge();
    const weekly = getWeeklyChallenge();

    this.root.innerHTML = `
      <div class="main-menu-screen" data-testid="main-menu" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="menu-frame">
          <div class="menu-hero-pane">
            <div>
              <div class="brand-eyebrow">${tr(lang, UI_TEXT.eyebrow.en, UI_TEXT.eyebrow.ar)}</div>
              <h1 class="brand-title">SUNFORGE: Bastion Protocol</h1>
              <p class="brand-sub">${tr(lang, UI_TEXT.subtitle.en, UI_TEXT.subtitle.ar)}</p>
            </div>
            <div class="plate" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="stat-pill stat-wave">Lv ${p.level} Commander</span>
                <span class="stat-pill stat-cores">★ ${p.starCores} Star-Cores</span>
                <span class="stat-pill stat-gold">Wave Best: ${p.stats.highestWave}</span>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-muted);margin-bottom:3px;">
                  <span>${tr(lang, 'Account XP', 'خبرة الحساب')}</span><span class="tabular">${p.xp} / ${xpNeed}</span>
                </div>
                <div class="bar-track"><div class="bar-fill bar-xp" style="width:${xpPct}%"></div></div>
              </div>
            </div>
            <div class="grid-2">
              <button class="selectable-card" data-act="daily" data-testid="btn-daily">
                <span class="section-label" style="color:var(--brass-hi)">${tr(lang, 'Daily • +40★', 'يومي • +40★')}</span>
                <strong style="font-size:12px;">${daily.mapName}</strong>
                <span style="font-size:10.5px;color:var(--ink-cream);">${this.saveMgr.profile.completedChallenges[daily.key] ? '✓ Completed Today' : daily.desc}</span>
              </button>
              <button class="selectable-card" data-act="weekly" data-testid="btn-weekly">
                <span class="section-label" style="color:var(--verdigris-hi)">${tr(lang, 'Weekly • +95★', 'أسبوعي • +95★')}</span>
                <strong style="font-size:12px;">${weekly.mapName}</strong>
                <span style="font-size:10.5px;color:var(--ink-cream);">${this.saveMgr.profile.completedChallenges[weekly.key] ? '✓ Completed This Week' : weekly.desc}</span>
              </button>
            </div>
          </div>
          <div class="menu-nav-pane">
            ${hasSave ? `<button class="btn btn-go btn-lg btn-block" data-act="continue" data-testid="btn-continue">${tr(lang, UI_TEXT.continueMatch.en, UI_TEXT.continueMatch.ar)}</button>` : ''}
            <button class="btn btn-primary btn-lg btn-block" data-act="open-play" data-testid="btn-play">${tr(lang, UI_TEXT.playModes.en, UI_TEXT.playModes.ar)}</button>
            <button class="btn btn-block" data-act="open-heroes" data-testid="btn-heroes">${tr(lang, UI_TEXT.heroHall.en, UI_TEXT.heroHall.ar)} (${HERO_LIST.length})</button>
            <button class="btn btn-block" data-act="open-talents" data-testid="btn-talents">${tr(lang, UI_TEXT.talentsShop.en, UI_TEXT.talentsShop.ar)}</button>
            <button class="btn btn-block" data-act="open-profile" data-testid="btn-profile">${tr(lang, UI_TEXT.profileAch.en, UI_TEXT.profileAch.ar)} (${Object.keys(p.achievements).length}/${ACHIEVEMENT_DEFS.length})</button>
            <button class="btn btn-block" data-act="open-codex" data-testid="btn-codex">${tr(lang, UI_TEXT.codex.en, UI_TEXT.codex.ar)}</button>
            <button class="btn btn-block" data-act="open-settings" data-testid="btn-settings">${tr(lang, UI_TEXT.settings.en, UI_TEXT.settings.ar)}</button>
            <button class="btn btn-block" data-act="toggle-lang" data-testid="btn-lang">${lang === 'ar' ? '🌐 English' : '🌐 عربي'}</button>
            ${!(window.AndroidBridge && window.AndroidBridge.isAndroidApp && window.AndroidBridge.isAndroidApp())
              ? `<a class="btn btn-teal btn-block" href="./dist/sunforge-bastion-android.apk" download="sunforge-bastion-android.apk" data-testid="btn-download-apk" style="text-decoration:none;">${tr(lang, UI_TEXT.downloadApk.en, UI_TEXT.downloadApk.ar)}</a>`
              : ''}
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.sound.click();
        const act = btn.dataset.act;
        if (act === 'continue') this.cb.onContinueMatch();
        else if (act === 'daily') this.cb.onStartMatch({ mapId: daily.mapId, modeId: daily.modeId, heroId: daily.heroId, challengeKey: daily.key });
        else if (act === 'weekly') this.cb.onStartMatch({ mapId: weekly.mapId, modeId: weekly.modeId, heroId: weekly.heroId, challengeKey: weekly.key });
        else if (act === 'open-play') this.openPlayModal();
        else if (act === 'open-heroes') this.openHeroModal();
        else if (act === 'open-talents') this.openTalentsModal();
        else if (act === 'open-profile') this.openProfileModal();
        else if (act === 'open-codex') this.openCodexModal();
        else if (act === 'open-settings') this.openSettingsModal();
        else if (act === 'toggle-lang') {
          p.settings.lang = (p.settings.lang || 'en') === 'en' ? 'ar' : 'en';
          this.saveMgr.saveProfile();
          this.cb.onSettingsChanged?.();
          this.renderMainMenu();
        }
      });
    });
  }

  hide() {
    this.root.innerHTML = '';
    this.activeModal = null;
  }

  wrapModal(title, bodyHtml, footerHtml, narrow = false) {
    this.root.innerHTML = `
      <div class="screen-overlay" data-testid="modal-${this.activeModal}">
        <div class="modal-panel ${narrow ? 'narrow' : ''}">
          <div class="modal-header">
            <h2 style="margin:0;font-size:18px;font-weight:900;">${title}</h2>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="stat-pill stat-cores">★ ${this.saveMgr.profile.starCores}</span>
              <button class="btn btn-sm" data-close="1" data-testid="btn-modal-close">✕ Close</button>
            </div>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-footer">${footerHtml}</div>
        </div>
      </div>
    `;
    this.root.querySelector('[data-close]')?.addEventListener('click', () => {
      this.sound.click();
      this.renderMainMenu();
    });
  }

  openPlayModal() {
    this.activeModal = 'play';
    const tiers = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];
    const filteredMaps = this.mapTierFilter === 'All' ? MAPS : MAPS.filter(m => m.tier === this.mapTierFilter);
    const medals = this.saveMgr.profile.medals || {};

    const body = `
      <div class="filter-row">
        ${tiers.map(t => `<button class="filter-chip ${this.mapTierFilter === t ? 'active' : ''}" data-tier="${t}">${t}</button>`).join('')}
      </div>
      <div class="grid-3">
        ${filteredMaps.map(m => {
          const unlocked = this.saveMgr.isMapUnlocked(m.id);
          const count = medals[m.id] ? Object.keys(medals[m.id]).length : 0;
          return `
            <button class="selectable-card ${this.selectedMap === m.id ? 'selected' : ''} ${!unlocked ? 'locked' : ''}" data-map="${m.id}" data-testid="map-card-${m.id}">
              ${makeMapSvg(m)}
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:12px;">${m.name}</strong>
                <span class="tag amber">${m.tier}</span>
              </div>
              <div style="font-size:10.5px;color:var(--ink-cream);">${m.mechanic.icon} ${m.mechanic.name} • ${m.paths.length} lane${m.paths.length > 1 ? 's' : ''}${count ? ` • 🏅${count}` : ''}</div>
              ${!unlocked ? '<span style="font-size:10px;color:hsl(352,82%,72%);">Locked — unlock in Shop or Settings Sandbox</span>' : ''}
            </button>
          `;
        }).join('')}
      </div>
      <div class="section-label">Select Game Mode (8 Modes)</div>
      <div class="grid-4">
        ${GAME_MODES.map(md => `
          <button class="selectable-card ${this.selectedMode === md.id ? 'selected' : ''}" data-mode="${md.id}" data-testid="mode-card-${md.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12px;">${md.name}</strong>
              <span class="tag">${md.badge}</span>
            </div>
            <span style="font-size:10px;color:var(--ink-cream);line-height:1.3;">${md.desc}</span>
          </button>
        `).join('')}
      </div>
      <div class="section-label">Lead Hero</div>
      <div class="filter-row">
        ${HERO_LIST.map(h => {
          const ok = this.saveMgr.isHeroUnlocked(h.id);
          return `<button class="filter-chip ${this.selectedHero === h.id ? 'active' : ''}" data-hero="${h.id}" ${!ok ? 'disabled' : ''}>${h.name.split(' ')[0]}${!ok ? ' 🔒' : ''}</button>`;
        }).join('')}
      </div>
    `;

    const selMap = MAPS.find(m => m.id === this.selectedMap) || MAPS[0];
    const selMode = GAME_MODES.find(m => m.id === this.selectedMode) || GAME_MODES[0];
    const footer = `
      <span style="font-size:12px;color:var(--ink-cream);"><strong>${selMap.name}</strong> • ${selMode.name} • Hero: <strong>${HERO_DEFS[this.selectedHero].name}</strong></span>
      <button class="btn btn-primary btn-lg" data-launch="1" data-testid="btn-launch-match">▶ Deploy Bastion</button>
    `;
    this.wrapModal('Select Battlefield & Mode', body, footer);

    this.root.querySelectorAll('[data-tier]').forEach(el => el.addEventListener('click', () => {
      this.sound.click(); this.mapTierFilter = el.dataset.tier; this.openPlayModal();
    }));
    this.root.querySelectorAll('[data-map]').forEach(el => el.addEventListener('click', () => {
      const id = el.dataset.map;
      if (!this.saveMgr.isMapUnlocked(id)) return;
      this.sound.click(); this.selectedMap = id; this.openPlayModal();
    }));
    this.root.querySelectorAll('[data-mode]').forEach(el => el.addEventListener('click', () => {
      this.sound.click(); this.selectedMode = el.dataset.mode; this.openPlayModal();
    }));
    this.root.querySelectorAll('[data-hero]').forEach(el => el.addEventListener('click', () => {
      this.sound.click(); this.selectedHero = el.dataset.hero; this.openPlayModal();
    }));
    this.root.querySelector('[data-launch]')?.addEventListener('click', () => {
      this.sound.click();
      this.cb.onStartMatch({ mapId: this.selectedMap, modeId: this.selectedMode, heroId: this.selectedHero });
    });
  }

  openHeroModal() {
    this.activeModal = 'heroes';
    const body = `
      <div class="grid-2">
        ${HERO_LIST.map(h => {
          const unlocked = this.saveMgr.isHeroUnlocked(h.id);
          return `
            <div class="selectable-card ${this.selectedHero === h.id ? 'selected' : ''} ${!unlocked ? 'locked' : ''}" data-pick-hero="${h.id}">
              <div style="display:flex;gap:10px;align-items:center;">
                <canvas class="portrait-canvas" width="44" height="44" data-hero-port="${h.id}"></canvas>
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;justify-content:space-between;gap:6px;">
                    <strong style="font-size:13px;">${h.name}</strong>
                    <span class="tag amber">${h.cost}g</span>
                  </div>
                  <div style="font-size:11px;color:var(--verdigris-hi);font-weight:700;">${h.title} • ${h.role}</div>
                </div>
              </div>
              <div style="font-size:11px;color:var(--ink-cream);">${h.passive}</div>
              <div style="display:flex;flex-direction:column;gap:3px;font-size:10.5px;">
                ${h.abilities.map(a => `<div>${a.icon} <strong>${a.name}</strong> (Lv${a.unlockLv}${a.isUlt ? ' ULT' : ''}): ${a.desc}</div>`).join('')}
              </div>
              <div style="font-size:10px;color:var(--ink-muted);">Lv20: ${h.levelMilestones[20]}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    this.wrapModal('Hero Hall — 8 Original Heroes', body, `
      <span style="font-size:12px;color:var(--ink-cream);">Selected: <strong>${HERO_DEFS[this.selectedHero].name}</strong></span>
      <button class="btn btn-primary" data-to-play="1">Choose Map & Deploy</button>
    `);
    this.root.querySelectorAll('[data-hero-port]').forEach(c => paintPortrait(c, c.dataset.heroPort, true));
    this.root.querySelectorAll('[data-pick-hero]').forEach(el => el.addEventListener('click', () => {
      if (!this.saveMgr.isHeroUnlocked(el.dataset.pickHero)) return;
      this.sound.click(); this.selectedHero = el.dataset.pickHero; this.openHeroModal();
    }));
    this.root.querySelector('[data-to-play]')?.addEventListener('click', () => { this.sound.click(); this.openPlayModal(); });
  }

  openTalentsModal() {
    this.activeModal = 'talents';
    const p = this.saveMgr.profile;
    const tabs = `
      <div class="filter-row">
        <button class="filter-chip ${this.talentTab === 'tree' ? 'active' : ''}" data-tt="tree">6-Branch Talent Tree (30)</button>
        <button class="filter-chip ${this.talentTab === 'shop' ? 'active' : ''}" data-tt="shop">Unlock Shop</button>
        <button class="filter-chip ${this.talentTab === 'cosmetics' ? 'active' : ''}" data-tt="cosmetics">Cosmetics</button>
      </div>
    `;
    let content = '';
    if (this.talentTab === 'tree') {
      content = `<div class="grid-3">
        ${TALENT_BRANCHES.map(br => `
          <div class="branch-card">
            <div style="border-left:3px solid ${br.color};padding-left:7px;">
              <strong style="font-size:13px;">${br.name}</strong>
              <div style="font-size:10px;color:var(--ink-muted);">${br.desc}</div>
            </div>
            ${TALENT_DEFS.filter(t => t.branch === br.id).map(t => {
              const rank = p.talents[t.id] || 0;
              const cost = t.cost + rank * (t.costStep || 0);
              const maxed = rank >= t.maxRank;
              return `
                <button class="talent-node ${rank > 0 ? 'owned' : ''}" data-buy-tal="${t.id}" data-testid="talent-${t.id}" ${maxed || p.starCores < cost ? 'disabled' : ''}>
                  <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;">
                    <span>${t.name}</span>
                    <span class="tabular" style="color:${maxed ? 'var(--moss-hi)' : 'var(--brass-hi)'}">${maxed ? 'MAX' : `${rank}/${t.maxRank} • ${cost}★`}</span>
                  </div>
                  <div style="font-size:10px;color:var(--ink-cream);">${t.desc}</div>
                </button>
              `;
            }).join('')}
          </div>
        `).join('')}
      </div>`;
    } else if (this.talentTab === 'shop') {
      const renderGroup = (label, list, ownedArr, kind) => `
        <div class="section-label">${label}</div>
        <div class="grid-3">
          ${list.map(item => {
            const owned = ownedArr.includes(item.id);
            return `
              <button class="selectable-card ${owned ? 'selected' : ''}" data-unlock="${kind}:${item.id}:${item.cost}" ${owned || p.starCores < item.cost ? 'disabled' : ''}>
                <strong style="font-size:12px;">${item.name}</strong>
                <span class="tag ${owned ? '' : 'amber'}">${owned ? 'UNLOCKED' : `Unlock for ${item.cost}★`}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
      content = renderGroup('Specialist Towers (6)', UNLOCK_SHOP.towers, p.unlockedTowers, 'towers') +
                renderGroup('Unlockable Heroes (4)', UNLOCK_SHOP.heroes, p.unlockedHeroes, 'heroes') +
                renderGroup('Advanced & Expert Maps (6)', UNLOCK_SHOP.maps, p.unlockedMaps, 'maps');
    } else {
      content = `<div class="grid-3">
        ${COSMETIC_SKINS.map(sk => {
          const owned = p.cosmetics.owned.includes(sk.id);
          const eq = p.cosmetics.equipped === sk.id;
          return `
            <button class="selectable-card ${eq ? 'selected' : ''}" data-skin="${sk.id}">
              <div style="display:flex;align-items:center;gap:8px;">
                <span style="width:18px;height:18px;border-radius:50%;background:${sk.trail};border:2px solid ${sk.ring};display:inline-block;"></span>
                <strong style="font-size:12.5px;">${sk.name}</strong>
              </div>
              <span style="font-size:10.5px;color:var(--ink-cream);">${sk.desc}</span>
              <span class="tag amber">${eq ? 'EQUIPPED' : (owned ? 'EQUIP' : `Buy ${sk.cost}★`)}</span>
            </button>
          `;
        }).join('')}
      </div>`;
    }

    this.wrapModal('Meta Progression — Talents, Unlocks & Cosmetics', tabs + content, `
      <button class="btn btn-danger btn-sm" data-reset-tal="1" data-testid="btn-reset-talents">↺ Reset All Talents (100% Refund)</button>
      <span style="font-size:11px;color:var(--ink-cream);">Earn Star-Cores from victories, Boss kills, Daily/Weekly challenges & Achievements.</span>
    `);

    this.root.querySelectorAll('[data-tt]').forEach(el => el.addEventListener('click', () => {
      this.sound.click(); this.talentTab = el.dataset.tt; this.openTalentsModal();
    }));
    this.root.querySelectorAll('[data-buy-tal]').forEach(el => el.addEventListener('click', () => {
      const def = TALENT_DEFS.find(t => t.id === el.dataset.buyTal);
      if (!def) return;
      const rank = p.talents[def.id] || 0;
      const cost = def.cost + rank * (def.costStep || 0);
      if (rank >= def.maxRank || !this.saveMgr.spendStarCores(cost)) return;
      p.talents[def.id] = rank + 1;
      this.saveMgr.saveProfile();
      this.sound.click();
      this.openTalentsModal();
    }));
    this.root.querySelector('[data-reset-tal]')?.addEventListener('click', () => {
      const refund = this.saveMgr.resetTalents(TALENT_DEFS);
      this.sound.click();
      this.cb.onNotify?.(`Talents reset — refunded ${refund}★`);
      this.openTalentsModal();
    });
    this.root.querySelectorAll('[data-unlock]').forEach(el => el.addEventListener('click', () => {
      const [kind, id, costStr] = el.dataset.unlock.split(':');
      const cost = Number(costStr);
      if (!this.saveMgr.spendStarCores(cost)) return;
      if (kind === 'towers' && !p.unlockedTowers.includes(id)) p.unlockedTowers.push(id);
      if (kind === 'heroes' && !p.unlockedHeroes.includes(id)) p.unlockedHeroes.push(id);
      if (kind === 'maps' && !p.unlockedMaps.includes(id)) p.unlockedMaps.push(id);
      this.saveMgr.saveProfile();
      this.sound.click();
      this.openTalentsModal();
    }));
    this.root.querySelectorAll('[data-skin]').forEach(el => el.addEventListener('click', () => {
      const sk = COSMETIC_SKINS.find(s => s.id === el.dataset.skin);
      if (!sk) return;
      if (!p.cosmetics.owned.includes(sk.id)) {
        if (!this.saveMgr.spendStarCores(sk.cost)) return;
        p.cosmetics.owned.push(sk.id);
      }
      p.cosmetics.equipped = sk.id;
      this.saveMgr.saveProfile();
      this.sound.click();
      this.openTalentsModal();
    }));
  }

  openProfileModal() {
    this.activeModal = 'profile';
    const p = this.saveMgr.profile;
    const s = p.stats;
    const body = `
      <div class="grid-4">
        <div class="stat-box"><div class="stat-box-k">Matches</div><div class="stat-box-v">${s.matchesPlayed}</div></div>
        <div class="stat-box"><div class="stat-box-k">Victories</div><div class="stat-box-v">${s.victories}</div></div>
        <div class="stat-box"><div class="stat-box-k">Kills</div><div class="stat-box-v">${s.totalKills.toLocaleString()}</div></div>
        <div class="stat-box"><div class="stat-box-k">Bosses</div><div class="stat-box-v">${s.bossesDefeated}</div></div>
      </div>
      <div class="section-label">Achievements (${Object.keys(p.achievements).length}/${ACHIEVEMENT_DEFS.length})</div>
      <div class="grid-3">
        ${ACHIEVEMENT_DEFS.map(a => {
          const got = !!p.achievements[a.id];
          return `
            <div class="plate" style="opacity:${got ? 1 : 0.65};border-color:${got ? 'var(--moss-hi)' : 'var(--border-iron)'}">
              <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;">
                <span>${got ? '✓ ' : ''}${a.secret && !got ? '??? Secret' : a.name}</span>
                <span class="tag amber">+${a.cores}★</span>
              </div>
              <div style="font-size:10px;color:var(--ink-cream);margin-top:3px;">${a.secret && !got ? 'Hidden challenge — experiment to discover!' : a.desc}</div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="section-label">Recent Match History</div>
      <div class="plate" style="font-size:11.5px;">
        ${p.matchHistory.length ? p.matchHistory.slice(0, 10).map(h => `
          <div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid hsla(214,24%,46%,0.14);">
            <span>${h.victory ? '🏆' : '✕'} <strong>${h.mapName}</strong> (${h.modeName}) • ${h.heroName}</span>
            <span class="tabular" style="color:var(--ink-muted)">W${h.wave} • ${h.kills} kills</span>
          </div>
        `).join('') : '<span style="color:var(--ink-muted)">No matches played yet.</span>'}
      </div>
    `;
    this.wrapModal('Commander Profile & Match History', body, `<span style="font-size:11px;color:var(--ink-muted)">Total Gold Earned: ${s.totalGoldEarned.toLocaleString()}g</span>`);
  }

  openCodexModal() {
    this.activeModal = 'codex';
    const tabs = `
      <div class="filter-row">
        <button class="filter-chip ${this.codexTab === 'towers' ? 'active' : ''}" data-ct="towers">${TOWER_LIST.length} Towers & ${SYNERGY_DEFS.length} Synergies</button>
        <button class="filter-chip ${this.codexTab === 'enemies' ? 'active' : ''}" data-ct="enemies">${ENEMY_LIST.length} Enemies</button>
        <button class="filter-chip ${this.codexTab === 'bosses' ? 'active' : ''}" data-ct="bosses">${BOSS_LIST.length} Bosses</button>
      </div>
    `;
    let html = '';
    if (this.codexTab === 'towers') {
      html = `<div class="grid-3">
        ${TOWER_LIST.map(t => `
          <div class="plate" style="display:flex;gap:8px;align-items:flex-start;">
            <canvas class="portrait-canvas" width="40" height="40" data-codex-port="${t.id}"></canvas>
            <div style="min-width:0;">
              <strong style="font-size:12px;">${t.name}</strong>
              <div style="font-size:10px;color:var(--brass-hi);">${t.cost}g • ${t.dmgType.toUpperCase()} • ${t.cat}</div>
              <div style="font-size:10px;color:var(--ink-cream);margin-top:2px;">${t.desc}</div>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="section-label">${SYNERGY_DEFS.length} Named Synergies</div>
      <div class="grid-2">
        ${SYNERGY_DEFS.map(s => `<div class="plate"><strong style="font-size:11.5px;color:${s.color};">${s.name}</strong><div style="font-size:10px;color:var(--ink-cream);">${s.desc}</div></div>`).join('')}
      </div>`;
    } else if (this.codexTab === 'enemies') {
      html = `<div class="grid-3">
        ${ENEMY_LIST.map(e => `
          <div class="plate" style="display:flex;gap:8px;align-items:flex-start;">
            <canvas class="portrait-canvas" width="38" height="38" data-enemy-port="${e.id}"></canvas>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                <strong style="font-size:12px;">${e.name}</strong>
                <span class="tag amber">T${e.tier}</span>
              </div>
              <div style="font-size:10px;color:var(--ink-muted);margin:2px 0;">HP ${e.hp}${e.shield ? ` • SHD ${e.shield}` : ''}${e.armor ? ` • ARM ${e.armor}` : ''} • SPD ${e.speed}</div>
              <div style="font-size:10px;color:var(--ink-cream);">${e.desc}</div>
            </div>
          </div>
        `).join('')}
      </div>`;
    } else {
      html = `<div class="grid-2">
        ${BOSS_LIST.map(b => `
          <div class="plate" style="border-color:var(--ember);">
            <div style="display:flex;justify-content:space-between;">
              <strong style="font-size:13.5px;">${b.name} — ${b.subtitle}</strong>
              <span class="tag ember">Wave ${b.wave}</span>
            </div>
            <div style="font-size:10.5px;color:var(--brass-hi);margin:2px 0;">HP ${b.hp.toLocaleString()} • SHD ${b.shield.toLocaleString()} • Weakness: ${b.weakness}</div>
            <div style="font-size:10.5px;color:var(--ink-cream);margin-bottom:5px;">${b.desc}</div>
            ${b.phases.map((ph, i) => `<div style="font-size:10px;color:var(--ink-muted);">P${i + 1} (${Math.round(ph.hpPct * 100)}%): <strong style="color:var(--ink-ivory);">${ph.label}</strong> — ${ph.desc}</div>`).join('')}
          </div>
        `).join('')}
      </div>`;
    }

    this.wrapModal('Bastion Tactical Codex', tabs + html, `<span style="font-size:11px;color:var(--ink-muted)">Damage Types: ${Object.values(DAMAGE_META).map(d => `<span style="color:${d.color};font-weight:800;">${d.label}</span>`).join(' • ')}</span>`);
    this.root.querySelectorAll('[data-codex-port]').forEach(c => paintPortrait(c, c.dataset.codexPort, false));
    this.root.querySelectorAll('[data-enemy-port]').forEach(c => paintEnemyPortrait(c, c.dataset.enemyPort));
    this.root.querySelectorAll('[data-ct]').forEach(el => el.addEventListener('click', () => {
      this.sound.click(); this.codexTab = el.dataset.ct; this.openCodexModal();
    }));
  }

  openSettingsModal(returnToGame = false) {
    this.activeModal = 'settings';
    const st = this.saveMgr.profile.settings;
    const body = `
      <div class="setting-row"><span>Master Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.masterVol}" data-set="masterVol"></div>
      <div class="setting-row"><span>Music Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.musicVol}" data-set="musicVol"></div>
      <div class="setting-row"><span>SFX Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.sfxVol}" data-set="sfxVol"></div>
      <div class="setting-row"><span>Mute All Audio (M)</span><input type="checkbox" ${st.muted ? 'checked' : ''} data-chk="muted" data-testid="chk-mute"></div>
      <div class="setting-row">
        <span>Language / اللغة</span>
        <select data-sel="lang" data-testid="sel-lang" style="background:var(--bg-inset);padding:4px 8px;border-radius:6px;border:1px solid var(--border-iron);color:var(--ink-ivory);">
          <option value="en" ${(st.lang || 'en') === 'en' ? 'selected' : ''}>English</option>
          <option value="ar" ${st.lang === 'ar' ? 'selected' : ''}>العربية</option>
        </select>
      </div>
      <div class="setting-row"><span>Android Haptic Vibration</span><input type="checkbox" ${st.haptics ? 'checked' : ''} data-chk="haptics"></div>
      <div class="setting-row"><span>Damage Floating Numbers</span><input type="checkbox" ${st.damageNumbers ? 'checked' : ''} data-chk="damageNumbers"></div>
      <div class="setting-row"><span>Auto-Start Next Wave</span><input type="checkbox" ${st.autoStartWave ? 'checked' : ''} data-chk="autoStartWave"></div>
      <div class="setting-row">
        <span>Weather & Particle Quality</span>
        <select data-sel="particles" style="background:var(--bg-inset);padding:4px 8px;border-radius:6px;border:1px solid var(--border-iron);color:var(--ink-ivory);">
          <option value="low" ${st.particles === 'low' ? 'selected' : ''}>Low (Best Battery)</option>
          <option value="med" ${st.particles === 'med' ? 'selected' : ''}>Medium</option>
          <option value="high" ${st.particles === 'high' ? 'selected' : ''}>High</option>
        </select>
      </div>
      <div class="setting-row">
        <span>Unlock-All Sandbox Mode<br><small style="color:var(--ink-muted)">Test all 18 towers, 8 heroes & 12 maps anytime</small></span>
        <input type="checkbox" ${st.unlockAll ? 'checked' : ''} data-chk="unlockAll" data-testid="chk-unlock-all">
      </div>
    `;
    this.wrapModal('Settings & Accessibility', body, `
      <button class="btn btn-danger btn-sm" data-wipe="1">Reset All Save Data</button>
      <button class="btn btn-primary" data-done="1">${returnToGame ? 'Back to Game' : 'Done'}</button>
    `, true);

    this.root.querySelectorAll('[data-set]').forEach(el => el.addEventListener('input', () => {
      st[el.dataset.set] = Number(el.value);
      this.saveMgr.saveProfile();
      this.sound.applySettings(st);
      this.cb.onSettingsChanged?.();
    }));
    this.root.querySelectorAll('[data-chk]').forEach(el => el.addEventListener('change', () => {
      st[el.dataset.chk] = el.checked;
      this.saveMgr.saveProfile();
      this.sound.applySettings(st);
      this.cb.onSettingsChanged?.();
    }));
    this.root.querySelectorAll('[data-sel]').forEach(el => el.addEventListener('change', (e) => {
      st[el.dataset.sel] = e.target.value;
      this.saveMgr.saveProfile();
      this.cb.onSettingsChanged?.();
      if (el.dataset.sel === 'lang') this.openSettingsModal(returnToGame);
    }));
    this.root.querySelector('[data-wipe]')?.addEventListener('click', () => {
      this.saveMgr.resetProfile();
      this.cb.onNotify?.('Profile wiped cleanly.');
      this.openSettingsModal(returnToGame);
    });
    this.root.querySelector('[data-done]')?.addEventListener('click', () => {
      this.sound.click();
      if (returnToGame) this.hide();
      else this.renderMainMenu();
    });
  }
}
