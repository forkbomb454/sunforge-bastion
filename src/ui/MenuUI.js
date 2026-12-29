// SUNFORGE: BASTION PROTOCOL — Main Menu, Campaign/Map/Mode Select, Hero Hall, Talent Tree, Shop, Profile, Codex & Settings
// Dialogs are patched in place (see dom.js), so choosing a card never throws the list back to the top.

import { ACCOUNT_XP_PER_LEVEL, DAMAGE_META } from '../config/balance.js';
import { tr, loc, UI_TEXT } from '../config/i18n.js';
import { MAPS } from '../data/maps.js';
import { GAME_MODES, getDailyChallenge, getWeeklyChallenge } from '../data/modes.js';
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { TOWER_LIST, SYNERGY_DEFS } from '../data/towers.js';
import { ENEMY_LIST, ENEMY_DEFS, getLayerTotals } from '../data/enemies.js';
import { BOSS_LIST } from '../data/bosses.js';
import { TALENT_BRANCHES, TALENT_DEFS, UNLOCK_SHOP, COSMETIC_SKINS, ACHIEVEMENT_DEFS } from '../data/progression.js';
import { paintSubject } from '../render/Portraits.js';
import { morph, paintCanvases, ICON } from './dom.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const shortHero = (h) => h.name.split(' ')[h.name.startsWith('Marshal') ? 1 : 0];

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
    this.inMatch = false;    // settings opened from the pause menu
    this.wipeArmed = 0;
    this.epoch = 0;          // changes when form controls must be rebuilt from the profile

    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-go]');
      if (!el || el.disabled) return;
      const cut = el.dataset.go.indexOf(':');
      const verb = cut < 0 ? el.dataset.go : el.dataset.go.slice(0, cut);
      this.go(verb, cut < 0 ? '' : el.dataset.go.slice(cut + 1));
    });
    root.addEventListener('input', (e) => { if (e.target.dataset.set) this.changeSetting(e.target.dataset.set, Number(e.target.value)); });
    root.addEventListener('change', (e) => {
      const d = e.target.dataset;
      if (d.chk) this.changeSetting(d.chk, e.target.checked);
      else if (d.sel) { this.changeSetting(d.sel, e.target.value); if (d.sel === 'lang') this.openSettingsModal(this.inMatch); }
    });
  }

  get lang() { return this.saveMgr.profile.settings.lang || 'en'; }
  /** Translates dialog text; unknown text stays as it is. */
  t(en) { return loc(this.lang, en); }

  go(verb, arg) {
    const p = this.saveMgr.profile;
    this.sound.click();
    switch (verb) {
      case 'continue': this.cb.onContinueMatch(); break;
      case 'challenge': {
        const c = arg === 'weekly' ? getWeeklyChallenge() : getDailyChallenge();
        this.cb.onStartMatch({ mapId: c.mapId, modeId: c.modeId, heroId: c.heroId, challengeKey: c.key });
        break;
      }
      case 'open': this[{ play: 'openPlayModal', heroes: 'openHeroModal', talents: 'openTalentsModal', profile: 'openProfileModal', codex: 'openCodexModal', settings: 'openSettingsModal' }[arg]](); break;
      case 'lang': this.changeSetting('lang', this.lang === 'en' ? 'ar' : 'en'); this.renderMainMenu(); break;
      case 'close': if (this.inMatch) this.hide(); else this.renderMainMenu(); break;
      case 'launch': this.cb.onStartMatch({ mapId: this.selectedMap, modeId: this.selectedMode, heroId: this.selectedHero }); break;

      case 'tier': this.mapTierFilter = arg; this.openPlayModal(); break;
      case 'map':
        if (!this.saveMgr.isMapUnlocked(arg)) { this.locked('maps', arg); break; }
        this.selectedMap = arg; this.openPlayModal(); break;
      case 'mode': this.selectedMode = arg; this.openPlayModal(); break;
      case 'hero':
        if (!this.saveMgr.isHeroUnlocked(arg)) { this.locked('heroes', arg); break; }
        this.selectedHero = arg;
        if (this.activeModal === 'heroes') this.openHeroModal(); else this.openPlayModal();
        break;

      case 'talent-tab': this.talentTab = arg; this.toTop(); this.openTalentsModal(); break;
      case 'talent': this.buyTalent(arg); break;
      case 'reset-talents': this.cb.onNotify?.(`${tr(this.lang, 'Talents reset — refunded', 'أُعيد ضبط المواهب — استرداد')} ${this.saveMgr.resetTalents(TALENT_DEFS)}★`); this.openTalentsModal(); break;
      case 'unlock': this.buyUnlock(...arg.split(':')); break;
      case 'skin': this.pickSkin(arg); break;
      case 'codex-tab': this.codexTab = arg; this.toTop(); this.openCodexModal(); break;

      case 'wipe':
        // Erasing everything takes two taps within a few seconds
        if (performance.now() - this.wipeArmed > 4000) {
          this.wipeArmed = performance.now();
          this.openSettingsModal(this.inMatch);
          setTimeout(() => { if (this.wipeArmed && this.activeModal === 'settings') { this.wipeArmed = 0; this.openSettingsModal(this.inMatch); } }, 4100);
          break;
        }
        this.wipeArmed = 0;
        this.saveMgr.resetProfile();
        this.epoch++;
        this.sound.applySettings(this.saveMgr.profile.settings);
        this.cb.onSettingsChanged?.();
        this.cb.onNotify?.(tr(this.lang, 'All save data erased.', 'تم مسح كل البيانات.'));
        this.openSettingsModal(this.inMatch);
        break;
      default: break;
    }
  }

  locked(kind, id) {
    const item = UNLOCK_SHOP[kind].find(x => x.id === id);
    this.cb.onNotify?.(item ? tr(this.lang, `Locked: ${item.cost}★ in the Unlock Shop`, `مقفل: ${item.cost}★ في متجر الفتح`) : tr(this.lang, 'Locked', 'مقفل'));
  }

  changeSetting(key, value) {
    const st = this.saveMgr.profile.settings;
    st[key] = value;
    this.saveMgr.saveProfile();
    this.sound.applySettings(st);
    this.cb.onSettingsChanged?.();
  }

  buyTalent(id) {
    const p = this.saveMgr.profile, def = TALENT_DEFS.find(t => t.id === id);
    if (!def) return;
    const rank = p.talents[id] || 0;
    if (rank >= def.maxRank || !this.saveMgr.spendStarCores(def.cost + rank * (def.costStep || 0))) return;
    p.talents[id] = rank + 1;
    this.saveMgr.saveProfile();
    this.openTalentsModal();
  }

  buyUnlock(kind, id) {
    const owned = this.saveMgr.profile[{ towers: 'unlockedTowers', heroes: 'unlockedHeroes', maps: 'unlockedMaps' }[kind]];
    const item = UNLOCK_SHOP[kind]?.find(x => x.id === id);
    if (!item || owned.includes(id) || !this.saveMgr.spendStarCores(item.cost)) return;
    owned.push(id);
    this.saveMgr.saveProfile();
    this.cb.onNotify?.(tr(this.lang, `${item.name} unlocked!`, `تم فتح ${item.name}!`));
    this.openTalentsModal();
  }

  pickSkin(id) {
    const p = this.saveMgr.profile, sk = COSMETIC_SKINS.find(s => s.id === id);
    if (!sk) return;
    if (!p.cosmetics.owned.includes(id)) {
      if (!this.saveMgr.spendStarCores(sk.cost)) { this.cb.onNotify?.(tr(this.lang, `Needs ${sk.cost}★`, `تحتاج ${sk.cost}★`)); return; }
      p.cosmetics.owned.push(id);
    }
    p.cosmetics.equipped = id;
    this.saveMgr.saveProfile();
    this.openTalentsModal();
  }

  hide() {
    morph(this.root, '');
    this.activeModal = null;
    this.inMatch = false;
  }

  toTop() { const b = this.root.querySelector('.modal-body'); if (b) b.scrollTop = 0; }

  renderMainMenu() {
    this.activeModal = null;
    this.inMatch = false;
    const p = this.saveMgr.profile, lang = this.lang;
    const xpNeed = ACCOUNT_XP_PER_LEVEL(p.level);
    const daily = getDailyChallenge(), weekly = getWeeklyChallenge();
    const isApp = !!window.AndroidBridge?.isAndroidApp?.();
    const T = (key) => tr(lang, UI_TEXT[key].en, UI_TEXT[key].ar);
    const plain = (key) => T(key).replace(/^\S+\s/, ''); // the label without its leading symbol
    const challenge = (id, c, label, tone, done) => `
      <button class="selectable-card challenge-card" data-go="challenge:${id}" data-testid="btn-${id}" aria-label="${label}: ${c.desc}">
        <canvas class="challenge-art" data-paint="map:${c.mapId}"></canvas>
        <span class="challenge-tx">
          <span class="section-label" style="color:${tone}">${label}</span>
          <strong class="card-title">${c.mapName}</strong>
          <span class="card-text">${p.completedChallenges[c.key] ? `✓ ${done}` : `${GAME_MODES.find(m => m.id === c.modeId)?.name} • ${shortHero(HERO_DEFS[c.heroId])}`}</span>
        </span>
      </button>`;
    const tile = (id, key, art, note = '') => `
      <button class="btn menu-tile" data-k="${id}" data-go="${id === 'lang' ? 'lang' : `open:${id}`}" data-testid="btn-${id}">
        <span class="tile-art">${art}</span><span>${key}</span>${note ? `<small>${note}</small>` : ''}
      </button>`;
    const face = (subject) => `<canvas class="portrait-canvas" data-paint="${subject}"></canvas>`;

    morph(this.root, `
      <div class="main-menu-screen" data-k="main:${lang}" data-testid="main-menu" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="menu-frame">
          <div class="menu-hero-pane">
            <div class="brand">
              <div class="brand-eyebrow">${T('eyebrow')}</div>
              <h1 class="brand-title" dir="ltr"><span class="brand-a">SUNFORGE</span><span class="brand-b">Bastion Protocol</span></h1>
              <p class="brand-sub">${T('subtitle')}</p>
            </div>
            <div class="menu-status">
              <div class="plate rank-plate">
                <div class="pill-row">
                  <span class="stat-pill stat-wave">${tr(lang, `Lv ${p.level} Commander`, `قائد • مستوى ${p.level}`)}</span>
                  <span class="stat-pill stat-cores">★ ${fmt(p.starCores)}</span>
                  <span class="stat-pill stat-gold">${tr(lang, `Best W${p.stats.highestWave}`, `أفضل موجة ${p.stats.highestWave}`)}</span>
                </div>
                <div>
                  <div class="bar-label"><span>${tr(lang, 'Account XP', 'خبرة الحساب')}</span><span class="tabular" dir="ltr">${p.xp} / ${xpNeed}</span></div>
                  <div class="bar-track"><div class="bar-fill bar-xp" style="width:${Math.min(100, Math.round((p.xp / Math.max(1, xpNeed)) * 100))}%"></div></div>
                </div>
              </div>
              <div class="grid-2 challenge-row">
                ${challenge('daily', daily, tr(lang, 'Daily • +40★', 'يومي • 40★'), 'var(--brass-hi)', tr(lang, 'Completed today', 'اكتمل اليوم'))}
                ${challenge('weekly', weekly, tr(lang, 'Weekly • +95★', 'أسبوعي • 95★'), 'var(--verdigris-hi)', tr(lang, 'Completed this week', 'اكتمل هذا الأسبوع'))}
              </div>
            </div>
          </div>
          <div class="menu-nav-pane">
            ${this.saveMgr.hasSavedMatch() ? `<button class="btn btn-primary btn-lg btn-block" data-k="continue" data-go="continue" data-testid="btn-continue">${ICON.auto}${plain('continueMatch')}</button>` : ''}
            <button class="btn btn-go btn-play" data-k="play" data-go="open:play" data-testid="btn-play">${ICON.play}<span>${plain('playModes')}</span></button>
            <div class="menu-tiles">
              ${tile('heroes', plain('heroHall'), face(`hero:${this.selectedHero}`))}
              ${tile('talents', plain('talentsShop'), `<i style="color:var(--brass-hi)">${ICON.tactical}</i>`)}
              ${tile('codex', plain('codex'), face('enemy:gilded_juggernaut:0'))}
              ${tile('profile', plain('profileAch'), `<i style="color:var(--brass-hi)">${ICON.trophy}</i>`, `${Object.keys(p.achievements).length}/${ACHIEVEMENT_DEFS.length}`)}
              ${tile('settings', plain('settings'), `<i style="color:hsl(204, 60%, 76%)">${ICON.construct}</i>`)}
              ${tile('lang', lang === 'ar' ? 'English' : 'عربي', `<i style="color:var(--verdigris-hi)">${ICON.globe}</i>`)}
            </div>
            ${isApp ? '' : `<a class="btn btn-teal btn-block" data-k="apk" href="./dist/sunforge-bastion-android.apk" download="sunforge-bastion-android.apk" data-testid="btn-download-apk">${T('downloadApk')}</a>`}
          </div>
        </div>
      </div>`);
    paintCanvases(this.root, paintSubject, 9);
  }

  wrapModal(title, bodyHtml, footerHtml, narrow = false) {
    morph(this.root, `
      <div class="screen-overlay" data-k="${this.activeModal}:${this.epoch}" data-testid="modal-${this.activeModal}" dir="${this.lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="modal-panel ${narrow ? 'narrow' : ''}">
          <div class="modal-header">
            <h2>${this.t(title)}</h2>
            <div class="hud-group">
              <span class="stat-pill stat-cores">★ ${fmt(this.saveMgr.profile.starCores)}</span>
              <button class="btn" data-go="close" data-testid="btn-modal-close">${ICON.close}${this.t('Close')}</button>
            </div>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          <div class="modal-footer">${footerHtml}</div>
        </div>
      </div>`);
    paintCanvases(this.root, paintSubject, 9);
  }

  chips(verb, current, list, attr = '') {
    return `<div class="filter-row">${list.map(([id, label]) => `<button class="filter-chip ${current === id ? 'active' : ''}" data-go="${verb}:${id}" ${attr ? `${attr}="${id}"` : ''}>${label}</button>`).join('')}</div>`;
  }

  openPlayModal() {
    this.activeModal = 'play';
    const maps = this.mapTierFilter === 'All' ? MAPS : MAPS.filter(m => m.tier === this.mapTierFilter);
    const medals = this.saveMgr.profile.medals || {};
    const body = `
      ${this.chips('tier', this.mapTierFilter, ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'].map(t => [t, this.t(t)]))}
      <div class="grid-3">
        ${maps.map(m => {
          const open = this.saveMgr.isMapUnlocked(m.id);
          const won = medals[m.id] ? Object.keys(medals[m.id]).length : 0;
          return `
            <button class="selectable-card map-card ${this.selectedMap === m.id ? 'selected' : ''} ${open ? '' : 'locked'}" data-k="${m.id}" data-go="map:${m.id}" data-testid="map-card-${m.id}">
              <canvas class="map-art" data-paint="map:${m.id}"></canvas>
              <strong class="map-tier">${this.t(m.tier)}</strong>
              <span><strong class="card-title">${m.name}</strong></span>
              <span class="card-text">${m.mechanic.icon} ${m.mechanic.name} • ${tr(this.lang, `${m.paths.length} lane${m.paths.length > 1 ? 's' : ''}`, ['', 'مسار واحد', 'مساران'][m.paths.length] || `${m.paths.length} مسارات`)}${won ? ` • 🏅${won}/${GAME_MODES.length}` : ''}</span>
              ${open ? '' : `<span class="map-lock">${ICON.lock}</span>`}
            </button>`;
        }).join('')}
      </div>
      <div class="section-label">${this.t('Lead Hero')}</div>
      <div class="hero-strip">
        ${HERO_LIST.map(h => {
          const open = this.saveMgr.isHeroUnlocked(h.id);
          return `<button class="hero-chip ${this.selectedHero === h.id ? 'active' : ''} ${open ? '' : 'locked'}" data-go="hero:${h.id}" data-hero="${h.id}"><canvas class="portrait-canvas" data-paint="hero:${h.id}"></canvas><span>${open ? '' : ICON.lock}${shortHero(h)}</span></button>`;
        }).join('')}
      </div>
      <div class="section-label">${this.t('Game Mode')}</div>
      <div class="grid-4">
        ${GAME_MODES.map(md => `
          <button class="selectable-card ${this.selectedMode === md.id ? 'selected' : ''}" data-go="mode:${md.id}" data-testid="mode-card-${md.id}">
            <span class="card-head"><strong class="card-title">${md.name}</strong><span class="tag">${medals[this.selectedMap]?.[md.id] ? '🏅' : md.badge}</span></span>
            <span class="card-text">${md.desc}</span>
          </button>`).join('')}
      </div>`;
    const map = MAPS.find(m => m.id === this.selectedMap) || MAPS[0];
    const md = GAME_MODES.find(m => m.id === this.selectedMode) || GAME_MODES[0];
    this.wrapModal('Select Battlefield', body, `
      <span class="card-text footer-pick"><strong>${map.name}</strong> • ${md.name} • ${HERO_DEFS[this.selectedHero].name}</span>
      <button class="btn btn-go btn-lg" data-go="launch" data-testid="btn-launch-match">${ICON.play}${this.t('Deploy Bastion')}</button>`);
  }

  openHeroModal() {
    this.activeModal = 'heroes';
    const body = `
      <div class="grid-2 one-up">
        ${HERO_LIST.map(h => {
          const open = this.saveMgr.isHeroUnlocked(h.id);
          return `
            <button class="selectable-card ${this.selectedHero === h.id ? 'selected' : ''} ${open ? '' : 'locked'}" data-go="hero:${h.id}">
              <span class="insp-head">
                <canvas class="portrait-canvas lg" data-paint="hero:${h.id}"></canvas>
                <span class="insp-id">
                  <span class="card-head"><strong class="card-title">${h.name}</strong><span class="tag amber">${open ? `${h.cost}g` : ICON.lock}</span></span>
                  <span class="card-text" style="color:var(--verdigris-hi);font-weight:700;">${h.title} • ${h.role}</span>
                </span>
              </span>
              <span class="card-text">${h.passive}</span>
              ${h.abilities.map(a => `<span class="card-text">${a.icon} <strong>${a.name}</strong> (Lv${a.unlockLv}${a.isUlt ? ' ULT' : ''}): ${a.desc}</span>`).join('')}
              <span class="card-text" style="color:var(--brass-hi);">Lv20: ${h.levelMilestones[20]}</span>
            </button>`;
        }).join('')}
      </div>`;
    this.wrapModal('Hero Hall — 8 Original Heroes', body, `
      <span class="card-text footer-pick">${this.t('Selected:')} <strong>${HERO_DEFS[this.selectedHero].name}</strong></span>
      <button class="btn btn-primary" data-go="open:play">${this.t('Choose Map & Deploy')}</button>`);
  }

  openTalentsModal() {
    this.activeModal = 'talents';
    const p = this.saveMgr.profile;
    let content = '';
    if (this.talentTab === 'tree') {
      content = `<div class="grid-3 one-up">
        ${TALENT_BRANCHES.map(br => `
          <div class="branch-card">
            <div style="border-inline-start:4px solid ${br.color};padding-inline-start:8px;"><strong class="card-title">${br.name}</strong><div class="card-text">${br.desc}</div></div>
            ${TALENT_DEFS.filter(t => t.branch === br.id).map(t => {
              const rank = p.talents[t.id] || 0, cost = t.cost + rank * (t.costStep || 0), maxed = rank >= t.maxRank;
              return `
                <button class="talent-node ${rank > 0 ? 'owned' : ''}" data-go="talent:${t.id}" data-testid="talent-${t.id}" ${maxed || p.starCores < cost ? 'disabled' : ''}>
                  <span class="card-head"><strong>${t.name}</strong><span class="tabular" style="color:${maxed ? 'var(--moss-hi)' : 'var(--brass-hi)'};font-weight:900;white-space:nowrap;">${maxed ? this.t('MAX') : `${rank}/${t.maxRank} • ${cost}★`}</span></span>
                  <span class="card-text">${t.desc}</span>
                </button>`;
            }).join('')}
          </div>`).join('')}
      </div>`;
    } else if (this.talentTab === 'shop') {
      const group = (label, kind, ownedIds, art) => `
        <div class="section-label">${this.t(label)} (${UNLOCK_SHOP[kind].length})</div>
        <div class="grid-3">
          ${UNLOCK_SHOP[kind].map(item => {
            const owned = ownedIds.includes(item.id);
            return `
              <button class="selectable-card row-card ${owned ? 'selected' : ''}" data-go="unlock:${kind}:${item.id}" ${owned || p.starCores < item.cost ? 'disabled' : ''}>
                <canvas class="portrait-canvas ${art === 'map' ? 'wide' : 'lg'}" data-paint="${art}:${item.id}"></canvas>
                <span class="insp-id"><strong class="card-title">${item.name}</strong><span class="tag ${owned ? '' : 'amber'}">${owned ? this.t('UNLOCKED') : `${item.cost}★`}</span></span>
              </button>`;
          }).join('')}
        </div>`;
      content = group('Specialist Towers', 'towers', p.unlockedTowers, 'tower') +
                group('Unlockable Heroes', 'heroes', p.unlockedHeroes, 'hero') +
                group('Advanced & Expert Maps', 'maps', p.unlockedMaps, 'map');
    } else {
      content = `<div class="grid-3">
        ${COSMETIC_SKINS.map(sk => {
          const eq = p.cosmetics.equipped === sk.id;
          return `
            <button class="selectable-card ${eq ? 'selected' : ''}" data-go="skin:${sk.id}">
              <span class="insp-head"><span class="swatch" style="background:${sk.trail};border-color:${sk.ring};"></span><strong class="card-title">${sk.name}</strong></span>
              <span class="card-text">${sk.desc}</span>
              <span class="tag amber">${eq ? this.t('EQUIPPED') : (p.cosmetics.owned.includes(sk.id) ? this.t('EQUIP') : `${this.t('Buy')} ${sk.cost}★`)}</span>
            </button>`;
        }).join('')}
      </div>`;
    }
    this.wrapModal('Talents, Unlocks & Skins',
      this.chips('talent-tab', this.talentTab, [['tree', 'Talent Tree (30)'], ['shop', 'Unlock Shop'], ['cosmetics', 'Cosmetics']].map(([k, v]) => [k, this.t(v)])) + content, `
      <button class="btn btn-danger" data-go="reset-talents" data-testid="btn-reset-talents">${this.t('Reset All Talents (100% Refund)')}</button>
      <span class="card-text footer-pick">${this.t('Earn ★ from victories, bosses & challenges.')}</span>`);
  }

  openProfileModal() {
    this.activeModal = 'profile';
    const p = this.saveMgr.profile, s = p.stats;
    const box = (k, v) => `<div class="stat-box"><div class="stat-box-k">${this.t(k)}</div><div class="stat-box-v">${fmt(v)}</div></div>`;
    const body = `
      <div class="grid-4">${box('Matches', s.matchesPlayed)}${box('Victories', s.victories)}${box('Kills', s.totalKills)}${box('Bosses', s.bossesDefeated)}</div>
      <div class="section-label">${this.t('Achievements')} (${Object.keys(p.achievements).length}/${ACHIEVEMENT_DEFS.length})</div>
      <div class="grid-3">
        ${ACHIEVEMENT_DEFS.map(a => {
          const got = !!p.achievements[a.id], secret = a.secret && !got;
          return `
            <div class="plate achievement ${got ? 'got' : ''}">
              <div class="card-head"><strong class="card-title">${got ? ICON.check : ''}${secret ? this.t('??? Secret') : a.name}</strong><span class="tag amber">+${a.cores}★</span></div>
              <div class="card-text">${secret ? this.t('Hidden challenge — experiment to discover!') : a.desc}</div>
            </div>`;
        }).join('')}
      </div>
      <div class="section-label">${this.t('Recent Match History')}</div>
      <div class="plate card-text">
        ${p.matchHistory.length ? p.matchHistory.slice(0, 10).map(h => `
          <div class="history-row">
            <span>${h.victory ? '🏆' : '💥'} <strong>${h.mapName}</strong> (${h.modeName}) • ${h.heroName}</span>
            <span class="tabular">${tr(this.lang, `W${h.wave} • ${fmt(h.kills)} kills`, `موجة ${h.wave} • ${fmt(h.kills)} قتلة`)}</span>
          </div>`).join('') : this.t('No matches played yet.')}
      </div>`;
    this.wrapModal('Commander Profile', body, `<span class="card-text">${this.t('Total Gold Earned:')} ${fmt(s.totalGoldEarned)}g</span>`);
  }

  openCodexModal() {
    this.activeModal = 'codex';
    let html = '';
    if (this.codexTab === 'towers') {
      html = `<div class="grid-3 one-up">
        ${TOWER_LIST.map(t => `
          <div class="plate insp-head top">
            <canvas class="portrait-canvas lg" data-codex-port="${t.id}" data-paint="tower:${t.id}"></canvas>
            <div class="insp-id">
              <strong class="card-title">${t.name}</strong>
              <div class="card-text" style="color:var(--brass-hi);">${t.cost}g • ${t.dmgType.toUpperCase()} • ${t.cat}</div>
              <div class="card-text">${t.desc}</div>
            </div>
          </div>`).join('')}
      </div>
      <div class="section-label">${SYNERGY_DEFS.length} ${this.t('Named Synergies')}</div>
      <div class="grid-2 one-up">
        ${SYNERGY_DEFS.map(s => `<div class="plate"><strong class="card-title" style="color:${s.color};">${s.name}</strong><div class="card-text">${s.desc}</div></div>`).join('')}
      </div>`;
    } else if (this.codexTab === 'enemies') {
      html = `<div class="grid-3 one-up">
        ${ENEMY_LIST.map(e => {
          const all = getLayerTotals(e.id), inside = {};
          for (const id of (e.splitInto || [])) inside[id] = (inside[id] || 0) + 1;
          return `
            <div class="plate insp-head top">
              <canvas class="portrait-canvas lg" data-enemy-port="${e.id}" data-paint="enemy:${e.id}:0"></canvas>
              <div class="insp-id">
                <div class="card-head"><strong class="card-title">${e.name}</strong><span class="tag amber">T${e.tier}</span></div>
                <div class="card-text" style="color:var(--brass-hi);">HP ${fmt(all.hp + all.shield)}${all.depth > 1 ? ` • ${tr(this.lang, `${all.depth} layers`, `${all.depth} طبقات`)}` : ''}${e.armor ? ` • ARM ${e.armor}` : ''} • SPD ${e.speed}</div>
                ${all.depth > 1 ? `<div class="card-text" style="color:var(--verdigris-hi);">${this.t('Inside:')} ${Object.entries(inside).map(([id, n]) => `${n > 1 ? `${n}× ` : ''}${ENEMY_DEFS[id].name}`).join(', ')}</div>` : ''}
                <div class="card-text">${e.desc}</div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
    } else {
      html = `<div class="grid-2 one-up">
        ${BOSS_LIST.map(b => `
          <div class="plate insp-head top" style="border-color:var(--ember);">
            <canvas class="portrait-canvas xl" data-paint="enemy:${b.id}:0"></canvas>
            <div class="insp-id">
              <div class="card-head"><strong class="card-title">${b.name} — ${b.subtitle}</strong><span class="tag ember">${tr(this.lang, 'Wave', 'موجة')} ${b.wave}</span></div>
              <div class="card-text" style="color:var(--brass-hi);">HP ${fmt(b.hp)} • SHD ${fmt(b.shield)} • ${this.t('Weakness:')} ${b.weakness}</div>
              <div class="card-text">${b.desc}</div>
              ${b.phases.map((ph, i) => `<div class="card-text">P${i + 1} (${Math.round(ph.hpPct * 100)}%): <strong>${ph.label}</strong> — ${ph.desc}</div>`).join('')}
            </div>
          </div>`).join('')}
      </div>`;
    }
    this.wrapModal('Bastion Tactical Codex',
      this.chips('codex-tab', this.codexTab, [['towers', tr(this.lang, `${TOWER_LIST.length} Towers`, `${TOWER_LIST.length} برجاً`)], ['enemies', tr(this.lang, `${ENEMY_LIST.length} Enemies`, `${ENEMY_LIST.length} عدواً`)], ['bosses', tr(this.lang, `${BOSS_LIST.length} Bosses`, `${BOSS_LIST.length} زعماء`)]], 'data-ct') + html,
      `<span class="card-text">${this.t('Damage Types:')} ${Object.values(DAMAGE_META).map(d => `<strong style="color:${d.color};">${d.label}</strong>`).join(' • ')}</span>`);
  }

  openSettingsModal(inMatch = false) {
    this.activeModal = 'settings';
    this.inMatch = inMatch;
    const st = this.saveMgr.profile.settings;
    const slider = (label, key) => `<label class="setting-row"><span>${this.t(label)}</span><input type="range" min="0" max="1" step="0.05" value="${st[key]}" data-set="${key}"></label>`;
    const toggle = (label, key, note = '', id = '') => `<label class="setting-row"><span>${this.t(label)}${note ? `<br><small class="card-text">${this.t(note)}</small>` : ''}</span><input type="checkbox" ${st[key] ? 'checked' : ''} data-chk="${key}" ${id ? `data-testid="${id}"` : ''}></label>`;
    const select = (label, key, opts, id = '') => `<label class="setting-row"><span>${this.t(label)}</span><select data-sel="${key}" ${id ? `data-testid="${id}"` : ''}>${opts.map(([v, t]) => `<option value="${v}" ${(st[key] || opts[0][0]) === v ? 'selected' : ''}>${this.t(t)}</option>`).join('')}</select></label>`;
    const body = `
      ${slider('Master Volume', 'masterVol')}
      ${slider('Music Volume', 'musicVol')}
      ${slider('SFX Volume', 'sfxVol')}
      ${toggle('Mute All Audio', 'muted', '', 'chk-mute')}
      ${toggle('Vibration', 'haptics')}
      ${toggle('Damage Numbers', 'damageNumbers')}
      ${toggle('Auto-Start Next Wave', 'autoStartWave')}
      ${select('Graphics & Effects', 'particles', [['low', 'Low (Best Battery)'], ['med', 'Medium'], ['high', 'High']])}
      ${window.AndroidBridge?.setOrientation ? select('Screen Rotation', 'screen', [['auto', 'Follow Phone'], ['landscape', 'Landscape'], ['portrait', 'Portrait']], 'sel-screen')
        + toggle('Smooth 120 Hz Display', 'smooth', 'Off saves battery', 'chk-smooth') : ''}
      ${select('Language / اللغة', 'lang', [['en', 'English'], ['ar', 'العربية']], 'sel-lang')}
      ${toggle('Unlock-All Sandbox Mode', 'unlockAll', 'Test all 18 towers, 8 heroes & 12 maps anytime', 'chk-unlock-all')}`;
    this.wrapModal('Settings', body, `
      ${inMatch ? '<span></span>' : `<button class="btn btn-danger" data-go="wipe" data-testid="btn-wipe">${this.t(this.wipeArmed ? 'Tap again to erase everything' : 'Reset All Save Data')}</button>`}
      <button class="btn btn-primary" data-go="close">${this.t(inMatch ? 'Back to Game' : 'Done')}</button>`, true);
  }
}
