// SUNFORGE: BASTION PROTOCOL — Pick a warden up from the shop, carry it above your thumb, let go to build

import { WORLD } from '../config/balance.js';

const FINGER_GAP = 64;   // css px the carried unit floats above the fingertip (a little less on the short portrait field)
const PICKUP_SLOP = 10;  // css px of travel before a press becomes a drag
const HOLD_MS = 170;     // press-and-hold also picks up, for shops long enough to scroll

/** Lift eases to 0 at the lower edge of the field, so no spot is out of reach. Always monotonic in finger position. */
export function fingerLift(clientY, rect) {
  const gap = Math.max(52, Math.min(FINGER_GAP, rect.height * 0.21));
  const t = Math.max(0, Math.min(1, (rect.bottom - clientY) / (gap * 2)));
  return gap * t * (2 - t);
}

/** Screen point to battlefield units. lifted: place above the finger. */
export function toWorld(canvas, clientX, clientY, lifted = false) {
  const rect = canvas.getBoundingClientRect();
  const y = lifted ? clientY - fingerLift(clientY, rect) : clientY;
  return {
    x: ((clientX - rect.left) / Math.max(1, rect.width)) * WORLD.WIDTH,
    y: ((y - rect.top) / Math.max(1, rect.height)) * WORLD.HEIGHT,
    pxPerUnit: rect.width / WORLD.WIDTH
  };
}

function overCanvas(canvas, x, y) {
  const r = canvas.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/**
 * Binds dragging from shop cards ([data-drag]) to the battlefield.
 * hooks: canDrag(card), onPickup(card), onCarry(world|null, over), onDrop(world), onCancel()
 */
export function bindShopDrag(shop, canvas, chip, hooks) {
  let d = null;

  const moveChip = (x, y, over) => {
    chip.classList.toggle('hidden', over);
    if (!over) chip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  const begin = (x, y) => {
    d.live = true;
    clearTimeout(d.hold);
    hooks.onPickup(d.card);
    carry(x, y);
  };
  const carry = (x, y) => {
    d.x = x; d.y = y;
    d.over = overCanvas(canvas, x, y);
    if (d.over) d.entered = true;
    moveChip(x, y - (d.touch ? FINGER_GAP * 0.8 : 0), d.over);
    hooks.onCarry(d.over ? toWorld(canvas, x, y, d.touch) : null, d.over);
  };
  const finish = (drop) => {
    const was = d; d = null;
    if (!was) return;
    clearTimeout(was.hold);
    was.unbind?.();
    chip.classList.add('hidden');
    if (!was.live) return;
    if (drop && was.over) hooks.onDrop(toWorld(canvas, was.x, was.y, was.touch));
    else hooks.onCancel();
  };

  // ---- Touch: the first move decides between scrolling the shop and carrying a unit ----
  shop.addEventListener('touchstart', (e) => {
    if (d) { if (e.touches.length > 1) finish(false); return; }
    const card = e.target.closest?.('[data-drag]');
    if (!card || e.touches.length > 1 || !hooks.canDrag(card)) return;
    const t = e.changedTouches[0], target = e.target;
    const me = d = { card, touch: true, id: t.identifier, x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, live: false, over: false };
    d.hold = setTimeout(() => { if (d === me && !me.live) me.held = true; }, HOLD_MS);
    const mine = (ev) => [...ev.changedTouches].find(q => q.identifier === me.id);
    const move = (ev) => {
      const q = mine(ev);
      if (!q || d !== me) return;
      if (me.live) { if (ev.cancelable) ev.preventDefault(); carry(q.clientX, q.clientY); return; }
      const dx = q.clientX - me.sx, dy = q.clientY - me.sy;
      if (Math.hypot(dx, dy) < PICKUP_SLOP) { if (me.held && ev.cancelable) ev.preventDefault(); return; }
      const field = canvas.getBoundingClientRect(), list = shop.getBoundingClientRect();
      const stacked = field.bottom <= list.top + 60;                       // portrait: field above the shop
      const canScroll = shop.scrollHeight - shop.clientHeight - shop.scrollTop > 4; // anything further down the list?
      const towardField = stacked ? dy < 0 && Math.abs(dy) > Math.abs(dx) * 0.6 : dx < 0 && Math.abs(dx) > Math.abs(dy) * 0.8;
      const sideways = Math.abs(dx) > Math.abs(dy);
      if (me.held || (stacked ? (towardField && !canScroll) || sideways : towardField)) {
        if (ev.cancelable) ev.preventDefault();
        begin(q.clientX, q.clientY);
      } else finish(false); // let the browser scroll
    };
    const end = (ev) => {
      if (!mine(ev) || d !== me) return;
      if (me.live && ev.cancelable) ev.preventDefault(); // no ghost click on whatever is under the finger
      finish(true);
    };
    const cancel = () => { if (d === me) finish(false); };
    // Listeners live on the touched node itself: it keeps receiving the gesture even if the shop re-renders
    target.addEventListener('touchmove', move, { passive: false });
    target.addEventListener('touchend', end, { passive: false });
    target.addEventListener('touchcancel', cancel);
    me.unbind = () => { target.removeEventListener('touchmove', move); target.removeEventListener('touchend', end); target.removeEventListener('touchcancel', cancel); };
  }, { passive: true });

  // ---- Mouse & pen ----
  shop.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || d) return;
    const card = e.target.closest?.('[data-drag]');
    if (!card || !hooks.canDrag(card)) return;
    const me = d = { card, touch: false, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, live: false, over: false };
    const move = (ev) => {
      if (ev.pointerId !== me.id || d !== me) return;
      if (me.live) carry(ev.clientX, ev.clientY);
      else if (Math.hypot(ev.clientX - me.sx, ev.clientY - me.sy) >= PICKUP_SLOP) begin(ev.clientX, ev.clientY);
    };
    const up = (ev) => { if (ev.pointerId === me.id && d === me) finish(true); };
    const cancel = (ev) => { if (ev.pointerId === me.id && d === me) finish(false); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    me.unbind = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); };
  });

  return { isDragging: () => !!d?.live, abort: () => finish(false) };
}
