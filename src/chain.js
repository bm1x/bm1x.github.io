// The keychain: a rope simulation strung across the page with two medals draped over it by their ribbons and four keychains, all free to swing and drag. Three open a section; the car and the caped figure are just along for the ride.
import * as THREE from 'three';
import { addView, pointer, reduced, studio, theme, relight } from './stage.js';
import { steel, linkGeometry, makeMedal, makeRibbon, makePassport, makeBook } from './objects.js';
import { makeCar, makeBat, makeKeyRing } from './toys.js';

const PITCH = .74, FOV = 26, DIST = 15, VIEW_H = 2 * Math.tan(FOV / 2 * Math.PI / 180) * DIST;

export function createChain(el, label, go) {
  const scene = new THREE.Scene(); studio(scene);
  const camera = new THREE.PerspectiveCamera(FOV, 1, .1, 60); camera.position.z = DIST;
  const bigGeo = linkGeometry(1.12, .66, .078), smallGeo = linkGeometry(.4, .25, .034);
  const smallMat = steel.clone(); smallMat.color.set('#8d929b');

  // steel on the light page, white enamel on the black one
  const silver = new THREE.Color('#b9bdc4'), dim = new THREE.Color('#8d929b'), white = new THREE.Color('#dcdde0');
  const paint = () => { const k = theme.value; steel.color.lerpColors(silver, white, k); smallMat.color.lerpColors(dim, white, k); for (const m of [steel, smallMat]) { m.metalness = 1 - k; m.roughness = .2 + k * .18; m.envMapIntensity = 1 - k * .42; } };

  const defs = [
    { slot: 2, band: 'red', fall: 2.1, along: .74, len: .6, scale: 1, drop: 0, hit: [1.3, 1.3], name: 'Sporting background', href: '#sport', make: makeMedal, mass: .22, tall: 1.25 },
    { slot: 4, band: 'blue', fall: 1.3, along: .62, len: .6, scale: 1, drop: 0, hit: [1.3, 1.3], name: 'Sporting background', href: '#sport', make: makeMedal, mass: .22, tall: 1.25 },
    { at: .35, len: 1.5, scale: 1.12, drop: 0, hit: [1.5, 2.5], make: makeCar, mass: .2, ring: true, tall: 2.45 },
    { at: .5, len: 1.35, scale: 1.72, drop: -.78, hit: [2.1, 3], name: 'International background', href: '#background', eye: .1, make: makePassport, mass: .16, hole: true },
    { at: .645, len: 1.5, scale: .98, drop: -.02, hit: [2.1, 2.5], make: makeBat, mass: .18, ring: true, tall: 2.45 },
    { at: .84, len: 1.35, scale: 1.66, drop: -.78, hit: [2.1, 3], name: 'Artificial intelligence', href: '#ai', eye: .21, make: makeBook, mass: .13, hole: true }
  ];
  const charms = defs.map(d => {
    const g = new THREE.Group(), body = d.make(); body.scale.setScalar(d.scale); body.position.y = d.drop * d.scale; g.add(body);
    if (d.hole) { // split ring through a punched eyelet at the top of the booklet
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.25, .036, 14, 40), steel); ring.rotation.y = Math.PI / 2; ring.position.y = -.14; g.add(ring);
      for (const s of [1, -1]) { const eyelet = new THREE.Mesh(new THREE.TorusGeometry(.07, .03, 10, 28), steel); eyelet.position.set(0, -.33, s * d.eye); g.add(eyelet); }
    }
    // roomy invisible hit area, so a swinging charm is still easy to click
    const hit = new THREE.Mesh(new THREE.BoxGeometry(...d.hit, .1)); hit.visible = false; hit.position.y = -d.hit[1] / 2 + .1; hit.userData.charm = d; g.add(hit);
    scene.add(g);
    return Object.assign(d, { g, body, hitBox: hit, yaw: 0, yv: 0, tall: d.tall || (d.hole ? 2.65 : 2.75), links: [0, 1, 2, 3, 4].map(i => { if (d.ring && !i) { const r = makeKeyRing(); scene.add(r); return r; } if (d.band) return null; const m = new THREE.Mesh(smallGeo, smallMat); scene.add(m); return m; }) }, d.band ? { ribbon: scene.add(makeRibbon(d.band)).children.at(-1) } : {});
  });

  let P = [], C = [], mesh = null, N = 0, half = 5, k = 1;
  const pt = (x, y, w) => { const p = { x, y, px: x, py: y, w }; P.push(p); return P.length - 1; };
  function build(aspect) {
    // size everything from the space there is: five charms across, and the longest one clear of the bottom edge
    half = VIEW_H * aspect / 2; P = []; C = []; const narrow = aspect < 1.15;
    const count = c => c.band ? 5 : narrow ? (c.ring ? 5 : 2) : (c.ring ? 3 : 2), hangs = c => c.band ? c.fall + c.tall : count(c) * .3 + (c.ring ? .2 : 0) + c.tall;
    k = Math.min(1.12, half * 2 / (narrow ? 11.6 : 13.2)); const room = VIEW_H - 1, sag = () => Math.min(1.45 * k, half * .22), need = () => sag() + Math.max(...charms.map(c => hangs(c) * k)); if (need() > room) k *= room / need();
    const span = 2 * half + 1.6 * k, len = span * (1 + 8 / 3 * (sag() / span) ** 2), pitch = len / Math.max(6, Math.round(len / (PITCH * k)));
    N = Math.round(len / pitch) + 1; const top = Math.min(VIEW_H / 2 - .4, need() / 2 + .15);
    for (let i = 0; i < N; i++) { const u = i / (N - 1); pt((u - .5) * span, top - Math.sin(u * Math.PI) * sag(), i === 0 || i === N - 1 ? 0 : 1); if (i) C.push([i - 1, i, pitch]); }
    if (mesh) { scene.remove(mesh); mesh.dispose(); }
    mesh = new THREE.InstancedMesh(bigGeo, steel, N - 1); mesh.frustumCulled = false; scene.add(mesh);
    charms.forEach(c => {
      if (c.band) { const A = P[c.slot], B = P[c.slot + 1]; c.node = pt(A.x + (B.x - A.x) * c.along, A.y + (B.y - A.y) * c.along, 1); C.push([c.slot, c.node, pitch * c.along], [c.node, c.slot + 1, pitch * (1 - c.along)]); } // draped over the wire of a link
      else c.node = Math.round(c.at * (N - 1)); const a = P[c.node]; let prev = c.node; c.ids = [];
      const n = count(c); c.n = n; const drop = c.band ? c.fall / n : .3; c.links.forEach((l, j) => { if (l) l.visible = j < n; });
      for (let j = 1; j <= n; j++) { const id = pt(a.x, a.y - j * drop * k, .8); C.push([prev, id, (c.band ? drop : j === 1 ? (c.ring ? .5 : .36) : .29) * k]); prev = id; c.ids.push(id); }
      c.end = pt(a.x, a.y - (n * drop + c.len) * k, c.mass); C.push([prev, c.end, c.len * k]); c.g.scale.setScalar(k);
    });
    for (let i = 0; i < 240; i++) step(1 / 120, 0, false);       // settle before first paint
    P.forEach(p => { p.px = p.x; p.py = p.y; });
  }
  let drag = null, hover = null, mx = 99, my = 99;
  function step(h, t, live) {
    const wind = live ? pointer.vx / 90 : 0;
    for (const p of P) {
      if (!p.w) continue;
      let ax = 0, ay = -26;
      if (live) {
        const dx = p.x - mx, dy = p.y - my, near = Math.exp(-(dx * dx + dy * dy) / 3.4);
        ax += wind * (4 + 46 * near) + Math.sin(t * .9 + p.x * .5) * .35;
        ay += -pointer.vy / 90 * 30 * near;
      }
      const held = live && hover && !drag && p === P[hover.end] ? .965 : .9955;
      const vx = (p.x - p.px) * held, vy = (p.y - p.py) * held; p.px = p.x; p.py = p.y;
      p.x += Math.max(-.25, Math.min(.25, vx)) + ax * h * h; p.y += Math.max(-.25, Math.min(.25, vy)) + ay * h * h;
    }
    for (let n = 0; n < 16; n++) {
      if (drag) { const e = P[drag.c.end], y = Math.max(my - drag.oy, -VIEW_H / 2 + (drag.c.tall - drag.c.len) * k + .1); e.x += (mx - drag.ox - e.x) * .22; e.y += (y - e.y) * .22; }
      for (const [a, b, L] of C) {
        const A = P[a], B = P[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, s = (d - L) / d / (A.w + B.w || 1);
        A.x += dx * s * A.w; A.y += dy * s * A.w; B.x -= dx * s * B.w; B.y -= dy * s * B.w;
      }
    }
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
  const place = (m, a, b, roll, set) => {
    Q.setFromAxisAngle(Z, Math.atan2(b.y - a.y, b.x - a.x)); Q2.setFromAxisAngle(X, roll); Q.multiply(Q2);
    T.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); set(T, Q);
  };
  let acc = 0, downAt = null;
  const pick = (x, y) => {
    if (!view.rect) return null; const r = view.rect;
    ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height * 2 - 1)); ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(charms.map(c => c.hitBox), false)[0]?.object.userData.charm || null;
  };
  const toWorld = (x, y) => { const r = view.rect; mx = ((x - r.left) / r.width * 2 - 1) * half; my = -((y - r.top) / r.height * 2 - 1) * VIEW_H / 2; };

  el.addEventListener('pointerdown', e => {
    const c = pick(e.clientX, e.clientY) || (e.pointerType === 'mouse' ? hover : null); if (!c) return;
    toWorld(e.clientX, e.clientY); downAt = { x: e.clientX, y: e.clientY, c };
    if (e.pointerType === 'mouse') { drag = { c, ox: mx - P[c.end].x, oy: my - P[c.end].y }; el.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  const up = e => {
    const d = downAt; drag = downAt = null;
    if (d && e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) d.c.href ? go(d.c.href) : d.c.yv += 13; // the toys just spin
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', () => { if (!drag) { hover = null; label.classList.remove('on'); } });
  el.addEventListener('pointermove', e => {
    const c = drag?.c || pick(e.clientX, e.clientY);
    el.style.cursor = drag ? 'grabbing' : c ? (c.href ? 'pointer' : 'grab') : '';
    if (c !== hover) { hover = c; label.classList.toggle('on', !!c?.href); if (c) { if (c.href) label.firstElementChild.textContent = c.name; c.yv += 3.2; } }
    if (c && view.rect) label.style.transform = `translate(${Math.min(e.clientX - view.rect.left + 18, view.rect.width - 230)}px,${e.clientY - view.rect.top + 16}px)`;
  });

  const view = addView({
    el, scene, camera,
    onResize(w, h) { build(w / h); },
    update(dt, t, r) {
      toWorld(pointer.x, pointer.y); const live = !reduced.matches;
      if (live || drag) { acc = Math.min(acc + dt, .05); while (acc >= 1 / 120) { step(1 / 120, t, live); acc -= 1 / 120; } }
      paint(); relight(scene); S.setScalar(k);
      for (let i = 0; i < N - 1; i++) place(null, P[i], P[i + 1], i % 2 ? .24 : 1.36, (p, q) => mesh.setMatrixAt(i, M.compose(p, q, S)));
      mesh.instanceMatrix.needsUpdate = true;
      for (const c of charms) {
        let prev = P[c.node];
        if (c.band) { const a = P[c.slot], b = P[c.slot + 1]; c.ribbon.userData.set([prev, ...c.ids.map(i => P[i])], Math.atan2(b.y - a.y, b.x - a.x), c.yaw, k); prev = P[c.ids.at(-1)]; }
        else c.ids.forEach((id, j) => { place(null, prev, P[id], j % 2 ? 1.5 : .3, (p, q) => { c.links[j].position.copy(p); if (c.ring && !j) c.links[j].rotation.set(0, .55 + c.yaw * .4, 0); else c.links[j].quaternion.copy(q); c.links[j].scale.setScalar(k); }); prev = P[id]; });
        const e = P[c.end], swing = e.x - e.px;
        c.g.position.set(prev.x, prev.y - (c.band ? 0 : .06) * k, 0); c.g.rotation.z = Math.atan2(e.x - prev.x, prev.y - e.y);
        const want = Math.max(-.5, Math.min(.5, (mx - e.x) / half * .55)) + swing * 7;
        c.yv += ((live ? want : -.25) - c.yaw) * 22 * dt - c.yv * 3.4 * dt; c.yaw += c.yv * dt; c.g.rotation.y = c.yaw;
        c.body.userData.night?.(theme.value);
        c.body.userData.parts?.forEach((m, i) => { m.rotation.z = m.userData.r - swing * (2 + i); m.rotation.y = c.yaw * .35 * (i - 1); });
      }
    }
  });
  return view;
}
