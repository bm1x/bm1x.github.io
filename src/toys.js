// Two keychains that are just for fun: a GT3 race car and a caped minifigure. Everything is modelled and painted here in code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { steel } from './objects.js';

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const lerpAt = pts => x => { // smooth curve through [x, y] pairs, x descending or ascending
  const p = pts[0][0] < pts[pts.length - 1][0] ? pts : [...pts].reverse(); if (x <= p[0][0]) return p[0][1]; if (x >= p[p.length - 1][0]) return p[p.length - 1][1];
  let i = 0; while (p[i + 1][0] < x) i++; const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], h = c[0] - b[0], t = (x - b[0]) / h;
  const m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1;
};
const mesh = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (w, h, d, r = .01) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/* ================= race car. +x is the nose, +y up, +z the car's right ================= */
const PX = 900, SW = 1800, SIDE = 540, PLAN = 810, WHEELS = [[.60, .165], [-.57, .165]], R = .165;
const C = { sky: '#22a7e0', navy: '#26359a', red: '#d8391f', white: '#eef0f2', body: '#0c0d0f', glass: '#30343a', seam: '#2e3136' };
function livery() {
  return canvas(SW, SIDE * 2 + PLAN, x => {
    x.fillStyle = C.body; x.fillRect(0, 0, SW, SIDE * 2 + PLAN);
    for (const right of [true, false]) {
      x.save(); x.beginPath(); x.rect(0, right ? 0 : SIDE, SW, SIDE); x.clip(); x.translate(0, right ? SIDE : SIDE * 2);
      const X = v => (right ? v + 1 : 1 - v) * PX, Y = v => -v * PX;
      const poly = (pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); x.fillStyle = fill; x.fill(); };
      const line = (pts, w = 3, c = C.seam) => { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
      const fade = (a, b, c1, c2) => { const g = x.createLinearGradient(X(a), 0, X(b), 0); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; };
      if (right) { // red at the front, light blue towards the back
        poly([[.44, .37], [.36, .37], [.32, .10], [.40, .10]], C.red); poly([[.24, .345], [-.10, .345], [-.18, .27], [.17, .27]], C.red);
        poly([[-.06, .375], [-.36, .375], [-.52, .27], [-.18, .27]], C.navy); poly([[-.34, .40], [-.66, .40], [-.74, .33], [-.46, .33]], C.sky); poly([[-.72, .37], [-.92, .38], [-.96, .34], [-.78, .32]], C.sky);
      } else { // white by the wheel, then light blue, navy and a red fade
        poly([[.46, .38], [.40, .38], [.32, .22], [.32, .10], [.385, .10], [.385, .21]], C.white); poly([[.42, .39], [.16, .39], [.16, .365], [.40, .365]], C.white);
        poly([[.12, .375], [-.06, .375], [-.02, .28], [.16, .28]], C.sky); poly([[-.06, .375], [-.24, .375], [-.18, .30], [-.03, .30]], C.navy); poly([[-.20, .39], [-.52, .40], [-.42, .29], [-.16, .30]], fade(-.2, -.52, C.red, 'rgba(216,57,31,0)'));
      }
      // number plate and lettering
      const nx = right ? .245 : .225; x.fillStyle = C.body; x.fillRect(X(nx) - 38, Y(.285), 76, 86); x.strokeStyle = C.white; x.lineWidth = 4; x.strokeRect(X(nx) - 38, Y(.285), 76, 86); x.fillStyle = C.white; x.font = '700 72px Bricolage, sans-serif'; x.textAlign = 'center'; x.fillText('2', X(nx), Y(.213));
      x.font = 'italic 700 30px Bricolage, sans-serif'; x.fillStyle = C.white; x.fillText('M4 GT3', X(.06), Y(.235)); x.fillStyle = C.red; x.fillRect(X(.06) - 54, Y(.222), 108, 5);
      // side windows, door and panel seams, handle, fuel cap, fender vent
      poly([[.235, .415], [.06, .525], [-.16, .545], [-.36, .52], [-.55, .43], [-.42, .405]], C.glass); line([[-.17, .41], [-.19, .545]], 12, C.body); line([[.235, .415], [.06, .525], [-.16, .545], [-.36, .52], [-.55, .43], [-.42, .405], [.235, .415]], 4, '#4a4e55');
      line([[.20, .40], [.18, .13], [-.28, .12], [-.36, .22], [-.27, .40]]); line([[.40, .13], [-.36, .115]]); line([[-.36, .22], [-.40, .385]]);
      x.fillStyle = '#50555d'; x.beginPath(); x.roundRect(X(-.17) - 34, Y(.338), 68, 15, 7); x.fill(); x.beginPath(); x.arc(X(-.62), Y(.46), 13, 0, 7); x.lineWidth = 3; x.strokeStyle = '#60656d'; x.stroke();
      for (let i = 0; i < 5; i++) line([[.50 - i * .024, .375], [.482 - i * .024, .345]], 5, '#41454c'); poly([[-.34, .30], [-.39, .33], [-.42, .22], [-.385, .20]], '#000');
      // lights wrap round the corners
      poly([[.985, .285], [.86, .315], [.84, .29], [.975, .255]], '#aeb6c2'); poly([[-.985, .375], [-.86, .385], [-.87, .345], [-.985, .34]], '#7d1016');
      // wheel openings
      x.globalCompositeOperation = 'destination-out'; for (const [a, b] of WHEELS) { x.beginPath(); x.arc(X(a), Y(b), .192 * PX, 0, 7); x.fill(); } x.restore();
    }
    // plan view: u along the car, v across it (car's left at the top)
    x.save(); x.translate(0, SIDE * 2); const X = v => (v + 1) * PX, Z = v => (v + .45) * PX;
    const poly = (pts, fill, m) => { for (const s of m ? [1, -1] : [1]) { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Z(b * s))); x.closePath(); x.fillStyle = fill; x.fill(); } };
    const line = (pts, w = 3, c = C.seam, m) => { for (const s of m ? [1, -1] : [1]) { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Z(b * s))); x.lineWidth = w; x.strokeStyle = c; x.stroke(); } };
    // bonnet stripes: white on the left, light blue and red on the right
    poly([[.40, -.10], [.40, -.30], [.46, -.42], [.52, -.42], [.47, -.27], [.47, -.13], [.74, -.20], [.94, -.31], [.94, -.27], [.76, -.155]], C.white);
    poly([[.38, .05], [.38, .13], [.62, .20], [.90, .07], [.90, .02], [.62, .125]], C.sky); poly([[.40, .22], [.40, .32], [.60, .38], [.80, .33], [.76, .28], [.60, .30]], C.red); poly([[.70, .20], [.80, .15], [.88, .22], [.78, .27]], C.navy);
    // bonnet vents
    for (const s of [1, -1]) { poly([[.50, .10 * s], [.50, .245 * s], [.66, .215 * s], [.66, .115 * s]], '#000'); for (let i = 0; i < 4; i++) line([[.53 + i * .035, .112 * s], [.53 + i * .035, .235 * s]], 5, '#3a3e45'); line([[.50, .10 * s], [.50, .245 * s], [.66, .215 * s], [.66, .115 * s], [.50, .10 * s]], 4, '#4a4e55'); }
    line([[.36, .36], [.92, .33]], 3, C.seam, 1); for (const s of [1, -1]) { x.beginPath(); x.arc(X(.86), Z(.13 * s), 9, 0, 7); x.fillStyle = '#6b7078'; x.fill(); }
    // glass: windscreen, wiper, sun strip, rear window with louvres
    poly([[.375, .30], [.375, -.30], [.35, -.33], [.085, -.255], [.065, 0], [.085, .255], [.35, .33]], C.glass); poly([[.13, .27], [.13, -.27], [.075, -.255], [.055, 0], [.075, .255]], '#15171a'); line([[.36, .02], [.23, -.20]], 6, '#0a0b0c');
    x.save(); x.translate(X(.098), Z(0)); x.rotate(Math.PI / 2); x.font = '700 34px Bricolage, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#d5d9df'; x.fillText('M Motorsport', 8, 11); [C.sky, C.navy, C.red].forEach((c, i) => { x.fillStyle = c; x.fillRect(-138 + i * 10, -12, 7, 24); }); x.restore();
    poly([[-.42, .235], [-.42, -.235], [-.70, -.255], [-.74, 0], [-.70, .255]], C.glass); for (const s of [1, -1]) for (let i = 0; i < 6; i++) line([[-.47 - i * .035, .20 * s], [-.45 - i * .035, .245 * s]], 5, '#0a0b0c');
    // roof hatch, seams, boot
    line([[-.06, .10], [-.06, -.10], [-.24, -.10], [-.24, .10], [-.06, .10]]); line([[-.15, -.10], [-.15, .10]]); line([[-.02, .23], [-.38, .22]], 3, C.seam, 1); line([[-.76, .36], [-.76, -.36]]); line([[-.80, .10], [-.93, .09], [-.93, -.09], [-.80, -.10]], 3);
    x.restore();
  });
}
function loft(stations, section, close) { // grid of rings along x -> triangles, painted by the direction each faces
  const n = 72, g = new THREE.BufferGeometry(), pos = [], idx = [];
  for (const s of stations) for (let j = 0; j <= n; j++) pos.push(...section(s, j / n));
  for (let i = 0; i < stations.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (close) { const N = g.attributes.normal; for (let i = 0; i < stations.length; i++) { const a = i * (n + 1), b = a + n; const v = [0, 1, 2].map(k => N.getComponent(a, k) + N.getComponent(b, k)), l = Math.hypot(...v) || 1; for (const q of [a, b]) N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } }
  const f = g.toNonIndexed(), P = f.attributes.position, uv = new Float32Array(P.count * 2), H = SIDE * 2 + PLAN, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const mid = (a.z + b.z + c.z) / 3; b.sub(a); c.sub(a); b.cross(c).normalize(); const under = close && b.y < -.5;
    const plan = Math.abs(b.z) < (close ? .62 : .5);
    for (let k = 0; k < 3; k++) { const x = P.getX(i + k), y = P.getY(i + k), z = P.getZ(i + k); uv[(i + k) * 2] = !plan && mid < 0 ? (1 - x) / 2 : (x + 1) / 2; if (under) { uv[(i + k) * 2] = .5; uv[(i + k) * 2 + 1] = 1 - (SIDE * 2 + PLAN - 4) / H; continue; } uv[(i + k) * 2 + 1] = 1 - (plan ? SIDE * 2 + (z + .45) * PX : (mid > 0 ? SIDE : SIDE * 2) - y * PX) / H; }
  }
  f.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return f;
}
const sup = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), 2 / e);

