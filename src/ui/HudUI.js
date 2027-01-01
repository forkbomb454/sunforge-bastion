// Everything around the battlefield: readouts, shop, inspector, boards and banners.
// Every panel is patched in place (see dom.js). Clicks are delegated, so a redraw can never swallow a tap.

import { DAMAGE_META, HERO_XP_TABLE } from '../config/balance.js';
import { tr, loc, UI_TEXT } from '../config/i18n.js';
import { TOWER_LIST, TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { HERO_DEFS, nextHeroReward } from '../data/heroes.js';
import { RELIC_DEFS, TOWER_LEVELS } from '../data/progression.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { getTowerBaseCost, getUpgradeCost } from '../engine/GameState.js';
import { getWavePreview, getRoundHint } from '../engine/WaveDirector.js';
import { getActiveBossHUD } from '../engine/BossSystem.js';
import { TARGET_MODES, ABILITY_META, canUpgradePath, canPlaceUnit, canAscendTower, towerAvailability, getAscendCost, getSellRefund } from '../engine/TowerSystem.js';
import { getHeroDeployCost, getHeroGoldLevelCost } from '../engine/HeroSystem.js';
import { paintSubject } from '../render/Portraits.js';
import { glyph } from './Glyphs.js';
import { morph, setText, paintCanvases, ICON } from './dom.js';

const picture = (subject, cls = '') => `<canvas class="portrait-canvas ${cls}" data-paint="${subject}"></canvas>`;
const kills = (n) => `${num(n)} ${n === 1 ? 'kill' : 'kills'}`;
const num = (n) => Math.round(n).toLocaleString('en-US');
const ASCEND_TEXT = '+40% damage, +18% speed, +10% range, +25% armor pierce. Sees stealth and cannot be jammed.';
const MODE_LABEL = { First: 'First', Last: 'Last', Strongest: 'Strong', Weakest: 'Weak', Closest: 'Near', Priority: 'Threat' };
const pctOf = (v, max) => Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));

export class HudUI {
  constructor(saveMgr, cb) {
    this.saveMgr = saveMgr;
    this.cb = cb; // actions invoked by buttons
    this.els = {};
    this.details = false; // the panel shows upgrades, or the full description of a unit
    this.panelKey = '';
    this.dirty = true;       // asks the main loop for an immediate refresh
    this.endShown = false;
    this.sel = {};
    this.keys = {};
    this.toastTimer = null;
  }

  get lang() { return this.saveMgr.profile.settings.lang || 'en'; }
  /** Translates interface text; unknown text stays as it is. */
  t(en) { return loc(this.lang, en); }

