// SUNFORGE: BASTION PROTOCOL — Key-Diffed Non-Thrashing HUD, Shop, 3-Path Inspector, Ability Dock, DPS Meter & End Screens

import { DAMAGE_META, HERO_XP_TABLE, getMasteryRank } from '../config/balance.js';
import { tr, TAB_LABELS, UI_TEXT } from '../config/i18n.js';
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
import { paintPortrait, paintEnemyPortrait } from '../render/UnitRenderer.js';

export class HudUI {
  constructor(saveMgr, cb) {
    this.saveMgr = saveMgr;
    this.cb = cb; // actions invoked by buttons
    this.els = {};
    this.tab = 'build'; // build | inspect | stats | guide
    this.shopCat = 'all';
    // DOM key-diff caches to prevent RAF thrashing / swallowed clicks
    this.shopKey = '';
    this.inspKey = '';
    this.abKey = '';
    this.waveKey = '';
    this.dpsKey = '';
    this.placeKey = '';
    this.langKey = '';
    this.toastTimer = null;
  }

  bind(doc) {
    const ids = [
      'hudRoot', 'hudLives', 'hudWard', 'hudGold', 'hudWave', 'btnRelicDraft',
      'btnSpeed', 'btnAuto', 'btnSendWave', 'btnMute', 'btnPause', 'btnHome',
      'bossBarWrap', 'waveStrip', 'placeBanner', 'toastBanner',
      'abilityDock', 'mapMechDock', 'sidebarTabs', 'sidebarBody',
      'waveOverlay', 'relicOverlay', 'pauseOverlay', 'endOverlay'
    ];
    for (const id of ids) this.els[id] = doc.getElementById(id);

    this.els.btnSpeed?.addEventListener('click', () => this.cb.onCycleSpeed());
    this.els.btnAuto?.addEventListener('click', () => this.cb.onToggleAuto());
    this.els.btnSendWave?.addEventListener('click', () => this.cb.onSendWave());
    this.els.btnMute?.addEventListener('click', () => this.cb.onToggleMute?.());
    this.els.btnPause?.addEventListener('click', () => this.cb.onTogglePause());
    this.els.btnHome?.addEventListener('click', () => this.cb.onConfirmHome());
    this.els.hudWave?.addEventListener('click', () => this.cb.onOpenWaveIntel?.());
    this.els.btnRelicDraft?.addEventListener('click', () => this.cb.onOpenRelicDraft?.());

    this.els.sidebarTabs?.querySelectorAll('[data-stab]').forEach(b => {
      b.addEventListener('click', () => this.setTab(b.dataset.stab));
    });
  }

  show() {
    this.els.hudRoot?.classList.remove('hidden');
    this.invalidateAll();
  }

  hide() {
    this.els.hudRoot?.classList.add('hidden');
    if (this.els.waveOverlay) this.els.waveOverlay.innerHTML = '';
    if (this.els.relicOverlay) this.els.relicOverlay.innerHTML = '';
    this.els.pauseOverlay.innerHTML = '';
    this.els.endOverlay.innerHTML = '';
  }

  invalidateAll() {
    this.shopKey = '';
    this.inspKey = '';
    this.abKey = '';
    this.waveKey = '';
    this.dpsKey = '';
    this.placeKey = '';
    this.langKey = '';
  }

  setTab(tab) {
    this.tab = tab;
    this.els.sidebarTabs?.querySelectorAll('[data-stab]').forEach(b => {
      b.classList.toggle('active', b.dataset.stab === tab);
    });
    this.invalidateAll();
  }