export function makeCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ map: livery(), roughness: .36, clearcoat: 1, clearcoatRoughness: .08, alphaTest: .5, side: THREE.DoubleSide });
  const satin = new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .42, metalness: .1 }), dark = new THREE.MeshStandardMaterial({ color: '#050506', roughness: .9 }), rubber = new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .75 }), rim = new THREE.MeshStandardMaterial({ color: '#5a6072', roughness: .32, metalness: .65 }), chrome = new THREE.MeshStandardMaterial({ color: '#cfd3d9', metalness: 1, roughness: .2 });
  const top = lerpAt([[1.0, .235], [.97, .275], [.88, .312], [.7, .338], [.45, .368], [.2, .388], [-.3, .398], [-.7, .412], [-.9, .418], [-.98, .40], [-1.0, .37]]), wide = lerpAt([[1.0, .27], [.97, .335], [.9, .385], [.76, .425], [.6, .437], [.42, .425], [.2, .402], [-.2, .402], [-.42, .428], [-.57, .442], [-.75, .432], [-.9, .405], [-.97, .385], [-1.0, .35]]), low = lerpAt([[1, .12], [.95, .08], [.8, .065], [-.8, .075], [-.95, .11], [-1, .15]]);
  const xs = [1.004, ...Array.from({ length: 97 }, (_, i) => 1 - i / 48), -1.004];
  mesh(car, loft(xs, (x, t) => {
    const cap = Math.abs(x) > 1 ? .001 : 1, q = Math.max(-1, Math.min(1, x)), a = t * Math.PI * 2 - Math.PI / 2, y0 = low(q), y1 = top(q), w = wide(q), s = sup(Math.sin(a), 4.2), c = sup(Math.cos(a), 4.6);
    let y = (y0 + y1) / 2 + s * (y1 - y0) / 2 * cap; const z = c * w * cap * (1 - .05 * Math.max(0, s));
    if (s > .5 && cap === 1) { const u = Math.abs(z); if (q > .38) y += .014 * Math.exp(-(((u - .09) / .035) ** 2)) + .020 * Math.exp(-(((u - .36) / .06) ** 2)) * Math.exp(-(((q - .62) / .22) ** 2)); else if (q < -.35) y += .022 * Math.exp(-(((u - .37) / .06) ** 2)) * Math.exp(-(((q + .57) / .2) ** 2)); }
    return [q + (cap === 1 ? 0 : Math.sign(x) * .004), y, z];
  }, true), paint);
  // cabin
  const roof = lerpAt([[.39, .372], [.33, .405], [.22, .468], [.10, .528], [0, .556], [-.15, .566], [-.32, .556], [-.5, .516], [-.68, .458], [-.82, .418], [-.9, .40]]), cw = lerpAt([[.39, .345], [.2, .365], [-.2, .372], [-.5, .36], [-.75, .33], [-.9, .30]]);
  mesh(car, loft(Array.from({ length: 70 }, (_, i) => .39 - i / 69 * 1.29), (x, t) => { const a = t * Math.PI, h = roof(x) - .36, s = Math.pow(Math.sin(a), 2 / 3.4), c = sup(Math.cos(a), 3.2); return [x, .36 + h * s, c * cw(x) * (1 - .24 * s * Math.min(1, h / .19))]; }), paint);
  mesh(car, box(1.7, .16, .56, .02), dark, 0, .17, 0);
  // arches and wheels
  const tyre = new THREE.LatheGeometry([[.112, -.055], [.150, -.058], [.162, -.048], [R, -.03], [R, .03], [.162, .048], [.150, .058], [.112, .055]].map(p => new THREE.Vector2(...p)), 56), spoke = box(.098, .021, .024, .006), arch = new THREE.TorusGeometry(.196, .014, 10, 48, Math.PI * 1.06);
  for (const [wx, wy] of WHEELS) for (const s of [1, -1]) {
    mesh(car, arch, satin, wx, wy, s * (wx > 0 ? .418 : .424), 0, 0, -.09);
    const w = new THREE.Group(); w.position.set(wx, wy, s * .368); if (s < 0) w.rotation.y = Math.PI; car.add(w);
    mesh(w, tyre, rubber, 0, 0, 0, Math.PI / 2); mesh(w, new THREE.CylinderGeometry(.113, .113, .05, 40), dark, 0, 0, 0, Math.PI / 2); mesh(w, new THREE.TorusGeometry(.115, .008, 10, 48), rim, 0, 0, .05);
    for (let i = 0; i < 5; i++) for (const d of [-.17, .17]) { const a = i / 5 * Math.PI * 2 + d, h = new THREE.Group(); h.rotation.z = a; w.add(h); mesh(h, spoke, rim, .062, -Math.sign(d) * .012, .042, 0, .10, -d * .7); }
    mesh(w, new THREE.CylinderGeometry(.026, .03, .02, 24), rim, 0, 0, .05, Math.PI / 2); mesh(w, new THREE.CylinderGeometry(.012, .012, .01, 6), chrome, 0, 0, .063, Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .63; mesh(w, new THREE.SphereGeometry(.004, 8, 6), chrome, Math.cos(a) * .021, Math.sin(a) * .021, .061); }
  }
  // nose: twin grille, badge, intakes, lights, splitter, canards, tow strap
  const rr = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const frame = (w, h, r, t) => { const s = rr(w, h, r); s.holes.push(new THREE.Path(rr(w - t * 2, h - t * 2, r * .7).getPoints(8).reverse())); return new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .004, bevelSegments: 2, curveSegments: 8 }); };
  const nose = new THREE.Group(); nose.position.set(1.0, .19, 0); nose.rotation.set(0, Math.PI / 2, 0); car.add(nose); const lip = new THREE.MeshStandardMaterial({ color: '#4b5058', metalness: .7, roughness: .3 });
  for (const s of [1, -1]) {
    mesh(nose, frame(.088, .165, .026, .009), lip, s * .050, .0, .002, -.10, 0, s * -.05); mesh(nose, new THREE.ShapeGeometry(rr(.08, .155, .02)), dark, s * .050, 0, .006, -.10, 0, s * -.05); for (let i = 0; i < 4; i++) mesh(nose, box(.004, .14, .006, .001), satin, s * (.024 + i * .017), 0, .009, -.10);
    mesh(nose, frame(.13, .062, .016, .007), satin, s * .195, -.055, -.028, 0, s * .32); mesh(nose, new THREE.ShapeGeometry(rr(.12, .052, .012)), dark, s * .195, -.055, -.022, 0, s * .32); for (let i = 0; i < 2; i++) mesh(nose, box(.12, .003, .004, .001), lip, s * .195, -.065 + i * .02, -.016, 0, s * .32);
    // headlights: smoked lens, two light bars
    mesh(car, box(.075, .034, .13, .012), new THREE.MeshPhysicalMaterial({ color: '#20242b', roughness: .1, clearcoat: 1 }), .945, .272, s * .262, 0, s * -.55, .28); for (const o of [0, 1]) mesh(car, box(.012, .008, .040, .003), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#cfe2ff', emissiveIntensity: .9 }), .982 - o * .032, .278, s * (.225 + o * .058), 0, s * -.55);
    for (const o of [0, 1]) mesh(car, box(.07, .006, .035, .002), satin, .90 - o * .05, .13 + o * .05, s * .40, .15 * s, 0, .25);
    // mirrors, sills, side exhaust
    mesh(car, box(.03, .008, .06, .003), satin, .235, .405, s * .39, s * -.3); const m = mesh(car, new THREE.SphereGeometry(.04, 20, 14), satin, .235, .425, s * .435); m.scale.set(.75, .7, 1); mesh(car, box(.004, .032, .05, .002), chrome, .204, .426, s * .435);
    mesh(car, box(.80, .022, .06, .008), satin, .01, .068, s * .405); mesh(car, new THREE.CylinderGeometry(.018, .018, .05, 20, 1, true), chrome, -.18, .095, s * .425, Math.PI / 2);
    // tail lights and bumper outlets
    mesh(car, box(.018, .022, .20, .006), new THREE.MeshStandardMaterial({ color: '#8c1019', emissive: '#b30d18', emissiveIntensity: .55, roughness: .2 }), -.992, .362, s * .235, 0, s * .10); mesh(car, box(.02, .07, .035, .008), dark, -.985, .235, s * .31);
    // wing: swan-neck posts and end plates
    const neck = new THREE.Shape(); neck.moveTo(-.80, .40); neck.quadraticCurveTo(-.84, .66, -.95, .70); neck.lineTo(-1.03, .69); neck.lineTo(-1.03, .665); neck.quadraticCurveTo(-.90, .66, -.90, .40); mesh(car, new THREE.ExtrudeGeometry(neck, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }), satin, 0, 0, s * .20 - .006);
    mesh(car, box(.19, .085, .012, .005), satin, -1.02, .645, s * .455); for (let i = 0; i < 2; i++) mesh(car, new THREE.SphereGeometry(.006, 8, 6), chrome, -.99 - i * .025, .70, s * .20);
  }
  mesh(nose, new THREE.CylinderGeometry(.021, .021, .008, 32), lip, 0, .097, -.012, Math.PI / 2 - .5); mesh(nose, new THREE.CircleGeometry(.018, 32), new THREE.MeshStandardMaterial({ color: '#e8ebef', roughness: .3 }), 0, .099, -.007, -.5);
  const flat = new THREE.Shape(); flat.moveTo(.70, -.42); flat.quadraticCurveTo(1.0, -.42, 1.06, -.16); flat.quadraticCurveTo(1.075, 0, 1.06, .16); flat.quadraticCurveTo(1.0, .42, .70, .42); flat.closePath(); mesh(car, new THREE.ExtrudeGeometry(flat, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 24 }), satin, 0, .062, 0, Math.PI / 2);
  mesh(car, box(.03, .012, .05, .004), new THREE.MeshStandardMaterial({ color: C.red, roughness: .6 }), 1.03, .085, .13);
  const foil = new THREE.Shape(); foil.moveTo(.085, 0); foil.quadraticCurveTo(.05, .028, -.09, .040); foil.quadraticCurveTo(.02, .004, .085, 0); mesh(car, new THREE.ExtrudeGeometry(foil, { depth: .90, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 16 }), satin, -1.01, .645, -.45); mesh(car, box(.014, .02, .90, .003), satin, -1.098, .692, 0);
  // tail: plate recess, outlet, diffuser fins, tow eye
  mesh(car, box(.02, .05, .26, .008), dark, -.99, .295, 0); mesh(car, box(.10, .05, .56, .01), dark, -.955, .10, 0); for (let i = -3; i <= 3; i++) mesh(car, box(.16, .065, .008, .002), satin, -.965, .085, i * .085, 0, 0, .18); mesh(car, box(.17, .012, .60, .004), satin, -.955, .058, 0);
  const eye = mesh(car, new THREE.TorusGeometry(.055, .012, 12, 32), chrome, -1.035, .27, .0, 0, 0, 0); eye.rotation.x = .4;
  // hang it by the tail, three-quarter view of the roof and flank
  const hang = new THREE.Group(), turn = new THREE.Group(); car.rotation.set(0, 0, -Math.PI / 2); car.position.set(-.27, -1.085, 0); turn.rotation.y = 0; turn.add(car);
  const pose = new THREE.Group(); pose.add(turn); pose.rotation.y = -Math.PI / 2 + .62; hang.add(pose); return hang;
}

