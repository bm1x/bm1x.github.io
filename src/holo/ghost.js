// A pair of drawn hands that show what to do before the camera is on. They go through the same code as real ones.
import * as THREE from 'three';
const OPEN = [0,0,0,-25,20,8,-45,45,14,-60,68,16,-71,90,18,-25,90,0,-31,126,6,-34,149,10,-36,169,14,0,95,0,0,136,6,0,161,11,0,183,16,20,88,0,24,123,6,27,147,11,29,167,16,38,75,0,47,101,5,52,119,9,56,136,13];
const SHUT = [0,0,0,-24,20,12,-40,44,28,-42,68,44,-36,88,60,-25,90,0,-31,122,24,-33,117,49,-34,95,63,0,95,0,2,128,18,4,142,38,6,144,58,20,88,0,24,118,16,28,134,33,31,139,52,38,75,0,47,97,12,53,109,26,58,115,41];
const v = new THREE.Vector3(), e = new THREE.Euler(), q = new THREE.Quaternion();
const ease = (t, a, b) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
function hand(x, y, shut, rx, ry, rz, side, size) { // x,y = where the fingertips meet, in pixels
  q.setFromEuler(e.set(rx, ry, rz)); const px = new Float32Array(42), w = new Float32Array(63);
  for (let i = 0; i < 21; i++) { const o = i * 3; v.set((OPEN[o] + (SHUT[o] - OPEN[o]) * shut) * side, OPEN[o + 1] + (SHUT[o + 1] - OPEN[o + 1]) * shut, OPEN[o + 2] + (SHUT[o + 2] - OPEN[o + 2]) * shut).multiplyScalar(.001).applyQuaternion(q); w.set([v.x, v.y, v.z], o); px[i * 2] = v.x; px[i * 2 + 1] = -v.y; }
  const mx = (px[8] + px[16]) / 2, my = (px[9] + px[17]) / 2; for (let i = 0; i < 21; i++) { px[i * 2] = x + (px[i * 2] - mx) * size; px[i * 2 + 1] = y + (px[i * 2 + 1] - my) * size; } return { px, w };
}
export const LOOP = 13;
export function ghosts(time, cx, cy, u, half = .52) { // u = pixels per world unit
  const t = time % LOOP, out = [], size = u * 6, inA = ease(t, .3, 1.5), offA = ease(t, 9.6, 11), pull = ease(t, 6.6, 8.6), side = ease(t, 5, 6);
  const sway = Math.sin(ease(t, 2.1, 5.2) * Math.PI * 2);
  if (t > .3 && t < 11) out.push(hand(cx + u * (half + (1 - inA) * .5 + offA * .4 + sway * .10 + pull * .27), cy + u * (.10 + (1 - inA) * 2.4 + offA * 2.6 - sway * .06), ease(t, 1.55, 1.95) * (1 - ease(t, 9.1, 9.4)), -.1 + sway * .12, .25 + sway * .85, -.35 * (1 - side) - .2 - pull * .1, 1, size));
  const inB = ease(t, 4.4, 5.7); if (t > 4.4 && t < 11) out.push(hand(cx - u * (half + (1 - inB) * .2 + offA * .1 + pull * .27), cy + u * (.10 + (1 - inB) * 2.4 + offA * 2.6), ease(t, 5.9, 6.25) * (1 - ease(t, 9.1, 9.4)), -.1, -.25, .25 + pull * .1, -1, size));
  return out;
}
