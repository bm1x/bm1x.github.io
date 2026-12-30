// Procedural 3D props: chain links, first-place medals, passport, book.
import * as THREE from 'three';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
export const steel = new THREE.MeshStandardMaterial({ color: '#b9bdc4', metalness: 1, roughness: .2 });

class Stadium extends THREE.Curve {
  constructor(l, r) { super(); this.l = l; this.r = r; }
  getPoint(t, o = V(0, 0)) {
    const { l, r } = this, arc = Math.PI * r, tot = 2 * l + 2 * arc; let d = (t % 1) * tot;
    if (d < l) return o.set(-l / 2 + d, r, 0); d -= l;
    if (d < arc) { const a = Math.PI / 2 - d / r; return o.set(l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0); } d -= arc;
    if (d < l) return o.set(l / 2 - d, -r, 0); d -= l;
    const a = -Math.PI / 2 - d / r; return o.set(-l / 2 + Math.cos(a) * r, Math.sin(a) * r, 0);
  }
}
// link lies along X, outer length ~ len
export function linkGeometry(len, height, wire) {
  const r = height / 2 - wire, l = len - 2 * (r + wire);
  return new THREE.TubeGeometry(new Stadium(l, r), 56, wire, 12, true);
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const font = (px, wt = 700) => `${wt} ${px}px Bricolage, sans-serif`;
const serif = (px, wt = 400) => `${wt} ${px}px Georgia, "Times New Roman", serif`;
const data = t => { t.colorSpace = THREE.NoColorSpace; return t; };
function spaced(x, text, cx, y, gap) { // centred, letterspaced
  x.save(); x.letterSpacing = gap + 'px'; x.textAlign = 'center'; x.fillText(text, cx + gap / 2, y); x.restore();
}

/* ---------- medals: a sunburst of pleated gold around a dark iron hexagon, on a woven ribbon ---------- */
let hexMat, burst;
const rough = seed => () => ((seed = seed * 16807 % 2147483647) / 2147483647);
function sunburst() { // real folded facets, so each pleat catches the light on its own
  if (burst) return burst;
  const rnd = rough(11), n = 46, w = Array.from({ length: n }, () => .55 + rnd() * .9), sum = w.reduce((a, b) => a + b), pts = []; let a = 0;
  for (let i = 0; i < n; i++) { const d = w[i] / sum * Math.PI * 2; pts.push([a, 0], [a + d * (.38 + rnd() * .3), 1]); a += d; }
  const pos = [], tri = (...v) => v.forEach(p => pos.push(...p)), at = (p, r, s) => [Math.cos(p[0]) * r, Math.sin(p[0]) * r, s * (r > .4 ? .026 + p[1] * .024 : .028 + p[1] * .008)];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], R = .5 - (p[1] ? 0 : .006), Q = .5 - (q[1] ? 0 : .006);
    for (const s of [1, -1]) { const A = at(p, .19, s), B = at(q, .19, s), D = at(p, R, s), E = at(q, Q, s); s > 0 ? tri(A, D, E, A, E, B) : tri(A, E, D, A, B, E); }
    const D = at(p, R, 1), E = at(q, Q, 1), F = at(p, R, -1), G = at(q, Q, -1); tri(D, F, E, E, F, G); });
  burst = new THREE.BufferGeometry(); burst.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); burst.computeVertexNormals(); return burst;
}
function iron() { // brushed iron with an engraved laurel and "1st"
  if (hexMat) return hexMat;
  const N = 640, draw = (x, ink) => {
    x.save(); x.translate(N / 2, N / 2); x.fillStyle = x.strokeStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
    const leafAt = (px, py, rot, L, W) => { x.save(); x.translate(px, py); x.rotate(rot); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .3, -W, L * .75, -W * .8, L, 0); x.bezierCurveTo(L * .75, W * .8, L * .3, W, 0, 0); x.fill(); x.restore(); };
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = Math.PI / 2 - s * (.24 + i * .24), px = Math.cos(a) * 150, py = Math.sin(a) * 150 - 34, t = a - s * Math.PI / 2; leafAt(px, py, t + .5, 50, 12); leafAt(px, py, t - .5, 50, 12); }
    x.font = font(176, 750); x.fillText('1', -26, -30); x.font = font(68, 700); x.fillText('st', 50, -68);
    x.font = font(50, 700); x.letterSpacing = '4px'; x.fillText('FIRST PLACE', 2, 172); x.restore();
  };
  const map = canvasTexture(N, N, (x, w, h) => { const rnd = rough(5); x.fillStyle = '#74777d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { x.fillStyle = rnd() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; x.fillRect(rnd() * w, rnd() * h, 1.5, 8 + rnd() * 46); } x.save(); x.translate(1.5, 2); draw(x, 'rgba(255,255,255,.30)'); x.restore(); draw(x, '#26282c'); });
  const bump = data(canvasTexture(N, N, (x, w, h) => { x.fillStyle = '#bbb'; x.fillRect(0, 0, w, h); x.filter = 'blur(1px)'; draw(x, '#222'); }));
  return hexMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, metalness: .72, roughness: .44, envMapIntensity: 1.1 });
}
const pleat = new THREE.MeshStandardMaterial({ color: '#f3c873', metalness: .86, roughness: .3, envMapIntensity: 1.9, emissive: '#5a3a0c', emissiveIntensity: .35, flatShading: true });
export function makeMedal() { // origin = where the ribbon meets the top edge; the disc is 1.24 across
  const g = new THREE.Group(), d = new THREE.Group(); d.scale.setScalar(1.24); d.position.y = -.585; g.add(d); d.add(new THREE.Mesh(sunburst(), pleat));
  const R = .262, hex = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; hex[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); }
  const plate = new THREE.ExtrudeGeometry(hex, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), P = plate.attributes.position, U = plate.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / .56 + .5, P.getY(i) / .56 + .5);
  const claw = new THREE.OctahedronGeometry(.026);
  for (const s of [1, -1]) { const f = new THREE.Group(); f.rotation.y = s < 0 ? Math.PI : 0; d.add(f); const m = new THREE.Mesh(plate, iron()); m.position.z = .036; f.add(m);
    for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, c = new THREE.Mesh(claw, pleat); c.position.set(Math.cos(a) * .274, Math.sin(a) * .274, .058); c.rotation.z = a; c.scale.set(1, .8, .8); f.add(c); } }
  return g;
}
const RIBBONS = { blue: ['#0f6fc4', '#8cc4f2'], red: ['#c3231c', '#f0897f'] };
function weave(name) { // satin with tone-on-tone girder lattice and open diamonds; monogram near the medal
  const [base, line] = RIBBONS[name], W = 256, H = 1536;
  return canvasTexture(W, H, x => {
    x.fillStyle = base; x.fillRect(0, 0, W, H); x.strokeStyle = line; x.lineWidth = 2.6; x.lineJoin = 'round'; const L = (...p) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.stroke(); };
    x.globalAlpha = .72;
    for (let y0 = -128; y0 < H; y0 += 256) { // one tall diamond, girders filling the corners
      const cx = W / 2, cy = y0 + 128; L(cx, cy - 122, W - 6, cy, cx, cy + 122, 6, cy, cx, cy - 122);
      for (const sx of [1, -1]) for (const sy of [1, -1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2 - i; j++) { const X = u => cx + sx * u, Y = v => cy + sy * v, a = 128 - i * 58, b = 128 - j * 58; L(X(a - 8), Y(b - 6), X(a - 48), Y(b - 6), X(a - 8), Y(b - 46), X(a - 8), Y(b - 6)); L(X(a - 54), Y(b - 12), X(a - 54), Y(b - 48), X(a - 18), Y(b - 48), X(a - 54), Y(b - 12)); }
    }
    x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(0, 0, 4, H); x.fillRect(W - 4, 0, 4, H);
    for (let y = 0; y < H; y += 3) { x.fillStyle = y % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.05)'; x.fillRect(0, y, W, 1.5); }
    x.fillStyle = '#fff'; x.font = font(74, 750); x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '-3px'; x.fillText('BM', W / 2, H - 256);
  });
}
// A flat band folded over something at the top, falling front and back to the medal. set() lays it along a live path.
export function makeRibbon(name) {
  const D = 16, A = 10, rows = D * 2 + A + 1, cols = 6, half = .215, geo = new THREE.BufferGeometry(), pos = new Float32Array(rows * (cols + 1) * 3), uv = new Float32Array(rows * (cols + 1) * 2), idx = [];
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: weave(name), roughness: .58, sheen: .25, sheenRoughness: .5, side: THREE.DoubleSide, envMapIntensity: .7 })); mesh.frustumCulled = false;
  const p = { x: 0, y: 0 }, path = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, t * n | 0), f = t * n - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], h = k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); p.x = h('x'); p.y = h('y'); };
  // P: points from the bar down to the medal; tilt: slope of the bar; yaw: turn of the medal; k: scale; r: radius of the fold (depth), t: its height
  mesh.userData.set = (P, tilt, yaw, k, r = .33, top = .12) => {
    const n = P.length, ang = Math.atan2(P[n - 1].x - P[0].x, P[0].y - P[n - 1].y); let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    for (let q = 0; q < rows; q++) {
      let x, y, z, wa, tw, v; const front = q <= D, over = q > D && q < D + A;
      if (over) { const a = (q - D) / A * Math.PI; x = P[0].x - Math.sin(tilt) * Math.sin(a) * top * k; y = P[0].y + Math.cos(tilt) * Math.sin(a) * top * k; z = Math.cos(a) * r * k; wa = tilt; tw = 0; v = len + (q - D) / A * .5 * k; }
      else { const t = front ? 1 - q / D : (q - D - A) / D; path(P, t); const e = t * t * (3 - 2 * t), s = front ? 1 : -1; x = p.x + (front ? 0 : (1 - t) * .05 * k); y = p.y; z = s * (r * (1 - e) + .016 * e) * k; wa = tilt * (1 - Math.min(1, t * 1.6)) + ang * Math.min(1, t * 1.6); tw = yaw * e; v = front ? len * (1 - t) : len * (1 + t) + .5 * k; if (front) v = len * (1 - t); }
      const cw = Math.cos(tw), sw = Math.sin(tw), zz = z * cw, xx = x + z * sw * (tw ? 1 : 0);
      for (let c = 0; c <= cols; c++) { const u = c / cols * 2 - 1, i = q * (cols + 1) + c, bow = (1 - u * u) * .018 * k * (over ? 0 : front ? 1 : -1); pos[i * 3] = xx + u * half * k * cw * Math.cos(wa); pos[i * 3 + 1] = y + u * half * k * Math.sin(wa); pos[i * 3 + 2] = zz - u * half * k * sw + bow; uv[i * 2] = c / cols; uv[i * 2 + 1] = v / k / (half * 2) / 6; }
    }
    geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true; geo.computeVertexNormals();
  };
  return mesh;
}
export function makeMedals() { // the pair beside its section, draped over a short run of chain
  const g = new THREE.Group(), wire = linkGeometry(1.12, .66, .078); g.userData.parts = [];
  for (let i = -1; i <= 1; i++) { const m = new THREE.Mesh(wire, steel); m.position.x = i * .74; m.rotation.x = i % 2 ? 1.36 : .24; g.add(m); }
  for (const [x, len, name] of [[-.74, 1.62, 'red'], [.74, .92, 'blue']]) {
    const arm = new THREE.Group(), r = makeRibbon(name), m = makeMedal(); arm.position.x = x; arm.userData.r = 0; r.userData.set([{ x: 0, y: 0 }, { x: 0, y: -len / 2 }, { x: 0, y: -len }], 0, 0, 1); m.position.y = -len; arm.add(r, m); g.add(arm); g.userData.parts.push(arm);
  }
  return g;
}

