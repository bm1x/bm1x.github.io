// Whatever a visitor brings, turned into a hologram on their own device: a photo, some words or a 3D file. Nothing is sent anywhere.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { own, wrap, lightUp, dot, slab, sheet, drawn } from './model.js';
import { shapes } from './trace.js';

export class Oops extends Error {} // a problem worth telling the visitor about, in plain words
const mesh = (to, geo, look, side = THREE.FrontSide) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side })); m.userData.look = look; to.add(m); return m; };
const light = (g, U) => lightUp(g, U, (m, o) => ({ id: o.uuid, ...o.userData.look }));

export async function fromWords(text) {
  text = text.replace(/\s+/g, ' ').trim(); if (!text) throw new Oops('Type something first.');
  await document.fonts.load('750 40px Bricolage', text).catch(() => 0);
  // break into lines so it's closer to a block than a long strip
  const words = text.split(' '), most = Math.max(...words.map(w => [...w].length), Math.ceil(Math.sqrt([...text].length * 2.6))), rows = []; for (const w of words) { const l = rows.at(-1); l && [...l, ...w].length + 1 <= most ? rows[rows.length - 1] = l + ' ' + w : rows.push(w); }
  const size = 150, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `750 ${size}px Bricolage, system-ui, sans-serif`; x.font = font;
  c.width = Math.ceil(Math.max(...rows.map(r => x.measureText(r).width))) + size; c.height = Math.ceil(rows.length * size * .98 + size); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; rows.forEach((r, i) => x.fillText(r, c.width / 2, size * (.98 * (i + .5) + .5)));
  const { list, w, h } = shapes(x.getImageData(0, 0, c.width, c.height)); if (!list.length) throw new Oops('I can\u2019t draw that one. Try some letters.');
  const U = own(), g = new THREE.Group(), s = Math.min(1.28 / w, 1.15 / h, .0052), d = Math.min(.17, h * s * .32), gold = dot('#ffc565'), parts = [];
  list.forEach(({ shape, c: [cx, cy] }, i) => {
    const p = new THREE.Group(), body = new THREE.ExtrudeGeometry(shape, { depth: d / s, bevelEnabled: false, curveSegments: 1 }), face = new THREE.ShapeGeometry(shape, 1); for (const q of [body, face]) q.translate(-cx, -cy, 0), q.scale(s, s, s);
    const back = face.clone().rotateY(Math.PI); // the back reads the wrong way round, as it would on real letters
    back.scale(-1, 1, 1); back.index.array.reverse(); back.computeVertexNormals();
    mesh(p, body, { body: '#3c62c4', rim: '#7da2ff', edge: '#ffb84a', deg: 38 }).position.z = -d / 2; mesh(p, face, { map: gold, ink: 'own', gain: .62 }).position.z = d / 2 + .002; mesh(p, back, { map: gold, ink: 'own', gain: .4 }).position.z = -d / 2 - .002;
    p.position.set(cx * s, cy * s, 0); g.add(p); parts.push([p, cx * s, cy * s, ((i * 2) % 3 - 1) * .2, ((i * 7) % 5 - 2) * .16]);
  }); light(g, U);
  return { ...wrap([...text].length > 9 ? [...text].slice(0, 8).join('') + '\u2026' : text, g, U, .62, Math.min(.56, w * s / 2 * .9), (k, tilt) => { tilt.rotation.set(k * .22, -k * .3, 0); for (const [p, a, b, z, r] of parts) { p.position.set(a * (1 + k * .42), b * (1 + k * .5), z * k); p.rotation.set(0, r * k * 2, r * k); } }, .62), about: 'Every letter\u2019s its own piece.' };
}

export async function fromPhoto(file) {
  if (file.size > 60e6) throw new Oops('That photo\u2019s too big. Try one under 60 MB.');
  let im; try { im = await createImageBitmap(file); } catch { try { im = new Image(); im.src = URL.createObjectURL(file); await im.decode(); } catch { throw new Oops('Your browser can\u2019t open that photo. Try a JPG or PNG.'); } finally { if (im?.src) URL.revokeObjectURL(im.src); } }
  const iw = im.width || 1000, ih = im.height || 1000, q = Math.min(1, 1280 / Math.max(iw, ih)); let clear = 0;
  const tex = drawn(Math.max(2, Math.round(iw * q)), Math.max(2, Math.round(ih * q)), (x, w, h) => { x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; for (let i = 3; i < d.length; i += 404) if (d[i] < 90) clear += 404 / d.length; }); im.close?.();
  const cut = clear > .04, a = Math.min(6, Math.max(1 / 6, iw / ih)), h = Math.min(1.36, 1.24 / a), w = h * a, r = cut ? .001 : Math.min(w, h) * .05, U = own(), g = new THREE.Group(), N = 5, layers = [], geo = sheet(w, h, r);
  // sorted by brightness into five sheets, which only come apart when you pull
  for (let i = 0; i < N; i++) { const m = mesh(g, geo, { map: tex, ink: 'own', holes: true, gain: 1.05, plain: true, band: i ? [i / N * .86, i === N - 1 ? 9 : (i + 1) / N * .86] : [-1, 9], dim: i ? 1 : 1 }, THREE.DoubleSide); layers.push([m, .012 + i * .0016, (i - 1.6) * .3]); }
  if (!cut) { const b = mesh(g, new THREE.ExtrudeGeometry(slab(w, h, r), { depth: .02, bevelEnabled: false, curveSegments: 10 }), { body: '#31509c', edge: '#8fb0ff' }); layers.push([b, -.0115, -.505]); }
  light(g, U); return { ...wrap('Photo', g, U, .62, Math.min(.52, w * .42), (k, tilt) => { tilt.rotation.set(k * .2, -k * .72, 0); for (const [m, z, far] of layers) m.position.z = z + (far - z) * k; }, .76), about: 'Your photo, split from dark to light.' };
}

