// SUNFORGE: BASTION PROTOCOL v3.0 — Elemental Projectiles, Flame Puffs, Beams, Particles & Live Synergy Ghost

import { TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { canPlaceUnit } from '../engine/TowerSystem.js';

export function renderEffects(ctx, state, placement, selectedTrail = '#f5cb3b') {
  // 1. Synergy Links
  if (state.synergyLinks && state.synergyLinks.length) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.9;
    for (const l of state.synergyLinks) {
      ctx.strokeStyle = l.color;
      ctx.globalAlpha = 0.44;
      ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(l.bx, l.by); ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Hazard Pools (fire, acid, bramble)
  for (const pl of state.pools) {
    ctx.save();
    const alpha = Math.min(0.45, (pl.life / 2) * 0.40);
    ctx.fillStyle = pl.type === 'fire' ? `rgba(255,95,35,${alpha})` : (pl.type === 'acid' ? `rgba(155,240,80,${alpha})` : `rgba(80,145,65,${alpha})`);
    ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pl.type === 'fire' ? 'rgba(255,195,70,0.48)' : 'rgba(195,255,130,0.40)';
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  // 3. Mines & Caltrops
  for (const m of state.mines) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.fillStyle = '#282d36';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = m.color;
    ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 4. Gold Ingots
  for (const g of state.ingots) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.fillStyle = '#f2b830';
    ctx.strokeStyle = '#fff5c2';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-8, -5, 16, 10, 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 5. Elemental Projectiles & Expanding Flame Stream Puffs
  for (const p of state.projectiles) {
    ctx.save();
    if (p.isFlamePuff) {
      const alpha = Math.max(0.08, Math.min(0.75, p.life / Math.max(0.05, p.maxLife || 0.5)));
      const rg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
      rg.addColorStop(0, `rgba(255,245,175,${alpha})`);
      rg.addColorStop(0.5, `rgba(255,125,35,${alpha * 0.85})`);
      rg.addColorStop(1, 'rgba(200,45,15,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      const r = p.r || 4.5;
      if (p.dmgType === 'explosive') {
        // Dark-iron bomb sphere with orange fuse spark & trailing smoke ring
        ctx.fillStyle = 'rgba(255,165,65,0.28)';
        ctx.beginPath(); ctx.arc(-r * 1.1, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d3238';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f2a13b'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = '#ffdf78';
        ctx.beginPath(); ctx.arc(-r * 0.85, -r * 0.35, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (p.dmgType === 'cryo') {
        // 4-point faceted ice crystal diamond with frost outline
        ctx.fillStyle = '#d4f8ff';
        ctx.strokeStyle = '#4dc9f0';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * 1.5, 0); ctx.lineTo(0, -r * 0.85); ctx.lineTo(-r * 1.2, 0); ctx.lineTo(0, r * 0.85);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (p.dmgType === 'voltaic') {
        // Glowing golden-white plasma core with cross-spark ticks
        ctx.strokeStyle = '#ffe169'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-r * 1.3, 0); ctx.lineTo(r * 1.3, 0); ctx.moveTo(0, -r * 0.95); ctx.lineTo(0, r * 0.95); ctx.stroke();
        ctx.fillStyle = '#fffde0';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2); ctx.fill();
      } else if (p.dmgType === 'arcane') {
        // Luminous verdigris/emerald orb with trailing aura ring
        ctx.strokeStyle = 'rgba(105,240,200,0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(-r * 0.5, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#69f0c8';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8fff7';
        ctx.beginPath(); ctx.arc(r * 0.15, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else if (p.dmgType === 'thermal') {
        // Blazing ember core with bright yellow heart
        ctx.fillStyle = '#ff6a26';
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.35, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff1a6';
        ctx.beginPath(); ctx.arc(r * 0.25, 0, r * 0.44, 0, Math.PI * 2); ctx.fill();
      } else {
        // Fletched Solarian bolt with steel tip & motion streak
        ctx.strokeStyle = selectedTrail || p.color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 2.4, 0); ctx.lineTo(-r * 0.4, 0); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = selectedTrail || p.color;
        ctx.beginPath(); ctx.roundRect(-r * 1.2, -r * 0.42, r * 2.1, r * 0.84, 2); ctx.fill();
        ctx.fillStyle = '#e4ecf2';
        ctx.beginPath(); ctx.moveTo(r * 1.55, 0); ctx.lineTo(r * 0.65, -r * 0.55); ctx.lineTo(r * 0.65, r * 0.55); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  // 6. Hitscan Beams, Escalating Glow Beams & Jagged Chain Lightning
  for (const b of state.beams) {
    ctx.save();
    const alpha = Math.max(0, Math.min(1, b.life / 0.18));
    ctx.lineCap = 'round';
    const drawSeg = () => {
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      if (b.chain) {
        const steps = 4;
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          ctx.lineTo(b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 18, b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 18);
        }
      }
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    };
    if (b.glow) {
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * 2.5;
      drawSeg();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fffdf0';
      ctx.lineWidth = Math.max(1.5, b.width * 0.65);
      drawSeg();
    } else {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      drawSeg();
    }
    ctx.restore();
  }

  // 7. Expanding Rings
  for (const rg of state.rings) {
    const t = 1 - rg.life / rg.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
    ctx.strokeStyle = rg.color;
    ctx.lineWidth = Math.max(1, 3.5 * (1 - t));
    ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r * (0.28 + t * 0.72), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 8. Pop & Hit Spark Particles
  if (state.particles && state.particles.length) {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = Math.max(0, pt.life / Math.max(0.05, pt.maxLife));
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 9. Chrono-Freeze tint veil
  if (state.chronoFreezeTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(70, 210, 230, 0.14)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.restore();
  }

  // 10. Placement Ghost + Live Synergy & Aura Preview (Desktop hover + Android Touch Lock)
  if (placement && placement.active && placement.x >= 0 && placement.y >= 0) {
    const isHero = placement.isHero;
    const def = isHero ? HERO_DEFS[state.heroId] : TOWER_DEFS[placement.defId];
    if (def) {
      const check = canPlaceUnit(state, placement.defId, placement.x, placement.y, isHero);
      ctx.save();

      // Preview synergy links & commander/hero aura links BEFORE placing
      const previewBadges = [];
      if (!isHero) {
        const seenSyns = new Set();
        for (const other of state.towers) {
          const dist = Math.hypot(other.x - placement.x, other.y - placement.y);
          if (dist <= 165) {
            for (const syn of SYNERGY_DEFS) {
              const hit = (syn.pair[0] === placement.defId && syn.pair[1] === other.defId)
                       || (syn.pair[1] === placement.defId && syn.pair[0] === other.defId);
              if (!hit) continue;
              ctx.save();
              ctx.strokeStyle = syn.color;
              ctx.lineWidth = 2.4;
              ctx.setLineDash([6, 4]);
              ctx.globalAlpha = 0.85;
              ctx.beginPath(); ctx.moveTo(placement.x, placement.y); ctx.lineTo(other.x, other.y); ctx.stroke();
              ctx.restore();
              if (!seenSyns.has(syn.id)) {
                seenSyns.add(syn.id);
                previewBadges.push({ text: `⚯ ${syn.name}`, color: syn.color });
              }
            }
          }
          // Subtle gold link if within allied Commander aura range
          if (other.defId === 'commander' && dist <= (other.auraRange || 145)) {
            ctx.save();
            ctx.strokeStyle = '#f5cb3b';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 4]);
            ctx.globalAlpha = 0.65;
            ctx.beginPath(); ctx.moveTo(placement.x, placement.y); ctx.lineTo(other.x, other.y); ctx.stroke();
            ctx.restore();
          }
        }
        if (state.hero && Math.hypot(state.hero.x - placement.x, state.hero.y - placement.y) <= (state.hero.range || 145)) {
          ctx.save();
          ctx.strokeStyle = '#ffe169';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([3, 4]);
          ctx.globalAlpha = 0.55;
          ctx.beginPath(); ctx.moveTo(placement.x, placement.y); ctx.lineTo(state.hero.x, state.hero.y); ctx.stroke();
          ctx.restore();
        }
      }

      ctx.fillStyle = check.ok ? 'rgba(92,208,140,0.16)' : 'rgba(235,88,62,0.18)';
      ctx.strokeStyle = check.ok ? '#6ee69c' : '#ff6b54';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(placement.x, placement.y, Math.min(260, def.range || 120), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = check.ok ? def.color : '#8a2b20';
      ctx.beginPath(); ctx.arc(placement.x, placement.y, isHero ? 18 : (def.radius || 17), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      if (!check.ok && check.reason) {
        ctx.fillStyle = 'rgba(12,16,22,0.9)';
        ctx.beginPath(); ctx.roundRect(placement.x - 62, placement.y - 44, 124, 18, 5); ctx.fill();
        ctx.fillStyle = '#ff9d8c';
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(check.reason, placement.x, placement.y - 31);
      } else if (check.elevated) {
        ctx.fillStyle = 'rgba(12,16,22,0.9)';
        ctx.beginPath(); ctx.roundRect(placement.x - 52, placement.y - 44, 104, 18, 5); ctx.fill();
        ctx.fillStyle = '#ffe58a';
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('▲ HIGH GROUND', placement.x, placement.y - 31);
      }

      // Draw floating synergy preview badges beneath ghost
      previewBadges.slice(0, 3).forEach((b, idx) => {
        const py = placement.y + 34 + idx * 19;
        const bw = Math.max(96, b.text.length * 6.2 + 12);
        ctx.fillStyle = 'rgba(12,16,22,0.92)';
        ctx.beginPath(); ctx.roundRect(placement.x - bw / 2, py - 12, bw, 16, 5); ctx.fill();
        ctx.strokeStyle = b.color; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.font = 'bold 9.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(b.text, placement.x, py - 1);
      });

      ctx.restore();
    }
  }

  // 11. Floating Combat Text
  for (const f of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = `800 ${f.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8,12,18,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}