/* ---------- passport and book ---------- */
const LEAF = 'm-90 2030 45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z';
function leaf(x, cx, cy, size, fill) { x.save(); x.translate(cx, cy); x.scale(size / 4030, size / 4030); x.fillStyle = fill; x.fill(new Path2D(LEAF)); x.restore(); }
function wrap(x, text, left, top, width, lh) {
  let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > width && line) { x.fillText(line, left, top); top += lh; line = w; } else line = t; }
  x.fillText(line, left, top); return top + lh;
}
function rounded(w, h, r, side) { // cover board; square on the spine side
  const s = new THREE.Shape(); s.moveTo(0, -h / 2); s.lineTo(w - r, -h / 2); s.quadraticCurveTo(w, -h / 2, w, -h / 2 + r); s.lineTo(w, h / 2 - r); s.quadraticCurveTo(w, h / 2, w - r, h / 2); s.lineTo(0, h / 2); s.closePath(); return s;
}
function board(w, h, r, d, front, back, edge) {
  const g = new THREE.Group(), shape = rounded(w, h, r);
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 8 }), edge));
  const face = (tex, z, flip, o) => {
    const geo = new THREE.ShapeGeometry(shape, 8), U = geo.attributes.uv, P = geo.attributes.position;
    for (let i = 0; i < U.count; i++) U.setXY(i, flip ? 1 - P.getX(i) / w : P.getX(i) / w, P.getY(i) / h + .5);
    const m = new THREE.Mesh(geo, tex.isMaterial ? tex : new THREE.MeshStandardMaterial({ map: tex, color: '#cfcfcf', roughness: o, metalness: 0, side: flip ? THREE.BackSide : THREE.FrontSide }));
    m.position.z = z; g.add(m);
  };
  if (front) face(front, d + .002, false, .55);
  if (back) face(back, -.002, true, .9);
  return g;
}
// closed booklet, spine on the left, centred on x. open(0..1) swings the cover.
function booklet({ w, h, d, r, cover, inside, page, back, edgeColor, over = .03 }) {
  const root = new THREE.Group(), b = new THREE.Group(); b.position.x = -w / 2; root.add(b);
  const edge = new THREE.MeshStandardMaterial({ color: edgeColor, roughness: .6 }), t = .022;
  const backBoard = board(w, h, r, t, null, back, edge); backBoard.position.z = -d / 2; b.add(backBoard);
  const paperEdge = canvasTexture(64, 64, (x) => { x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d9d4c6'; for (let i = 0; i < 64; i += 3) x.fillRect(0, i, 64, 1); });
  const block = new THREE.Mesh(new THREE.BoxGeometry(w - over, h - over * 2, d - t * 2), new THREE.MeshStandardMaterial({ map: paperEdge, roughness: .95 }));
  block.position.set((w - over) / 2, 0, 0); b.add(block);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w - over, h - over * 2), new THREE.MeshStandardMaterial({ map: page, color: '#d6d6d6', roughness: .95 }));
  sheet.position.set((w - over) / 2, 0, d / 2 - t + .003); b.add(sheet);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, h, 20, 1, false, Math.PI, Math.PI), edge); spine.scale.x = .45; b.add(spine);
  const hinge = new THREE.Group(); hinge.position.z = d / 2 - t; hinge.add(board(w, h, r, t, cover, inside, edge)); b.add(hinge);
  root.userData.open = k => { hinge.rotation.y = -k * 2.78; b.position.x = -w / 2 * (1 - k); };
  return root;
}