  toast(msg) {
    const el = this.els.toastBanner;
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  update(state, selTower, selHero, selObs, selEnemy, placement) {
    if (!state || !this.els.hudRoot) return;
    const lang = this.saveMgr.profile.settings.lang || 'en';
    if (lang !== this.langKey) {
      this.langKey = lang;
      this.els.sidebarTabs?.querySelectorAll('[data-stab]').forEach(b => {
        const lbl = TAB_LABELS[b.dataset.stab];
        if (lbl) b.textContent = tr(lang, lbl.en, lbl.ar);
      });
    }

    // Topbar readouts (lightweight text updates only)
    if (this.els.hudLives) this.els.hudLives.textContent = `♥ ${Math.round(state.lives)}`;
    if (this.els.hudWard) {
      this.els.hudWard.textContent = `🛡 ${Math.round(state.wardShield)}`;
      this.els.hudWard.classList.toggle('hidden', state.maxWard <= 0 && state.wardShield <= 0);
    }
    if (this.els.hudGold) this.els.hudGold.textContent = `⛃ ${Math.round(state.gold).toLocaleString()}`;
    const targetTxt = state.targetWave >= 9000 ? '∞' : state.targetWave;
    if (this.els.hudWave) this.els.hudWave.textContent = `W${state.wave}/${targetTxt}`;
    if (this.els.btnRelicDraft) {
      const hasDraft = !!(state.pendingRelicChoices && state.pendingRelicChoices.length);
      this.els.btnRelicDraft.classList.toggle('hidden', !hasDraft);
    }
    if (this.els.btnMute) {
      const muted = !!this.saveMgr.profile.settings.muted;
      const want = muted ? 'muted' : 'on';
      if (this.els.btnMute.dataset.state !== want) {
        this.els.btnMute.dataset.state = want;
        this.els.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
        this.els.btnMute.innerHTML = muted
          ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
          : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
      }
      this.els.btnMute.classList.toggle('btn-active', muted);
    }
    if (this.els.btnSpeed) {
      this.els.btnSpeed.textContent = `${state.speed}x`;
      this.els.btnSpeed.classList.toggle('btn-active', state.speed > 1);
    }
    if (this.els.btnAuto) this.els.btnAuto.classList.toggle('btn-active', state.autoWave);
    if (this.els.btnSendWave) {
      this.els.btnSendWave.disabled = state.waveActive || state.gameOver;
      const nextBoss = !state.waveActive && ((state.wave + 1) % 20 === 0 || !!state.mode.bossRush);
      if (state.waveActive) {
        this.els.btnSendWave.textContent = tr(lang, UI_TEXT.fighting.en, UI_TEXT.fighting.ar);
      } else if (state.wave === 0) {
        this.els.btnSendWave.textContent = nextBoss
          ? tr(lang, '⚠ BOSS W1', '⚠ زعيم م1')
          : tr(lang, UI_TEXT.startW1.en, UI_TEXT.startW1.ar);
      } else {
        this.els.btnSendWave.textContent = nextBoss
          ? tr(lang, `⚠ BOSS W${state.wave + 1}`, `⚠ زعيم م${state.wave + 1}`)
          : tr(lang, `▶ W${state.wave + 1}`, `▶ م${state.wave + 1}`);
      }
    }

    // Placement Banner (Android Touch Drop-and-Lock, key-diffed so clicks never swallow)
    if (this.els.placeBanner) {
      if (placement && placement.active) {
        const name = placement.isHero ? HERO_DEFS[state.heroId].name : TOWER_DEFS[placement.defId].short;
        const ok = placement.x >= 0 && canPlaceUnit(state, placement.defId, placement.x, placement.y, placement.isHero).ok;
        const pk = `${placement.defId}:${placement.isHero ? 1 : 0}:${ok ? 1 : 0}`;
        this.els.placeBanner.classList.remove('hidden');
        if (pk !== this.placeKey) {
          this.placeKey = pk;
          this.els.placeBanner.innerHTML = `
            <span>Placing <strong>${name}</strong></span>
            <button class="btn btn-go btn-sm" id="btnLockDrop" data-testid="btn-drop" ${!ok ? 'disabled' : ''}>✓ Drop</button>
            <button class="btn btn-danger btn-sm" id="btnCancelDrop" data-testid="btn-cancel-drop">✕ Cancel</button>
          `;
          this.els.placeBanner.querySelector('#btnLockDrop')?.addEventListener('click', (e) => { e.stopPropagation(); this.cb.onConfirmPlacement(); });
          this.els.placeBanner.querySelector('#btnCancelDrop')?.addEventListener('click', (e) => { e.stopPropagation(); this.cb.onCancelPlacement(); });
        }
      } else {
        this.placeKey = '';
        this.els.placeBanner.classList.add('hidden');
      }
    }

    // Boss HUD Bar
    const boss = getActiveBossHUD(state);
    if (this.els.bossBarWrap) {
      if (boss) {
        const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
        const shPct = boss.maxShield > 0 ? Math.max(0, Math.min(100, (boss.shield / boss.maxShield) * 100)) : 0;
        this.els.bossBarWrap.innerHTML = `
          <div class="boss-card" data-testid="boss-bar">
            <div class="boss-head">
              <span class="boss-name">${boss.name} • P${boss.phaseIdx + 1}: ${boss.phaseLabel}</span>
              <span class="boss-meta tabular">${boss.hp.toLocaleString()}/${boss.maxHp.toLocaleString()}${boss.aegisType ? ` • AEGIS ${boss.aegisType.toUpperCase()}` : ''}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill bar-hp" style="width:${hpPct}%"></div>
              <span class="phase-tick" style="left:66%"></span>
              <span class="phase-tick" style="left:33%"></span>
            </div>
            ${boss.maxShield > 0 ? `<div class="bar-track" style="height:5px;margin-top:3px;"><div class="bar-fill bar-shield" style="width:${shPct}%"></div></div>` : ''}
          </div>
        `;
      } else {
        this.els.bossBarWrap.innerHTML = '';
      }
    }

    // Wave Preview Strip (key-diffed & clickable -> opens 10-Wave Tactical Intel modal!)
    const wKey = `${state.wave}:${state.modeId}:${state.activeGateLane}`;
    if (this.els.waveStrip && wKey !== this.waveKey) {
      this.waveKey = wKey;
      const preview = getWavePreview(state, 3);
      this.els.waveStrip.innerHTML = preview.map(pv => `
        <div class="wave-chip" data-testid="wave-chip-${pv.wave}">
          <strong>W${pv.wave}</strong> ${pv.summary}
          ${pv.tags.length ? `<div style="color:var(--verdigris-hi);font-size:9px;">${pv.tags.join(' • ')}</div>` : ''}
        </div>
      `).join('');
      this.els.waveStrip.querySelectorAll('.wave-chip').forEach(ch => {
        ch.addEventListener('click', () => this.cb.onOpenWaveIntel?.());
      });
    }

    // Ability Dock (key-diffed by ready/sec)
    const abs = [];
    if (state.hero) {
      const hDef = HERO_DEFS[state.hero.defId];
      for (const a of hDef.abilities) {
        if (state.hero.level >= a.unlockLv) {
          abs.push({ kind: 'hero', id: a.id, name: a.name, icon: a.icon, isUlt: !!a.isUlt, cd: Math.ceil(state.hero.abCd[a.id] || 0), maxCd: a.cd });
        }
      }
    }
    for (const t of state.towers) {
      if (t.abilityId && ABILITY_META[t.abilityId]) {
        const m = ABILITY_META[t.abilityId];
        abs.push({ kind: 'tower', towerId: t.id, id: t.abilityId, name: m.name, icon: m.icon, isUlt: false, cd: Math.ceil(t.abilityCd || 0), maxCd: m.cd });
      }
    }
    const abKey = abs.map(a => `${a.kind}:${a.id}:${a.towerId || 0}:${a.cd}`).join('|');
    if (this.els.abilityDock && abKey !== this.abKey) {
      this.abKey = abKey;
      this.els.abilityDock.innerHTML = abs.map(a => `
        <button class="ability-btn ${a.isUlt ? 'ultimate' : ''}" data-ab="${a.kind}:${a.id}:${a.towerId || 0}" ${a.cd > 0 ? 'disabled' : ''}>
          ${a.cd > 0 ? `<span class="ability-cd" style="transform:scaleX(${Math.min(1, a.cd / a.maxCd)})"></span>` : ''}
          <span>${a.icon} ${a.cd > 0 ? `${a.cd}s` : a.name}</span>
        </button>
      `).join('');
      this.els.abilityDock.querySelectorAll('[data-ab]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [kind, id, tid] = btn.dataset.ab.split(':');
          if (kind === 'hero') this.cb.onHeroAbility(id);
          else this.cb.onTowerAbility(Number(tid));
        });
      });
    }

    // Map Mechanic Button
    const mech = state.map.mechanic;
    if (this.els.mapMechDock && mech) {
      const cd = Math.ceil(state.mapMechCd || 0);
      const wantTxt = `${mech.icon} ${cd > 0 ? `${cd}s` : mech.name}`;
      let btn = this.els.mapMechDock.querySelector('button');
      if (!btn) {
        this.els.mapMechDock.innerHTML = `<button class="ability-btn" data-testid="btn-map-mech" title="${mech.desc}"></button>`;
        btn = this.els.mapMechDock.querySelector('button');
        btn.addEventListener('click', () => this.cb.onMapMechanic());
      }
      if (btn.textContent !== wantTxt) btn.textContent = wantTxt;
      btn.disabled = cd > 0;
    }

    // Sidebar Active Tab
    if (this.tab === 'build') this.renderBuildTab(state, placement);
    else if (this.tab === 'inspect') this.renderInspectTab(state, selTower, selHero, selObs, selEnemy);
    else if (this.tab === 'stats') this.renderStatsTab(state);
    else this.renderGuideTab(state);
  }

  renderBuildTab(state, placement) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    const heroDef = HERO_DEFS[state.heroId];
    const heroCost = getHeroDeployCost(state, this.saveMgr);
    const affordableKey = Math.floor(state.gold / 5);
    const key = `build:${lang}:${this.shopCat}:${affordableKey}:${state.hero ? state.hero.level : 'no'}:${placement?.active ? placement.defId : 'none'}`;
    if (key === this.shopKey) return;
    this.shopKey = key;

    const cats = ['all', 'ballistics', 'elemental', 'tactical', 'construct'];
    const filtered = this.shopCat === 'all' ? TOWER_LIST : TOWER_LIST.filter(t => t.cat === this.shopCat);

    this.els.sidebarBody.innerHTML = `
      <button class="tower-card cat-hero ${placement?.active && placement.isHero ? 'selected' : ''} ${!state.hero && state.gold < heroCost ? 'disabled' : ''}" id="btnHeroCard" data-testid="shop-hero">
        <div style="display:flex;align-items:center;gap:8px;">
          <canvas class="portrait-canvas" width="38" height="38" data-hport="${state.heroId}"></canvas>
          <div>
            <div class="tower-card-name" style="text-align:left;">${heroDef.name}</div>
            <div style="font-size:10px;color:var(--ink-cream);">${state.hero ? `Lv ${state.hero.level} • Click to Inspect` : `${heroDef.role}`}</div>
          </div>
        </div>
        <span class="tower-card-cost">${state.hero ? 'ON MAP' : `${heroCost}g`}</span>
      </button>
      <div class="filter-row">
        ${cats.map(c => `<button class="filter-chip ${this.shopCat === c ? 'active' : ''}" data-cat="${c}">${c === 'all' ? `All (${TOWER_LIST.length})` : c[0].toUpperCase() + c.slice(1)}</button>`).join('')}
      </div>
      <div class="shop-grid">
        ${filtered.map(t => {
          const unlocked = this.saveMgr.isTowerUnlocked(t.id);
          const cost = getTowerBaseCost(state, t.id, this.saveMgr);
          const banned = state.mode.noRefinery && t.id === 'refinery';
          const canBuy = unlocked && !banned && state.gold >= cost;
          const rank = getMasteryRank(this.saveMgr.profile.mastery[t.id] || 0);
          return `
            <button class="tower-card cat-${t.cat} ${placement?.active && !placement.isHero && placement.defId === t.id ? 'selected' : ''} ${!canBuy ? 'disabled' : ''}" data-buy="${t.id}" data-testid="shop-tower-${t.id}" ${!unlocked || banned ? 'disabled' : ''}>
              <span class="tower-card-key">${t.hotkey}</span>
              ${rank > 0 ? `<span class="tower-card-rank">M${rank}</span>` : ''}
              <canvas class="portrait-canvas" width="38" height="38" data-tport="${t.id}"></canvas>
              <span class="tower-card-name">${t.short}</span>
              <span class="tower-card-cost">${!unlocked ? '🔒' : (banned ? 'OFF' : (cost === 0 ? 'FREE' : `${cost}g`))}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;

    this.els.sidebarBody.querySelectorAll('[data-tport]').forEach(c => paintPortrait(c, c.dataset.tport, false));
    this.els.sidebarBody.querySelectorAll('[data-hport]').forEach(c => paintPortrait(c, c.dataset.hport, true));
    this.els.sidebarBody.querySelector('#btnHeroCard')?.addEventListener('click', () => this.cb.onSelectHeroShop());
    this.els.sidebarBody.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => {
      this.shopCat = b.dataset.cat; this.shopKey = ''; this.renderBuildTab(state, placement);
    }));
    this.els.sidebarBody.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
      this.cb.onSelectTowerShop(b.dataset.buy);
    }));
  }

  renderInspectTab(state, t, h, obs, enemy) {
    if (enemy && !enemy.dead) {
      const eDef = enemy.isBoss ? BOSS_DEFS[enemy.defId] : ENEMY_DEFS[enemy.defId];
      const key = `en:${enemy.id}:${Math.round(enemy.hp / 4)}:${Math.round(enemy.shield / 4)}:${enemy.burnStacks}:${enemy.poisonStacks}:${enemy.freezeTimer > 0 ? 1 : 0}:${enemy.stunTimer > 0 ? 1 : 0}:${enemy.weakenTimer > 0 ? 1 : 0}:${enemy.aegisType || ''}`;
      if (key === this.inspKey) return;
      this.inspKey = key;
      const hpPct = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
      const shPct = enemy.maxShield > 0 ? Math.max(0, Math.min(100, (enemy.shield / enemy.maxShield) * 100)) : 0;
      const statuses = [];
      if (enemy.flying) statuses.push('Flying');
      if (enemy.stealth) statuses.push(enemy.revealedTimer > 0 ? 'Revealed' : 'Stealth');
      if (enemy.freezeTimer > 0) statuses.push('Frozen');
      else if (enemy.chillTimer > 0) statuses.push('Chilled');
      if (enemy.burnStacks > 0) statuses.push(`Burn x${enemy.burnStacks}`);
      if (enemy.poisonStacks > 0) statuses.push(`Poison x${enemy.poisonStacks}`);
      if (enemy.stunTimer > 0) statuses.push('Stunned');
      if (enemy.weakenTimer > 0) statuses.push('Weakened');
      if (enemy.aegisType) statuses.push(`Aegis: ${enemy.aegisType.toUpperCase()}`);
      const resists = Object.entries(enemy.resistances || {}).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(' • ');

      this.els.sidebarBody.innerHTML = `
        <div class="plate" style="display:flex;flex-direction:column;gap:8px;" data-testid="enemy-inspector">
          <div class="inspector-head">
            <div class="inspector-title-wrap">
              <canvas class="portrait-canvas" width="42" height="42" id="inspEnemyPort"></canvas>
              <div style="min-width:0;">
                <div class="inspector-title">${enemy.name}</div>
                <div class="inspector-sub">${enemy.isBoss ? `Major Boss • P${enemy.bossPhase + 1}` : `Tier ${eDef?.tier || 1} • ${enemy.tag}`}</div>
              </div>
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:2px;"><span>Hull HP</span><span class="tabular">${Math.round(enemy.hp).toLocaleString()} / ${enemy.maxHp.toLocaleString()}</span></div>
            <div class="bar-track" style="height:8px;"><div class="bar-fill bar-hp" style="width:${hpPct}%"></div></div>
          </div>
          ${enemy.maxShield > 0 ? `<div>
            <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:2px;"><span>Energy Shield</span><span class="tabular">${Math.round(enemy.shield).toLocaleString()} / ${enemy.maxShield.toLocaleString()}</span></div>
            <div class="bar-track" style="height:6px;"><div class="bar-fill bar-shield" style="width:${shPct}%"></div></div>
          </div>` : ''}
          <div class="stat-grid-3">
            <div class="stat-box"><div class="stat-box-k">ARMOR</div><div class="stat-box-v">${enemy.armor}</div></div>
            <div class="stat-box"><div class="stat-box-k">SPEED</div><div class="stat-box-v">${Math.round(enemy.speed)}</div></div>
            <div class="stat-box"><div class="stat-box-k">REWARD</div><div class="stat-box-v">${enemy.reward}g</div></div>
          </div>
          ${statuses.length ? `<div class="tag-row">${statuses.map(s => `<span class="tag amber">${s}</span>`).join('')}</div>` : ''}
          ${resists ? `<div style="font-size:10.5px;color:var(--ink-muted);">Resistances: <span style="color:var(--ink-ivory);">${resists}</span></div>` : ''}
          <div style="font-size:11px;color:var(--ink-cream);line-height:1.35;">${eDef?.weakness ? `<strong>Weakness:</strong> ${eDef.weakness}<br>` : ''}${eDef?.desc || ''}</div>
        </div>
      `;
      paintEnemyPortrait(this.els.sidebarBody.querySelector('#inspEnemyPort'), enemy);
      return;
    }

    if (obs && !obs.cleared) {
      const key = `obs:${obs.id}:${Math.floor(state.gold / 5)}`;
      if (key === this.inspKey) return;
      this.inspKey = key;
      const cost = Math.round(obs.cost * ((this.saveMgr.profile.talents.eco_clear || 0) > 0 ? 0.6 : 1));
      this.els.sidebarBody.innerHTML = `
        <div class="plate" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:14px;">${obs.label}</strong>
          <span style="font-size:12px;color:var(--ink-cream);">Demolish to open prime tower ground and salvage <strong>+${obs.salvageGold}g</strong>!</span>
          <button class="btn btn-primary" id="btnClearObs" ${state.gold < cost ? 'disabled' : ''}>💥 Demolish (${cost}g)</button>
        </div>
      `;
      this.els.sidebarBody.querySelector('#btnClearObs')?.addEventListener('click', () => this.cb.onClearObstacle(obs.id));
      return;
    }

    if (h) {
      const def = HERO_DEFS[h.defId];
      const nextXp = h.level < 20 ? HERO_XP_TABLE[h.level] : 1;
      const curBase = HERO_XP_TABLE[h.level - 1] || 0;
      const xpPct = h.level >= 20 ? 100 : Math.max(0, Math.min(100, ((h.xp - curBase) / Math.max(1, nextXp - curBase)) * 100));
      const lvCost = getHeroGoldLevelCost(state, h, this.saveMgr);
      const key = `hero:${h.id}:${h.level}:${Math.floor(h.xp / 20)}:${h.targetMode}:${Math.floor(state.gold / 5)}:${Math.floor(h.damage / 10)}`;
      if (key === this.inspKey) return;
      this.inspKey = key;

      this.els.sidebarBody.innerHTML = `
        <div class="plate" style="display:flex;flex-direction:column;gap:8px;" data-testid="hero-inspector">
          <div class="inspector-head">
            <div class="inspector-title-wrap">
              <canvas class="portrait-canvas" width="40" height="40" id="inspPort"></canvas>
              <div>
                <div class="inspector-title">${h.name} • Lv ${h.level}</div>
                <div class="inspector-sub">${h.title} • ${h.kills} kills • ${Math.round(h.damage).toLocaleString()} dmg</div>
              </div>
            </div>
          </div>
          <div class="bar-track"><div class="bar-fill bar-xp" style="width:${xpPct}%"></div></div>
          <div class="stat-grid-3">
            <div class="stat-box"><div class="stat-box-k">DMG</div><div class="stat-box-v">${Math.round(h.dmg)}</div></div>
            <div class="stat-box"><div class="stat-box-k">SPD</div><div class="stat-box-v">${h.rate.toFixed(1)}/s</div></div>
            <div class="stat-box"><div class="stat-box-k">RNG</div><div class="stat-box-v">${Math.round(h.range)}</div></div>
          </div>
          <div class="filter-row">
            ${TARGET_MODES.map(m => `<button class="filter-chip ${h.targetMode === m ? 'active' : ''}" data-htgt="${m}">${m}</button>`).join('')}
          </div>
          ${h.level < 20 ? `<button class="btn btn-primary" id="btnBuyHeroLv" ${state.gold < lvCost ? 'disabled' : ''}>⬆ Train Level ${h.level + 1} (${lvCost}g)</button>` : '<span class="tag amber">MAX LEVEL 20</span>'}
          <div style="font-size:10.5px;color:var(--ink-cream);display:flex;flex-direction:column;gap:4px;">
            ${def.abilities.map(a => `<div>${a.icon} <strong>${a.name}</strong> (${h.level >= a.unlockLv ? 'READY' : `Lv${a.unlockLv}`}): ${a.desc}</div>`).join('')}
          </div>
        </div>
      `;
      paintPortrait(this.els.sidebarBody.querySelector('#inspPort'), h.defId, true);
      this.els.sidebarBody.querySelectorAll('[data-htgt]').forEach(b => b.addEventListener('click', () => { h.targetMode = b.dataset.htgt; this.inspKey = ''; }));
      this.els.sidebarBody.querySelector('#btnBuyHeroLv')?.addEventListener('click', () => this.cb.onBuyHeroLevel());
      return;
    }

    if (!t) {
      const lang = this.saveMgr.profile.settings.lang || 'en';
      if (this.inspKey === `empty:${lang}`) return;
      this.inspKey = `empty:${lang}`;
      this.els.sidebarBody.innerHTML = `<div class="plate" style="text-align:center;color:var(--ink-muted);font-size:12px;">${tr(lang, UI_TEXT.inspectHint.en, UI_TEXT.inspectHint.ar)}</div>`;
      return;
    }

    const lang = this.saveMgr.profile.settings.lang || 'en';
    const def = TOWER_DEFS[t.defId];
    const asc = t.ascended || 0;
    const isT5 = Math.max(...t.tiers) >= 5;
    const refund = getSellRefund(state, t, this.saveMgr);
    const key = `tw:${lang}:${t.id}:${t.tiers.join('-')}:${asc}:${t.targetMode}:${Math.floor(state.gold / 5)}:${Math.floor(t.bankBalance || 0)}:${Math.floor(t.damage / 20)}:${t.synergies.length}:${refund}`;
    if (key === this.inspKey) return;
    this.inspKey = key;

    const synNames = t.synergies.map(id => SYNERGY_DEFS.find(s => s.id === id)?.name).filter(Boolean);
    const dmgParts = Object.entries(t.dmgBreakdown || {}).sort((a, b) => b[1] - a[1]);
    const ascCheck = isT5 ? canAscendTower(state, t, this.saveMgr) : null;
    const ascCost = isT5 && asc < 3 ? getAscendCost(state, t, this.saveMgr) : 0;

    this.els.sidebarBody.innerHTML = `
      <div class="plate" style="display:flex;flex-direction:column;gap:7px;" data-testid="tower-inspector">
        <div class="inspector-head">
          <div class="inspector-title-wrap">
            <canvas class="portrait-canvas" width="40" height="40" id="inspPort"></canvas>
            <div style="min-width:0;">
              <div class="inspector-title">${def.name} (${t.tiers.join('-')})</div>
              <div class="inspector-sub">${t.kills} kills • ${Math.round(t.damage).toLocaleString()} dmg${t.elevated ? ' • ▲ High Ground' : ''}</div>
            </div>
          </div>
          <button class="btn btn-sm btn-danger" id="btnSellTower" data-testid="btn-sell-tower" ${state.mode.noSell ? 'disabled' : ''}>Sell (+${refund}g)</button>
        </div>
        <div class="stat-grid-3">
          <div class="stat-box"><div class="stat-box-k">DMG</div><div class="stat-box-v">${Math.round(t.dmg)}</div></div>
          <div class="stat-box"><div class="stat-box-k">SPD</div><div class="stat-box-v">${t.rate.toFixed(1)}/s</div></div>
          <div class="stat-box"><div class="stat-box-k">RNG</div><div class="stat-box-v">${Math.round(t.range)}</div></div>
        </div>
        <div class="tag-row">
          <span class="tag amber">${t.dmgType.toUpperCase()}</span>
          ${asc > 0 ? `<span class="tag amber">☀ Ascended ${'I'.repeat(asc)}</span>` : ''}
          ${t.seeStealth ? '<span class="tag">Stealth Sight</span>' : ''}
          ${t.antiJam ? '<span class="tag">Anti-Jam</span>' : ''}
          ${synNames.map(n => `<span class="tag ember">⚯ ${n}</span>`).join('')}
        </div>
        <div class="filter-row">
          ${TARGET_MODES.map(m => `<button class="filter-chip ${t.targetMode === m ? 'active' : ''}" data-tgt="${m}" data-testid="tgt-${m}">${m}</button>`).join('')}
        </div>
        ${t.isBank && t.bankBalance > 0 ? `<button class="btn btn-go" id="btnCollectBank">💰 Collect Vault (${Math.round(t.bankBalance)}g)</button>` : ''}
        ${isT5 ? (asc < 3 ? `
          <button class="path-btn ${ascCheck?.ok ? 'affordable' : ''}" id="btnAscendTower" data-testid="btn-ascend-tower" style="border-color:var(--brass-hi);" ${!ascCheck?.ok ? 'disabled' : ''}>
            <div class="path-tier-row">
              <span class="path-tier-title" style="color:var(--brass-hi);">☀ Sunforge Ascend ${'I'.repeat(asc + 1)}</span>
              <span class="path-tier-cost ${ascCheck?.ok ? 'ok' : 'no'}">${ascCost.toLocaleString()}g</span>
            </div>
            <div class="path-tier-desc">+40% DMG, +18% SPD, +10% RNG, +25% Armor Pierce, Stealth & Anti-Jam</div>
          </button>
        ` : `<div class="plate" style="text-align:center;border-color:var(--brass-hi);color:var(--brass-hi);font-size:11px;font-weight:900;">☀ SUNFORGE ASCENDANCY III (MAX)</div>`) : ''}
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${def.paths.map((path, pi) => {
            const cur = t.tiers[pi];
            const nextDef = cur < 5 ? path.tiers[cur] : null;
            const check = canUpgradePath(state, t, pi, this.saveMgr);
            const cost = nextDef ? getUpgradeCost(state, t, pi, this.saveMgr) : 0;
            const isLocked = nextDef && !check.ok && !check.cost;
            return `
              <button class="path-btn ${cur >= 5 ? 'maxed' : (check.ok ? 'affordable' : (isLocked ? 'locked' : ''))}" data-upg="${pi}" data-testid="upg-path-${pi}" ${!check.ok ? 'disabled' : ''}>
                <div class="path-top">
                  <span class="path-name">${path.name}</span>
                  <div class="pip-row">${[0,1,2,3,4].map(i => `<span class="pip ${i < cur ? (i === 4 ? 'filled-t5' : 'filled') : ''}"></span>`).join('')}</div>
                </div>
                ${nextDef ? `
                  <div class="path-tier-row">
                    <span class="path-tier-title">T${cur + 1}: ${nextDef.name}</span>
                    <span class="path-tier-cost ${state.gold >= cost && !isLocked ? 'ok' : 'no'}">${isLocked ? check.reason : `${cost}g`}</span>
                  </div>
                  <div class="path-tier-desc">${nextDef.desc}</div>
                ` : `<div class="path-tier-title" style="color:var(--brass-hi)">★ APEX TIER 5 MASTERED</div>`}
              </button>
            `;
          }).join('')}
        </div>
        ${dmgParts.length ? `<div style="font-size:10px;color:var(--ink-muted);">Breakdown: ${dmgParts.map(([k, v]) => `<span style="color:${DAMAGE_META[k]?.color || '#fff'}">${DAMAGE_META[k]?.label || k} ${Math.round(v)}</span>`).join(' • ')}</div>` : ''}
      </div>
    `;

    paintPortrait(this.els.sidebarBody.querySelector('#inspPort'), t.defId, false, t.tiers, asc);
    this.els.sidebarBody.querySelectorAll('[data-tgt]').forEach(b => b.addEventListener('click', () => {
      t.targetMode = b.dataset.tgt; this.inspKey = '';
    }));
    this.els.sidebarBody.querySelectorAll('[data-upg]').forEach(b => b.addEventListener('click', () => {
      this.cb.onUpgradeTower(t, Number(b.dataset.upg));
    }));
    this.els.sidebarBody.querySelector('#btnAscendTower')?.addEventListener('click', () => this.cb.onAscendTower?.(t));
    this.els.sidebarBody.querySelector('#btnSellTower')?.addEventListener('click', () => this.cb.onSellTower(t));
    this.els.sidebarBody.querySelector('#btnCollectBank')?.addEventListener('click', () => this.cb.onCollectBank(t));
  }

  renderStatsTab(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    const relicCount = state.relics ? state.relics.length : 0;
    const key = `dps:${lang}:${state.kills}:${Math.floor(state.totalDamage / 50)}:${state.activeSynergies.length}:${state.towers.length}:${relicCount}`;
    if (key === this.dpsKey) return;
    this.dpsKey = key;

    const units = [...state.towers, ...(state.hero ? [state.hero] : [])]
      .sort((a, b) => (b.damage || 0) - (a.damage || 0))
      .slice(0, 8);
    const maxDmg = Math.max(1, units[0]?.damage || 1);
    const totalTypeDmg = Math.max(1, Object.values(state.damageByType).reduce((a, b) => a + b, 0));

    this.els.sidebarBody.innerHTML = `
      <div class="plate" style="display:flex;flex-direction:column;gap:6px;" data-testid="dps-meter">
        <div class="section-label">Live Damage Meter</div>
        ${units.length ? units.map(u => `
          <div class="dps-row">
            <div class="dps-row-head"><span>${u.isHero ? `★ ${u.name}` : u.short}</span><span class="tabular">${Math.round(u.damage || 0).toLocaleString()}</span></div>
            <div class="bar-track" style="height:6px;"><div class="bar-fill bar-dps" style="width:${Math.round(((u.damage || 0) / maxDmg) * 100)}%"></div></div>
          </div>
        `).join('') : '<span style="font-size:11px;color:var(--ink-muted)">Deploy towers to track DPS.</span>'}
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
            : '<span style="font-size:11px;color:var(--ink-muted)">Pair compatible towers within 165px!</span>'}
        </div>
      </div>
      <div class="plate">
        <div class="section-label">Bastion Relics (${relicCount}/${RELIC_DEFS.length})</div>
        <div class="tag-row" style="margin-top:5px;">
          ${relicCount
            ? state.relics.map(id => {
                const r = RELIC_DEFS.find(x => x.id === id);
                return `<span class="tag amber" title="${r?.desc || ''}">${r?.icon || '★'} ${r?.name || id}</span>`;
              }).join('')
            : '<span style="font-size:11px;color:var(--ink-muted)">Clear Wave 3 & every 10 waves to draft Relics!</span>'}
        </div>
      </div>
    `;
  }

  renderGuideTab(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    if (this.inspKey === `guide:${lang}:${state.mapId}`) return;
    this.inspKey = `guide:${lang}:${state.mapId}`;
    this.els.sidebarBody.innerHTML = `
      <div class="plate" style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;color:var(--ink-cream);">
        <div class="section-label">${state.map.name} Mechanic</div>
        <strong>${state.map.mechanic.icon} ${state.map.mechanic.name} (${state.map.mechanic.cd}s CD)</strong>
        <span>${state.map.mechanic.desc}</span>
      </div>
      <div class="plate" style="display:flex;flex-direction:column;gap:5px;font-size:11px;color:var(--ink-cream);">
        <div class="section-label">Tactical Counters</div>
        <div>• <strong>Armor</strong> → Explosive, Poison, Armor Pierce</div>
        <div>• <strong>Shields</strong> → Voltaic (2.2x), Arcane (1.25x)</div>
        <div>• <strong>Regen</strong> → Poison (blocks 80% healing)</div>
        <div>• <strong>Stealth</strong> → Radar Commander, Ranger, Assassin, Sunweaver</div>
        <div>• <strong>Jammers</strong> → Field Medic & Warden cleanse nearby towers</div>
        <div>• <strong>Ascendancy</strong> → Upgrade any Tier-5 tower to Rank I–III!</div>
      </div>
      <div class="plate" style="font-size:11px;color:var(--ink-cream);">
        <div class="section-label">Controls</div>
        <div style="margin-top:4px;">${tr(lang, UI_TEXT.guideControls.en, UI_TEXT.guideControls.ar)}</div>
      </div>
    `;
  }

  showWaveIntel(state) {
    if (!this.els.waveOverlay) return;
    const rows = getWavePreview(state, 10);
    this.els.waveOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="wave-intel-modal">
        <div class="modal-panel narrow">
          <div class="modal-header">
            <h2 style="margin:0;font-size:18px;font-weight:900;">10-Wave Tactical Intel</h2>
            <button class="btn btn-sm" id="btnCloseWaveIntel" data-testid="btn-close-intel">✕ Close</button>
          </div>
          <div class="modal-body" style="gap:7px;">
            ${rows.map(r => `
              <div class="plate" style="display:flex;justify-content:space-between;align-items:center;gap:8px;${r.bossName ? 'border-color:var(--ember);' : ''}">
                <div>
                  <strong style="font-size:12.5px;color:${r.bossName ? 'var(--brass-hi)' : 'var(--ink-ivory)'};">Wave ${r.wave}${r.bossName ? ' • BOSS' : ''}</strong>
                  <div style="font-size:11px;color:var(--ink-cream);">${r.summary}</div>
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
            <h2 style="margin:0;font-size:18px;font-weight:900;color:var(--brass-hi);">★ Choose a Bastion Relic</h2>
            <button class="btn btn-sm" id="btnCloseRelic">Later</button>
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
          <div class="modal-header"><h2 style="margin:0;font-size:18px;font-weight:900;">${tr(lang, UI_TEXT.pausedTitle.en, UI_TEXT.pausedTitle.ar)} ${state.wave}</h2></div>
          <div class="modal-body" style="gap:8px;">
            <button class="btn btn-primary btn-lg btn-block" id="pzResume">${tr(lang, UI_TEXT.resume.en, UI_TEXT.resume.ar)}</button>
            <button class="btn btn-teal btn-block" id="pzSave" data-testid="btn-save-match">${tr(lang, UI_TEXT.saveMatch.en, UI_TEXT.saveMatch.ar)}</button>
            <button class="btn btn-block" id="pzSettings">${tr(lang, UI_TEXT.settingsAudio.en, UI_TEXT.settingsAudio.ar)}</button>
            <button class="btn btn-danger btn-block" id="pzQuit">${tr(lang, UI_TEXT.quitMenu.en, UI_TEXT.quitMenu.ar)}</button>
          </div>
        </div>
      </div>
    `;
    this.els.pauseOverlay.querySelector('#pzResume')?.addEventListener('click', () => this.cb.onTogglePause());
    this.els.pauseOverlay.querySelector('#pzSave')?.addEventListener('click', () => this.cb.onSaveMatch());
    this.els.pauseOverlay.querySelector('#pzSettings')?.addEventListener('click', () => this.cb.onOpenSettings());
    this.els.pauseOverlay.querySelector('#pzQuit')?.addEventListener('click', () => this.cb.onConfirmHome());
  }

  hidePause() {
    this.els.pauseOverlay.innerHTML = '';
  }

  showEnd(state) {
    const lang = this.saveMgr.profile.settings.lang || 'en';
    const rw = state.endRewards || { xp: 0, starCores: 0 };
    const total = Math.max(1, Object.values(state.damageByType).reduce((a, b) => a + b, 0));
    this.els.endOverlay.innerHTML = `
      <div class="screen-overlay" data-testid="end-screen">
        <div class="modal-panel narrow">
          <div class="modal-header">
            <h2 style="margin:0;font-size:20px;font-weight:900;color:${state.victory ? 'var(--brass-hi)' : 'hsl(352,82%,72%)'}">${state.victory ? tr(lang, UI_TEXT.victory.en, UI_TEXT.victory.ar) : tr(lang, UI_TEXT.defeat.en, UI_TEXT.defeat.ar)}</h2>
            <span class="stat-pill stat-wave">Wave ${state.wave}</span>
          </div>
          <div class="modal-body">
            <div class="grid-3">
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
          <div class="modal-footer">
            <button class="btn" id="endMenu">${tr(lang, UI_TEXT.mainMenu.en, UI_TEXT.mainMenu.ar)}</button>
            ${state.victory ? `<button class="btn btn-teal" id="endEndless">${tr(lang, UI_TEXT.continueEndless.en, UI_TEXT.continueEndless.ar)}</button>` : ''}
            <button class="btn btn-primary" id="endRetry">${tr(lang, UI_TEXT.playAgain.en, UI_TEXT.playAgain.ar)}</button>
          </div>
        </div>
      </div>
    `;
    this.els.endOverlay.querySelector('#endMenu')?.addEventListener('click', () => this.cb.onQuitToMenu());
    this.els.endOverlay.querySelector('#endRetry')?.addEventListener('click', () => this.cb.onRestartMatch());
    this.els.endOverlay.querySelector('#endEndless')?.addEventListener('click', () => this.cb.onContinueEndless());
  }
}