  bind(doc) {
    const ids = [
      'hudRoot', 'hudLives', 'hudWard', 'hudGold', 'hudWave', 'btnRelicDraft',
      'btnSpeed', 'btnSendWave', 'btnPause',
      'bossBarWrap', 'placeBanner', 'toastBanner', 'roundHint', 'announcer', 'leakFlash',
      'abilityDock', 'mapMechDock', 'sidebarBody', 'unitPanel',
      'waveOverlay', 'relicOverlay', 'pauseOverlay', 'endOverlay', 'menuToast'
    ];
    for (const id of ids) this.els[id] = doc.getElementById(id);
    const E = this.els;

    const pill = (el, icon) => { el.innerHTML = `${icon}<b></b>`; el._num = el.querySelector('b'); };
    pill(E.hudLives, glyph('heart')); pill(E.hudWard, glyph('ward')); pill(E.hudGold, glyph('gold')); pill(E.hudWave, '<small></small>');
    E.btnPause.innerHTML = ICON.pause;

    E.btnSpeed.addEventListener('click', () => this.cb.onCycleSpeed());
    E.btnSendWave.addEventListener('click', () => this.cb.onSendWave());
    E.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    E.hudWave.addEventListener('click', () => this.cb.onOpenWaveIntel?.());
    E.btnRelicDraft.addEventListener('click', () => this.cb.onOpenRelicDraft?.());
    E.mapMechDock.addEventListener('click', (e) => { if (e.target.closest('button:not(:disabled)')) this.cb.onMapMechanic(); });
    E.abilityDock.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ab]');
      if (!b || b.disabled) return;
      const [kind, id, tid] = b.dataset.ab.split(':');
      if (kind === 'hero') this.cb.onHeroAbility(id); else this.cb.onTowerAbility(Number(tid));
    });
    E.placeBanner.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.place === 'ok') this.cb.onConfirmPlacement(); else this.cb.onCancelPlacement();
    });
    for (const host of [E.sidebarBody, E.unitPanel]) host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) this.act(b.dataset.act, b.dataset.arg);
    });
  }

  act(name, arg) {
    const { t, h, obs } = this.sel;
    const unit = t || h;
    switch (name) {
      case 'buy': this.cb.onSelectTowerShop(arg); break;
      case 'hero': this.cb.onSelectHeroShop(); break;
      case 'close': this.cb.onDeselect(); break;
      case 'details': this.details = !this.details; this.els.unitPanel.scrollTop = 0; break;
      case 'target': if (unit) { const n = TARGET_MODES.length; unit.targetMode = TARGET_MODES[(TARGET_MODES.indexOf(unit.targetMode) + Number(arg) + n) % n]; } break;
      case 'open': if (t) this.cb.onOpenUpgrade(t, Number(arg)); break;
      case 'upgrade': if (t) this.cb.onUpgradeTower(t, Number(arg)); break;
      case 'ascend': if (t) this.cb.onAscendTower?.(t); break;
      case 'sell': if (t) this.cb.onSellTower(t); break;
      case 'bank': if (t) this.cb.onCollectBank(t); break;
      case 'train': this.cb.onBuyHeroLevel(); break;
      case 'clear': if (obs) this.cb.onClearObstacle(obs.id); break;
      default: break;
    }
    this.refresh();
  }

  show() {
    this.els.hudRoot?.classList.remove('hidden');
    this.invalidateAll();
  }

  hide() {
    this.els.hudRoot?.classList.add('hidden');
    this.clearOverlays();
  }

  clearOverlays() {
    for (const id of ['waveOverlay', 'relicOverlay', 'pauseOverlay', 'endOverlay', 'announcer']) if (this.els[id]) this.els[id].innerHTML = '';
    this.els.leakFlash?.classList.remove('show');
    this.els.toastBanner?.classList.remove('show');
    this.endShown = false;
  }

  /** Re-reads the match on the next frame. */
  refresh() { this.dirty = true; }

  invalidateAll() {
    this.keys = {};
    this.dirty = true;
  }

  /** A new match starts at the top of the shop with the panel shut. */
  reset() {
    this.els.sidebarBody.scrollTop = 0;
    this.details = false;
    this.panelKey = '';
    this.invalidateAll();
  }

  toast(msg) {
    // Over a menu or dialog the battlefield toast would be hidden, so the screen-level one speaks instead
    const covered = this.els.hudRoot.classList.contains('hidden') || !!document.querySelector('.screen-overlay');
    const el = covered ? this.els.menuToast : this.els.toastBanner;
    if (!el) return;
    this.els.menuToast?.classList.remove('show');
    this.els.toastBanner?.classList.remove('show');
    el.textContent = msg;
    el.classList.add('show');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /** Big, short-lived battlefield banner: kind = wave | boss | phase | win. */
  announce({ kind, title, sub, color }) {
    const el = this.els.announcer;
    if (!el) return;
    const lang = this.lang;
    if (kind === 'wave') title = `${tr(lang, 'Round', 'الجولة')} ${title.replace(/\D+/g, '')}`;
    else if (kind === 'win') title = tr(lang, title, 'سقط الزعيم');
    // A fresh node restarts the entrance animation from its first frame
    const card = document.createElement('div');
    card.className = `announce announce-${kind}`;
    card.style.setProperty('--tone', color);
    card.innerHTML = `<strong></strong>${sub ? '<em></em>' : ''}`;
    card.querySelector('strong').textContent = title;
    if (sub) card.querySelector('em').textContent = sub;
    card.addEventListener('animationend', (e) => { if (e.target === card) card.remove(); });
    el.replaceChildren(card);
  }

  flashLeak() {
    const el = this.els.leakFlash;
    if (!el) return;
    el.classList.remove('show');
    void el.offsetWidth; // restart the pulse
    el.classList.add('show');
  }

  update(state, t, h, obs, enemy, placement) {
    if (!state || !this.els.hudRoot) return;
    this.dirty = false;
    this.sel = { t, h, obs, enemy };
    const E = this.els, lang = this.lang;
    this.updateReadouts(state, lang);
    this.updateWaveProgress(state, lang);
    this.updatePlacement(state, placement, lang);
    this.updateRoundHint(state, placement);
    this.updateBossBar(state);
    this.updateDocks(state);

    E.sidebarBody.dir = E.unitPanel.dir = lang === 'ar' ? 'rtl' : 'ltr';
    this.renderShop(state, placement);
    paintCanvases(E.sidebarBody, paintSubject);
    this.renderPanel(state, t, h, obs, enemy, placement);
  }

  /** Upgrades slide in over the field, on the side away from the unit so it stays in sight. */
  renderPanel(state, t, h, obs, enemy, placement) {
    const el = this.els.unitPanel;
    const it = placement?.active ? null : (enemy && !enemy.dead && enemy) || (obs && !obs.cleared && obs) || h || t;
    el.classList.toggle('open', !!it);
    el.inert = !it;
    if (!it) { this.panelKey = ''; return; }
    const key = `${it === enemy ? 'enemy' : it === obs ? 'rock' : 'unit'}:${it.id}`;
    if (key !== this.panelKey) {
      this.panelKey = key;
      this.details = false;
      el.scrollTop = 0;
      el.classList.toggle('at-left', it.x > 480);
    }
    if (it === enemy) this.renderEnemyPanel(enemy);
    else if (it === obs) this.renderObstaclePanel(state, obs);
    else if (it === h) this.renderHeroPanel(state, h);
    else this.renderTowerPanel(state, t);
    paintCanvases(el, paintSubject);
  }

  /** Who is in a wave: boss first, then the largest groups. */
  foes(pv, limit = 9) {
    const boss = pv.bossId ? [`<span class="foe">${picture(`enemy:${pv.bossId}:0`)}</span>`] : [];
    return [...boss, ...pv.groups.map(([id, n]) => `<span class="foe" title="${ENEMY_DEFS[id].name}">${picture(`enemy:${id}:0`)}${n}</span>`)].slice(0, limit).join('');
  }

  updateReadouts(state, lang) {
    const E = this.els;
    const bump = (el, text) => {
      if (el._num._text === text) return;
      const first = el._num._text === undefined;
      setText(el._num, text);
      if (!first) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    };
    bump(E.hudLives, state.lives < 1000 ? `${Math.round(state.lives)}` : `${(Math.floor(state.lives / 100) / 10).toFixed(1)}k`);
    E.hudLives.classList.toggle('danger', state.lives <= state.maxLives * 0.3);
    setText(E.hudWard._num, `${Math.round(state.wardShield)}`);
    const ward = state.maxWard > 0 || state.wardShield > 0, width = window.innerWidth, slim = width < 500;
    E.hudWard.classList.toggle('hidden', !ward);
    E.hudRoot.classList.toggle('tight', ward && slim);
    // Phones have room for five digits of gold; beyond that it shortens (119.2k, 1.25M)
    const gold = Math.round(state.gold);
    setText(E.hudGold._num, !slim || gold < 1e5 ? gold.toLocaleString('en-US') : gold < 1e6 ? `${(Math.floor(gold / 100) / 10).toFixed(1)}k` : `${(Math.floor(gold / 1e4) / 100).toFixed(2)}M`);
    setText(E.hudWave._num, `${state.wave}/${state.targetWave >= 9000 ? '∞' : state.targetWave}`);
    E.btnRelicDraft.classList.toggle('hidden', !state.pendingRelicChoices?.length);

    setText(E.hudWave.firstChild, tr(lang, 'Round', 'الجولة'));

    // One big button: it starts the round, then sets how fast the round plays
    const nextBoss = !state.waveActive && ((state.wave + 1) % 20 === 0 || !!state.mode.bossRush);
    const sendKey = `${lang}:${state.wave}:${state.waveActive}:${state.gameOver}:${nextBoss}`;
    if (this.keys.send !== sendKey) {
      this.keys.send = sendKey;
      const n = state.wave + 1;
      E.btnSendWave.disabled = state.waveActive || state.gameOver;
      E.btnSendWave.classList.toggle('hidden', state.waveActive);
      E.btnSpeed.classList.toggle('hidden', !state.waveActive);
      E.btnSendWave.classList.toggle('btn-boss', nextBoss);
      E.btnSendWave.classList.toggle('calling', state.wave === 0 && !state.waveActive);
      this.waveMost = 1;
      E.btnSendWave.innerHTML = nextBoss ? `${glyph('skull')}<span>${tr(lang, `Boss, round ${n}`, `زعيم، جولة ${n}`)}</span>`
        : `${ICON.play}<span>${state.wave === 0 ? tr(lang, UI_TEXT.startW1.en, UI_TEXT.startW1.ar) : tr(lang, `Round ${n}`, `جولة ${n}`)}</span>`;
    }
    const speedKey = `${state.speed}:${state.waveActive}`;
    if (this.keys.speed !== speedKey) {
      this.keys.speed = speedKey;
      E.btnSpeed.innerHTML = `<span class="wave-fill"></span><span class="speed-ticks">${ICON.play.repeat(state.speed)}</span><span class="wave-left"></span>`;
      E.btnSpeed.setAttribute('aria-label', `Speed ${state.speed}x`);
      E.btnSpeed.classList.toggle('btn-active', state.speed > 1);
    }
  }

  /** During a wave the big button shows how much of it is left. */
  updateWaveProgress(state, lang) {
    if (!state.waveActive) return;
    const btn = this.els.btnSpeed, left = state.spawnQueue.length + state.enemies.length;
    this.waveMost = Math.max(this.waveMost, left);
    setText(btn.querySelector('.wave-left'), tr(lang, `${left} left`, `متبقي ${left}`));
    const fill = btn.querySelector('.wave-fill'), width = `${Math.round((1 - left / this.waveMost) * 100)}%`;
    if (fill && fill.style.width !== width) fill.style.width = width;
  }

  /** One sentence before a round that brings something new. It stays for the first seconds of that round. */
  updateRoundHint(state, placement) {
    const el = this.els.roundHint, n = state.wave + (state.waveActive ? 0 : 1), m = state.mode;
    if (!el) return;
    const text = m.bossRush || m.randomized || n > m.targetWave || state.gameOver || state.victory ? '' : getRoundHint(n);
    if (state.waveActive !== this.hintLive) { this.hintLive = state.waveActive; this.hintUntil = performance.now() + 4500; }
    const on = !!text && !placement?.active && (!state.waveActive || performance.now() < this.hintUntil);
    if (on) setText(el, text);
    el.classList.toggle('show', on);
  }

  /** Drop-and-Lock controls. Hidden while a finger is carrying the unit: letting go is the confirmation. */
  updatePlacement(state, placement, lang) {
    const el = this.els.placeBanner;
    const on = !!placement?.active && !placement.dragging;
    el.classList.toggle('hidden', !on);
    this.els.hudRoot.classList.toggle('placing', !!placement?.active);
    if (!on) return;
    const name = placement.isHero ? HERO_DEFS[state.heroId].name.split(' ').pop() : TOWER_DEFS[placement.defId].short;
    const ok = placement.x >= 0 && canPlaceUnit(state, placement.defId, placement.x, placement.y, placement.isHero).ok;
    // Steps aside when the unit is being placed underneath it
    el.classList.toggle('high', placement.y > 410);
    morph(el, `
      <span class="place-name"><strong>${name}</strong>${placement.isHero ? HERO_DEFS[state.heroId].role : TOWER_DEFS[placement.defId].role || ''}</span>
      <button class="btn btn-go" data-place="ok" data-testid="btn-drop" ${!ok ? 'disabled' : ''}>${ICON.check}${tr(lang, 'Build', 'ابنِ')}</button>
      <button class="btn btn-danger" data-place="cancel" data-testid="btn-cancel-drop">${ICON.close}${tr(lang, 'Cancel', 'إلغاء')}</button>`);
  }

  updateBossBar(state) {
    const boss = getActiveBossHUD(state);
    this.els.hudRoot.classList.toggle('boss-live', !!boss);
    if (!boss) { morph(this.els.bossBarWrap, ''); return; }
    const hp = pctOf(boss.hp, boss.maxHp).toFixed(1), sh = pctOf(boss.shield, boss.maxShield).toFixed(1);
    morph(this.els.bossBarWrap, `
      <div class="boss-card" data-k="${boss.id}" data-testid="boss-bar">
        <div class="boss-track">
          <i class="bar-lag" style="width:${hp}%"></i>
          <i style="width:${hp}%"></i>
          <span class="phase-tick" style="left:66%"></span>
          <span class="phase-tick" style="left:33%"></span>
          <div class="boss-head">
            <span class="boss-name">${boss.name}<small>${boss.phaseLabel}</small></span>
            <span class="boss-meta tabular">${boss.aegisType ? `<em>${this.t('guards against')} ${DAMAGE_META[boss.aegisType].label.toLowerCase()}</em>` : ''}${num(boss.hp)}</span>
          </div>
        </div>
        ${boss.maxShield > 0 ? `<div class="boss-shield"><i style="width:${sh}%"></i></div>` : ''}
      </div>`);
  }

  updateDocks(state) {
    const abs = [];
    if (state.hero) {
      for (const a of HERO_DEFS[state.hero.defId].abilities) {
        if (state.hero.level >= a.unlockLv) abs.push({ ref: `hero:${a.id}:0`, art: a.id, name: a.name, ult: !!a.isUlt, cd: state.hero.abCd[a.id] || 0, max: a.cd });
      }
    }
    for (const t of state.towers) {
      const m = ABILITY_META[t.abilityId];
      if (m) abs.push({ ref: `tower:${t.abilityId}:${t.id}`, art: t.abilityId, name: m.name, cd: t.abilityCd || 0, max: m.cd });
    }
    const button = (a, extra) => {
      const cd = Math.ceil(a.cd);
      return `<button class="ability-btn ${a.ult ? 'ultimate' : ''}" data-k="${a.ref}" ${extra} aria-label="${a.name}${cd > 0 ? `, ${cd}s` : ''}" ${cd > 0 ? 'disabled' : ''}>
        ${glyph(a.art)}<span class="ab-name">${a.name}</span>
        ${cd > 0 ? `<span class="ability-cd" style="--p:${Math.min(1, cd / a.max).toFixed(2)}">${cd}</span>` : ''}
      </button>`;
    };
    this.els.abilityDock.classList.toggle('many', abs.length > 4);
    morph(this.els.abilityDock, abs.map(a => button(a, `data-ab="${a.ref}"`)).join(''));
    const mech = state.map.mechanic;
    if (mech) morph(this.els.mapMechDock, button({ ref: `map:${mech.id}`, art: mech.id, name: mech.name, cd: state.mapMechCd || 0, max: mech.cd }, 'data-testid="btn-map-mech"'));
  }

  renderShop(state, placement) {
    const lang = this.lang;
    const heroDef = HERO_DEFS[state.heroId];
    const heroCost = getHeroDeployCost(state, this.saveMgr);
    const heroPoor = !state.hero && state.gold < heroCost;
    const carrying = placement?.active ? (placement.isHero ? 'hero' : placement.defId) : '';
    morph(this.els.sidebarBody, `
      <div class="shop-grid" data-k="shop">
        <button class="tower-card cat-hero ${carrying === 'hero' ? 'selected' : ''} ${heroPoor ? 'poor' : ''}" data-act="hero" data-drag="hero" data-testid="shop-hero">
          ${picture(`hero:${state.heroId}:${state.hero?.level || 1}`)}
          <span class="tower-card-name">${heroDef.name.split(' ')[heroDef.name.startsWith('Marshal') ? 1 : 0]}</span>
          <span class="tower-card-cost">${state.hero ? tr(lang, `level ${state.hero.level}`, `مستوى ${state.hero.level}`) : heroCost}</span>
        </button>
        ${TOWER_LIST.map(t => {
          const unlocked = this.saveMgr.isTowerUnlocked(t.id);
          const cost = getTowerBaseCost(state, t.id, this.saveMgr);
          const usable = towerAvailability(state, t.id), banned = !usable.ok;
          const blocked = !unlocked || banned;
          return `
            <button class="tower-card cat-${t.cat} ${carrying === t.id ? 'selected' : ''} ${blocked ? 'locked' : state.gold < cost ? 'poor' : ''}" data-act="buy" data-arg="${t.id}" data-drag="${t.id}" data-testid="shop-tower-${t.id}" title="${t.role || t.name}" ${blocked ? 'disabled' : ''}>
              <span class="tower-card-key">${t.hotkey}</span>
              ${picture(`tower:${t.id}`)}
              <span class="tower-card-name">${t.short}</span>
              <span class="tower-card-cost">${!unlocked ? tr(lang, `Level ${TOWER_LEVELS[t.id]}`, `مستوى ${TOWER_LEVELS[t.id]}`) : banned ? this.t(t.waterOnly ? 'No water' : 'Banned') : cost === 0 ? this.t('Free') : cost}</span>
            </button>`;
        }).join('')}
      </div>`);
  }

  /** Aim: one choice at a time, with a step to either side. */
  targetRow(unit) {
    const step = (by, icon, label) => `<button class="btn icon-btn" data-act="target" data-arg="${by}" data-testid="tgt-${by > 0 ? 'next' : 'prev'}" aria-label="${this.t(label)}">${icon}</button>`;
    const back = this.lang === 'ar' ? ICON.right : ICON.left, on = this.lang === 'ar' ? ICON.left : ICON.right;
    return `<div class="aim">${step(-1, back, 'Previous aim')}<strong data-testid="tgt-now">${this.t(MODE_LABEL[unit.targetMode] || unit.targetMode)}</strong>${step(1, on, 'Next aim')}</div>`;
  }

  figures(cells) {
    return `<div class="figures">${cells.map(([k, v]) => `<div class="figure"><b class="stat-v">${v}</b><span>${this.t(k)}</span></div>`).join('')}</div>`;
  }

  head(subject, tone, title, lines, more = false) {
    return `<div class="insp-head"><span class="disc" style="--tone:${tone}">${picture(subject)}</span><div class="insp-id"><div class="inspector-title">${title}</div>${lines}</div>
      ${more ? `<button class="btn icon-btn ${this.details ? 'btn-active' : ''}" data-act="details" data-testid="btn-details" aria-pressed="${this.details}" aria-label="${this.t('What it does')}">${ICON.info}</button>` : ''}
      <button class="btn icon-btn" data-act="close" data-testid="btn-close-panel" aria-label="${this.t('Close')}">${ICON.close}</button></div>`;
  }

  tally(u) { return `<div class="small">${tr(this.lang, kills(u.kills), `${num(u.kills)} قتلة`)}</div>`; }

  renderEnemyPanel(e) {
    const def = e.isBoss ? BOSS_DEFS[e.defId] : ENEMY_DEFS[e.defId];
    const st = [];
    if (e.isBoss) st.push('Boss'); else if (def?.miniboss) st.push('Mini-boss');
    if (e.flying) st.push('Flies');
    if (e.stealth) st.push(e.revealedTimer > 0 ? 'Revealed' : 'Stealth');
    if (e.freezeTimer > 0) st.push('Frozen'); else if (e.chillTimer > 0) st.push('Chilled');
    if (e.burnStacks > 0) st.push('Burning');
    if (e.poisonStacks > 0) st.push('Poisoned');
    if (e.stunTimer > 0) st.push('Stunned');
    if (e.weakenTimer > 0) st.push('Weakened');
    const label = (k) => DAMAGE_META[k]?.label.toLowerCase() || k;
    // The game stores the share that gets through: 0 is immune, 0.7 takes 70%, 1.3 takes 130%
    const takes = { ...(e.resistances || {}), ...(e.aegisType ? { [e.aegisType]: 0.25 } : {}) };
    const immune = Object.keys(takes).filter(k => takes[k] <= 0).map(label).join(', ');
    const partly = Object.entries(takes).filter(([, v]) => v > 0 && v !== 1).map(([k, v]) => `${Math.round(v * 100)}% ${label(k)}`).join(', ');
    const inside = {};
    if (!e.isBoss) for (const id of (def?.splitInto || [])) inside[id] = (inside[id] || 0) + 1;
    const layered = Object.keys(inside).length > 0;
    const bar = (name, v, max, cls) => `
      <div><div class="meter-label"><span>${this.t(name)}</span><span class="tabular">${num(v)} / ${num(max)}</span></div>
      <div class="meter ${cls}"><i style="width:${pctOf(v, max).toFixed(1)}%"></i></div></div>`;
    morph(this.els.unitPanel, `
      <div class="inspector" data-k="enemy:${e.id}" data-testid="enemy-inspector">
        ${this.head(`enemy:${e.defId}:${e.bossPhase || 0}`, '#a3503a', e.name, `<div class="small">${st.map(x => this.t(x)).join(', ')}</div>`)}
        ${bar(layered ? 'Shell' : 'Health', e.hp, e.maxHp, 'fill-hp')}
        ${e.maxShield > 0 ? bar('Shield', e.shield, e.maxShield, 'fill-shield') : ''}
        ${this.figures([['Armor', Math.round(e.armor)], ['Speed', Math.round(e.speed)], ['Gold', e.reward]])}
        <div class="sheet paper stack">
          ${layered ? `<div><div class="section-label">${this.t('Inside')}</div><div class="layer-row">${Object.entries(inside).map(([id, n]) => `<span class="layer">${picture(`enemy:${id}:0`, 'sm')}${n > 1 ? `×${n} ` : ''}${ENEMY_DEFS[id].name}</span>`).join('')}</div></div>` : ''}
          <p class="note">${def?.desc || ''}</p>
          ${def?.weakness ? `<p class="note"><b>${this.t('Weak to')}</b> ${def.weakness[0].toLowerCase()}${def.weakness.slice(1)}.</p>` : ''}
          ${immune ? `<p class="note"><b>${this.t('Immune to')}</b> ${immune}</p>` : ''}
          ${partly ? `<p class="note"><b>${this.t('Takes')}</b> ${partly} ${this.t('damage')}</p>` : ''}
        </div>
      </div>`);
  }

  renderObstaclePanel(state, obs) {
    const cost = Math.round(obs.cost * ((this.saveMgr.profile.talents.eco_clear || 0) > 0 ? 0.6 : 1));
    morph(this.els.unitPanel, `
      <div class="inspector" data-k="obs:${obs.id}">
        <div class="insp-head"><div class="insp-id inspector-title">${obs.label}</div><button class="btn icon-btn" data-act="close" data-testid="btn-close-panel" aria-label="${this.t('Close')}">${ICON.close}</button></div>
        <p class="sheet paper note">${tr(this.lang, `In the way of a good spot. Clear it and you also salvage ${obs.salvageGold} gold.`, `يسدّ موقعاً جيداً. أزِله لتستعيد أيضاً ${obs.salvageGold} ذهبة.`)}</p>
        <button class="btn btn-primary btn-lg" data-act="clear" data-testid="btn-clear-obstacle" ${state.gold < cost ? 'disabled' : ''}>${glyph('carpet_barrage')}${this.t('Clear')} ${cost}</button>
      </div>`);
  }

  power(art, name, note, desc, sealed = false) {
    return `<div class="power ${sealed ? 'sealed' : ''}">${glyph(art)}<strong>${name}<small>${note}</small></strong><p>${desc}</p></div>`;
  }

  renderHeroPanel(state, h) {
    const def = HERO_DEFS[h.defId];
    const base = HERO_XP_TABLE[h.level - 1] || 0;
    const xpPct = h.level >= 20 ? 100 : pctOf(h.xp - base, HERO_XP_TABLE[h.level] - base);
    const lvCost = h.level < 20 ? getHeroGoldLevelCost(state, h, this.saveMgr) : 0;
    const level = (n) => tr(this.lang, `level ${n}`, `مستوى ${n}`);
    const reward = nextHeroReward(h.defId, h.level);
    morph(this.els.unitPanel, `
      <div class="inspector" data-k="hero:${h.id}" data-testid="hero-inspector">
        ${this.head(`hero:${h.defId}:${h.level}`, def.color, h.name, `<div class="small">${level(h.level)}, ${tr(this.lang, kills(h.kills), `${num(h.kills)} قتلة`)}</div><div class="meter thin"><i style="width:${xpPct.toFixed(0)}%"></i></div>`)}
        ${h.level < 20 ? `<button class="btn btn-go btn-lg" data-act="train" data-testid="btn-train-hero" ${state.gold < lvCost ? 'disabled' : ''}>${tr(this.lang, `Train to level ${h.level + 1}`, `درّب إلى مستوى ${h.level + 1}`)} <span class="price">${glyph('gold')}${num(lvCost)}</span></button>` : ''}
        ${this.targetRow(h)}
        ${this.figures([['Damage', Math.round(h.dmg)], ['Shots a second', h.rate.toFixed(1)], ['Range', Math.round(h.range)]])}
        <div class="sheet paper powers">
          ${def.abilities.map(a => this.power(a.id, a.name, h.level >= a.unlockLv ? `${a.cd}s` : level(a.unlockLv), a.desc, h.level < a.unlockLv)).join('')}
          <p class="note"><b>${def.signature.name}</b> (${level(def.signature.unlockLv)}). ${def.signature.desc}</p>
          <p class="note">${def.passive}</p>
          ${reward ? `<p class="note" data-testid="hero-next"><b>${tr(this.lang, `At level ${reward.level}`, `في المستوى ${reward.level}`)}.</b> ${reward.text}</p>` : ''}
        </div>
      </div>`);
  }

  renderTowerPanel(state, t) {
    const def = TOWER_DEFS[t.defId];
    const asc = t.ascended || 0;
    const isT5 = Math.max(...t.tiers) >= 5;
    const refund = getSellRefund(state, t, this.saveMgr);
    const synNames = t.synergies.map(id => SYNERGY_DEFS.find(s => s.id === id)?.name).filter(Boolean);
    const dmgParts = Object.entries(t.dmgBreakdown || {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
    const ascCheck = isT5 && asc < 3 ? canAscendTower(state, t, this.saveMgr) : null;
    const ability = ABILITY_META[t.abilityId];
    const traits = [
      tr(this.lang, `${DAMAGE_META[t.dmgType].label} damage`, `ضرر ${DAMAGE_META[t.dmgType].label}`), t.elevated && this.t('on high ground'), t.seeStealth && this.t('sees stealth'), t.antiJam && this.t('cannot be jammed')
    ].filter(Boolean).join(', ');

    // Left: what this path is now. Right: the next upgrade, or the ascension once the path is finished
    const row = (path, pi) => {
      const cur = t.tiers[pi], next = cur < 5 ? path.tiers[cur] : null;
      const only = (n) => t.tiers.map((v, i) => (i === pi ? n : v)).join('-');
      const pips = `<span class="pips" aria-label="${cur}/5">${[0, 1, 2, 3, 4].map(i => `<i class="pip ${i < cur ? 'on' : ''}"></i>`).join('')}</span>`;
      let button;
      if (!next && ascCheck) {
        button = `<button class="path-btn ascend ${ascCheck.ok ? 'affordable' : ''}" data-act="ascend" data-testid="btn-ascend-tower" ${!ascCheck.ok ? 'disabled' : ''}>
          <span class="path-art">${glyph('sun')}</span>
          <span class="path-tx"><span class="path-title">${this.t('Ascend')} ${'I'.repeat(asc + 1)}</span><span class="path-cost">${num(getAscendCost(state, t, this.saveMgr))}</span><span class="path-desc">${ASCEND_TEXT}</span></span>
        </button>`;
      } else if (!next) {
        button = `<div class="path-btn maxed" data-testid="upg-path-${pi}"><span class="path-tx"><span class="path-title">${path.tiers[4].name}</span><span class="path-cost">${this.t('Finished')}</span></span></div>`;
      } else {
        const check = canUpgradePath(state, t, pi, this.saveMgr);
        const have = check.xp ? this.saveMgr.towerXp(t.defId) : 0, opens = check.xp && have >= check.xp;
        const locked = !check.ok && !check.cost && !opens;
        const price = opens ? tr(this.lang, `Open for ${check.xp} XP`, `افتح بـ ${check.xp} خبرة`)
          : check.xp ? tr(this.lang, `${num(have)} of ${check.xp} XP`, `${num(have)} من ${check.xp} خبرة`)
            : locked ? check.reason : num(getUpgradeCost(state, t, pi, this.saveMgr));
        button = `<button class="path-btn ${check.ok ? 'affordable' : opens ? 'opens' : locked ? 'locked' : ''}" data-act="${opens ? 'open' : 'upgrade'}" data-arg="${pi}" data-testid="upg-path-${pi}" ${check.ok || opens ? '' : 'disabled'}>
          <span class="path-art">${picture(`tower:${t.defId}:${only(cur + 1)}:${asc}`)}</span>
          <span class="path-tx"><span class="path-title">${next.name}</span><span class="path-cost">${price}</span><span class="path-desc">${next.desc}</span></span>
        </button>`;
      }
      return `<div class="path-row"><span class="path-now" title="${cur ? path.tiers[cur - 1].name : path.name}">${picture(`tower:${t.defId}:${only(cur)}:${asc}`)}${pips}</span>${button}</div>`;
    };
    const about = () => `
      ${this.figures([['Damage', Math.round(t.dmg)], ['Shots a second', t.rate.toFixed(1)], ['Range', t.range > 1200 ? this.t('Whole map') : Math.round(t.range)]])}
      <div class="sheet paper stack">
        <p class="note">${def.desc}</p>
        ${def.paths.map((path, pi) => { const n = t.tiers[pi]; const next = path.tiers[n]; return next ? `<p class="note"><b>${next.name}.</b> ${next.desc}</p>` : ''; }).join('')}
        ${ascCheck ? `<p class="note"><b>${this.t('Ascend')}.</b> ${ASCEND_TEXT}</p>` : ''}
        <p class="note">${traits}</p>
        ${ability ? this.power(t.abilityId, ability.name, `${ability.cd}s`, ability.desc) : ''}
        ${synNames.length ? `<p class="note"><b>${this.t('Paired:')}</b> ${synNames.join(', ')}</p>` : ''}
        ${dmgParts.length ? `<p class="note"><b>${this.t('Damage done:')}</b> ${dmgParts.map(([k, v]) => `${DAMAGE_META[k]?.label.toLowerCase() || k} ${num(v)}`).join(', ')}</p>` : ''}
      </div>`;

    morph(this.els.unitPanel, `
      <div class="inspector" data-k="tower:${t.id}" data-testid="tower-inspector">
        ${this.head(`tower:${t.defId}:${t.tiers.join('-')}:${asc}`, `var(--fam-${def.cat})`, def.short, asc > 0 ? `<div class="small"><b>Ascended ${'I'.repeat(asc)}</b></div>${this.tally(t)}` : this.tally(t), true)}
        ${this.targetRow(t)}
        ${this.details ? about() : `<div class="paths">${def.paths.map(row).join('')}</div>`}
        <div class="panel-foot">
          ${t.isBank && t.bankBalance > 0 ? `<button class="btn btn-primary" data-act="bank" data-testid="btn-collect-bank">${glyph('bank_payout')}${num(t.bankBalance)}</button>` : ''}
          <button class="btn btn-danger btn-sell" data-act="sell" data-testid="btn-sell-tower" ${state.mode.noSell ? 'disabled' : ''}><span>${this.t('Sell')}</span><small>+${num(refund)}</small></button>
        </div>
      </div>`);
  }

  /** Share of all damage by type, largest first. */
  damageTable(byType) {
    const total = Math.max(1, Object.values(byType).reduce((a, b) => a + b, 0));
    return Object.entries(byType).filter(([, v]) => v / total >= 0.005).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
      const share = Math.round((v / total) * 100);
      return `<div class="tally plain"><span>${DAMAGE_META[k].label}</span><div class="meter thin"><i style="width:${share}%;--fill:${DAMAGE_META[k].color}"></i></div><span class="tabular">${share}%</span></div>`;
    }).join('');
  }

  showStats(state) {
    const units = [...state.towers, ...(state.hero ? [state.hero] : [])].filter(u => u.damage >= 1).sort((a, b) => b.damage - a.damage).slice(0, 8);
    const most = Math.max(1, units[0]?.damage || 1);
    const sheet = (title, body, id = '') => `<div class="sheet paper" ${id ? `data-testid="${id}"` : ''}><div class="section-label">${this.t(title)}</div>${body}</div>`;
    const relics = (state.relics || []).map(id => RELIC_DEFS.find(x => x.id === id)).filter(Boolean);
    this.reader('stats-board', 'Damage', `<div class="stack">
      ${sheet('Damage done', units.length ? units.map(u => `
        <div class="tally" data-k="${u.id}">${picture(u.isHero ? `hero:${u.defId}` : `tower:${u.defId}:${u.tiers.join('-')}:${u.ascended || 0}`)}
          <div><div>${u.isHero ? u.name : u.short}</div><div class="meter thin"><i style="width:${Math.round((u.damage / most) * 100)}%"></i></div></div>
          <span class="tabular">${num(u.damage)}</span></div>`).join('') : `<p class="note">${this.t('Nothing yet. Build a tower and start a round.')}</p>`, 'dps-meter')}
      ${units.length ? sheet('By type', this.damageTable(state.damageByType)) : ''}
      ${sheet('Relics', relics.length ? `<div class="powers">${relics.map(r => this.power(r.id, r.name, '', r.desc)).join('')}</div>` : `<p class="note">${this.t('You choose your first relic after round 3, then one every 10 rounds.')}</p>`)}
      ${sheet('Synergies', state.activeSynergies.length ? state.activeSynergies.map(id => SYNERGY_DEFS.find(x => x.id === id)).filter(Boolean).map(x => `<p class="note"><b>${x.name}</b> ${x.desc}</p>`).join('') : `<p class="note">${this.t('Some towers help each other when they stand close. The codex says which.')}</p>`)}
    </div>`);
  }

  showGuide(state) {
    const lang = this.lang, m = state.map.mechanic;
    const tips = tr(lang, [
      ['Layers', 'Break a shell and the faster ones inside spill out. One big hit goes through several layers.'],
      ['Armor', 'Shrugs off small hits. Use explosive, poison or armor pierce.'],
      ['Shields', 'The Storm Cat does 2.2 times the damage to them.'],
      ['Healing', 'Poison stops most of it.'],
      ['Stealth', 'The Archer, Ninja and Sunbeam Cats see it from the start. Many others learn to.'],
      ['Jamming', 'The Medic Cat clears it.'],
      ['Tier 5', 'A finished tower can still ascend three times.']
    ], [
      ['الطبقات', 'اكسر القشرة فيخرج ما بداخلها وهو أسرع. الضربة القوية تخترق عدة طبقات.'],
      ['الدرع', 'يقاوم الضربات الصغيرة. استخدم المتفجرات أو السم أو خرق الدرع.'],
      ['الدروع الطاقية', 'الخروف يضاعف الضرر عليها 2.2 مرة.'],
      ['الشفاء', 'السم يوقف معظمه.'],
      ['التخفي', 'يراه الغزال والقط والديك من البداية، ويتعلم ذلك كثير غيرهم.'],
      ['التشويش', 'يزيله الكلب المسعف.'],
      ['المستوى 5', 'البرج المكتمل يمكنه التسامي ثلاث مرات.']
    ]);
    this.reader('guide-board', 'Guide', `<div class="stack">
      <div class="sheet paper"><div class="powers">${this.power(m.id, m.name, `${m.cd}s`, m.desc)}</div></div>
      <div class="sheet paper stack">${tips.map(([k, v]) => `<p class="note"><b>${k}.</b> ${v}</p>`).join('')}</div>
      <div class="sheet paper"><div class="section-label">${tr(lang, 'Controls', 'التحكم')}</div><p class="note">${tr(lang, UI_TEXT.guideControls.en, UI_TEXT.guideControls.ar)}</p></div>
    </div>`);
  }

  /** A board to read, above whatever is open. Shares its place, and its Back button, with the round list. */
  reader(id, title, body) {
    this.board(this.els.waveOverlay, {
      id, title: this.t(title), body,
      close: `<button class="btn icon-btn" id="btnCloseReader" data-testid="btn-close-reader" aria-label="${this.t('Close')}">${ICON.close}</button>`,
      on: { '#btnCloseReader': () => this.hideWaveIntel() }
    });
  }

  /** A board over the battle. Buttons are wired by id. */
  board(host, { id, title = '', close = '', body, footer = '', kind = 'narrow', on = {} }) {
    host.innerHTML = `
      <div class="screen-overlay" data-testid="${id}" dir="${this.lang === 'ar' ? 'rtl' : 'ltr'}">
        <div class="modal-panel ${kind}">
          ${title ? `<div class="modal-header"><h2>${title}</h2>${close}</div>` : ''}
          <div class="modal-body paper" ${title ? '' : 'style="margin-top:7px"'}>${body}</div>
          <div class="modal-footer">${footer}</div>
        </div>
      </div>`;
    for (const [sel, fn] of Object.entries(on)) host.querySelector(sel)?.addEventListener('click', fn);
    paintCanvases(host, paintSubject);
  }

  showWaveIntel(state) {
    if (!this.els.waveOverlay) return;
    this.board(this.els.waveOverlay, {
      id: 'wave-intel-modal', title: this.t('Coming up'),
      close: `<button class="btn icon-btn" id="btnCloseWaveIntel" data-testid="btn-close-intel" aria-label="${this.t('Close')}">${ICON.close}</button>`,
      body: `<div>${getWavePreview(state, 10).map(r => `
        <div class="wave-row ${r.bossName ? 'boss' : ''}"><strong>${r.wave}</strong><div class="foes">${this.foes(r)}</div>${r.bossName || r.tags.length ? `<small>${[r.bossName, ...r.tags.map(x => this.t(x))].filter(Boolean).join(', ')}</small>` : ''}${r.hint ? `<small class="wave-hint">${r.hint}</small>` : ''}</div>`).join('')}</div>`,
      on: { '#btnCloseWaveIntel': () => this.hideWaveIntel() }
    });
  }

  hideWaveIntel() {
    if (this.els.waveOverlay) this.els.waveOverlay.innerHTML = '';
  }

  showRelicDraft(state) {
    if (!this.els.relicOverlay || !state.pendingRelicChoices?.length) return;
    const choices = state.pendingRelicChoices.map(id => RELIC_DEFS.find(r => r.id === id)).filter(Boolean);
    this.board(this.els.relicOverlay, {
      id: 'relic-draft-modal', title: this.t('Keep one relic'), kind: '',
      close: `<button class="btn" id="btnCloseRelic">${this.t('Later')}</button>`,
      body: `<div class="relics">${choices.map(r => `
        <button class="relic" data-pick-relic="${r.id}" data-testid="relic-card-${r.id}"><span class="disc" style="--tone:${r.color}">${glyph(r.id)}</span><span class="insp-id"><strong class="card-title">${r.name}</strong><span class="note">${r.desc}</span></span></button>`).join('')}</div>`,
      on: { '#btnCloseRelic': () => this.hideRelicDraft() }
    });
    this.els.relicOverlay.querySelectorAll('[data-pick-relic]').forEach(btn => btn.addEventListener('click', () => this.cb.onPickRelic?.(btn.dataset.pickRelic)));
  }

  hideRelicDraft() {
    if (this.els.relicOverlay) this.els.relicOverlay.innerHTML = '';
  }

  showPause(state) {
    const muted = !!this.saveMgr.profile.settings.muted;
    this.board(this.els.pauseOverlay, {
      id: 'pause-menu', title: this.t('Paused'),
      body: `
        <p class="note">${state.map.name}, ${state.mode.name}, ${tr(this.lang, `round ${state.wave}`, `جولة ${state.wave}`)}</p>
        <button class="btn btn-go btn-lg btn-block" id="pzResume">${ICON.play}${this.t('Resume')}</button>
        <div class="grid-2 keep">
          <button class="btn ${state.autoWave ? 'btn-active' : ''}" id="pzAuto" data-testid="btn-auto" aria-pressed="${!!state.autoWave}">${ICON.auto}${this.t('Auto start')}</button>
          <button class="btn ${muted ? 'btn-active' : ''}" id="pzMute" data-testid="btn-mute" aria-pressed="${muted}">${muted ? ICON.soundOff : ICON.soundOn}${this.t(muted ? 'Muted' : 'Sound')}</button>
          <button class="btn" id="pzStats" data-testid="btn-stats">${this.t('Damage')}</button>
          <button class="btn" id="pzGuide" data-testid="btn-guide">${this.t('Guide')}</button>
          <button class="btn" id="pzSettings">${this.t('Settings')}</button>
          <button class="btn" id="pzSave" data-testid="btn-save-match">${this.t('Save')}</button>
        </div>
        <button class="btn btn-block" id="pzQuit">${this.t('Save and leave')}</button>`,
      on: {
        '#pzResume': () => this.cb.onTogglePause(), '#pzSave': () => this.cb.onSaveMatch(), '#pzSettings': () => this.cb.onOpenSettings(), '#pzQuit': () => this.cb.onSaveAndQuit(),
        '#pzStats': () => this.showStats(state), '#pzGuide': () => this.showGuide(state),
        '#pzAuto': () => { this.cb.onToggleAuto(); this.showPause(state); }, '#pzMute': () => { this.cb.onToggleMute(); this.showPause(state); }
      }
    });
  }

  hidePause() {
    this.els.pauseOverlay.innerHTML = '';
  }

  hideEnd() {
    this.els.endOverlay.innerHTML = '';
    this.endShown = false;
  }

  showEnd(state) {
    const rw = state.endRewards || { xp: 0, starCores: 0 };
    this.endShown = true;
    this.board(this.els.endOverlay, {
      id: 'end-screen',
      body: `
        <div class="ending ${state.victory ? '' : 'lost'}">
          <span class="disc" style="--tone:${HERO_DEFS[state.heroId].color}">${picture(`hero:${state.heroId}`)}</span>
          <h2>${this.t(state.victory ? 'The gate holds' : 'The core is lost')}</h2>
          <p class="note">${state.map.name}, ${state.mode.name}, ${tr(this.lang, `round ${state.wave}`, `جولة ${state.wave}`)}</p>
        </div>
        ${this.figures([['Kills', num(state.kills)], ['Bosses', state.bossesDefeated], ['Experience', `+${num(rw.xp)}`], ['Cores', `<span class="price">+${rw.starCores}${glyph('core')}</span>`]])}
        ${state.newTowers.length ? `<div data-testid="new-towers"><div class="section-label">${this.t('New towers')}</div><div class="layer-row">${state.newTowers.map(id => `<span class="layer">${picture(`tower:${id}`)}${TOWER_DEFS[id].short}</span>`).join('')}</div></div>` : ''}
        ${Object.keys(state.towerXpEarned).length ? `<div data-testid="tower-xp"><div class="section-label">${this.t('Tower XP')}</div><div class="layer-row">${Object.entries(state.towerXpEarned).sort((a, b) => b[1] - a[1]).map(([id, xp]) => `<span class="layer">${picture(`tower:${id}`, 'sm')}${TOWER_DEFS[id].short} +${num(xp)}</span>`).join('')}</div></div>` : ''}
        ${Object.values(state.damageByType).some(v => v > 0) ? `<div><div class="section-label">${this.t('What did the work')}</div>${this.damageTable(state.damageByType)}</div>` : ''}`,
      footer: `<div class="end-actions">
          <button class="btn" id="endMenu">${this.t('Main menu')}</button>
          ${state.victory ? `<button class="btn btn-teal" id="endEndless">${this.t('Keep going')}</button>` : ''}
          <button class="btn btn-go btn-lg" id="endRetry">${this.t('Play again')}</button>
        </div>`,
      on: { '#endMenu': () => this.cb.onQuitToMenu(), '#endRetry': () => this.cb.onRestartMatch(), '#endEndless': () => this.cb.onContinueEndless() }
    });
  }
}
