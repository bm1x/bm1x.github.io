// A word becomes an object: find the little picture it names, then blow it up like a balloon into a solid shape. All done on the visitor's own device.
import * as THREE from 'three';
import { WORDS } from './words.js';
import { own, wrap, lightUp, drawn, planet, rocket } from './model.js';

const book = new Map(); for (const row of WORDS.split('|')) { const m = row.match(/^([^a-z0-9]+)(.*)$/); for (const n of m[2].split(',')) if (!book.has(n)) book.set(n, m[1]); }
const PAINT = { red: 0, orange: 28, gold: 45, golden: 45, yellow: 54, green: 130, turquoise: 175, teal: 180, blue: 215, purple: 275, violet: 275, pink: 330, black: -1, white: -2, grey: -3, gray: -3, silver: -3 };
const one = w => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ves$/, 'f')];
function apart(a, b, most) { // how many slips of the finger between two words
  if (Math.abs(a.length - b.length) > most) return 9; let p = [], q = [...Array(b.length + 1).keys()], r; for (let i = 1; i <= a.length; i++) { r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); } p = q; q = r; } return q[b.length];
}
function look(t) {
  for (const w of one(t)) if (book.has(w)) return w; if (t.length < 3) return null;
  let best = null, least = 1e9; for (const n of book.keys()) { const p = n.split(' '); if (t.split(' ').every(w => one(w).some(v => p.includes(v)))) { const s = p.length * 10 + n.length / 10; if (s < least) { least = s; best = n; } } } if (best) return best;
  const slips = t.length > 6 ? 2 : t.length > 3 ? 1 : 0; least = slips + .5; if (slips) for (const n of book.keys()) { const d = apart(t, n, slips) + (n[0] === t[0] ? 0 : .3); if (d < least) { least = d; best = n; } } return best;
}
// { face, name, paint } or null
export function find(text) {
  const t = text.trim(); const e = t.match(/\p{Extended_Pictographic}(\ufe0f|\p{Emoji_Modifier}|\u200d\p{Extended_Pictographic}\ufe0f?)*/u); if (e) return { face: e[0], name: e[0], paint: null };
  let w = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(x => !/^(a|an|the|my|some|of|with|please)$/.test(x)); if (!w[0]) return null;
  const all = book.has(w.join(' ')) ? w.join(' ') : null; if (all) return { face: book.get(all), name: all, paint: null };
  let paint = null; if (w.length > 1) { const i = w.findIndex(x => x in PAINT); if (i >= 0) { paint = PAINT[w[i]]; w.splice(i, 1); } }
  const hit = look(w.join(' ')) || (w.length > 1 && look(w.at(-1))); return hit ? { face: book.get(hit), name: hit, paint } : null;
}

