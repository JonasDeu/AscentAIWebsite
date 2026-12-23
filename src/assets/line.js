// Geometric entropy of a path: H = ln(2L / c), with L = path length and
// c = perimeter of the convex hull. A straight line gives 0.
// Imported by build.mjs (static first render) and by the browser.

export const PRESETS = {
  direct: [[212, 440], [204, 392], [214, 340], [203, 288], [192, 236], [201, 184], [213, 132], [206, 78]],
  detour: [[212, 440], [170, 412], [118, 398], [96, 352], [140, 330], [122, 296], [176, 300], [244, 312],
    [300, 280], [286, 232], [318, 206], [262, 196], [276, 160], [214, 170], [170, 132], [206, 78]],
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
  return total;
}

export function convexHull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

export function entropy(points) {
  const hull = convexHull(points);
  const perimeter = pathLength([...hull, hull[0]]);
  return perimeter ? Math.max(0, Math.log((2 * pathLength(points)) / perimeter)) : 0;
}

export const toAttr = (points) => points.map((p) => p.map((n) => Math.round(n)).join(',')).join(' ');

function init(root) {
  const svg = root.querySelector('svg');
  const line = root.querySelector('[data-line]');
  const hull = root.querySelector('[data-hull]');
  const start = root.querySelector('[data-start]');
  const value = root.querySelector('[data-value]');
  const buttons = [...root.querySelectorAll('[data-preset]')];
  const format = new Intl.NumberFormat(document.documentElement.lang, {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  let points = [];
  let drawing = false;

  const render = () => {
    line.setAttribute('points', toAttr(points));
    hull.setAttribute('points', toAttr(convexHull(points)));
    start.setAttribute('cx', points[0][0]);
    start.setAttribute('cy', points[0][1]);
    value.textContent = format.format(entropy(points));
  };
  const select = (name) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === name)));
  const locate = (event) => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [Math.min(400, Math.max(0, p.x)), Math.min(480, Math.max(0, p.y))];
  };

  buttons.forEach((button) => button.addEventListener('click', () => {
    points = PRESETS[button.dataset.preset];
    select(button.dataset.preset);
    render();
  }));
  svg.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    drawing = true;
    svg.setPointerCapture(event.pointerId);
    points = [locate(event)];
    select(null);
    render();
  });
  svg.addEventListener('pointermove', (event) => {
    if (!drawing || !event.isPrimary) return;
    const next = locate(event);
    // Skip jitter: tiny pointer steps would inflate the path length.
    if (dist(points[points.length - 1], next) < 6) return;
    points.push(next);
    render();
  });
  const stop = () => { drawing = false; };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);
  root.classList.add('is-live');
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-line-widget]').forEach(init);
