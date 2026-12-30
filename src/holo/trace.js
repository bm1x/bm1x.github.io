// Turns anything drawn on a canvas into outlines, so any word in any language can become solid 3D letters.
import * as THREE from 'three';

// walk round the edge of everything drawn: marching squares on the alpha, in pixels
function loops(img) {
  const { width: w, height: h, data } = img, A = (x, y) => data[(y * w + x) * 4 + 3] / 255, next = new Map(), pt = new Map(), T = .5;
  const at = (x, y, side) => { // where the edge crosses this side of the cell
    const [x0, y0, x1, y1] = side === 0 ? [x, y, x + 1, y] : side === 1 ? [x + 1, y, x + 1, y + 1] : side === 2 ? [x, y + 1, x + 1, y + 1] : [x, y, x, y + 1], k = side % 2 ? `v${x0},${y0}` : `h${x0},${y0}`;
    if (!pt.has(k)) { const a = A(x0, y0), b = A(x1, y1), t = (T - a) / (b - a); pt.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } return k;
  };
  const CASES = [[], [[3, 2]], [[2, 1]], [[3, 1]], [[1, 0]], [[1, 0], [3, 2]], [[2, 0]], [[3, 0]], [[0, 3]], [[0, 2]], [[0, 3], [2, 1]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], []];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const c = (A(x, y) > T) * 8 + (A(x + 1, y) > T) * 4 + (A(x + 1, y + 1) > T) * 2 + (A(x, y + 1) > T) * 1; for (const [a, b] of CASES[c]) next.set(at(x, y, a), at(x, y, b)); }
  const out = []; for (const start of [...next.keys()]) { if (!next.has(start)) continue; const l = []; let k = start; while (next.has(k)) { const n = next.get(k); next.delete(k); l.push(pt.get(k)); k = n; } if (l.length > 5) out.push(l); }
  return out;
}
const area = l => { let a = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) a += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return a / 2; };
const inside = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
function thin(l, tol) { // drop points that sit on a straight line
  const half = l.length >> 1, run = p => { const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]]; while (todo.length) { const [a, b] = todo.pop(), [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, L = Math.hypot(dx, dy) || 1; let far = tol, n = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L; if (d > far) { far = d; n = i; } } if (n > 0) { keep[n] = 1; todo.push([a, n], [n, b]); } } return p.filter((_, i) => keep[i]); };
  return [...run(l.slice(0, half + 1)).slice(0, -1), ...run([...l.slice(half), l[0]]).slice(0, -1)];
}
// each separate blob of ink as a THREE.Shape with its holes, in pixels, y up, centred
export function shapes(img) {
  const all = loops(img).map(l => ({ l, a: area(l) })).filter(o => Math.abs(o.a) > 12); if (!all.length) return { list: [], w: 0, h: 0 };
  const sign = Math.sign(all.reduce((m, o) => Math.abs(o.a) > Math.abs(m.a) ? o : m).a), outer = all.filter(o => Math.sign(o.a) === sign), holes = all.filter(o => Math.sign(o.a) !== sign);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const { l } of outer) for (const [x, y] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const V = l => thin(l, .35).map(([x, y]) => new THREE.Vector2(x - (x0 + x1) / 2, (y0 + y1) / 2 - y));
  for (const o of outer) { o.shape = new THREE.Shape(V(o.l)); const xs = o.l.map(p => p[0]), ys = o.l.map(p => p[1]); o.c = [(Math.min(...xs) + Math.max(...xs)) / 2 - (x0 + x1) / 2, (y0 + y1) / 2 - (Math.min(...ys) + Math.max(...ys)) / 2]; }
  for (const q of holes) { const home = outer.filter(o => Math.abs(o.a) > Math.abs(q.a) && inside(q.l[0], o.l)).sort((a, b) => Math.abs(a.a) - Math.abs(b.a))[0]; home?.shape.holes.push(new THREE.Path(V(q.l))); }
  return { list: outer.sort((a, b) => a.c[0] - b.c[0]), w: x1 - x0, h: y1 - y0 };
}