const px = 640, draw = face => { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d', { willReadFrequently: true }); x.font = `${px * .72}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9db6ff'; x.fillText(face, px / 2, px * .53); return x.getImageData(0, 0, px, px); };
function repaint(d, hue) {
  const c = new THREE.Color(), h = {}; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); c.getHSL(h); const strong = h.s > .22 && h.l > .1 && h.l < .93; if (hue < 0) { if (!strong && hue !== -1) continue; const l = hue === -1 ? (h.l < .22 ? .8 : .03 + h.l * .24) : hue === -2 ? .62 + h.l * .38 : .3 + h.l * .5; c.setRGB(l, l, l); } else if (strong) c.setHSL(hue / 360, Math.max(.6, h.s), h.l); else continue; d[i] = c.r * 255; d[i + 1] = c.g * 255; d[i + 2] = c.b * 255; }
}
let blank = null; const sum = d => { let s = 0; for (let i = 3; i < d.length; i += 28) s = (s * 31 + d[i] + d[i - 1]) | 0; return s; };
export function fromFind({ face, name, paint }, typed) {
  if (paint === null && /^(planet|saturn|ringed planet)$/.test(name)) return planet(); if (paint === null && name === 'rocket') return rocket();
  const im = draw(face), d = im.data; blank ??= sum(draw('\u{10fffe}').data); if (sum(d) === blank) return null; if (paint !== null) repaint(d, paint);
  let x0 = px, y0 = px, x1 = 0, y1 = 0; for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) if (d[(y * px + x) * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 - x0 < 8) return null;
  const pad = 6; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad; const w = x1 - x0, h = y1 - y0, s = Math.min(1.22 / w, 1.3 / h);
  const A = (x, y) => { const X = Math.max(0, Math.min(px - 2, x)), Y = Math.max(0, Math.min(px - 2, y)), i = X | 0, j = Y | 0, f = X - i, g = Y - j, a = (p, q) => d[(q * px + p) * 4 + 3]; return (a(i, j) * (1 - f) + a(i + 1, j) * f) * (1 - g) + (a(i, j + 1) * (1 - f) + a(i + 1, j + 1) * f) * g; };
  // the colour runs a little past the outline, so the sides are painted too
  const tex = drawn(w, h, x => { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').putImageData(im, 0, 0); for (const r of [9, 6, 4, 2.5, 1.2]) for (let a = 0; a < 12; a++) x.drawImage(c, -x0 + Math.cos(a * Math.PI / 6) * r, -y0 + Math.sin(a * Math.PI / 6) * r); x.drawImage(c, -x0, -y0); });
  // let it settle like a balloon held down at its outline: deep in the middle, round at the edges
  const n = 120, gx = Math.ceil(w / Math.max(w, h) * n), gy = Math.ceil(h / Math.max(w, h) * n), S = gx + 1, inn = new Uint8Array(S * (gy + 1)), u = new Float32Array(S * (gy + 1)); for (let j = 1; j < gy; j++) for (let i = 1; i < gx; i++) inn[j * S + i] = d[(Math.round(y0 + j / gy * h) * px + Math.round(x0 + i / gx * w)) * 4 + 3] > 90;
  for (let k = 0; k < 220; k++) for (let j = 1; j < gy; j++) for (let i = 1 + (j + k) % 2; i < gx; i += 2) { const q = j * S + i; if (inn[q]) u[q] += 1.9 * ((u[q - 1] + u[q + 1] + u[q - S] + u[q + S] + 1) / 4 - u[q]); }
  let top = 0; for (const v of u) top = Math.max(top, v); const cell = w * s / gx, deep = Math.min(.27, Math.sqrt(top * 2) * cell * 1.05), z = q => Math.sqrt(Math.max(0, u[q]) / top) * deep;
  // points just outside slide in to sit exactly on the outline
  const X = new Float32Array(S * (gy + 1)), Y = new Float32Array(S * (gy + 1)); for (let j = 0; j <= gy; j++) for (let i = 0; i < S; i++) {
    const q = j * S + i; let x = x0 + i / gx * w, y = y0 + j / gy * h; if (!inn[q]) { let tx = 0, ty = 0, k = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (i + a >= 0 && i + a < S && j + b >= 0 && j + b <= gy && inn[q + b * S + a]) { tx += a; ty += b; k++; } if (k) { tx = x + tx / k * w / gx; ty = y + ty / k * h / gy; if (A(tx, ty) > 90) { let lo = 0, hi = 1; for (let m = 0; m < 7; m++) { const t = (lo + hi) / 2; A(x + (tx - x) * t, y + (ty - y) * t) > 90 ? hi = t : lo = t; } x += (tx - x) * hi; y += (ty - y) * hi; } } } X[q] = (x - x0) / w; Y[q] = (y - y0) / h; }
  const pos = [], uv = [], idx = [], N = S * (gy + 1); for (const side of [1, -1]) for (let j = 0; j <= gy; j++) for (let i = 0; i < S; i++) { const q = j * S + i; pos.push((X[q] - .5) * w * s, (.5 - Y[q]) * h * s, side * z(q)); uv.push(X[q], 1 - Y[q]); }
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const a = j * S + i, b = a + 1, c = a + S, e = c + 1; if (!(inn[a] | inn[b] | inn[c] | inn[e])) continue; idx.push(a, c, b, b, c, e, a + N, b + N, c + N, b + N, e + N, c + N); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const U = own(), g = new THREE.Group(), cuts = 5, H = h * s, parts = []; for (let i = 0; i < cuts; i++) {
    const lo = i ? -H / 2 + H * i / cuts : -99, hi = i < cuts - 1 ? -H / 2 + H * (i + 1) / cuts : 99, some = []; for (let t = 0; t < idx.length; t += 3) { const a = pos[idx[t] * 3 + 1], b = pos[idx[t + 1] * 3 + 1], c = pos[idx[t + 2] * 3 + 1]; if (Math.max(a, b, c) >= lo && Math.min(a, b, c) < hi) some.push(idx[t], idx[t + 1], idx[t + 2]); }
    const part = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) part.setAttribute(k, geo.attributes[k]); part.setIndex(some); // only the triangles this slice needs
    const b = new THREE.Mesh(part, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); const hold = new THREE.Group(); hold.add(b); lightUp(hold, { ...U, uLo: { value: lo }, uHi: { value: hi } }, () => ({ map: tex, ink: 'own', lit: true, solid: true, gain: 1.12, body: '#8496d8' })); g.add(hold); parts.push([hold, (i - (cuts - 1) / 2) * .15, (i % 2 ? 1 : -1) * .3]); }
  const label = typed && [...typed].length < 12 && typed.toLowerCase().includes(name.replace(/s$/, '')) ? typed : name.length < 11 ? name : name.split(' ')[0].slice(0, 9); const title = label[0].toUpperCase() + label.slice(1); return { ...wrap(title, g, U, .62, Math.min(.52, w * s * .42), (k, tilt) => { tilt.rotation.set(k * .18, -k * .55, 0); for (const [o, y, r] of parts) { o.position.y = y * k; o.rotation.y = r * k; } }, .58), about: `${title}, in slices.` };
}

// what's floating about before you've made anything: different every visit
const POOL = 'guitar,burger,dinosaur,pizza,octopus,planet,rocket,ice cream,cactus,robot,doughnut,car,trophy,football,cat,camera,teddy bear,strawberry,crown,sailboat,mushroom,trainers,headphones,penguin,birthday cake,basketball,rose,turtle,house,watermelon,saxophone,snowman,cupcake,alarm clock,unicorn,helicopter,avocado,butterfly,popcorn,fire engine'.split(',');
export function surprise(n, not = []) { const bag = POOL.filter(w => !not.includes(w)), out = []; while (out.length < n && bag.length) { const w = bag.splice(Math.random() * bag.length | 0, 1)[0], f = find(w), o = f && fromFind(f, w); if (o) out.push(o); } return out; }
