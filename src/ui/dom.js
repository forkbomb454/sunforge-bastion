// Updates the page in place. Buttons keep their identity, so a redraw never loses a tap.

const tpl = typeof document !== 'undefined' ? document.createElement('template') : null;

function syncAttrs(a, b) {
  const canvas = a.nodeName === 'CANVAS';
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) {
    if (b.hasAttribute(name)) continue;
    if (canvas && (name === 'width' || name === 'height')) continue; // resizing would wipe the picture
    a.removeAttribute(name);
  }
}

function sync(host, next) {
  const want = [...next.childNodes];
  want.forEach((n, i) => {
    const o = host.childNodes[i];
    if (!o) { host.appendChild(n); return; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.nodeType === 1 && (o.dataset.k || '') !== (n.dataset.k || ''))) { host.replaceChild(n, o); return; }
    if (n.nodeType === 1) { syncAttrs(o, n); if (n.nodeName !== 'CANVAS') sync(o, n); }
    else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
  while (host.childNodes.length > want.length) host.lastChild.remove();
}

/** Makes host's content match html, touching only what differs. Elements with a different data-k are replaced whole. */
export function morph(host, html) {
  if (!host || host._html === html) return false;
  host._html = html;
  tpl.innerHTML = html;
  sync(host, tpl.content);
  return true;
}

/** Text update that skips the DOM when nothing changed. */
export function setText(el, text) {
  if (el && el._text !== text) { el._text = text; el.textContent = text; }
}

/**
 * Sizes each canvas[data-paint] to the screen's real pixels and repaints it only when its subject changes.
 * budgetMs spreads heavy pictures over several frames so opening a dialog never stalls.
 */
export function paintCanvases(root, paint, budgetMs = Infinity) {
  if (!root) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1), start = performance.now();
  for (const c of root.querySelectorAll('canvas[data-paint]')) {
    const w = c.clientWidth || 44, h = c.clientHeight || w;
    const key = `${c.dataset.paint}@${w}x${h}`;
    if (c._painted === key) continue;
    if (performance.now() - start > budgetMs) { requestAnimationFrame(() => paintCanvases(root, paint, budgetMs)); return; }
    c._painted = key;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    paint(c, c.dataset.paint);
  }
}

const svg = (body, fill = false) => `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'}>${body}</svg>`;
/** Drawn here rather than typed as symbols, so no phone font can turn them into empty boxes. */
export const ICON = {
  home: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'),
  heart: svg('<path d="M12 20.5C5 15.6 2.5 12 2.5 8.4 2.5 5.6 4.6 3.6 7.2 3.6c1.9 0 3.7 1 4.8 2.8 1.1-1.8 2.9-2.8 4.8-2.8 2.6 0 4.7 2 4.7 4.8 0 3.6-2.5 7.2-9.5 12.1z"/>', true),
  ward: svg('<path d="M12 2.5 20 5.6v5.6c0 5-3.3 8.6-8 10.3-4.7-1.7-8-5.3-8-10.3V5.6z"/>', true),
  coin: svg('<circle cx="12" cy="12" r="9.5"/><path d="M12 6.4 13.7 10l3.9.5-2.9 2.7.8 3.9L12 15.2l-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="#7a4a06"/>', true),
  flag: svg('<path d="M5 21.5v-19"/><path d="M5 4h13.5l-3.6 4.2 3.6 4.3H5" fill="currentColor"/>'),
  play: svg('<path d="M7 4.2v15.6L20 12z"/>', true),
  skull: svg('<path d="M12 2.5c-5.2 0-8.7 3.5-8.7 8 0 2.7 1.3 4.8 3.4 6.2v3.1c0 .9.7 1.7 1.7 1.7h7.2c1 0 1.7-.8 1.7-1.7v-3.1c2.1-1.4 3.4-3.5 3.4-6.2 0-4.5-3.5-8-8.7-8zM8.6 13.4a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6.8 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM10.7 17.4l1.3-2.6 1.3 2.6z" fill-rule="evenodd"/>', true),
  auto: svg('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.6"/><path d="M20 3.8v4.8h-4.8"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.4"/><path d="M4 20.2v-4.8h4.8"/>'),
  pause: svg('<rect x="5.5" y="4" width="4.6" height="16" rx="1.4"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.4"/>', true),
  soundOn: svg('<path d="M11 5 6.4 9H3v6h3.4L11 19z" fill="currentColor"/><path d="M15.4 8.6a5 5 0 0 1 0 6.8"/><path d="M18.6 5.6a9.4 9.4 0 0 1 0 12.8"/>'),
  soundOff: svg('<path d="M11 5 6.4 9H3v6h3.4L11 19z" fill="currentColor"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  check: svg('<path d="m4.5 12.8 5 5L19.8 7"/>'),
  left: svg('<path d="M15 4.5 7.500 12l7.500 7.500"/>'),
  right: svg('<path d="M9 4.500 16.500 12 9 19.500"/>'),
  info: svg('<path d="M12 10.500V19"/><path d="M12 5.200v.1"/>'),
  close: svg('<path d="m6 6 12 12"/><path d="M18 6 6 18"/>'),
  trophy: svg('<path d="M6.5 3h11v2.2H21v2.5c0 2.7-1.9 4.7-4.4 5-.8 1.5-2 2.5-3.3 2.9v2.6h3.2V21h-9v-2.8h3.2v-2.6c-1.3-.4-2.5-1.4-3.3-2.9C4.9 12.4 3 10.4 3 7.7V5.2h3.5zm0 4.6H5.2c0 1.3.5 2.2 1.5 2.6-.1-.8-.2-1.7-.2-2.6zm11 0c0 .9-.1 1.8-.2 2.6 1-.4 1.5-1.3 1.5-2.6z" fill-rule="evenodd"/>', true),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.5 4 5.5 4 9s-1.3 6.5-4 9c-2.7-2.5-4-5.5-4-9s1.3-6.5 4-9z"/>'),
  // Tower families
  ballistics: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>'),
  elemental: svg('<path d="M12.6 2.2c.6 3.5-1.5 5-2.9 7.1C8.6 11 6 12.7 6 16a6 6 0 0 0 12 0c0-2.5-1-4.3-2.3-5.8-.3 1.3-1 2.1-1.9 2.5.5-3.9-.2-7.6-1.2-10.5z"/>', true),
  tactical: svg('<path d="M12 2.6l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.6 9.4l6.6-.8z"/>', true),
  construct: svg('<path d="M10.3 2.5h3.4l.6 2.8 1.9 1.1 2.7-.9 1.7 3-2.1 1.9v2.2l2.1 1.9-1.7 3-2.7-.9-1.9 1.1-.6 2.8h-3.4l-.6-2.8-1.9-1.1-2.7.9-1.7-3 2.1-1.9v-2.2L3.4 8.5l1.7-3 2.7.9 1.9-1.1zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z" fill-rule="evenodd"/>', true),
  link: svg('<path d="M9.5 14.5l5-5"/><path d="M8 11 5.6 13.4a3.5 3.5 0 0 0 5 5L13 16"/><path d="M16 13l2.4-2.4a3.5 3.5 0 0 0-5-5L11 8"/>'),
  lock: svg('<path d="M6 10.5V8a6 6 0 0 1 12 0v2.5h.6c.8 0 1.4.6 1.4 1.4v7.7c0 .8-.6 1.4-1.4 1.4H5.4c-.8 0-1.4-.6-1.4-1.4v-7.7c0-.8.6-1.4 1.4-1.4zm2.6 0h6.8V8a3.4 3.4 0 0 0-6.8 0z" fill-rule="evenodd"/>', true)
};
