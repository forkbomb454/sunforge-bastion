// SUNFORGE: BASTION PROTOCOL — In-match HUD: shop, 3-path inspector, ability dock, boss bar, banners, DPS meter & end screens
// Every panel is patched in place (see dom.js). Clicks are delegated, so a redraw can never swallow a tap.

import { DAMAGE_META, HERO_XP_TABLE, getMasteryRank } from '../config/balance.js';
import { tr, TAB_LABELS, UI_TEXT } from '../config/i18n.js';
import { TOWER_LIST, TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { RELIC_DEFS } from '../data/progression.js';
import { ENEMY_DEFS, getLayerTotals } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { getTowerBaseCost, getUpgradeCost } from '../engine/GameState.js';
import { getWavePreview } from '../engine/WaveDirector.js';
import { getActiveBossHUD } from '../engine/BossSystem.js';
import { TARGET_MODES, ABILITY_META, canUpgradePath, canPlaceUnit, canAscendTower, getAscendCost, getSellRefund } from '../engine/TowerSystem.js';
import { getHeroDeployCost, getHeroGoldLevelCost } from '../engine/HeroSystem.js';
import { paintSubject } from '../render/Portraits.js';
import { morph, setText, paintCanvases, ICON } from './dom.js';

const CATS = ['all', 'ballistics', 'elemental', 'tactical', 'construct'];
const pctOf = (v, max) => Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));

export class HudUI {
  constructor(saveMgr, cb) {
    this.saveMgr = saveMgr;
    this.cb = cb; // actions invoked by buttons
    this.els = {};
    this.tab = 'build'; // build | inspect | stats | guide
    this.shopCat = 'all';
    this.dirty = true;       // asks the main loop for an immediate refresh
    this.endShown = false;
    this.sel = {};
    this.keys = {};
    this.langKey = '';
    this.toastTimer = null;
  }

  get lang() { return this.saveMgr.profile.settings.lang || 'en'; }

