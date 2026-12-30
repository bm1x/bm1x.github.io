// The large version of each charm beside its section. It turns with scroll and the cursor, and spins when you arrive from the chain.
import * as THREE from 'three';
import { addView, pointer, reduced, studio, spring, relight } from './stage.js';

export function createProp(el, object, { scale = 1, y = 0, spin = 0, tilt = 0, opens = false } = {}) {
  const scene = new THREE.Scene(); studio(scene);
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 40);
  const g = new THREE.Group(); object.scale.setScalar(scale); object.position.y = y; g.add(object); scene.add(g);
  const ry = { x: -1.2, v: 0 }, rx = { x: 0, v: 0 }, op = { x: 0, v: 0 }; let kick = 0, forced = null;
  if (opens) el.addEventListener('click', () => { forced = !(forced ?? op.x > .5); });
  addView({
    el, scene, camera,
    onResize(w, h) { const need = opens ? 3.05 : 2.9, vh = Math.max(opens ? 2.5 : 3.6, need / (w / h)); camera.position.z = vh / 2 / Math.tan(12 * Math.PI / 180); },
    update(dt, t, r) {
      const mid = (r.top + r.height / 2) / innerHeight, calm = reduced.matches;
      const px = pointer.seen ? (pointer.x - r.left - r.width / 2) / innerWidth : 0, py = pointer.seen ? (pointer.y - r.top - r.height / 2) / innerHeight : 0;
      const o = opens ? (forced ?? (calm || mid < .66) ? 1 : 0) : 0; if (mid > 1.05) forced = null;
      if (opens) object.userData.open(Math.min(1, Math.max(0, spring(op, o, 26, 9, dt))));
      relight(scene); kick *= Math.exp(-dt * 1.7);
      const scrollTurn = calm ? 0 : (mid - .5) * (opens ? .9 : 1.5);
      spring(ry, spin + scrollTurn + (calm ? 0 : px * .8) + kick, 40, 10, dt); spring(rx, tilt + (calm ? 0 : py * .4), 40, 10, dt);
      g.rotation.set(rx.x, ry.x, 0); g.position.y = calm ? 0 : Math.sin(t * .9) * .035;
      object.userData.parts?.forEach((m, i) => { m.rotation.z = m.userData.r + (calm ? 0 : Math.sin(t * 1.3 + i * 1.7) * .035); });
    }
  });
  return { arrive() { if (!reduced.matches) kick = Math.PI * 2; } };
}
