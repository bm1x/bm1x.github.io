// One WebGL canvas for the whole page. Each 3D "view" is tied to a page element
// and is drawn with a scissor rectangle over that element.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const pointer = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, seen: false };
export const theme = { value: 0, target: 0 };       // 0 light, 1 dark
export const paper = { light: new THREE.Color('#fcfcfa'), dark: new THREE.Color('#000000'), now: new THREE.Color('#fcfcfa') };

const canvas = document.getElementById('gl');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setScissorTest(true);
renderer.toneMapping = THREE.NeutralToneMapping;
const pmrem = new THREE.PMREMGenerator(renderer);
export const envMap = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
pmrem.dispose();

const views = [];
let W = 0, H = 0;
export function addView(v) { views.push(v); return v; }

export function resize() {
  const w = document.documentElement.clientWidth, h = innerHeight;
  if (w === W && h === H) return;
  W = w; H = h;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75));
  renderer.setSize(W, H, false);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
}
addEventListener('resize', resize);
addEventListener('pointermove', e => {
  if (pointer.seen) { pointer.vx += e.clientX - pointer.x; pointer.vy += e.clientY - pointer.y; }
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
  pointer.touch = e.pointerType === 'touch';
}, { passive: true });
addEventListener('pointerdown', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; pointer.touch = e.pointerType === 'touch'; pointer.taps = (pointer.taps || 0) + 1; }, { passive: true });

// Keep the scissor box inside the canvas, in whole device pixels. With antialiasing on, a box
// that hangs off the edge (any half-scrolled section) crashes some Intel graphics drivers.
function clip(x, y, w, h) {
  const p = renderer.getPixelRatio(), bw = canvas.width, bh = canvas.height;
  const l = Math.min(bw, Math.max(0, Math.round(x * p))), b = Math.min(bh, Math.max(0, Math.round(y * p)));
  const r = Math.min(bw, Math.max(l, Math.round((x + w) * p))), t = Math.min(bh, Math.max(b, Math.round((y + h) * p)));
  renderer.setScissor(l / p, b / p, (r - l) / p, (t - b) / p);
}

let last = 0, clock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
  if (document.hidden) return;
  clock += dt;
  theme.value += (theme.target - theme.value) * (1 - Math.exp(-dt * 9));
  paper.now.lerpColors(paper.light, paper.dark, theme.value);
  canvas.style.transform = `translate3d(0,${scrollY}px,0)`;
  renderer.setScissor(0, 0, W, H); renderer.setClearColor(0, 0); renderer.clear();
  for (const v of views) {
    const r = v.el.getBoundingClientRect();
    v.visible = r.bottom > 0 && r.top < H && r.width > 0;
    if (!v.visible) continue;
    if (v.w !== r.width || v.h !== r.height) {
      v.w = r.width; v.h = r.height;
      v.camera.aspect = v.w / v.h; v.onResize?.(v.w, v.h); v.camera.updateProjectionMatrix();
    }
    v.rect = r;
    v.update(dt, clock, r);
    const y = H - r.bottom;
    renderer.setViewport(r.left, y, r.width, r.height);
    clip(r.left, y, r.width, r.height);
    renderer.render(v.scene, v.camera);
  }
  pointer.vx *= Math.exp(-dt * 14); pointer.vy *= Math.exp(-dt * 14);
}
export function start() { resize(); requestAnimationFrame(frame); }

export function studio(scene, strength = 1) {
  scene.environment = envMap; scene.environmentIntensity = 0.75 * strength;
  const key = new THREE.DirectionalLight('#fff', 2.4 * strength); key.position.set(-3, 5, 6);
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.2 * strength); rim.position.set(5, 1, -2);
  scene.add(key, rim);
}
// on the black page objects need a little more light to keep their edges
export const relight = scene => { scene.environmentIntensity = .75 + theme.value * .10; };
export const spring = (s, target, k, c, dt) => { s.v += ((target - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; };
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