// A cover in leather or cloth with the design stamped in metal foil. `draw(x, colour)` paints the foil only.
function stamped(W, H, { base, foil, grain, draw, rough = .7, side = THREE.FrontSide }) {
  const map = canvasTexture(W, H, x => { x.fillStyle = base; x.fillRect(0, 0, W, H); grain(x, .10); draw(x, foil); });
  const orm = data(canvasTexture(W, H, x => { x.fillStyle = `rgb(0,${rough * 255 | 0},0)`; x.fillRect(0, 0, W, H); draw(x, 'rgb(0,78,255)'); }));
  const bump = data(canvasTexture(W, H, x => { x.fillStyle = '#999'; x.fillRect(0, 0, W, H); grain(x, .55); draw(x, '#4a4a4a'); }));
  return new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: 1.6, side });
}
// tight woven bookcloth: short over-and-under threads
const weft = (W, H) => (x, k) => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let j = 0; j < H; j += 4) for (let i = (j / 4 % 2) * 4; i < W; i += 8) { const q = r(); x.fillStyle = q < .5 ? `rgba(0,0,0,${k * (.5 + q)})` : `rgba(255,255,255,${k * (q - .2) * .75})`; x.fillRect(i + r() * 1.5, j, 4 + r() * 2.5, 2.4); } };
const cloth = (W, H) => (x, k) => { let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < W; i += 3) { x.fillStyle = `rgba(0,0,0,${k * (.3 + r() * .7)})`; x.fillRect(i, 0, 1.3, H); } for (let j = 0; j < H; j += 3) { x.fillStyle = r() < .5 ? `rgba(255,255,255,${k * r() * .6})` : `rgba(0,0,0,${k * r()})`; x.fillRect(0, j, W, 1.4); } };
const plain = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.BackSide });