/* ================= caped minifigure ================= */
export function makeBat() {
  const g = new THREE.Group(), U = 500, X = p => (p - 600) / U, Y = p => -(p - 150) / U;
  const plastic = new THREE.MeshPhysicalMaterial({ color: '#17181b', roughness: .36, clearcoat: .5, clearcoatRoughness: .25 }), soft = new THREE.MeshStandardMaterial({ color: '#131417', roughness: .55 }), grey = new THREE.MeshPhysicalMaterial({ color: '#33363c', roughness: .38, clearcoat: .4 }), cloth = new THREE.MeshStandardMaterial({ color: '#121316', roughness: .5, side: THREE.DoubleSide });
  const shape = pts => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); return s; };
  const HR = .318;
  // cowl: one sculpted skin; brows, nose, cheeks and the mouth opening are relief, the eyes and face are paint
  const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const radius = lerpAt([[184, .20], [188, .245], [200, .278], [225, .298], [280, .308], [360, .314], [470, .318], [530, .326], [580, .345]]);
  const lipTop = d => 436 - 12 * (1 - (d / 122) ** 2), lipLow = d => 499 - 60 * Math.pow(Math.min(1, d / 122), 5);
  const sculpt = (px, y) => {
    const d = Math.abs(px - 600); let h = 0; if (d > 190) return 0; const fade = 1 - st(120, 185, d);
    const brow = 338 - d * .36; h += .034 * st(brow - 52, brow - 6, y) * (1 - st(brow, brow + 7, y)) * fade * st(4, 26, d);      // heavy angry brow, sharp underneath
    h -= .016 * st(brow, brow + 8, y) * (1 - st(372, 396, y)) * (1 - st(98, 122, d)) * st(14, 26, d);                              // eye socket
    h += .044 * Math.exp(-((d / (9 + Math.max(0, y - 300) * .10)) ** 2)) * st(272, 300, y) * (1 - st(424, 434, y));              // nose ridge
    h += .014 * Math.exp(-(((d - 66) / 40) ** 2)) * st(372, 398, y) * (1 - st(422, 434, y));                                       // cheeks
    if (d < 136) { const e = Math.max(lipTop(d) - y, y - lipLow(d), (d - 122) * 1.2); h += .013 * Math.exp(-(((e - 5) / 5) ** 2)) - .020 * (1 - st(-6, 2, e)); } // rim round the opening
    return h;
  };
  const faceTex = canvas(2048, 2048, x => { // 512 x 512 photo pixels centred on the face
    x.scale(4, 4); x.translate(-344, -100); x.fillStyle = '#17181b'; x.fillRect(344, 100, 512, 512); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const m of [1, -1]) { const X = v => 600 + m * (600 - v); x.beginPath(); [[503, 336], [540, 347], [575, 356], [567, 367], [546, 372], [523, 365], [509, 352]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), b)); x.closePath(); x.fillStyle = '#f1f2f0'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#f1f2f0'; x.stroke(); }
    x.save(); x.beginPath(); for (let d = -122; d <= 122; d += 2) x.lineTo(600 + d, lipTop(Math.abs(d))); for (let d = 122; d >= -122; d -= 2) x.lineTo(600 + d, lipLow(Math.abs(d))); x.clip();
    const g1 = x.createLinearGradient(478, 0, 722, 0); g1.addColorStop(0, '#9c6242'); g1.addColorStop(.25, '#dba07a'); g1.addColorStop(.7, '#e0a782'); g1.addColorStop(1, '#96603f'); x.fillStyle = g1; x.fillRect(470, 410, 260, 100); const g2 = x.createLinearGradient(0, 424, 0, 446); g2.addColorStop(0, 'rgba(40,15,5,.75)'); g2.addColorStop(1, 'rgba(40,15,5,0)'); x.fillStyle = g2; x.fillRect(470, 410, 260, 40);
    // crooked, gritted half-grin
    x.beginPath(); x.moveTo(577, 446); x.quadraticCurveTo(620, 457, 667, 453); x.quadraticCurveTo(652, 472, 622, 473); x.quadraticCurveTo(592, 472, 580, 462); x.closePath(); x.fillStyle = '#14100e'; x.fill(); x.lineWidth = 4.5; x.strokeStyle = '#14100e'; x.stroke();
    x.beginPath(); x.moveTo(583, 451); x.quadraticCurveTo(620, 460, 655, 457); x.quadraticCurveTo(640, 467, 618, 467); x.quadraticCurveTo(594, 466, 585, 459); x.closePath(); x.fillStyle = '#f4f4f1'; x.fill(); x.lineWidth = 1.2; x.beginPath(); x.moveTo(585, 457); x.quadraticCurveTo(620, 464, 648, 461); x.strokeStyle = '#6d6a67'; x.stroke();
    x.strokeStyle = '#a2551f'; x.lineWidth = 3; for (const q of [[[530, 440], [543, 452], [537, 476]], [[690, 440], [683, 450], [688, 464]], [[606, 487], [622, 491], [634, 486]]]) { x.beginPath(); x.moveTo(...q[0]); x.quadraticCurveTo(...q[1], ...q[2]); x.stroke(); } x.restore();
  });
  const cowlMat = new THREE.MeshPhysicalMaterial({ map: faceTex, roughness: .38, clearcoat: .45, clearcoatRoughness: .28 });
  { const nu = 300, nv = 200, pos = [], uv = [], idx = []; for (let i = 0; i <= nv; i++) { const y = 184 + (580 - 184) * i / nv; for (let j = 0; j <= nu; j++) { const q = j / nu * 2 - 1, a = q * Math.PI * (.35 + .65 * q * q), px = 600 + a * HR * U, h = radius(y) + sculpt(px, y); pos.push(Math.sin(a) * h, Y(y), Math.cos(a) * h); uv.push(Math.abs(px - 600) < 250 ? (px - 344) / 512 : .01, 1 - (y - 100) / 512); } }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); e.setIndex(idx); e.computeVertexNormals(); mesh(g, e, cowlMat); mesh(g, new THREE.CircleGeometry(.202, 48), plastic, 0, Y(184), 0, -Math.PI / 2); }
  // ears: curved blades with a hollowed front
  for (const s of [1, -1]) {
    const n = 26, m = 20, pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, w = .112 * Math.pow(1 - t, .85) + .004, cx = .206 + .022 * Math.sin(t * 2.6), y = Y(330) + t * (Y(38) - Y(330)); for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); const hollow = sa > 0 ? 1 - .75 * Math.pow(sa, 2) * Math.sin(Math.min(1, t * 1.25) * Math.PI) : 1; pos.push(s * (cx + ca * w * .82), y, sa * w * 1.15 * hollow - .01); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; s > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setIndex(idx); e.computeVertexNormals(); mesh(g, e, plastic);
  }
  // body, printed chest and belt
  const torso = new THREE.ExtrudeGeometry(shape([[452, 600], [748, 600], [800, 902], [400, 902]]), { depth: .36, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }); mesh(g, torso, plastic, 0, 0, -.19);
  const print = canvas(1640, 1240, x => {
    x.scale(4, 4); x.translate(-395, -600); x.beginPath(); x.moveTo(450, 600); x.lineTo(750, 600); x.lineTo(800, 904); x.lineTo(400, 904); x.closePath(); x.clip(); x.strokeStyle = '#80868f'; x.lineCap = 'round'; x.lineWidth = 5;
    for (const s of [1, -1]) { const L = (...p) => { x.beginPath(); x.moveTo(600 + s * p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(600 + s * p[i], p[i + 1], 600 + s * p[i + 2], p[i + 3]); x.stroke(); }; L(4, 796, 22, 800, 42, 788, 66, 776, 78, 752, 84, 728, 70, 712); L(48, 790, 52, 804, 62, 812); L(82, 742, 106, 746, 118, 726, 132, 706, 154, 694); L(118, 728, 140, 742, 158, 738); L(74, 762, 104, 768, 126, 768, 138, 786, 144, 804); L(126, 768, 146, 762, 164, 764); L(98, 768, 96, 790, 104, 806); }
    x.beginPath(); x.moveTo(600, 760); x.lineTo(600, 800); x.stroke();
    // belt: gold band, pouches, clips, buckle
    const gold = '#d99b2b', edge = '#5b3508', hi = '#f3c75a'; x.fillStyle = gold; x.fillRect(390, 826, 420, 50); x.lineWidth = 3; x.strokeStyle = edge; x.strokeRect(390, 826, 420, 50);
    for (const p of [410, 443, 496, 650, 720, 756]) { x.fillStyle = hi; x.fillRect(p, 832, 40, 38); x.strokeRect(p, 832, 40, 38); x.fillStyle = gold; x.fillRect(p + 6, 838, 28, 26); x.lineWidth = 1.6; x.strokeRect(p + 6, 838, 28, 26); x.lineWidth = 3; }
    for (const p of [428, 484, 706, 766]) { x.fillStyle = hi; x.beginPath(); x.roundRect(p, 818, 10, 66, 4); x.fill(); x.stroke(); }
    x.beginPath(); x.arc(600, 851, 37, 0, 7); x.fillStyle = hi; x.fill(); x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.beginPath(); x.arc(600 + Math.cos(a) * 15, 851 + Math.sin(a) * 13, 13, 0, 7); x.fillStyle = gold; x.fill(); x.stroke(); } x.beginPath(); x.arc(600, 851, 13, 0, 7); x.fillStyle = hi; x.fill(); x.stroke(); x.beginPath(); x.arc(600, 851, 6, 0, 7); x.fillStyle = edge; x.fill();
  });
  mesh(g, new THREE.PlaneGeometry(410 / U, 310 / U), new THREE.MeshStandardMaterial({ map: print, transparent: true, roughness: .4 }), 0, Y(755), .1845);
  // chest badge
  const badge = new THREE.Group(); badge.position.set(0, Y(676), .345); badge.rotation.x = -.16; g.add(badge); const disc = mesh(badge, new THREE.SphereGeometry(1, 48, 24), plastic); disc.scale.set(.222, .158, .05);
  const sign = canvas(800, 560, x => {
    x.translate(400, 280); x.beginPath(); x.ellipse(0, 0, 392, 272, 0, 0, 7); x.fillStyle = '#ffce07'; x.fill(); x.beginPath(); x.ellipse(0, 0, 366, 248, 0, 0, 7); x.lineWidth = 0; x.fillStyle = '#0b0b0c';
    x.beginPath(); const h = [[0, -118], [18, -118], [34, -176], [52, -112], [64, -92], [104, -96, 116, -150, 100, -196], [230, -178, 330, -96, 336, 10], [334, 84, 306, 128, 262, 160], [262, 96, 226, 72, 178, 84], [136, 92, 116, 122, 112, 160], [84, 112, 42, 116, 0, 214]];
    x.moveTo(0, -118); for (const p of h.slice(1)) p.length === 2 ? x.lineTo(...p) : x.bezierCurveTo(...p); for (const p of [[-42, 116, -84, 112, -112, 160], [-116, 122, -136, 92, -178, 84], [-226, 72, -262, 96, -262, 160], [-306, 128, -334, 84, -336, 10], [-330, -96, -230, -178, -100, -196], [-116, -150, -104, -96, -64, -92], [-52, -112], [-34, -176], [-18, -118]]) p.length === 2 ? x.lineTo(...p) : x.bezierCurveTo(...p); x.closePath(); x.fill();
  });
  { const p = new THREE.PlaneGeometry(.384, .268, 24, 18), P = p.attributes.position; for (let i = 0; i < P.count; i++) { const q = 1 - (P.getX(i) / .222) ** 2 - (P.getY(i) / .158) ** 2; P.setZ(i, Math.sqrt(Math.max(.02, q)) * .05 + .002); } p.computeVertexNormals(); mesh(badge, p, new THREE.MeshStandardMaterial({ map: sign, transparent: true, alphaTest: .4, roughness: .35 })); }
  // arms, cuffs, clip hands
  const claw = (() => { const s = new THREE.Shape(); s.absarc(0, 0, .126, -Math.PI * .34, Math.PI * 1.34, false); s.absarc(0, 0, .080, Math.PI * 1.34, -Math.PI * .34, true); const e = new THREE.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 3, curveSegments: 40 }); e.translate(0, 0, -.075); return e; })();
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * .35, -1.02, 0), new THREE.Vector3(s * .455, -1.10, .01), new THREE.Vector3(s * .515, -1.25, .05), new THREE.Vector3(s * .54, -1.41, .12)]);
    mesh(g, new THREE.TubeGeometry(c, 30, .108, 24), plastic); mesh(g, new THREE.SphereGeometry(.112, 24, 16), plastic, s * .37, -1.03, 0); mesh(g, new THREE.SphereGeometry(.107, 24, 16), soft, s * .54, -1.41, .12).scale.y = .45;
    mesh(g, new THREE.CylinderGeometry(.052, .052, .12, 24), grey, s * .553, -1.45, .14, -.35, 0, s * .1); mesh(g, claw, grey, s * .575, -1.60, .19, -.30, s * -.10);
  }
  // hips and legs
  mesh(g, box(.80, .115, .38, .012), soft, 0, Y(930)); mesh(g, box(.07, .19, .39, .012), soft, 0, Y(1015));
  for (const s of [1, -1]) { const x = s * .205; mesh(g, new THREE.CylinderGeometry(.188, .188, .372, 48), plastic, x, Y(1040), 0, 0, 0, Math.PI / 2); mesh(g, box(.372, .52, .30, .014), plastic, x, Y(1160), .035); mesh(g, box(.374, .165, .44, .014), plastic, x, Y(1298), .068); }
  // cape: flows straight out of the cowl, closes over the shoulders above the badge, falls behind the arms and billows to one side
  { const nu = 180, nv = 90, pos = [], idx = [];
    const rx = lerpAt([[520, .322], [560, .350], [590, .425], [625, .535], [670, .615], [760, .685], [900, .745], [1100, .84], [1380, .98]]), rz = lerpAt([[520, .322], [560, .338], [600, .350], [660, .345], [800, .33], [1380, .40]]);
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) {
      const a = (j / nu * 2 - 1) * Math.PI, m = Math.abs(a), side = Math.sin(a), open = st(1.62, 1.98, m), hem = 1385 + (628 + 40 * Math.sin(Math.min(1, (Math.PI - m) / 1.1) * Math.PI) - 1385) * open - 70 * Math.max(0, side) ** 2 * (1 - open);
      const v = i / nv, y = 520 + (hem - 520) * Math.pow(v, 1 + .35 * (1 - open)), low = st(760, 1385, y), swing = Math.max(0, side) * low, fold = Math.cos(a * 7 + .6) * .035 * low;
      pos.push(side * (rx(y) + fold + swing * .40), Y(y) + swing * .16, -Math.cos(a) * (rz(y) + fold) - .06 * low);
    }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); e.setIndex(idx); e.computeVertexNormals(); mesh(g, e, cloth); }
  // eyelet on the crown
  mesh(g, new THREE.TorusGeometry(.066, .02, 14, 36), steel, 0, -.02, 0); mesh(g, new THREE.CylinderGeometry(.03, .04, .05, 20), steel, 0, -.085, 0);
  g.userData.night = k => { plastic.color.setScalar(.0088 + k * .012); cloth.color.setScalar(.0075 + k * .014); cowlMat.emissive.setScalar(k * .006); soft.color.setScalar(.007 + k * .010); };
  return g;
}

