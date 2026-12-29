// SUNFORGE: BASTION PROTOCOL — One entry point for every small picture in the menus and HUD

import { WORLD } from '../config/balance.js';
import { MAPS } from '../data/maps.js';
import { TerrainRenderer } from './TerrainRenderer.js';
import { paintPortrait, paintEnemyPortrait } from './UnitRenderer.js';

const PREVIEW_W = 480;
const previews = new Map();

/** Miniature of a battlefield, painted with the same brushes as the real one and kept for the session. */
function mapPreview(id) {
  if (previews.has(id)) return previews.get(id);
  const map = MAPS.find(m => m.id === id);
  const c = document.createElement('canvas');
  c.width = PREVIEW_W; c.height = Math.round(PREVIEW_W * WORLD.HEIGHT / WORLD.WIDTH);
  const g = c.getContext('2d'), k = PREVIEW_W / WORLD.WIDTH, t = new TerrainRenderer();
  g.scale(k, k);
  t.setScale(k);
  t.time = 2.4;
  t.render(g, { map, obstacles: [], lives: 1, maxLives: 1, activeGateLane: 0, waveActive: false }, 0, { time: 2.4, quality: 'high', unitK: 1, textK: 1 });
  previews.set(id, c);
  return c;
}

/** subject format: "tower:<id>:<a-b-c>:<asc>", "hero:<id>", "enemy:<id>:<phase>", "map:<id>". */
export function paintSubject(canvas, subject) {
  const [kind, id, a, b] = subject.split(':');
  if (kind === 'map') {
    const src = mapPreview(id), g = canvas.getContext('2d');
    // Cover the card: crop the longer side evenly
    const k = Math.max(canvas.width / src.width, canvas.height / src.height), w = canvas.width / k, h = canvas.height / k;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, canvas.width, canvas.height);
  } else if (kind === 'enemy') paintEnemyPortrait(canvas, { defId: id, bossPhase: Number(a) || 0 });
  else paintPortrait(canvas, id, kind === 'hero', a ? a.split('-').map(Number) : [0, 0, 0], Number(b) || 0);
}