// Belal's own crest, engraved in foil: a shield quartered for the four countries, a globe above, maple boughs either side and a name ribbon below
function crest(x, cx, cy) {
  x.save(); x.translate(cx, cy); x.lineWidth = 2.2; const line = (...p) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.stroke(); };
  const maple = (px, py, size, rot, solid) => { x.save(); x.translate(px, py); x.rotate(rot); x.scale(size / 4030, size / 4030); const l = new Path2D(LEAF); if (solid) x.fill(l); else { x.lineWidth = 2 * 4030 / size; x.stroke(l); } x.restore(); };
  // shield
  const shield = q => { x.beginPath(); x.moveTo(-70 * q, -78 * q); x.lineTo(70 * q, -78 * q); x.lineTo(70 * q, 6 * q); x.bezierCurveTo(70 * q, 52 * q, 32 * q, 80 * q, 0, 98 * q); x.bezierCurveTo(-32 * q, 80 * q, -70 * q, 52 * q, -70 * q, 6 * q); x.closePath(); };
  x.lineWidth = 3.4; shield(1.1); x.stroke(); x.lineWidth = 1.6; shield(1); x.stroke(); line(0, -78, 0, 98); line(-70, 2, 70, 2);
  maple(35, -38, 56, 0, true);                                                                   // Canada
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; x.beginPath(); x.arc(-35 + Math.cos(a) * 14, -38 + Math.sin(a) * 14, 9.5, 0, 7); x.stroke(); } x.beginPath(); x.arc(-35, -38, 6, 0, 7); x.fill(); // United Kingdom: a rose
  x.lineWidth = 3; line(-31, 66, -33, 32); x.lineWidth = 2.2; for (const [u, v] of [[-26, 10], [-22, -3], [-10, -13], [10, -13], [22, -3], [26, 10]]) { x.beginPath(); x.moveTo(-33, 32); x.quadraticCurveTo(-33 + u * .6, 24 + v, -33 + u, 34 + v); x.stroke(); } // Saudi Arabia: a palm
  line(6, 52, 24, 24, 33, 38, 44, 18, 62, 46); line(19, 32, 24, 36, 28, 31); line(39, 27, 44, 32, 49, 27); for (const y of [58, 66]) line(10, y, y < 60 ? 52 : 40, y); // Romania: the Carpathians
  // globe on a twisted wreath
  x.lineWidth = 4.5; for (let i = -3; i < 4; i++) line(i * 13 - 5, -98, i * 13 + 5, -106);
  x.lineWidth = 2; const gy = -146; x.beginPath(); x.arc(0, gy, 34, 0, 7); x.stroke(); for (const r of [13, 25]) { x.beginPath(); x.ellipse(0, gy, r, 34, 0, 0, 7); x.stroke(); } line(-34, gy, 34, gy); for (const q of [-17, 17]) line(-29, gy + q, 29, gy + q); line(0, gy - 34, 0, gy + 34);
  maple(0, -200, 38, 0, true);
  // pennants on poles, then boughs of maple
  for (const s of [1, -1]) {
    x.lineWidth = 3; line(s * 62, -92, s * 62, -190); x.beginPath(); x.moveTo(s * 62 - 5, -190); x.lineTo(s * 62, -205); x.lineTo(s * 62 + 5, -190); x.fill();
    x.lineWidth = 2; x.beginPath(); x.moveTo(s * 64, -186); x.bezierCurveTo(s * 86, -194, s * 104, -176, s * 130, -184); x.lineTo(s * 118, -164); x.lineTo(s * 130, -146); x.bezierCurveTo(s * 104, -138, s * 86, -156, s * 64, -148); x.stroke();
    for (const q of [-176, -167, -158]) { x.beginPath(); x.moveTo(s * 70, q); x.bezierCurveTo(s * 86, q - 5, s * 98, q + 5, s * 112, q); x.stroke(); }
    x.lineWidth = 3; x.beginPath(); x.moveTo(s * 20, 128); x.bezierCurveTo(s * 110, 112, s * 142, 20, s * 108, -108); x.stroke();
    for (const [u, v, z, r, f] of [[104, -112, 52, .1, 0], [142, -78, 44, .7, 1], [92, -66, 34, -.5, 1], [146, -30, 50, .9, 0], [98, -22, 30, -.4, 0], [152, 22, 44, 1.1, 1], [102, 20, 32, -.5, 1], [142, 70, 50, 1.4, 0], [90, 62, 32, -.3, 0], [108, 108, 40, 1.9, 1], [66, 92, 28, -.2, 1]]) maple(s * u, v, z, s * r, f);
    x.lineWidth = 1.5; for (const [u, v] of [[122, -52], [126, -4], [122, 46], [84, 96]]) { x.beginPath(); x.arc(s * u, v, 4, 0, 7); x.stroke(); }
  }
  // ribbon with the name set along its curve
  const R = 420, at = (a, r) => [Math.sin(a) * r, 164 - R + Math.cos(a) * r - 8], arc = (r, m) => { x.beginPath(); for (let i = -20; i <= 20; i++) { const [u, v] = at(i / 20 * m, r); x[i > -20 ? 'lineTo' : 'moveTo'](u, v); } };
  x.lineWidth = 2.4; arc(R + 17, .335); x.stroke(); arc(R - 17, .335); x.stroke();
  for (const s of [1, -1]) { const a = at(s * .335, R + 17), b = at(s * .335, R - 17); line(...a, ...b); line(...b, b[0] + s * 34, b[1] - 20, b[0] + s * 25, b[1] - 1, b[0] + s * 40, b[1] + 14, a[0], a[1] - 4); }
  x.font = font(25, 650); x.textAlign = 'center'; x.textBaseline = 'middle'; const T = 'BELAL MUKBIL', w = [...T].map(q => x.measureText(q).width + 4.5), sum = w.reduce((p, q) => p + q); let d = -sum / 2;
  [...T].forEach((q, i) => { const a = (d + w[i] / 2) / R; d += w[i]; const [u, v] = at(a, R); x.save(); x.translate(u, v + 1); x.rotate(-a); x.fillText(q, 0, 0); x.restore(); });
  x.restore();
}

