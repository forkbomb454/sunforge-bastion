// Everything around the battlefield: readouts, shop, inspector, boards and banners.
// Every panel is patched in place (see dom.js). Clicks are delegated, so a redraw can never swallow a tap.

import { DAMAGE_META, HERO_XP_TABLE, getMasteryRank } from '../config/balance.js';
import { tr, loc, TAB_LABELS, UI_TEXT } from '../config/i18n.js';
import { TOWER_LIST, TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { RELIC_DEFS } from '../data/progression.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { getTowerBaseCost, getUpgradeCost } from '../engine/GameState.js';
import { getWavePreview } from '../engine/WaveDirector.js';
import { getActiveBossHUD } from '../engine/BossSystem.js';
import { TARGET_MODES, ABILITY_META, canUpgradePath, canPlaceUnit, canAscendTower, getAscendCost, getSellRefund } from '../engine/TowerSystem.js';
import { getHeroDeployCost, getHeroGoldLevelCost } from '../engine/HeroSystem.js';
import { paintSubject } from '../render/Portraits.js';
import { glyph } from './Glyphs.js';
import { morph, setText, paintCanvases, ICON } from './dom.js';

const CATS = ['all', 'ballistics', 'elemental', 'tactical', 'construct'];
const picture = (subject, cls = '') => `<canvas class="portrait-canvas ${cls}" data-paint="${subject}"></canvas>`;
const kills = (n) => `${num(n)} ${n === 1 ? 'kill' : 'kills'}`;
const num = (n) => Math.round(n).toLocaleString('en-US');
const MODE_LABEL = { First: 'First', Last: 'Last', Strongest: 'Strong', Weakest: 'Weak', Closest: 'Near', Priority: 'Threat' };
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
  /** Translates interface text; unknown text stays as it is. */
  t(en) { return loc(this.lang, en); }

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
    pill(E.hudLives, glyph('heart')); pill(E.hudWard, glyph('ward')); pill(E.hudGold, glyph('gold')); pill(E.hudWave, glyph('flag'));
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

    // The next two waves, as faces. Opens the longer list
    const wKey = `${lang}:${state.wave}:${state.modeId}:${state.activeGateLane}`;
    if (this.keys.wave !== wKey) {
      this.keys.wave = wKey;
      morph(E.waveStrip, getWavePreview(state, 2).map(pv => `
        <button class="wave-chip" data-k="${pv.wave}" data-testid="wave-chip-${pv.wave}"><strong>${tr(lang, 'Wave', 'موجة')} ${pv.wave}</strong>${this.foes(pv, 3)}</button>`).join(''));
    }
    paintCanvases(E.waveStrip, paintSubject);

    E.sidebarBody.classList.toggle('is-shop', this.tab === 'build');
    E.sidebarBody.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (this.tab === 'build') this.renderBuildTab(state, placement);
    else if (this.tab === 'inspect') this.renderInspectTab(state, t, h, obs, enemy);
    else if (this.tab === 'stats') this.renderStatsTab(state);
    else this.renderGuideTab(state);
    paintCanvases(E.sidebarBody, paintSubject);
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
        : nextBoss ? `${glyph('skull')}<span>${tr(lang, `Boss, wave ${n}`, `زعيم، موجة ${n}`)}</span>`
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

  renderBuildTab(state, placement) {
    const lang = this.lang;
    const heroDef = HERO_DEFS[state.heroId];
    const heroCost = getHeroDeployCost(state, this.saveMgr);
    const list = this.shopCat === 'all' ? TOWER_LIST : TOWER_LIST.filter(t => t.cat === this.shopCat);
    const heroPoor = !state.hero && state.gold < heroCost;
    const carrying = placement?.active ? (placement.isHero ? 'hero' : placement.defId) : '';
    morph(this.els.sidebarBody, `
      <div class="shop" data-k="shop">
        <div class="choices">
          ${CATS.map(c => `<button class="choice family ${this.shopCat === c ? 'active' : ''}" data-act="cat" data-arg="${c}" aria-label="${c}">${c === 'all' ? this.t('All') : ICON[c]}</button>`).join('')}
        </div>
        <div class="shop-grid">
          <button class="tower-card cat-hero ${carrying === 'hero' ? 'selected' : ''} ${heroPoor ? 'poor' : ''}" data-act="hero" data-drag="hero" data-testid="shop-hero">
            ${picture(`hero:${state.heroId}`)}
            <span class="tower-card-name">${heroDef.name.split(' ')[heroDef.name.startsWith('Marshal') ? 1 : 0]}</span>
            <span class="tower-card-cost">${state.hero ? tr(lang, `level ${state.hero.level}`, `مستوى ${state.hero.level}`) : heroCost}</span>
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
                ${rank > 0 ? `<span class="tower-card-rank" aria-label="Mastery ${rank}">${rank}</span>` : ''}
                ${picture(`tower:${t.id}`)}
                <span class="tower-card-name">${t.short}</span>
                <span class="tower-card-cost">${!unlocked ? ICON.lock : banned ? this.t('Banned') : cost === 0 ? this.t('Free') : cost}</span>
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
    else morph(this.els.sidebarBody, `<div class="sheet paper note" data-k="empty">${tr(this.lang, UI_TEXT.inspectHint.en, UI_TEXT.inspectHint.ar)}</div>`);
  }

  targetRow(unit) {
    return `<div class="choices wrap targets">${TARGET_MODES.map(m => `<button class="choice ${unit.targetMode === m ? 'active' : ''}" data-act="target" data-arg="${m}" data-testid="tgt-${m}">${this.t(MODE_LABEL[m] || m)}</button>`).join('')}</div>`;
  }

  figures(cells) {
    return `<div class="figures">${cells.map(([k, v]) => `<div class="figure"><b class="stat-v">${v}</b><span>${this.t(k)}</span></div>`).join('')}</div>`;
  }

  head(subject, tone, title, lines, extra = '') {
    return `<div class="insp-head"><span class="disc" style="--tone:${tone}">${picture(subject)}</span><div class="insp-id"><div class="inspector-title">${title}</div>${lines}</div>${extra}</div>`;
  }

  tally(u) { return `<div class="small">${tr(this.lang, kills(u.kills), `${num(u.kills)} قتلة`)}<br>${tr(this.lang, `${num(u.damage)} damage`, `${num(u.damage)} ضرر`)}</div>`; }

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
    morph(this.els.sidebarBody, `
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
    morph(this.els.sidebarBody, `
      <div class="sheet paper stack" data-k="obs:${obs.id}">
        <strong class="inspector-title">${obs.label}</strong>
        <p class="note">${tr(this.lang, `In the way of a good spot. Clear it and you also salvage ${obs.salvageGold} gold.`, `يسدّ موقعاً جيداً. أزِله لتستعيد أيضاً ${obs.salvageGold} ذهبة.`)}</p>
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
    morph(this.els.sidebarBody, `
      <div class="inspector" data-k="hero:${h.id}" data-testid="hero-inspector">
        ${this.head(`hero:${h.defId}`, def.color, h.name, `<div class="small">${level(h.level)}, ${tr(this.lang, kills(h.kills), `${num(h.kills)} قتلة`)}</div><div class="meter thin"><i style="width:${xpPct.toFixed(0)}%"></i></div>`)}
        ${h.level < 20 ? `<button class="btn btn-go btn-lg" data-act="train" data-testid="btn-train-hero" ${state.gold < lvCost ? 'disabled' : ''}>${tr(this.lang, `Train to level ${h.level + 1}`, `درّب إلى مستوى ${h.level + 1}`)} <span class="price">${glyph('gold')}${num(lvCost)}</span></button>` : ''}
        ${this.targetRow(h)}
        ${this.figures([['Damage', Math.round(h.dmg)], ['Shots a second', h.rate.toFixed(1)], ['Range', Math.round(h.range)]])}
        <div class="sheet paper powers">
          ${def.abilities.map(a => this.power(a.id, a.name, h.level >= a.unlockLv ? `${a.cd}s` : level(a.unlockLv), a.desc, h.level < a.unlockLv)).join('')}
          <p class="note">${def.passive}</p>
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

    // Each upgrade shows the tower as it will look once you buy it
    const pathBtn = (path, pi) => {
      const cur = t.tiers[pi], next = cur < 5 ? path.tiers[cur] : null;
      const check = canUpgradePath(state, t, pi, this.saveMgr);
      const cost = next ? getUpgradeCost(state, t, pi, this.saveMgr) : 0;
      const locked = next && !check.ok && !check.cost;
      const after = t.tiers.map((n, i) => (i === pi && next ? n + 1 : n)).join('-');
      return `
        <button class="path-btn ${cur >= 5 ? 'maxed' : check.ok ? 'affordable' : locked ? 'locked' : ''}" data-act="upgrade" data-arg="${pi}" data-testid="upg-path-${pi}" ${!check.ok ? 'disabled' : ''}>
          <span class="path-art">${picture(`tower:${t.defId}:${after}:${asc}`)}</span>
          <span class="path-tx">
            <span class="path-head"><span class="path-title">${next ? next.name : path.tiers[4].name}</span><span class="path-cost">${!next ? '' : locked ? check.reason : num(cost)}</span></span>
            <span class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="pip ${i < cur ? 'on' : ''}"></i>`).join('')}</span>
            <span class="path-desc">${next ? next.desc : path.tiers[4].desc}</span>
          </span>
        </button>`;
    };

    morph(this.els.sidebarBody, `
      <div class="inspector" data-k="tower:${t.id}" data-testid="tower-inspector">
        ${this.head(`tower:${t.defId}:${t.tiers.join('-')}:${asc}`, `var(--fam-${def.cat})`, def.short, asc > 0 ? `<div class="small"><b>Ascended ${'I'.repeat(asc)}</b></div>${this.tally(t)}` : this.tally(t),
          `<button class="btn btn-danger btn-sell" data-act="sell" data-testid="btn-sell-tower" ${state.mode.noSell ? 'disabled' : ''}><span>${this.t('Sell')}</span><small>+${num(refund)}</small></button>`)}
        ${t.isBank && t.bankBalance > 0 ? `<button class="btn btn-primary" data-act="bank" data-testid="btn-collect-bank">${glyph('bank_payout')}${this.t('Empty the vault')} ${num(t.bankBalance)}</button>` : ''}
        ${ascCheck ? `
          <button class="path-btn ascend ${ascCheck.ok ? 'affordable' : ''}" data-act="ascend" data-testid="btn-ascend-tower" ${!ascCheck.ok ? 'disabled' : ''}>
            <span class="path-art">${glyph('sun')}</span>
            <span class="path-tx">
              <span class="path-head"><span class="path-title">${this.t('Ascend')} ${'I'.repeat(asc + 1)}</span><span class="path-cost">${num(getAscendCost(state, t, this.saveMgr))}</span></span>
              <span class="path-desc">+40% damage, +18% speed, +10% range, +25% armor pierce. Sees stealth and cannot be jammed.</span>
            </span>
          </button>` : ''}
        <div class="paths">${def.paths.map(pathBtn).join('')}</div>
        ${this.targetRow(t)}
        ${this.figures([['Damage', Math.round(t.dmg)], ['Shots a second', t.rate.toFixed(1)], ['Range', t.range > 1200 ? this.t('Whole map') : Math.round(t.range)]])}
        <div class="sheet paper stack">
          <p class="note">${traits}</p>
          ${ability ? this.power(t.abilityId, ability.name, `${ability.cd}s`, ability.desc) : ''}
          ${synNames.length ? `<p class="note"><b>${this.t('Paired:')}</b> ${synNames.join(', ')}</p>` : ''}
          ${dmgParts.length > 1 ? `<p class="note"><b>${this.t('Damage done:')}</b> ${dmgParts.map(([k, v]) => `${DAMAGE_META[k]?.label.toLowerCase() || k} ${num(v)}`).join(', ')}</p>` : ''}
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

  renderStatsTab(state) {
    const units = [...state.towers, ...(state.hero ? [state.hero] : [])].filter(u => u.damage >= 1).sort((a, b) => b.damage - a.damage).slice(0, 8);
    const most = Math.max(1, units[0]?.damage || 1);
    const sheet = (title, body, id = '') => `<div class="sheet paper" ${id ? `data-testid="${id}"` : ''}><div class="section-label">${this.t(title)}</div>${body}</div>`;
    const relics = (state.relics || []).map(id => RELIC_DEFS.find(x => x.id === id)).filter(Boolean);
    morph(this.els.sidebarBody, `<div class="stack" data-k="stats">
      ${sheet('Damage done', units.length ? units.map(u => `
        <div class="tally" data-k="${u.id}">${picture(u.isHero ? `hero:${u.defId}` : `tower:${u.defId}:${u.tiers.join('-')}:${u.ascended || 0}`)}
          <div><div>${u.isHero ? u.name : u.short}</div><div class="meter thin"><i style="width:${Math.round((u.damage / most) * 100)}%"></i></div></div>
          <span class="tabular">${num(u.damage)}</span></div>`).join('') : `<p class="note">${this.t('Nothing yet. Build a tower and send a wave.')}</p>`, 'dps-meter')}
      ${units.length ? sheet('By type', this.damageTable(state.damageByType)) : ''}
      ${sheet('Relics', relics.length ? `<div class="powers">${relics.map(r => this.power(r.id, r.name, '', r.desc)).join('')}</div>` : `<p class="note">${this.t('You choose your first relic after wave 3, then one every 10 waves.')}</p>`)}
      ${sheet('Synergies', state.activeSynergies.length ? state.activeSynergies.map(id => SYNERGY_DEFS.find(x => x.id === id)).filter(Boolean).map(x => `<p class="note"><b>${x.name}</b> ${x.desc}</p>`).join('') : `<p class="note">${this.t('Some towers help each other when they stand close. The codex says which.')}</p>`)}
    </div>`);
  }

  renderGuideTab(state) {
    const lang = this.lang, m = state.map.mechanic;
    const tips = tr(lang, [
      ['Layers', 'Break a shell and the faster ones inside spill out. One big hit goes through several layers.'],
      ['Armor', 'Shrugs off small hits. Use explosive, poison or armor pierce.'],
      ['Shields', 'Tesla does 2.2x damage to them.'],
      ['Healing', 'Poison stops most of it.'],
      ['Stealth', 'Commander, Ranger, Assassin and Sunweaver can see it.'],
      ['Jamming', 'A Field Medic or Warden clears it.'],
      ['Tier 5', 'A finished tower can still ascend three times.']
    ], [
      ['الطبقات', 'اكسر القشرة فيخرج ما بداخلها وهو أسرع. الضربة القوية تخترق عدة طبقات.'],
      ['الدرع', 'يقاوم الضربات الصغيرة. استخدم المتفجرات أو السم أو خرق الدرع.'],
      ['الدروع الطاقية', 'برج تسلا يضاعف الضرر عليها 2.2 مرة.'],
      ['الشفاء', 'السم يوقف معظمه.'],
      ['التخفي', 'يكشفه القائد والرينجر والقاتل وناسج الشمس.'],
      ['التشويش', 'يزيله المسعف أو الحارس.'],
      ['المستوى 5', 'البرج المكتمل يمكنه التسامي ثلاث مرات.']
    ]);
    morph(this.els.sidebarBody, `<div class="stack" data-k="guide">
      <div class="sheet paper"><div class="powers">${this.power(m.id, m.name, `${m.cd}s`, m.desc)}</div></div>
      <div class="sheet paper stack">${tips.map(([k, v]) => `<p class="note"><b>${k}.</b> ${v}</p>`).join('')}</div>
      <div class="sheet paper"><div class="section-label">${tr(lang, 'Controls', 'التحكم')}</div><p class="note">${tr(lang, UI_TEXT.guideControls.en, UI_TEXT.guideControls.ar)}</p></div>
    </div>`);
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
        <div class="wave-row ${r.bossName ? 'boss' : ''}"><strong>${r.wave}</strong><div class="foes">${this.foes(r)}</div>${r.bossName || r.tags.length ? `<small>${[r.bossName, ...r.tags.map(x => this.t(x))].filter(Boolean).join(', ')}</small>` : ''}</div>`).join('')}</div>`,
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
    this.board(this.els.pauseOverlay, {
      id: 'pause-menu', title: this.t('Paused'),
      body: `
        <p class="note">${state.map.name}, ${state.mode.name}, ${tr(this.lang, `wave ${state.wave}`, `موجة ${state.wave}`)}</p>
        <div class="menu-list">
          <button class="btn btn-go btn-lg btn-block" id="pzResume">${ICON.play}${this.t('Resume')}</button>
          <button class="btn btn-block" id="pzSave" data-testid="btn-save-match">${this.t('Save')}</button>
          <button class="btn btn-block" id="pzSettings">${this.t('Settings')}</button>
          <button class="btn btn-block" id="pzQuit">${this.t('Save and leave')}</button>
        </div>`,
      on: { '#pzResume': () => this.cb.onTogglePause(), '#pzSave': () => this.cb.onSaveMatch(), '#pzSettings': () => this.cb.onOpenSettings(), '#pzQuit': () => this.cb.onSaveAndQuit() }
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
          <p class="note">${state.map.name}, ${state.mode.name}, ${tr(this.lang, `wave ${state.wave}`, `موجة ${state.wave}`)}</p>
        </div>
        ${this.figures([['Kills', num(state.kills)], ['Bosses', state.bossesDefeated], ['Experience', `+${num(rw.xp)}`], ['Cores', `<span class="price">+${rw.starCores}${glyph('core')}</span>`]])}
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