/* split key ring with a lobster clasp on it */
export function makeKeyRing() {
  const g = new THREE.Group(); for (const [z, r] of [[.018, .2], [-.018, .2]]) mesh(g, new THREE.TorusGeometry(r, .019, 12, 64), steel, 0, 0, z);
  const c = new THREE.Group(); c.position.set(.155, -.13, .05); c.rotation.set(0, .5, .5); g.add(c); // clasp hangs from the ring
  mesh(c, new THREE.TorusGeometry(.045, .012, 10, 28), steel, 0, -.03, 0); mesh(c, new THREE.CylinderGeometry(.026, .026, .05, 18), steel, 0, -.10, 0); mesh(c, new THREE.CylinderGeometry(.034, .034, .014, 18), steel, 0, -.08, 0);
  const s = new THREE.Shape(); s.moveTo(-.035, -.12); s.lineTo(.035, -.12); s.bezierCurveTo(.055, -.18, .075, -.25, .078, -.31); s.bezierCurveTo(.08, -.42, -.075, -.43, -.082, -.32); s.lineTo(-.054, -.32); s.bezierCurveTo(-.05, -.385, .05, -.38, .048, -.31); s.bezierCurveTo(.045, -.27, .02, -.235, -.03, -.225); s.bezierCurveTo(-.05, -.20, -.045, -.15, -.035, -.12);
  mesh(c, new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 3 }), steel, 0, 0, -.011); mesh(c, box(.018, .12, .02, .006), steel, -.066, -.275, 0, 0, 0, .06); mesh(c, box(.05, .018, .02, .006), steel, -.07, -.215, 0, 0, 0, -.5);
  return g;
}