export async function fromModel(file) {
  if (file.size > 80e6) throw new Oops('That file\u2019s too big. Try one under 80 MB.');
  let root; const buf = await file.arrayBuffer();
  if (/\.stl$/i.test(file.name)) { let geo; try { geo = new STLLoader().parse(buf); } catch { throw new Oops('That STL file won\u2019t open. It might be damaged.'); } geo.computeVertexNormals(); geo.rotateX(-Math.PI / 2); root = new THREE.Group(); root.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial())); }
  else try { root = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '')).scene; } catch (e) { console.warn(e); throw new Oops(/draco|ktx/i.test(e?.message || '') ? 'That file is squashed in a way I can\u2019t open. Export it again without Draco or KTX2 compression.' : 'That 3D file won\u2019t open. Try exporting it as a .glb again.'); }
  // settle every piece, posed as it was saved, into one shared space
  root.updateMatrixWorld(true); const box = new THREE.Box3(), v = new THREE.Vector3(), bits = []; let tris = 0;
  const found = []; root.traverse(o => o.isMesh && o.visible && o.geometry.attributes.position?.count > 2 && found.push(o)); for (const o of found) tris += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
  if (!found.length || !tris) throw new Oops('There\u2019s nothing to show in that file.'); if (tris > 1.2e6) throw new Oops('That model\u2019s too detailed. Try one with under a million triangles.');
  for (const o of found) {
    const geo = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).toArray(pos, i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (o.geometry.attributes.uv) geo.setAttribute('uv', o.geometry.attributes.uv); if (o.geometry.index) geo.setIndex(o.geometry.index); const nm = o.geometry.attributes.normal; if (nm && !o.isSkinnedMesh) geo.setAttribute('normal', nm.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(o.matrixWorld))); else geo.computeVertexNormals();
    geo.computeBoundingBox(); if (!Number.isFinite(geo.boundingBox.min.x + geo.boundingBox.max.x)) continue; box.union(geo.boundingBox); bits.push([geo, Array.isArray(o.material) ? o.material[0] : o.material]);
  }
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), s = Math.min(1.25 / Math.max(size.x, size.z * .8), 1.4 / size.y); if (!bits.length || !(s > 0 && s < Infinity)) throw new Oops('There\u2019s nothing to show in that file.');
  const U = own(), g = new THREE.Group(), looks = new Map(), look = (m, geo) => { if (!looks.has(m)) { const c = m.color || new THREE.Color('#fff'), hsl = c.getHSL({}); looks.set(m, { map: m.map || dot(hsl.s < .12 && hsl.l > .3 ? '#86a8ff' : '#' + c.getHexString()), ink: 'own', lit: true, gain: 1.05, holes: !!m.map && (m.transparent || m.alphaTest > 0) }); } return { ...looks.get(m), edge: tris < 60000 && geo.attributes.position.count < 30000 ? '#5f87ee' : '', deg: 38 }; };
  for (const [geo] of bits) { geo.translate(-mid.x, -mid.y, -mid.z); geo.scale(s, s, s); geo.computeBoundingBox(); } const hh = size.y * s, moves = [];
  if (bits.length > 2 && bits.length < 80) { bits.forEach(([geo, m], i) => { const c = geo.boundingBox.getCenter(new THREE.Vector3()), o = mesh(g, geo, look(m, geo), m.side); if (c.length() < .06) c.set(0, 0, (i % 2 ? -1 : 1) * .3); moves.push([o, c.multiplyScalar(.75), 0]); }); light(g, U); }
  else { const N = 6; for (let i = 0; i < N; i++) { const b = new THREE.Group(), lo = i ? -hh / 2 + hh * i / N : -99, hi = i < N - 1 ? -hh / 2 + hh * (i + 1) / N : 99; for (const [geo, m] of bits) mesh(b, geo, look(m, geo), THREE.DoubleSide); light(b, { ...U, uLo: { value: lo }, uHi: { value: hi } }); g.add(b); moves.push([b, new THREE.Vector3(0, (i - (N - 1) / 2) * .17, 0), (i % 2 ? 1 : -1) * .22]); } }
  return { ...wrap('3D file', g, U, .62, Math.min(.52, size.x * s * .42), (k, tilt) => { tilt.rotation.set(k * .16, -k * .5, 0); for (const [o, to, turn] of moves) { o.position.copy(to).multiplyScalar(k); o.rotation.y = turn * k; } }, .6), about: 'That\u2019s yours, in pieces.' };
}

export async function fromFile(file) {
  const n = file.name || ''; if (/\.(glb|stl)$/i.test(n)) return fromModel(file); if (/\.(gltf|obj|fbx|blend|usdz|3mf|step|dae)$/i.test(n)) throw new Oops('I can\u2019t open that kind of 3D file. Export it as a .glb or .stl.');
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|avif|heic|svg)$/i.test(n)) return fromPhoto(file); throw new Oops('That needs to be a photo or a 3D file (.glb or .stl).');
}