  bind(doc) {
    const ids = [
      'hudRoot', 'hudLives', 'hudWard', 'hudGold', 'hudWave', 'btnRelicDraft',
      'btnSpeed', 'btnAuto', 'btnSendWave', 'btnMute', 'btnPause', 'btnHome',
      'bossBarWrap', 'waveStrip', 'placeBanner', 'toastBanner', 'announcer', 'leakFlash',
      'abilityDock', 'mapMechDock', 'sidebarTabs', 'sidebarBody',
      'waveOverlay', 'relicOverlay', 'pauseOverlay', 'endOverlay', 'menuToast'
    ];
    for (const id of ids) this.els[id] = doc.getElementById(id);
    const E = this.els;

    const pill = (el, icon) => { el.innerHTML = `${icon}<b></b>`; el._num = el.querySelector('b'); };
    pill(E.hudLives, ICON.heart); pill(E.hudWard, ICON.ward); pill(E.hudGold, ICON.coin); pill(E.hudWave, ICON.flag);
    E.btnHome.innerHTML = ICON.home;
    E.btnPause.innerHTML = ICON.pause;

    E.btnSpeed.addEventListener('click', () => this.cb.onCycleSpeed());
    E.btnAuto.addEventListener('click', () => this.cb.onToggleAuto());
    E.btnSendWave.addEventListener('click', () => this.cb.onSendWave());
    E.btnMute.addEventListener('click', () => this.cb.onToggleMute?.());
    E.btnPause.addEventListener('click', () => this.cb.onTogglePause());
    E.btnHome.addEventListener('click', () => this.cb.onHome());
    E.hudWave.addEventListener('click', () => this.cb.onOpenWaveIntel?.());
    E.btnRelicDraft.addEventListener('click', () => this.cb.onOpenRelicDraft?.());
    E.waveStrip.addEventListener('click', () => this.cb.onOpenWaveIntel?.());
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
    E.sidebarTabs.addEventListener('click', (e) => { const b = e.target.closest('[data-stab]'); if (b) this.setTab(b.dataset.stab); });
    E.sidebarBody.addEventListener('click', (e) => {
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
      case 'cat': this.shopCat = arg; this.els.sidebarBody.scrollTop = 0; break;
      case 'target': if (unit) unit.targetMode = arg; break;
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
    this.langKey = '';
    this.dirty = true;
  }

  setTab(tab) {
    if (this.tab !== tab && this.els.sidebarBody) this.els.sidebarBody.scrollTop = 0;
    this.tab = tab;
    this.els.sidebarTabs?.querySelectorAll('[data-stab]').forEach(b => {
      const on = b.dataset.stab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    this.dirty = true;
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
    if (kind === 'wave') title = `${tr(lang, 'Wave', 'موجة')} ${title.replace(/\D+/g, '')}`;
    else if (kind === 'win') title = tr(lang, title, 'سقط الزعيم!');
    // A fresh node restarts the entrance animation from its first frame
    const card = document.createElement('div');
    card.className = `announce announce-${kind}`;
    card.style.setProperty('--tone', color);
    card.innerHTML = `${kind === 'boss' ? `<span class="announce-warn">${ICON.skull}${tr(lang, 'Boss Incoming', 'زعيم قادم')}${ICON.skull}</span>` : ''}<strong></strong>${sub ? '<em></em>' : ''}`;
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
    if (lang !== this.langKey) {
      this.langKey = lang;
      E.sidebarTabs?.querySelectorAll('[data-stab]').forEach(b => {
        const lbl = TAB_LABELS[b.dataset.stab];
        if (lbl) b.textContent = tr(lang, lbl.en, lbl.ar);
      });
    }

    this.updateReadouts(state, lang);
    this.updateWaveProgress(state, lang);
    this.updatePlacement(state, placement, lang);
    this.updateBossBar(state);
    this.updateDocks(state);

    // Wave Preview Strip (opens the 10-Wave Tactical Intel)
    const wKey = `${state.wave}:${state.modeId}:${state.activeGateLane}`;
    if (this.keys.wave !== wKey) {
      this.keys.wave = wKey;
      morph(E.waveStrip, getWavePreview(state, 3).map(pv => `
        <button class="wave-chip" data-testid="wave-chip-${pv.wave}">
          <strong>W${pv.wave}</strong> ${pv.summary}
          ${pv.tags.length ? `<span class="wave-chip-tags">${pv.tags.join(' • ')}</span>` : ''}
        </button>`).join(''));
    }

    E.sidebarBody.classList.toggle('is-shop', this.tab === 'build');
    if (this.tab === 'build') this.renderBuildTab(state, placement);
    else if (this.tab === 'inspect') this.renderInspectTab(state, t, h, obs, enemy);
    else if (this.tab === 'stats') this.renderStatsTab(state);
    else this.renderGuideTab(state);
    paintCanvases(E.sidebarBody, paintSubject);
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
    const ward = state.maxWard > 0 || state.wardShield > 0, width = window.innerWidth, slim = width < 500 || (window.innerHeight < 520 && width < 880);
    E.hudWard.classList.toggle('hidden', !ward);
    E.hudRoot.classList.toggle('tight', ward && slim);
    // Phones have room for five digits of gold; beyond that it shortens (119.2k, 1.25M)
    const gold = Math.round(state.gold);
    setText(E.hudGold._num, !slim || gold < 1e5 ? gold.toLocaleString('en-US') : gold < 1e6 ? `${(Math.floor(gold / 100) / 10).toFixed(1)}k` : `${(Math.floor(gold / 1e4) / 100).toFixed(2)}M`);
    setText(E.hudWave._num, ward && width < 400 ? `${state.wave}` : `${state.wave}/${state.targetWave >= 9000 ? '∞' : state.targetWave}`);
    E.btnRelicDraft.classList.toggle('hidden', !state.pendingRelicChoices?.length);

    const muted = !!this.saveMgr.profile.settings.muted, want = muted ? 'muted' : 'on';
    if (E.btnMute.dataset.state !== want || !E.btnMute._drawn) {
      E.btnMute._drawn = true;
      E.btnMute.dataset.state = want;
      E.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
      E.btnMute.innerHTML = muted ? ICON.soundOff : ICON.soundOn;
      E.btnMute.classList.toggle('btn-active', muted);
    }
    if (this.keys.speed !== state.speed) {
      this.keys.speed = state.speed;
      E.btnSpeed.innerHTML = `<span class="speed-ticks">${ICON.play.repeat(state.speed)}</span>${state.speed}x`;
      E.btnSpeed.setAttribute('aria-label', `Speed ${state.speed}x`);
      E.btnSpeed.classList.toggle('btn-active', state.speed > 1);
    }
    const autoKey = `${lang}:${state.autoWave}`;
    if (this.keys.auto !== autoKey) {
      this.keys.auto = autoKey;
      E.btnAuto.innerHTML = `${ICON.auto}${tr(lang, 'Auto', 'تلقائي')}`;
      E.btnAuto.classList.toggle('btn-active', state.autoWave);
      E.btnAuto.setAttribute('aria-pressed', state.autoWave ? 'true' : 'false');
    }
    const nextBoss = !state.waveActive && ((state.wave + 1) % 20 === 0 || !!state.mode.bossRush);
    const sendKey = `${lang}:${state.wave}:${state.waveActive}:${state.gameOver}:${nextBoss}`;
    if (this.keys.send !== sendKey) {
      this.keys.send = sendKey;
      const n = state.wave + 1;
      E.btnSendWave.disabled = state.waveActive || state.gameOver;
      E.btnSendWave.classList.toggle('btn-boss', nextBoss);
      E.btnSendWave.classList.toggle('calling', state.wave === 0 && !state.waveActive);
      E.btnSendWave.classList.toggle('running', state.waveActive);
      this.waveMost = 1;
      E.btnSendWave.innerHTML = state.waveActive
        ? '<span class="wave-fill"></span><span class="wave-left"></span>'
        : nextBoss ? `${ICON.skull}<span>${tr(lang, `BOSS W${n}`, `زعيم م${n}`)}</span>`
          : `${ICON.play}<span>${state.wave === 0 ? tr(lang, UI_TEXT.startW1.en, UI_TEXT.startW1.ar) : tr(lang, `Wave ${n}`, `موجة ${n}`)}</span>`;
    }
  }

  /** During a wave the big button shows how much of it is left. */
  updateWaveProgress(state, lang) {
    if (!state.waveActive) return;
    const btn = this.els.btnSendWave, left = state.spawnQueue.length + state.enemies.length;
    this.waveMost = Math.max(this.waveMost, left);
    setText(btn.querySelector('.wave-left'), tr(lang, `${left} left`, `متبقي ${left}`));
    const fill = btn.querySelector('.wave-fill'), width = `${Math.round((1 - left / this.waveMost) * 100)}%`;
    if (fill && fill.style.width !== width) fill.style.width = width;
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
    el.classList.toggle('low', placement.y >= 0 && placement.y < 190);
    morph(el, `
      <span class="place-name">${tr(lang, 'Placing', 'وضع')} <strong>${name}</strong></span>
      <button class="btn btn-go" data-place="ok" data-testid="btn-drop" ${!ok ? 'disabled' : ''}>${ICON.check}${tr(lang, 'Drop', 'ثبّت')}</button>
      <button class="btn btn-danger" data-place="cancel" data-testid="btn-cancel-drop">${ICON.close}${tr(lang, 'Cancel', 'إلغاء')}</button>`);
  }

  updateBossBar(state) {
    const boss = getActiveBossHUD(state);
    this.els.hudRoot.classList.toggle('boss-live', !!boss);
    if (!boss) { morph(this.els.bossBarWrap, ''); return; }
    const hp = pctOf(boss.hp, boss.maxHp).toFixed(1), sh = pctOf(boss.shield, boss.maxShield).toFixed(1);
    morph(this.els.bossBarWrap, `
      <div class="boss-card" data-k="${boss.id}" data-testid="boss-bar">
        <div class="bar-track boss-track">
          <div class="bar-fill bar-lag" style="width:${hp}%"></div>
          <div class="bar-fill bar-hp" style="width:${hp}%"></div>
          <span class="phase-tick" style="left:66%"></span>
          <span class="phase-tick" style="left:33%"></span>
          <div class="boss-head">
            <span class="boss-name">${boss.name}<small>${boss.phaseLabel}</small></span>
            <span class="boss-meta tabular">${boss.aegisType ? `<i>${boss.aegisType.toUpperCase()} AEGIS</i>` : ''}${boss.hp.toLocaleString('en-US')}</span>
          </div>
        </div>
        ${boss.maxShield > 0 ? `<div class="bar-track boss-shield"><div class="bar-fill bar-shield" style="width:${sh}%"></div></div>` : ''}
      </div>`);
  }

  updateDocks(state) {
    const abs = [];
    if (state.hero) {
      for (const a of HERO_DEFS[state.hero.defId].abilities) {
        if (state.hero.level >= a.unlockLv) abs.push({ ref: `hero:${a.id}:0`, name: a.name, icon: a.icon, ult: !!a.isUlt, cd: state.hero.abCd[a.id] || 0, max: a.cd });
      }
    }
    for (const t of state.towers) {
      const m = ABILITY_META[t.abilityId];
      if (m) abs.push({ ref: `tower:${t.abilityId}:${t.id}`, name: m.name, icon: m.icon, ult: false, cd: t.abilityCd || 0, max: m.cd });
    }
    const button = (a, extra) => {
      const cd = Math.ceil(a.cd);
      return `<button class="ability-btn ${a.ult ? 'ultimate' : ''} ${cd > 0 ? 'cooling' : 'ready'}" data-k="${a.ref}" ${extra} aria-label="${a.name}${cd > 0 ? `, ${cd}s` : ''}" ${cd > 0 ? 'disabled' : ''}>
        <span class="ab-icon">${a.icon}</span><span class="ab-name">${a.name}</span>
        ${cd > 0 ? `<span class="ability-cd" style="--p:${Math.min(1, cd / a.max).toFixed(2)}">${cd}</span>` : ''}
      </button>`;
    };
    this.els.abilityDock.classList.toggle('many', abs.length > 4);
    morph(this.els.abilityDock, abs.map(a => button(a, `data-ab="${a.ref}"`)).join(''));
    const mech = state.map.mechanic;
    if (mech) morph(this.els.mapMechDock, button({ ref: `map:${mech.id}`, name: mech.name, icon: mech.icon, cd: state.mapMechCd || 0, max: mech.cd }, 'data-testid="btn-map-mech"'));
  }

  renderBuildTab(state, placement) {
    const lang = this.lang;
    const heroDef = HERO_DEFS[state.heroId];
    const heroCost = getHeroDeployCost(state, this.saveMgr);
    const list = this.shopCat === 'all' ? TOWER_LIST : TOWER_LIST.filter(t => t.cat === this.shopCat);
    const heroPoor = !state.hero && state.gold < heroCost;
    const carrying = placement?.active ? (placement.isHero ? 'hero' : placement.defId) : '';
    morph(this.els.sidebarBody, `
      <div class="shop" data-k="shop">
        <div class="filter-row shop-filters">
          ${CATS.map(c => `<button class="filter-chip chip-${c} ${this.shopCat === c ? 'active' : ''}" data-act="cat" data-arg="${c}" aria-label="${c}">${c === 'all' ? `All (${TOWER_LIST.length})` : `${ICON[c]}<span class="chip-tx">${c[0].toUpperCase() + c.slice(1)}</span>`}</button>`).join('')}
        </div>
        <div class="shop-grid">
          <button class="tower-card cat-hero ${carrying === 'hero' ? 'selected' : ''} ${heroPoor ? 'poor' : ''}" data-act="hero" data-drag="hero" data-testid="shop-hero">
            <span class="tower-card-rank">${state.hero ? `Lv${state.hero.level}` : '★'}</span>
            <canvas class="portrait-canvas" data-paint="hero:${state.heroId}"></canvas>
            <span class="tower-card-name">${heroDef.name.split(' ')[0] === 'Marshal' ? heroDef.name.split(' ')[1] : heroDef.name.split(' ')[0]}</span>
            <span class="tower-card-cost">${state.hero ? tr(lang, 'ON MAP', 'في الميدان') : `${heroCost}g`}</span>
          </button>
          ${list.map(t => {
            const unlocked = this.saveMgr.isTowerUnlocked(t.id);
            const cost = getTowerBaseCost(state, t.id, this.saveMgr);
            const banned = state.mode.noRefinery && t.id === 'refinery';
            const blocked = !unlocked || banned;
            const rank = getMasteryRank(this.saveMgr.profile.mastery[t.id] || 0);
            return `
              <button class="tower-card cat-${t.cat} ${carrying === t.id ? 'selected' : ''} ${blocked ? 'locked' : state.gold < cost ? 'poor' : ''}" data-act="buy" data-arg="${t.id}" data-drag="${t.id}" data-testid="shop-tower-${t.id}" ${blocked ? 'disabled' : ''}>
                <span class="tower-card-key">${t.hotkey}</span>
                ${rank > 0 ? `<span class="tower-card-rank">M${rank}</span>` : ''}
                <canvas class="portrait-canvas" data-paint="tower:${t.id}"></canvas>
                <span class="tower-card-name">${t.short}</span>
                <span class="tower-card-cost">${!unlocked ? '🔒' : banned ? 'OFF' : cost === 0 ? 'FREE' : `${cost}g`}</span>
              </button>`;
          }).join('')}
        </div>
      </div>`);
  }

  renderInspectTab(state, t, h, obs, enemy) {
    if (enemy && !enemy.dead) this.renderEnemyPanel(enemy);
    else if (obs && !obs.cleared) this.renderObstaclePanel(state, obs);
    else if (h) this.renderHeroPanel(state, h);
    else if (t) this.renderTowerPanel(state, t);
    else morph(this.els.sidebarBody, `<div class="plate insp-hint" data-k="empty">${tr(this.lang, UI_TEXT.inspectHint.en, UI_TEXT.inspectHint.ar)}</div>`);
  }

  targetRow(unit) {
    return `<div class="target-row">${TARGET_MODES.map(m => `<button class="filter-chip ${unit.targetMode === m ? 'active' : ''}" data-act="target" data-arg="${m}" data-testid="tgt-${m}">${m}</button>`).join('')}</div>`;
  }

  statGrid(cells) {
    return `<div class="stat-grid-3">${cells.map(([k, v]) => `<div class="stat-box"><div class="stat-box-k">${k}</div><div class="stat-box-v">${v}</div></div>`).join('')}</div>`;
  }

  renderEnemyPanel(e) {
    const def = e.isBoss ? BOSS_DEFS[e.defId] : ENEMY_DEFS[e.defId];
    const st = [];
    if (e.flying) st.push('Flying');
    if (e.stealth) st.push(e.revealedTimer > 0 ? 'Revealed' : 'Stealth');
    if (e.freezeTimer > 0) st.push('Frozen'); else if (e.chillTimer > 0) st.push('Chilled');
    if (e.burnStacks > 0) st.push(`Burn x${e.burnStacks}`);
    if (e.poisonStacks > 0) st.push(`Poison x${e.poisonStacks}`);
    if (e.stunTimer > 0) st.push('Stunned');
    if (e.weakenTimer > 0) st.push('Weakened');
    if (e.aegisType) st.push(`Aegis: ${e.aegisType.toUpperCase()}`);
    const resists = Object.entries(e.resistances || {}).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(' • ');
    const inside = {};
    if (!e.isBoss) for (const id of (def?.splitInto || [])) inside[id] = (inside[id] || 0) + 1;
    const bar = (label, v, max, cls) => `
      <div><div class="bar-label"><span>${label}</span><span class="tabular">${Math.round(v).toLocaleString('en-US')} / ${Math.round(max).toLocaleString('en-US')}</span></div>
      <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pctOf(v, max).toFixed(1)}%"></div></div></div>`;
    morph(this.els.sidebarBody, `
      <div class="inspector" data-k="enemy:${e.id}" data-testid="enemy-inspector">
        <div class="insp-head">
          <canvas class="portrait-canvas lg" data-paint="enemy:${e.defId}:${e.bossPhase || 0}"></canvas>
          <div class="insp-id">
            <div class="inspector-title">${e.name}</div>
            <div class="inspector-sub">${e.isBoss ? `Major Boss • P${e.bossPhase + 1}` : `Tier ${def?.tier || 1} • ${e.tag}`}</div>
          </div>
        </div>
        ${bar(Object.keys(inside).length ? 'Outer Shell' : 'Hull HP', e.hp, e.maxHp, 'bar-hp')}
        ${e.maxShield > 0 ? bar('Energy Shield', e.shield, e.maxShield, 'bar-shield') : ''}
        ${Object.keys(inside).length ? `<div class="layers"><span class="section-label">Layers inside (${getLayerTotals(e.defId).depth - 1})</span><div class="layer-row">${Object.entries(inside).map(([id, n]) => `<span class="layer"><canvas class="portrait-canvas sm" data-paint="enemy:${id}:0"></canvas>${ENEMY_DEFS[id].name}${n > 1 ? ` ×${n}` : ''}</span>`).join('')}</div></div>` : ''}
        ${this.statGrid([['ARMOR', e.armor], ['SPEED', Math.round(e.speed)], ['REWARD', `${e.reward}g`]])}
        ${st.length ? `<div class="tag-row">${st.map(s => `<span class="tag amber">${s}</span>`).join('')}</div>` : ''}
        ${resists ? `<div class="insp-note">Resistances: <b>${resists}</b></div>` : ''}
        <div class="insp-note">${def?.weakness ? `<b>Weakness:</b> ${def.weakness}<br>` : ''}${def?.desc || ''}</div>
      </div>`);
  }

  renderObstaclePanel(state, obs) {
    const cost = Math.round(obs.cost * ((this.saveMgr.profile.talents.eco_clear || 0) > 0 ? 0.6 : 1));
    morph(this.els.sidebarBody, `
      <div class="plate inspector" data-k="obs:${obs.id}">
        <strong class="inspector-title">${obs.label}</strong>
        <span class="insp-note">Demolish to open prime tower ground and salvage <b>+${obs.salvageGold}g</b>!</span>
        <button class="btn btn-primary btn-lg" data-act="clear" data-testid="btn-clear-obstacle" ${state.gold < cost ? 'disabled' : ''}>💥 Demolish (${cost}g)</button>
      </div>`);
  }

  renderHeroPanel(state, h) {
    const def = HERO_DEFS[h.defId];
    const base = HERO_XP_TABLE[h.level - 1] || 0;
    const xpPct = h.level >= 20 ? 100 : pctOf(h.xp - base, HERO_XP_TABLE[h.level] - base);
    const lvCost = h.level < 20 ? getHeroGoldLevelCost(state, h, this.saveMgr) : 0;
    morph(this.els.sidebarBody, `
      <div class="inspector" data-k="hero:${h.id}" data-testid="hero-inspector">
        <div class="insp-head">
          <canvas class="portrait-canvas lg" data-paint="hero:${h.defId}"></canvas>
          <div class="insp-id">
            <div class="inspector-title">${h.name} • Lv ${h.level}</div>
            <div class="inspector-sub">${h.kills.toLocaleString('en-US')} kills • ${Math.round(h.damage).toLocaleString('en-US')} dmg</div>
            <div class="bar-track xp"><div class="bar-fill bar-xp" style="width:${xpPct.toFixed(0)}%"></div></div>
          </div>
        </div>
        ${h.level < 20 ? `<button class="btn btn-primary btn-lg" data-act="train" data-testid="btn-train-hero" ${state.gold < lvCost ? 'disabled' : ''}>⬆ Train to Level ${h.level + 1} (${lvCost.toLocaleString('en-US')}g)</button>` : '<span class="tag amber">MAX LEVEL 20</span>'}
        <div class="hero-abilities">
          ${def.abilities.map(a => `<div class="hero-ability ${h.level >= a.unlockLv ? '' : 'sealed'}"><span class="ab-icon">${a.icon}</span><div><strong>${a.name}</strong><small>${h.level >= a.unlockLv ? 'READY' : `Unlocks at Lv ${a.unlockLv}`}</small><p>${a.desc}</p></div></div>`).join('')}
        </div>
        ${this.targetRow(h)}
        ${this.statGrid([['DMG', Math.round(h.dmg)], ['SPD', `${h.rate.toFixed(1)}/s`], ['RNG', Math.round(h.range)]])}
        <div class="insp-note"><b>${h.title}</b> • ${def.passive}</div>
      </div>`);
  }

  renderTowerPanel(state, t) {
    const def = TOWER_DEFS[t.defId];
    const asc = t.ascended || 0;
    const isT5 = Math.max(...t.tiers) >= 5;
    const refund = getSellRefund(state, t, this.saveMgr);
    const synNames = t.synergies.map(id => SYNERGY_DEFS.find(s => s.id === id)?.name).filter(Boolean);
    const dmgParts = Object.entries(t.dmgBreakdown || {}).sort((a, b) => b[1] - a[1]);
    const ascCheck = isT5 && asc < 3 ? canAscendTower(state, t, this.saveMgr) : null;
    const ability = ABILITY_META[t.abilityId];

    const pathBtn = (path, pi) => {
      const cur = t.tiers[pi], next = cur < 5 ? path.tiers[cur] : null;
      const check = canUpgradePath(state, t, pi, this.saveMgr);
      const cost = next ? getUpgradeCost(state, t, pi, this.saveMgr) : 0;
      const locked = next && !check.ok && !check.cost;
      return `
        <button class="path-btn path-${pi} ${cur >= 5 ? 'maxed' : check.ok ? 'affordable' : locked ? 'locked' : ''}" data-act="upgrade" data-arg="${pi}" data-testid="upg-path-${pi}" ${!check.ok ? 'disabled' : ''}>
          <span class="path-top"><span class="path-name">${path.name}</span><span class="pip-row">${[0, 1, 2, 3, 4].map(i => `<span class="pip ${i < cur ? (i === 4 ? 'filled-t5' : 'filled') : ''}"></span>`).join('')}</span></span>
          ${next ? `
            <span class="path-tier-row"><span class="path-tier-title">${next.name}</span><span class="path-tier-cost ${check.ok ? 'ok' : 'no'}">${locked ? check.reason : `${cost.toLocaleString('en-US')}g`}</span></span>
            <span class="path-tier-desc">${next.desc}</span>`
          : '<span class="path-tier-title apex">★ APEX TIER 5 MASTERED</span>'}
        </button>`;
    };

    morph(this.els.sidebarBody, `
      <div class="inspector" data-k="tower:${t.id}" data-testid="tower-inspector">
        <div class="insp-head">
          <canvas class="portrait-canvas lg" data-paint="tower:${t.defId}:${t.tiers.join('-')}:${asc}"></canvas>
          <div class="insp-id">
            <div class="inspector-title">${def.short} <span class="tiers">${t.tiers.join('-')}</span></div>
            <div class="inspector-sub">${t.kills.toLocaleString('en-US')} kills • ${Math.round(t.damage).toLocaleString('en-US')} dmg</div>
          </div>
          <button class="btn btn-danger btn-sell" data-act="sell" data-testid="btn-sell-tower" ${state.mode.noSell ? 'disabled' : ''}><span>Sell</span><small>(+${refund.toLocaleString('en-US')}g)</small></button>
        </div>
        ${t.isBank && t.bankBalance > 0 ? `<button class="btn btn-go" data-act="bank" data-testid="btn-collect-bank">💰 Collect Vault (${Math.round(t.bankBalance)}g)</button>` : ''}
        ${isT5 ? (asc < 3 ? `
          <button class="path-btn ascend ${ascCheck.ok ? 'affordable' : ''}" data-act="ascend" data-testid="btn-ascend-tower" ${!ascCheck.ok ? 'disabled' : ''}>
            <span class="path-tier-row"><span class="path-tier-title apex">☀ Sunforge Ascend ${'I'.repeat(asc + 1)}</span><span class="path-tier-cost ${ascCheck.ok ? 'ok' : 'no'}">${getAscendCost(state, t, this.saveMgr).toLocaleString('en-US')}g</span></span>
            <span class="path-tier-desc">+40% DMG, +18% SPD, +10% RNG, +25% Armor Pierce, Stealth & Anti-Jam</span>
          </button>` : '<div class="plate ascend-max">☀ SUNFORGE ASCENDANCY III (MAX)</div>') : ''}
        <div class="paths">${def.paths.map(pathBtn).join('')}</div>
        ${this.targetRow(t)}
        ${ability ? `<div class="hero-ability"><span class="ab-icon">${ability.icon}</span><div><strong>${ability.name}</strong><small>${ability.cd}s</small><p>${ability.desc}</p></div></div>` : ''}
        ${this.statGrid([['DMG', Math.round(t.dmg)], ['SPD', `${t.rate.toFixed(1)}/s`], ['RNG', Math.round(t.range)]])}
        <div class="tag-row">
          <span class="tag amber">${t.dmgType.toUpperCase()}</span>
          ${asc > 0 ? `<span class="tag amber">☀ Ascended ${'I'.repeat(asc)}</span>` : ''}
          ${t.elevated ? '<span class="tag">▲ High Ground</span>' : ''}
          ${t.seeStealth ? '<span class="tag">Stealth Sight</span>' : ''}
          ${t.antiJam ? '<span class="tag">Anti-Jam</span>' : ''}
          ${synNames.map(n => `<span class="tag ember">${ICON.link} ${n}</span>`).join('')}
        </div>
        ${dmgParts.length ? `<div class="insp-note">Breakdown: ${dmgParts.map(([k, v]) => `<span style="color:${DAMAGE_META[k]?.color || '#fff'}">${DAMAGE_META[k]?.label || k} ${Math.round(v).toLocaleString('en-US')}</span>`).join(' • ')}</div>` : ''}
      </div>`);
  }

  renderStatsTab(state) {
    const relicCount = state.relics ? state.relics.length : 0;
    const units = [...state.towers, ...(state.hero ? [state.hero] : [])]
      .sort((a, b) => (b.damage || 0) - (a.damage || 0))
      .slice(0, 8);
    const maxDmg = Math.max(1, units[0]?.damage || 1);
    const totalTypeDmg = Math.max(1, Object.values(state.damageByType).reduce((a, b) => a + b, 0));

    morph(this.els.sidebarBody, `<div class="stack" data-k="stats">
      <div class="plate" style="display:flex;flex-direction:column;gap:6px;" data-testid="dps-meter">
        <div class="section-label">Live Damage Meter</div>
        ${units.length ? units.map(u => `
          <div class="dps-row">
            <div class="dps-row-head"><span>${u.isHero ? `★ ${u.name}` : u.short}</span><span class="tabular">${Math.round(u.damage || 0).toLocaleString()}</span></div>
            <div class="bar-track" style="height:6px;"><div class="bar-fill bar-dps" style="width:${Math.round(((u.damage || 0) / maxDmg) * 100)}%"></div></div>
          </div>
        `).join('') : '<span style="font-size:12.5px;color:var(--ink-muted)">Deploy towers to track DPS.</span>'}
      </div>
      <div class="plate" style="display:flex;flex-direction:column;gap:5px;">
        <div class="section-label">Damage by Element</div>
        ${Object.entries(state.damageByType).map(([k, v]) => `
          <div class="dps-row">
            <div class="dps-row-head"><span style="color:${DAMAGE_META[k].color}">${DAMAGE_META[k].label}</span><span class="tabular">${Math.round((v / totalTypeDmg) * 100)}%</span></div>
          </div>
        `).join('')}
      </div>
      <div class="plate">
        <div class="section-label">Active Synergies (${state.activeSynergies.length}/${SYNERGY_DEFS.length})</div>
        <div class="tag-row" style="margin-top:5px;">
          ${state.activeSynergies.length
            ? state.activeSynergies.map(id => {
                const s = SYNERGY_DEFS.find(x => x.id === id);
                return `<span class="tag ember">${s?.name || id}</span>`;
              }).join('')
            : '<span style="font-size:12.5px;color:var(--ink-muted)">Pair compatible towers within 165px!</span>'}
        </div>
      </div>
      <div class="plate">
        <div class="section-label">Bastion Relics (${relicCount}/${RELIC_DEFS.length})</div>
        <div class="tag-row" style="margin-top:5px;">
          ${relicCount
            ? state.relics.map(id => {
                const r = RELIC_DEFS.find(x => x.id === id);
                return `<div class="relic-line"><strong>${r?.icon || '★'} ${r?.name || id}</strong><span>${r?.desc || ''}</span></div>`;
              }).join('')
            : '<span style="font-size:12.5px;color:var(--ink-muted)">Clear Wave 3 & every 10 waves to draft Relics!</span>'}
        </div>
      </div>
    </div>`);
  }

  renderGuideTab(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    morph(this.els.sidebarBody, `<div class="stack" data-k="guide">
      <div class="plate" style="display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.45;color:var(--ink-cream);">
        <div class="section-label">${state.map.name} Mechanic</div>
        <strong>${state.map.mechanic.icon} ${state.map.mechanic.name} (${state.map.mechanic.cd}s CD)</strong>
        <span>${state.map.mechanic.desc}</span>
      </div>
      <div class="plate" style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;line-height:1.45;color:var(--ink-cream);">
        <div class="section-label">Tactical Counters</div>
        <div>• <strong>Layers</strong> → A broken shell frees the faster foes inside. Big hits punch straight through</div>
        <div>• <strong>Armor</strong> → Explosive, Poison, Armor Pierce</div>
        <div>• <strong>Shields</strong> → Voltaic (2.2x), Arcane (1.25x)</div>
        <div>• <strong>Regen</strong> → Poison (blocks 80% healing)</div>
        <div>• <strong>Stealth</strong> → Radar Commander, Ranger, Assassin, Sunweaver</div>
        <div>• <strong>Jammers</strong> → Field Medic & Warden cleanse nearby towers</div>
        <div>• <strong>Ascendancy</strong> → Upgrade any Tier-5 tower to Rank I–III!</div>
      </div>
      <div class="plate" style="font-size:12.5px;line-height:1.45;color:var(--ink-cream);">
        <div class="section-label">Controls</div>
        <div style="margin-top:4px;">${tr(lang, UI_TEXT.guideControls.en, UI_TEXT.guideControls.ar)}</div>
      </div>
    </div>`);
  }

  showWaveIntel(state) {
    if (!this.els.waveOverlay) return;
    const rows = getWavePreview(state, 10);
    this.els.waveOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="wave-intel-modal">
        <div class="modal-panel narrow">
          <div class="modal-header">
            <h2>10-Wave Tactical Intel</h2>
            <button class="btn" id="btnCloseWaveIntel" data-testid="btn-close-intel">${ICON.close}Close</button>
          </div>
          <div class="modal-body" style="gap:7px;">
            ${rows.map(r => `
              <div class="plate" style="display:flex;justify-content:space-between;align-items:center;gap:8px;${r.bossName ? 'border-color:var(--ember);' : ''}">
                <div>
                  <strong style="font-size:14px;color:${r.bossName ? 'var(--brass-hi)' : 'var(--ink-ivory)'};">Wave ${r.wave}${r.bossName ? ' • BOSS' : ''}</strong>
                  <div class="card-text">${r.summary}</div>
                </div>
                <div class="tag-row">${r.tags.map(tg => `<span class="tag">${tg}</span>`).join('')}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    this.els.waveOverlay.querySelector('#btnCloseWaveIntel')?.addEventListener('click', () => this.hideWaveIntel());
  }

  hideWaveIntel() {
    if (this.els.waveOverlay) this.els.waveOverlay.innerHTML = '';
  }

  showRelicDraft(state) {
    if (!this.els.relicOverlay || !state.pendingRelicChoices?.length) return;
    const choices = state.pendingRelicChoices.map(id => RELIC_DEFS.find(r => r.id === id)).filter(Boolean);
    this.els.relicOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="relic-draft-modal">
        <div class="modal-panel">
          <div class="modal-header">
            <h2 style="color:var(--brass-hi);">★ Choose a Bastion Relic</h2>
            <button class="btn" id="btnCloseRelic">Later</button>
          </div>
          <div class="modal-body">
            <div class="grid-3">
              ${choices.map(r => `
                <button class="selectable-card" data-pick-relic="${r.id}" data-testid="relic-card-${r.id}" style="padding:14px;gap:8px;border-color:${r.color};">
                  <div style="font-size:24px;">${r.icon}</div>
                  <strong style="font-size:14px;color:var(--ink-ivory);">${r.name}</strong>
                  <span style="font-size:12px;color:var(--ink-cream);line-height:1.4;">${r.desc}</span>
                  <span class="tag amber">Equip Relic</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    this.els.relicOverlay.querySelector('#btnCloseRelic')?.addEventListener('click', () => this.hideRelicDraft());
    this.els.relicOverlay.querySelectorAll('[data-pick-relic]').forEach(btn => {
      btn.addEventListener('click', () => this.cb.onPickRelic?.(btn.dataset.pickRelic));
    });
  }

  hideRelicDraft() {
    if (this.els.relicOverlay) this.els.relicOverlay.innerHTML = '';
  }

  showPause(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    this.els.pauseOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="pause-menu">
        <div class="modal-panel narrow">
          <div class="modal-header"><h2>${tr(lang, UI_TEXT.pausedTitle.en, UI_TEXT.pausedTitle.ar)} ${state.wave}</h2></div>
          <div class="modal-body" style="gap:8px;">
            <button class="btn btn-primary btn-lg btn-block" id="pzResume">${tr(lang, UI_TEXT.resume.en, UI_TEXT.resume.ar)}</button>
            <button class="btn btn-teal btn-block" id="pzSave" data-testid="btn-save-match">${tr(lang, UI_TEXT.saveMatch.en, UI_TEXT.saveMatch.ar)}</button>
            <button class="btn btn-block" id="pzSettings">${tr(lang, UI_TEXT.settingsAudio.en, UI_TEXT.settingsAudio.ar)}</button>
            <button class="btn btn-danger btn-block" id="pzQuit">${ICON.home}${tr(lang, UI_TEXT.quitMenu.en, UI_TEXT.quitMenu.ar)}</button>
          </div>
        </div>
      </div>
    `;
    this.els.pauseOverlay.querySelector('#pzResume')?.addEventListener('click', () => this.cb.onTogglePause());
    this.els.pauseOverlay.querySelector('#pzSave')?.addEventListener('click', () => this.cb.onSaveMatch());
    this.els.pauseOverlay.querySelector('#pzSettings')?.addEventListener('click', () => this.cb.onOpenSettings());
    this.els.pauseOverlay.querySelector('#pzQuit')?.addEventListener('click', () => this.cb.onSaveAndQuit());
  }

  hidePause() {
    this.els.pauseOverlay.innerHTML = '';
  }

  hideEnd() {
    this.els.endOverlay.innerHTML = '';
    this.endShown = false;
  }

  showEnd(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    const rw = state.endRewards || { xp: 0, starCores: 0 };
    const total = Math.max(1, Object.values(state.damageByType).reduce((a, b) => a + b, 0));
    this.endShown = true;
    this.els.endOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="end-screen">
        <div class="modal-panel narrow">
          <div class="modal-header">
            <h2 style="font-size:20px;color:${state.victory ? 'var(--brass-hi)' : 'hsl(352,82%,72%)'}">${state.victory ? tr(lang, UI_TEXT.victory.en, UI_TEXT.victory.ar) : tr(lang, UI_TEXT.defeat.en, UI_TEXT.defeat.ar)}</h2>
            <span class="stat-pill stat-wave">Wave ${state.wave}</span>
          </div>
          <div class="modal-body">
            <div class="stat-grid-3">
              <div class="stat-box"><div class="stat-box-k">Kills</div><div class="stat-box-v">${state.kills}</div></div>
              <div class="stat-box"><div class="stat-box-k">Bosses</div><div class="stat-box-v">${state.bossesDefeated}</div></div>
              <div class="stat-box"><div class="stat-box-k">Rewards</div><div class="stat-box-v">+${rw.starCores}★</div></div>
            </div>
            <div class="plate" style="display:flex;flex-direction:column;gap:4px;">
              <div class="section-label">Elemental Damage Breakdown</div>
              ${Object.entries(state.damageByType).filter(([,v]) => v > 0).map(([k, v]) => `
                <div class="dps-row">
                  <div class="dps-row-head"><span style="color:${DAMAGE_META[k].color}">${DAMAGE_META[k].label}</span><span class="tabular">${Math.round((v / total) * 100)}%</span></div>
                  <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.round((v / total) * 100)}%;background:${DAMAGE_META[k].color}"></div></div>
                </div>
              `).join('')}
            </div>
            <div style="font-size:12px;color:var(--ink-cream);text-align:center;">Earned +${rw.xp} Commander XP & +${rw.starCores} Star-Cores</div>
          </div>
          <div class="modal-footer"><div class="end-actions">
            <button class="btn" id="endMenu">${ICON.home}${tr(lang, UI_TEXT.mainMenu.en, UI_TEXT.mainMenu.ar)}</button>
            ${state.victory ? `<button class="btn btn-teal" id="endEndless">${tr(lang, UI_TEXT.continueEndless.en, UI_TEXT.continueEndless.ar)}</button>` : ''}
            <button class="btn btn-primary btn-lg" id="endRetry">${ICON.auto}${tr(lang, UI_TEXT.playAgain.en, UI_TEXT.playAgain.ar)}</button>
          </div></div>
        </div>
      </div>
    `;
    this.els.endOverlay.querySelector('#endMenu')?.addEventListener('click', () => this.cb.onQuitToMenu());
    this.els.endOverlay.querySelector('#endRetry')?.addEventListener('click', () => this.cb.onRestartMatch());
    this.els.endOverlay.querySelector('#endEndless')?.addEventListener('click', () => this.cb.onContinueEndless());
  }
}
