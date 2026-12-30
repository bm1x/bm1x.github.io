// Webcam -> hands. Everything runs in this browser; no frame is stored or sent anywhere.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import * as THREE from 'three';

const base = new URL('../assets/hands/', import.meta.url).href;
// One Euro filter: steady when the hand is still, quick when it moves
class Euro {
  constructor(n, min, beta) { this.v = new Float32Array(n); this.d = new Float32Array(n); this.min = min; this.beta = beta; this.fresh = true; }
  step(x, dt) {
    if (this.fresh) { this.v.set(x); this.d.fill(0); this.fresh = false; return this.v; }
    const k = c => { const r = 6.2832 * c * dt; return r / (r + 1); }, kd = k(1);
    for (let i = 0; i < x.length; i++) { const d = (x[i] - this.v[i]) / dt; this.d[i] += (d - this.d[i]) * kd; this.v[i] += (x[i] - this.v[i]) * k(this.min + this.beta * Math.abs(this.d[i])); }
    return this.v;
  }
}
const dist = (a, i, j) => Math.hypot(a[i * 3] - a[j * 3], a[i * 3 + 1] - a[j * 3 + 1], a[i * 3 + 2] - a[j * 3 + 2]);
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();

let ids = 0;
// raw hands: { px: Float32Array(42) screen pixels, w: Float32Array(63) metres, y up, z towards the viewer }
export class HandSet {
  constructor() { this.list = []; }
  clear() { this.list = []; }
  feed(raw, now) {
    const free = new Set(this.list), centre = p => [(p[0] + p[18]) / 2, (p[1] + p[19]) / 2];
    const pairs = []; raw.forEach((r, i) => { const c = centre(r.px); for (const h of this.list) { const q = centre(h.raw); pairs.push([Math.hypot(c[0] - q[0], c[1] - q[1]), i, h]); } }); pairs.sort((a, b) => a[0] - b[0]);
    const got = new Map(); for (const [d, i, h] of pairs) if (!got.has(i) && free.has(h) && d < 420) { got.set(i, h); free.delete(h); }
    raw.forEach((r, i) => {
      let h = got.get(i); if (!h) { h = { id: ++ids, fp: new Euro(42, 1.6, .012), fw: new Euro(63, 1.4, 9), at: now - 33, grab: false, loose: 0, q: new THREE.Quaternion(), draw: null, age: 0 }; this.list.push(h); }
      const dt = Math.min(.12, Math.max(.008, (now - h.at) / 1000)); h.at = now; h.age++; h.raw = r.px; h.px = h.fp.step(r.px, dt); const w = h.fw.step(r.w, dt);
      const palm = dist(w, 5, 17) || .06, long = dist(w, 0, 9) || .09, flat = (i, j) => Math.hypot(r.px[i * 2] - r.px[j * 2], r.px[i * 2 + 1] - r.px[j * 2 + 1]),
        pinch = .5 * dist(r.w, 4, 8) / palm + .5 * flat(4, 8) / (Math.max(flat(5, 17), flat(0, 9) * .7) || 1), curl = [8, 12, 16, 20].reduce((s, k) => s + dist(r.w, 0, k), 0) / 4 / long;
      h.pinch = pinch; h.close = Math.max(0, Math.min(1, (1.3 - pinch) / .78));
      if (!h.grab) { if (pinch < .52 || curl < 1.12) { h.grab = true; h.loose = 0; } } else if (pinch > .78 && curl > 1.3) { if (++h.loose > 2) h.grab = false; } else h.loose = 0;
      Y.set(w[27] - w[0], w[28] - w[1], w[29] - w[2]).normalize(); X.set(w[51] - w[15], w[52] - w[16], w[53] - w[17]); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z);
      h.q.setFromRotationMatrix(M);
    });
    // a hand that blinks out for a moment is still there; one that's gone lets go
    this.list = this.list.filter(h => now - h.at < (h.grab ? 320 : 160)); return this.list;
  }
  // between camera frames, glide the drawn hand so it moves at the screen's own rate
  glide(dt) { const k = 1 - Math.exp(-dt * 34); for (const h of this.list) { if (!h.draw) h.draw = Float32Array.from(h.px); else for (let i = 0; i < 42; i++) h.draw[i] += (h.px[i] - h.draw[i]) * k; h.x = (h.draw[8] + h.draw[16]) / 2; h.y = (h.draw[9] + h.draw[17]) / 2; } return this.list; }
}

// the 22 MB of tracking starts coming while the browser is still asking about the camera, and is kept for next time
let kit = null;
const get = (name, type, signal) => fetch(base + name, { signal }).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then(b => new Blob([b], { type }));
function fetchKit() { if (!kit) { const stop = new AbortController(), k = kit = { stop, done: false, files: Promise.all([get('vision_wasm_internal.wasm', 'application/wasm', stop.signal), get('hand_landmarker.task', '', stop.signal)]) }; k.files.then(() => { k.done = true; }, () => { if (kit === k) kit = null; }); } return kit; }
export async function openCamera(video, onStep) {
  const k = fetchKit(), stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }).catch(e => { if (!k.done) { kit = null; k.stop.abort(); } throw e; });
  try {
    video.srcObject = stream; await video.play(); onStep('load');
    const [wasm, task] = await k.files, files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: URL.createObjectURL(wasm) };
    const make = async delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: new Uint8Array(await task.arrayBuffer()), delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .55, minHandPresenceConfidence: .5, minTrackingConfidence: .5 });
    let model; try { model = await make('GPU'); model.detectForVideo(video, performance.now()); } catch { model = await make('CPU'); model.detectForVideo(video, performance.now()); }
    URL.revokeObjectURL(files.wasmBinaryPath); return { stream, model, stop() { stream.getTracks().forEach(t => t.stop()); video.srcObject = null; model.close(); } };
  } catch (e) { stream.getTracks().forEach(t => t.stop()); video.srcObject = null; throw e; }
}
// the picture is mirrored and cropped to fill the screen, so landmarks follow the same path
export function read(model, video, W, H) {
  const r = model.detectForVideo(video, performance.now()), // the tracker needs a clock that never steps back
    vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
  return r.landmarks.map((l, n) => { const px = new Float32Array(42), w = new Float32Array(63); l.forEach((p, i) => { px[i * 2] = W - (p.x * vw * s + ox); px[i * 2 + 1] = p.y * vh * s + oy; const q = r.worldLandmarks[n][i]; w[i * 3] = -q.x; w[i * 3 + 1] = -q.y; w[i * 3 + 2] = -q.z; }); return { px, w }; });
}
