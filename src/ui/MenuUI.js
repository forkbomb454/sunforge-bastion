// The title screen and every board that opens from it.
// Dialogs are patched in place (see dom.js), so choosing a card never throws the list back to the top.

import { ACCOUNT_XP_PER_LEVEL, DAMAGE_META } from '../config/balance.js';
import { tr, loc, UI_TEXT } from '../config/i18n.js';
import { MAPS } from '../data/maps.js';
import { GAME_MODES, MODE_MAP, getDailyChallenge, getWeeklyChallenge } from '../data/modes.js';
import { HERO_LIST, HERO_DEFS } from '../data/heroes.js';
import { TOWER_LIST, TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { ENEMY_LIST, ENEMY_DEFS, getLayerTotals } from '../data/enemies.js';
import { BOSS_LIST, BOSS_DEFS } from '../data/bosses.js';
import { TALENT_BRANCHES, TALENT_DEFS, UNLOCK_SHOP, COSMETIC_SKINS, ACHIEVEMENT_DEFS } from '../data/progression.js';
import { paintSubject } from '../render/Portraits.js';
import { glyph } from './Glyphs.js';
import { morph, paintCanvases, ICON } from './dom.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const shortHero = (h) => h.name.split(' ')[h.name.startsWith('Marshal') ? 1 : 0];
const cores = (n) => `<span class="price">${fmt(n)}${glyph('core')}</span>`;
const picture = (subject, cls = '') => `<canvas class="portrait-canvas ${cls}" data-paint="${subject}"></canvas>`;
const TIER_NAME = { Beginner: 'Easy', Intermediate: 'Medium', Advanced: 'Hard', Expert: 'Expert' };
const TIER_TONE = { Beginner: '#4f9a3a', Intermediate: '#3f82b8', Advanced: '#c4702a', Expert: '#a63a2c' };
const counted = (ids) => ids.reduce((all, id) => ({ ...all, [id]: (all[id] || 0) + 1 }), {});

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
    this.codexPick = { towers: TOWER_LIST[0].id, enemies: ENEMY_LIST[0].id, bosses: BOSS_LIST[0].id };
    this.viewedHero = this.selectedHero;
    this.talentTab = 'tree'; // tree | shop | cosmetics
    this.talentPick = TALENT_DEFS[0].id;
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
        // The Hero Hall lets you read about anyone; a battle needs someone you own
        this.viewedHero = arg;
        if (this.activeModal === 'heroes') { this.openHeroModal(); break; }
        if (!this.saveMgr.isHeroUnlocked(arg)) { this.locked('heroes', arg); break; }
        this.selectedHero = arg; this.openPlayModal();
        break;
      case 'lead': this.selectedHero = this.viewedHero; this.openPlayModal(); break;

      case 'talent-tab': this.talentTab = arg; this.toTop(); this.openTalentsModal(); break;
      case 'talent': this.talentPick = arg; this.openTalentsModal(); break;
      case 'learn': this.buyTalent(this.talentPick); break;
      case 'reset-talents': { const back = this.saveMgr.resetTalents(TALENT_DEFS); this.cb.onNotify?.(tr(this.lang, `Talents reset. ${back} cores returned.`, `أُعيد ضبط المواهب. عادت ${back} نواة.`)); this.openTalentsModal(); break; }
      case 'unlock': this.buyUnlock(...arg.split(':')); break;
      case 'skin': this.pickSkin(arg); break;
      case 'codex-tab': this.codexTab = arg; this.toTop(); this.openCodexModal(); break;
      case 'entry': this.codexPick[this.codexTab] = arg; this.openCodexModal(); break;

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
    this.cb.onNotify?.(item ? tr(this.lang, `Locked. ${item.cost} cores in the shop.`, `مقفل. ${item.cost} نواة في المتجر.`) : tr(this.lang, 'Locked', 'مقفل'));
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
    this.cb.onNotify?.(tr(this.lang, `${item.name} unlocked`, `تم فتح ${item.name}`));
    if (this.activeModal === 'heroes') this.openHeroModal(); else this.openTalentsModal();
  }

  pickSkin(id) {
    const p = this.saveMgr.profile, sk = COSMETIC_SKINS.find(s => s.id === id);
    if (!sk) return;
    if (!p.cosmetics.owned.includes(id)) {
      if (!this.saveMgr.spendStarCores(sk.cost)) { this.cb.onNotify?.(tr(this.lang, `Costs ${sk.cost} cores`, `السعر ${sk.cost} نواة`)); return; }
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

  toTop() { for (const b of this.root.querySelectorAll('.modal-body, .duo > *')) b.scrollTop = 0; }

  renderMainMenu() {
    this.activeModal = null;
    this.inMatch = false;
    const p = this.saveMgr.profile, lang = this.lang;
    const xpNeed = ACCOUNT_XP_PER_LEVEL(p.level);
    const isApp = !!window.AndroidBridge?.isAndroidApp?.();
    const pinned = (id, c, label) => {
      const done = !!p.completedChallenges[c.key];
      return `
        <button class="pinned ${done ? 'done' : ''}" data-go="challenge:${id}" data-testid="btn-${id}">
          <canvas class="pinned-art" data-paint="map:${c.mapId}"></canvas>
          <span class="pinned-tx">
            <small>${this.t(label)}</small>
            <strong class="card-title">${c.mapName}</strong>
            <small>${MODE_MAP[c.modeId].name}, ${shortHero(HERO_DEFS[c.heroId])}</small>
            ${done ? `<small>${this.t('Won')}</small>` : cores(c.starCores)}
          </span>
        </button>`;
    };
    const nav = (id, label, art) => `<button class="nav-btn" data-go="open:${id}" data-testid="btn-${id}">${art}<span>${this.t(label)}</span></button>`;

    morph(this.root, `
      <div class="main-menu-screen" data-k="main:${lang}" data-testid="main-menu" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="menu-top">
          <button class="rank" data-go="open:profile" data-testid="btn-profile" aria-label="${this.t('Your record')}, ${this.t('level')} ${p.level}">
            <span class="rank-no">${p.level}</span><span class="rank-bar"><i style="width:${Math.min(100, Math.round((p.xp / Math.max(1, xpNeed)) * 100))}%"></i></span>
          </button>
          <span class="readout">${glyph('core')}<b>${fmt(p.starCores)}</b></span>
          <span class="gap"></span>
          ${isApp ? '' : `<a class="btn app-link" data-k="apk" href="./dist/sunforge-bastion-android.apk" download="sunforge-bastion-android.apk" data-testid="btn-download-apk" aria-label="${this.t('Get the Android app')}">${glyph('phone')}<span>${this.t('Android app')}</span></a>`}
          <button class="btn" data-go="lang" data-testid="btn-lang">${lang === 'ar' ? 'English' : 'عربي'}</button>
          <button class="btn icon-btn" data-go="open:settings" data-testid="btn-settings" aria-label="${this.t('Settings')}">${glyph('gear')}</button>
        </div>
        <div class="menu-mid">
          <h1 class="brand brand-title" dir="ltr"><span class="brand-a">Sunforge</span><span class="brand-b">Bastion Protocol</span></h1>
          <div class="menu-start">
            ${this.saveMgr.hasSavedMatch() ? `<button class="btn btn-primary btn-lg" data-k="continue" data-go="continue" data-testid="btn-continue">${this.t('Continue')}</button>` : ''}
            <button class="btn btn-go btn-play" data-k="play" data-go="open:play" data-testid="btn-play">${ICON.play}<span>${this.t('Play')}</span></button>
          </div>
        </div>
        <div class="menu-low">
          <div class="menu-nav">
            ${nav('heroes', 'Heroes', picture(`hero:${this.selectedHero}`))}
            ${nav('talents', 'Workshop', glyph('hammer'))}
            ${nav('codex', 'Codex', glyph('book'))}
          </div>
          <div class="menu-notes">
            ${pinned('daily', getDailyChallenge(), 'Today’s challenge')}
            ${pinned('weekly', getWeeklyChallenge(), 'This week’s challenge')}
          </div>
        </div>
      </div>`);
    paintCanvases(this.root, paintSubject, 9);
  }

  wrapModal(title, bodyHtml, footerHtml = '', kind = '') {
    morph(this.root, `
      <div class="screen-overlay" data-k="${this.activeModal}:${this.epoch}" data-testid="modal-${this.activeModal}" dir="${this.lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="modal-panel ${kind}">
          <div class="modal-header">
            <h2>${this.t(title)}</h2>
            <div class="hud-group">
              ${this.activeModal === 'settings' ? '' : `<span class="readout">${glyph('core')}<b>${fmt(this.saveMgr.profile.starCores)}</b></span>`}
              <button class="btn icon-btn" data-go="close" data-testid="btn-modal-close" aria-label="${this.t('Close')}">${ICON.close}</button>
            </div>
          </div>
          <div class="modal-body paper">${bodyHtml}</div>
          <div class="modal-footer">${footerHtml}</div>
        </div>
      </div>`);
    paintCanvases(this.root, paintSubject, 9);
  }

  choices(verb, current, list, attr = '') {
    return `<div class="choices">${list.map(([id, label]) => `<button class="choice ${current === id ? 'active' : ''}" data-go="${verb}:${id}" ${attr ? `${attr}="${id}"` : ''}>${label}</button>`).join('')}</div>`;
  }

  face(go, subject, { label = '', tone = '', active = false, locked = false, attrs = '' }) {
    return `<button class="face ${active ? 'active' : ''} ${locked ? 'locked' : ''}" ${tone ? `style="--tone:${tone}"` : ''} data-go="${go}"><canvas class="portrait-canvas" ${attrs} data-paint="${subject}"></canvas>${label ? `<span>${label}</span>` : ''}${locked ? glyph('lock') : ''}</button>`;
  }

  heroFaces(current) {
    return `<div class="roster eight">${HERO_LIST.map(h => this.face(`hero:${h.id}`, `hero:${h.id}`, { label: shortHero(h), tone: h.color, active: current === h.id, locked: !this.saveMgr.isHeroUnlocked(h.id), attrs: `data-hero="${h.id}"` })).join('')}</div>`;
  }

  openPlayModal() {
    this.activeModal = 'play';
    const maps = this.mapTierFilter === 'All' ? MAPS : MAPS.filter(m => m.tier === this.mapTierFilter);
    const medals = this.saveMgr.profile.medals || {};
    const map = MAPS.find(m => m.id === this.selectedMap) || MAPS[0], md = MODE_MAP[this.selectedMode];
    const body = `
      <div class="duo">
        <div class="brief">
          ${this.choices('tier', this.mapTierFilter, ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'].map(t => [t, this.t(TIER_NAME[t] || t)]))}
          <div class="map-list" data-k="maps">
            ${maps.map(m => {
              const open = this.saveMgr.isMapUnlocked(m.id), won = Object.keys(medals[m.id] || {}).length;
              return `
                <button class="map-card ${this.selectedMap === m.id ? 'selected' : ''} ${open ? '' : 'locked'}" style="--tone:${TIER_TONE[m.tier]}" data-k="${m.id}" data-go="map:${m.id}" data-testid="map-card-${m.id}">
                  <canvas class="map-art" data-paint="map:${m.id}"></canvas>
                  <span class="map-tier">${this.t(TIER_NAME[m.tier])}</span>
                  <span class="map-name"><span>${m.name}</span>${won ? `<span class="price">${won}${glyph('medal')}</span>` : ''}</span>
                  ${open ? '' : `<span class="map-lock">${glyph('lock')}</span>`}
                </button>`;
            }).join('')}
          </div>
        </div>
        <div class="brief">
          <div class="section-label">${map.name}</div>
          <div class="power">${glyph(map.mechanic.id)}<strong>${map.mechanic.name}</strong><p>${map.mechanic.desc}</p></div>
          <div class="section-label">${this.t('Hero')}</div>
          ${this.heroFaces(this.selectedHero)}
          <div class="section-label">${this.t('Rules')}</div>
          <div class="modes">
            ${GAME_MODES.map(m => `
              <button class="mode ${this.selectedMode === m.id ? 'selected' : ''}" data-go="mode:${m.id}" data-testid="mode-card-${m.id}">
                ${glyph(`mode_${m.id}`)}<span>${m.name}</span>${medals[this.selectedMap]?.[m.id] ? `<i class="won">${glyph('medal')}</i>` : ''}
              </button>`).join('')}
          </div>
          <div class="slot note">${md.desc}
            <div class="facts"><span class="price">${glyph('heart')}${md.lives}</span><span class="price">${glyph('gold')}${md.startGold}</span><span class="price">${glyph('core')}${md.starCores}</span></div>
          </div>
        </div>
      </div>`;
    this.wrapModal('Choose a battle', body, `
      <span class="gap"></span>
      <button class="btn btn-go btn-lg" data-go="launch" data-testid="btn-launch-match">${ICON.play}${this.t('Start')}</button>`, 'fixed');
  }

  openHeroModal() {
    this.activeModal = 'heroes';
    const h = HERO_DEFS[this.viewedHero], open = this.saveMgr.isHeroUnlocked(h.id), item = UNLOCK_SHOP.heroes.find(x => x.id === h.id);
    const body = `
      <div class="duo">
        ${this.heroFaces(h.id)}
        <div class="dossier">
          <div class="dossier-head">
            <div class="dossier-art" style="--tone:${h.color}"><canvas data-paint="hero:${h.id}"></canvas></div>
            <div>
              <h3>${h.name}</h3>
              <div class="role">${h.role}</div>
              <p class="note">${h.passive}</p>
            </div>
          </div>
          <div class="powers">
            ${h.abilities.map(a => `<div class="power">${glyph(a.id)}<strong>${a.name}<small>${this.t('level')} ${a.unlockLv}</small></strong><p>${a.desc}</p></div>`).join('')}
            <div class="power">${glyph('medal')}<strong>${this.t('Mastery')}<small>${this.t('level')} 20</small></strong><p>${h.levelMilestones[20]}</p></div>
          </div>
        </div>
      </div>`;
    this.wrapModal('Heroes', body, `
      <span class="price">${glyph('gold')}${tr(this.lang, `${h.cost} to deploy`, `${h.cost} للنشر`)}</span>
      ${open ? `<button class="btn btn-primary btn-lg" data-go="lead" data-testid="btn-lead">${tr(this.lang, `Play as ${shortHero(h)}`, `العب بـ ${shortHero(h)}`)}</button>`
        : `<button class="btn btn-primary btn-lg" data-go="unlock:heroes:${h.id}" ${this.saveMgr.profile.starCores < item.cost ? 'disabled' : ''}>${this.t('Unlock')} ${item.cost}${glyph('core')}</button>`}`, 'fixed');
  }

  openTalentsModal() {
    this.activeModal = 'talents';
    const p = this.saveMgr.profile;
    const tabs = this.choices('talent-tab', this.talentTab, [['tree', 'Talents'], ['shop', 'Shop'], ['cosmetics', 'Colours']].map(([k, v]) => [k, this.t(v)]));
    if (this.talentTab === 'tree') {
      const pips = (rank, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="pip ${i < rank ? 'on' : ''}"></i>`).join('')}</span>`;
      const def = TALENT_DEFS.find(t => t.id === this.talentPick), br = TALENT_BRANCHES.find(b => b.id === def.branch);
      const rank = p.talents[def.id] || 0, cost = def.cost + rank * (def.costStep || 0), full = rank >= def.maxRank;
      const row = (n) => TALENT_BRANCHES.map(b => {
        const t = TALENT_DEFS.filter(x => x.branch === b.id)[n], has = p.talents[t.id] || 0;
        return `<button class="node ${has ? 'owned' : ''} ${t.id === def.id ? 'active' : ''}" style="--tone:${b.color}" data-go="talent:${t.id}" data-testid="talent-${t.id}" aria-label="${t.name}, ${has}/${t.maxRank}">${glyph(t.id)}${pips(has, t.maxRank)}</button>`;
      }).join('');
      this.wrapModal('Workshop', `${tabs}
        <div class="duo talents">
          <div class="tree roster-side">${TALENT_BRANCHES.map(b => `<div class="branch" style="--tone:${b.color}">${this.t(b.name)}</div>`).join('')}${[0, 1, 2, 3, 4].map(row).join('')}</div>
          <div class="dossier">
            <div class="dossier-head">
              <div class="dossier-art" style="--tone:${br.color};display:grid;place-items:center;font-size:66px">${glyph(def.id)}</div>
              <div><h3>${def.name}</h3><div class="role">${tr(this.lang, `Rank ${rank} of ${def.maxRank}`, `الرتبة ${rank} من ${def.maxRank}`)}</div></div>
            </div>
            <p class="note">${def.desc}</p>
            <button class="btn btn-go btn-lg" data-go="learn" data-testid="btn-learn" ${full || p.starCores < cost ? 'disabled' : ''}>${full ? this.t('Fully learned') : `${this.t('Learn')} ${cost}${glyph('core')}`}</button>
          </div>
        </div>`, `
        <span class="note" style="color:var(--text-2)">${this.t('Win battles and beat bosses to earn cores.')}</span>
        <button class="btn" data-go="reset-talents" data-testid="btn-reset-talents">${this.t('Reset talents')}</button>`, 'fixed');
      return;
    }
    const ware = (go, art, name, state, price, tone = '') => `
      <button class="ware ${state} ${price && p.starCores < price ? 'dear' : ''}" ${tone ? `style="--tone:${tone}"` : ''} data-go="${go}" ${state === 'owned' ? 'disabled' : ''}>
        <span class="art">${art}</span><strong class="card-title">${name}</strong>${price ? cores(price) : `<span class="small">${this.t(state === 'equipped' ? 'In use' : 'Owned')}</span>`}
      </button>`;
    let body;
    if (this.talentTab === 'shop') {
      const shelf = (label, kind, owned, art) => `
        <div class="section-label">${this.t(label)}</div>
        <div class="grid-3">${UNLOCK_SHOP[kind].map(item => ware(`unlock:${kind}:${item.id}`, `<canvas data-paint="${art}:${item.id}"></canvas>`, item.name, owned.includes(item.id) ? 'owned' : '', owned.includes(item.id) ? 0 : item.cost, kind === 'heroes' ? HERO_DEFS[item.id].color : '')).join('')}</div>`;
      body = shelf('Towers', 'towers', p.unlockedTowers, 'tower') + shelf('Heroes', 'heroes', p.unlockedHeroes, 'hero') + shelf('Battlefields', 'maps', p.unlockedMaps, 'map');
    } else {
      const sample = (sk) => `<svg viewBox="0 0 58 58" width="58" height="58" style="display:block"><rect width="58" height="58" fill="#4c7a3a"/><circle cx="18" cy="38" r="12" fill="none" stroke="#23150d" stroke-width="7"/><circle cx="18" cy="38" r="12" fill="none" stroke="${sk.ring}" stroke-width="3.5"/><path d="M27 29 50 8" stroke="#23150d" stroke-width="9" stroke-linecap="round"/><path d="M27 29 50 8" stroke="${sk.trail}" stroke-width="5" stroke-linecap="round"/></svg>`;
      body = `<p class="note">${this.t('Shots and rings on the field take these colours.')}</p>
        <div class="grid-3" style="padding:4px;margin:-4px">${COSMETIC_SKINS.map(sk => ware(`skin:${sk.id}`, sample(sk), sk.name, p.cosmetics.equipped === sk.id ? 'equipped' : '', p.cosmetics.owned.includes(sk.id) ? 0 : sk.cost)).join('')}</div>`;
    }
    this.wrapModal('Workshop', tabs + body, '', 'fixed');
  }

  openProfileModal() {
    this.activeModal = 'profile';
    const p = this.saveMgr.profile, s = p.stats, got = Object.keys(p.achievements).length;
    const figure = (k, v) => `<div class="figure"><b class="stat-v">${fmt(v)}</b><span>${this.t(k)}</span></div>`;
    const body = `
      <div class="figures">${figure('Battles', s.matchesPlayed)}${figure('Won', s.victories)}${figure('Best wave', s.highestWave)}${figure('Kills', s.totalKills)}${figure('Bosses', s.bossesDefeated)}</div>
      <div class="section-label">${tr(this.lang, `${got} of ${ACHIEVEMENT_DEFS.length} medals`, `${got} من ${ACHIEVEMENT_DEFS.length} وساماً`)}</div>
      <div class="awards">
        ${ACHIEVEMENT_DEFS.map(a => {
          const has = !!p.achievements[a.id], secret = a.secret && !has;
          return `<div class="award ${has ? 'got' : ''}">${glyph('medal')}<strong class="card-title">${secret ? this.t('A secret') : a.name}</strong>${has ? '<span></span>' : cores(a.cores)}<span class="small">${secret ? this.t('You will know it when you find it.') : a.desc}</span></div>`;
        }).join('')}
      </div>
      <div class="section-label">${this.t('Last battles')}</div>
      <div>
        ${p.matchHistory.length ? p.matchHistory.slice(0, 10).map(h => `
          <div class="history-row">${glyph(h.victory ? 'trophy' : 'wrecked')}<span><strong>${h.mapName}</strong><br><span class="small">${h.modeName}, ${h.heroName}</span></span><span class="small">${tr(this.lang, `wave ${h.wave}`, `موجة ${h.wave}`)}<br>${tr(this.lang, `${fmt(h.kills)} kills`, `${fmt(h.kills)} قتلة`)}</span></div>`).join('') : `<p class="note">${this.t('Nothing here yet. Go and hold the gate.')}</p>`}
      </div>`;
    this.wrapModal('Your record', body);
  }

  openCodexModal() {
    this.activeModal = 'codex';
    const pick = this.codexPick[this.codexTab];
    const figure = (k, v) => `<div class="figure"><b class="stat-v">${v}</b><span>${this.t(k)}</span></div>`;
    const foes = (ids) => Object.entries(counted(ids)).map(([id, n]) => `<span class="foe">${picture(`enemy:${id}:0`)}${n > 1 ? `×${n} ` : ''}${ENEMY_DEFS[id].name}</span>`).join('');
    const sheet = (art, tone, name, role, desc, rest) => `
      <div class="dossier">
        <div class="dossier-head">
          <div class="dossier-art" style="--tone:${tone}"><canvas data-paint="${art}"></canvas></div>
          <div><h3>${name}</h3><div class="role">${role}</div><p class="note">${desc}</p></div>
        </div>${rest}
      </div>`;
    let faces, detail;
    if (this.codexTab === 'towers') {
      const t = TOWER_DEFS[pick], pairs = SYNERGY_DEFS.filter(s => s.pair.includes(pick));
      faces = TOWER_LIST.map(x => this.face(`entry:${x.id}`, `tower:${x.id}`, { label: x.short, tone: `var(--fam-${x.cat})`, active: x.id === pick, attrs: `data-codex-port="${x.id}"` }));
      detail = sheet(`tower:${t.id}`, `var(--fam-${t.cat})`, t.name, `${DAMAGE_META[t.dmgType].label}, ${t.cost} ${this.t('gold')}`, t.desc, `
        <div class="powers">${t.paths.map((path, i) => `<div class="power"><canvas class="portrait-canvas" style="grid-row:span 2" data-paint="tower:${t.id}:${[0, 1, 2].map(n => (n === i ? 5 : 0)).join('-')}"></canvas><strong>${path.tiers[4].name}</strong><p>${path.tiers[4].desc}</p></div>`).join('')}</div>
        ${pairs.length ? `<div class="section-label">${this.t('Works well with')}</div><div class="powers">${pairs.map(s => { const other = TOWER_DEFS[s.pair.find(x => x !== pick) || pick]; return `<div class="power"><canvas class="portrait-canvas" style="grid-row:span 2" data-paint="tower:${other.id}"></canvas><strong>${other.name}</strong><p>${s.desc}</p></div>`; }).join('')}</div>` : ''}`);
    } else if (this.codexTab === 'enemies') {
      const e = ENEMY_DEFS[pick], all = getLayerTotals(pick);
      faces = ENEMY_LIST.map(x => this.face(`entry:${x.id}`, `enemy:${x.id}:0`, { active: x.id === pick, attrs: `data-enemy-port="${x.id}"` }));
      detail = sheet(`enemy:${e.id}:0`, '#b98a4c', e.name, [e.flying && this.t('Flies'), e.stealth && this.t('Stealth'), e.miniboss && this.t('Mini-boss')].filter(Boolean).join(', '), e.desc, `
        <div class="figures">${figure('Health', fmt(all.hp + all.shield))}${figure('Speed', e.speed)}${figure('Armor', e.armor || 0)}${figure('Layers', all.depth)}</div>
        ${e.splitInto?.length ? `<div class="section-label">${this.t('Inside')}</div><div class="layer-row">${foes(e.splitInto)}</div>` : ''}`);
    } else {
      const b = BOSS_DEFS[pick];
      faces = BOSS_LIST.map(x => this.face(`entry:${x.id}`, `enemy:${x.id}:0`, { label: x.name.split(' ')[0], tone: '#a3503a', active: x.id === pick }));
      detail = sheet(`enemy:${b.id}:0`, '#a3503a', b.name, b.subtitle, b.desc, `
        <div class="figures">${figure('Wave', b.wave)}${figure('Health', fmt(b.hp))}${figure('Shield', fmt(b.shield))}</div>
        <p class="note"><strong>${this.t('Weak to')}</strong> ${b.weakness[0].toLowerCase()}${b.weakness.slice(1)}.</p>
        <div class="powers">${b.phases.map((ph, i) => `<div class="power"><canvas class="portrait-canvas" style="grid-row:span 2" data-paint="enemy:${b.id}:${i}"></canvas><strong>${ph.label}</strong><p>${ph.desc}</p></div>`).join('')}</div>`);
    }
    this.wrapModal('Codex', `${this.choices('codex-tab', this.codexTab, [['towers', this.t('Towers')], ['enemies', this.t('Enemies')], ['bosses', this.t('Bosses')]], 'data-ct')}
      <div class="duo"><div class="roster" data-k="${this.codexTab}">${faces.join('')}</div>${detail}</div>`, '', 'fixed');
  }

  openSettingsModal(inMatch = false) {
    this.activeModal = 'settings';
    this.inMatch = inMatch;
    const st = this.saveMgr.profile.settings;
    const slider = (label, key) => `<label class="setting-row"><span>${this.t(label)}</span><input type="range" min="0" max="1" step="0.05" value="${st[key]}" data-set="${key}"></label>`;
    const toggle = (label, key, note = '', id = '') => `<label class="setting-row"><span>${this.t(label)}${note ? `<small>${this.t(note)}</small>` : ''}</span><input type="checkbox" ${st[key] ? 'checked' : ''} data-chk="${key}" ${id ? `data-testid="${id}"` : ''}></label>`;
    const select = (label, key, opts, id = '') => `<label class="setting-row"><span>${this.t(label)}</span><select data-sel="${key}" ${id ? `data-testid="${id}"` : ''}>${opts.map(([v, t]) => `<option value="${v}" ${(st[key] || opts[0][0]) === v ? 'selected' : ''}>${this.t(t)}</option>`).join('')}</select></label>`;
    const body = `<div class="settings">
      ${slider('Volume', 'masterVol')}
      ${slider('Music', 'musicVol')}
      ${slider('Effects', 'sfxVol')}
      ${toggle('Mute', 'muted', '', 'chk-mute')}
      ${toggle('Vibration', 'haptics')}
      ${toggle('Damage numbers', 'damageNumbers')}
      ${toggle('Next wave starts by itself', 'autoStartWave')}
      ${select('Graphics', 'particles', [['low', 'Low, saves battery'], ['med', 'Medium'], ['high', 'High']])}
      ${window.AndroidBridge?.setOrientation ? select('Screen rotation', 'screen', [['auto', 'Follow phone'], ['landscape', 'Sideways'], ['portrait', 'Upright']], 'sel-screen')
        + toggle('120 Hz display', 'smooth', 'Off saves battery', 'chk-smooth') : ''}
      ${select('Language / اللغة', 'lang', [['en', 'English'], ['ar', 'العربية']], 'sel-lang')}
      ${toggle('Sandbox', 'unlockAll', 'Try every tower, hero and map without unlocking them', 'chk-unlock-all')}</div>`;
    this.wrapModal('Settings', body, `
      ${inMatch ? '<span></span>' : `<button class="btn btn-danger" data-go="wipe" data-testid="btn-wipe">${this.t(this.wipeArmed ? 'Tap again to erase' : 'Erase progress')}</button>`}
      <button class="btn btn-primary" data-go="close">${this.t(inMatch ? 'Back to the battle' : 'Done')}</button>`, 'narrow');
  }
}