export function makePassport() {
  const W = 720, H = 1008, navy = '#141829';
  const cover = stamped(W, H, { base: navy, foil: '#e0ae52', rough: .86, grain: weft(W, H), draw(x, c) {
    x.fillStyle = x.strokeStyle = c; x.lineJoin = x.lineCap = 'round'; x.textAlign = 'right';
    x.font = font(92, 380); x.letterSpacing = '5px'; x.fillText('CANADA', 661, 208); x.font = font(33, 520); x.letterSpacing = '1.5px'; x.fillText('PASSPORT', 657, 258); x.fillText('PASSEPORT', 657, 302); x.letterSpacing = '0px';
    // one unbroken line for half a maple leaf
    const L = [[219, 470], [208, 412], [274, 444], [332, 326], [394, 444], [459, 408], [423, 571], [520, 510], [542, 556], [631, 534], [606, 640], [643, 667], [480, 794], [503, 850], [458, 834]];
    x.lineWidth = 6; x.beginPath(); x.moveTo(...L[0]); for (let i = 1; i < L.length - 1; i++) x.arcTo(...L[i], ...L[i + 1], 13); x.lineTo(...L.at(-1)); x.stroke();
    crest(x, 256, 690);
    // chip symbol
    x.beginPath(); for (const [y, q] of [[883, 1], [911, -1]]) { const e = q > 0 ? y + 19 : y, f = q > 0 ? y : y + 19; x.moveTo(576, f); x.lineTo(658, f); x.lineTo(658, e); x.lineTo(633, e); x.arc(617, 906.5, 16.5, q > 0 ? -.28 : .28, q > 0 ? Math.PI + .28 : Math.PI - .28, q > 0); x.lineTo(576, e); x.closePath(); } x.fill(); x.lineWidth = 4.5; x.beginPath(); x.arc(617, 906.5, 9, 0, 7); x.stroke();
  } });
  // security paper: fine interlaced waves
  const paper = (x, tints) => { x.fillStyle = '#efeadc'; x.fillRect(0, 0, W, H); x.lineWidth = .9; tints.forEach((tint, k) => { x.strokeStyle = tint; for (let i = -12; i < 128; i++) { x.beginPath(); for (let a = 0; a <= W; a += 9) x.lineTo(a, i * 8.6 + Math.sin(a / (46 + k * 17) + i * (.11 + k * .05)) * (15 + k * 6)); x.stroke(); } }); };
  const stamp = (x, cx, cy, rot, color, name, oval) => {
    const c = document.createElement('canvas'); c.width = 560; c.height = 230; const s = c.getContext('2d'); s.translate(280, 115); s.strokeStyle = s.fillStyle = color; s.textAlign = 'center'; s.font = `500 32px Mono, monospace`; const w = s.measureText(name).width + 78;
    s.lineWidth = 4; s.beginPath(); oval ? s.ellipse(0, 0, w / 2 + 16, 74, 0, 0, 7) : s.rect(-w / 2, -58, w, 116); s.stroke();
    s.lineWidth = 1.6; s.beginPath(); oval ? s.ellipse(0, 0, w / 2 + 6, 65, 0, 0, 7) : s.rect(-w / 2 + 8, -50, w - 16, 100); s.stroke();
    s.fillText(name, 0, 11); s.lineWidth = 2; for (const y of [-26, 28]) { s.beginPath(); s.moveTo(-w * .26, y); s.lineTo(w * .26, y); s.stroke(); }
    s.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { s.fillStyle = `rgba(0,0,0,${Math.random() * .8})`; s.fillRect(Math.random() * 560 - 280, Math.random() * 230 - 115, 2.4, 1.8); } // uneven ink
    x.save(); x.translate(cx, cy); x.rotate(rot); x.globalAlpha = .82; x.globalCompositeOperation = 'multiply'; x.drawImage(c, -308, -126, 616, 253); x.restore();
  };
  const page = canvasTexture(W, H, x => {
    paper(x, ['rgba(38,62,120,.20)', 'rgba(140,60,60,.13)']);
    stamp(x, 330, 180, -.10, '#23376f', 'UNITED KINGDOM', false); stamp(x, 430, 400, .13, '#8a1f2b', 'CANADA', true);
    stamp(x, 310, 630, -.05, '#1f5a41', 'SAUDI ARABIA', false); stamp(x, 420, 845, .08, '#4a3a6e', 'ROMANIA', true);
  });
  const inside = canvasTexture(W, H, x => {
    paper(x, ['rgba(140,40,50,.18)', 'rgba(38,62,120,.12)']); leaf(x, W / 2, 330, 300, 'rgba(140,28,40,.30)');
    x.fillStyle = '#1b2036'; x.textAlign = 'left'; x.fillRect(86, 590, W - 172, 2);
    [['English', 'fluent'], ['French', 'fluent'], ['Arabic', 'conversational']].forEach(([a, b], i) => { const y = 660 + i * 92; x.font = serif(46); x.textAlign = 'left'; x.fillText(a, 90, y); x.font = `italic ${serif(32)}`; x.textAlign = 'right'; x.fillText(b, W - 90, y); x.fillRect(86, y + 30, W - 172, 1); });
  });
  return booklet({ w: 1, h: 1.4, d: .07, r: .06, cover, inside, page, back: plain(navy, .65), edgeColor: navy, over: .012 });
}

export function makeBook() {
  const W = 760, H = 1010, green = '#173a30';
  const cover = stamped(W, H, { base: green, foil: '#d9bd7c', rough: .9, grain: cloth(W, H), draw(x, c) {
    x.fillStyle = x.strokeStyle = c; x.lineWidth = 3; x.strokeRect(84, 58, W - 134, H - 116); x.lineWidth = 1.4; x.strokeRect(96, 70, W - 158, H - 140);
    const cx = 84 + (W - 134) / 2; x.font = serif(74); x.textAlign = 'center'; x.fillText('Artificial', cx, 226); x.fillText('Intelligence', cx, 312);
    // a fine line drawing of a network
    const L = [4, 6, 6, 3], pts = L.map((n, l) => Array.from({ length: n }, (_, i) => [cx - 186 + l * 124, 576 + (i - (n - 1) / 2) * 50])); x.lineWidth = 1.1;
    for (let l = 0; l < 3; l++) for (const a of pts[l]) for (const b of pts[l + 1]) { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
    for (const [a, b] of pts.flat()) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); }
    x.font = serif(32); spaced(x, 'BELAL MUKBIL', cx, 884, 6);
  } });
  const paper = x => { x.fillStyle = '#f3eee1'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(60,45,20,.20)'); g.addColorStop(.12, 'rgba(60,45,20,0)'); g.addColorStop(1, 'rgba(60,45,20,.05)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const list = (x, items, no) => { let y = 210; for (const [t, by] of items) { x.fillStyle = '#1d1b17'; x.font = serif(50); y = wrap(x, t, 96, y, W - 190, 60); x.fillStyle = '#6b6353'; x.font = `italic ${serif(34)}`; x.fillText(by, 96, y); y += 56; x.fillStyle = 'rgba(29,27,23,.35)'; x.fillRect(96, y, W - 192, 1.5); y += 96; } x.fillStyle = '#6b6353'; x.font = serif(26); x.textAlign = 'center'; x.fillText(no, W / 2, H - 64); x.textAlign = 'left'; };
  const inside = canvasTexture(W, H, x => { paper(x); list(x, [['Claude 101 and AI Fluency', 'Anthropic'], ['Claude Platform 101', 'Anthropic']], '1'); });
  const page = canvasTexture(W, H, x => { paper(x); list(x, [['Introduction to Generative AI', 'Google Cloud'], ['Model Context Protocol fundamentals', 'Hugging Face']], '2'); });
  return booklet({ w: 1.04, h: 1.4, d: .2, r: .012, cover, inside, page, back: plain(green, .9), edgeColor: green, over: .04 });
}
