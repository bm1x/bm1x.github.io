import * as THREE from 'three';
import { HandSet, openCamera, read } from './hands.js';
import { Grip, choose, SMALL, BIG } from './grip.js';
import { ghosts, LOOP } from './ghost.js';
import { shared } from './model.js';
import { fromWords, fromFile, Oops } from './yours.js';
import { find, fromFind, surprise } from './things.js';
import { Clip, canFilm } from './clip.js';

const $ = s => document.querySelector(s), body = document.body, video = $('#me'), ink = $('#hands'), pen = ink.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#holo'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { body.dataset.mode = 'none'; throw e; }
renderer.setClearColor(0, 0);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 50); let W, H, unit, lift = 0, things = [], grip = null; // grip: the one being held, or the last one touched
// one in the middle, a row across the screen, or two by two on a tall one
function place() {
  const w = W / unit, h = H / unit, n = things.length, tall = w < 3.4 && n > 1, cols = tall ? 2 : n, gap = tall ? w / 2 : Math.min(1.36, w / (n + .05)); things.forEach((o, i) => {
    const row = i / cols | 0, inRow = Math.min(cols, n - row * cols), rows = Math.ceil(n / cols); o.grip.edge = { x: w / 2 - .15, y: h / 2 - .1 }; o.fits = Math.min(1, gap / (tall ? 1.35 : 1.3)); o.grip.rest.set((i % cols - (inRow - 1) / 2) * gap, tall ? ((rows - 1) / 2 - row) * 1.62 + .32 : .16, 0);
    if (mode === 'demo') { o.grip.rest.set(0, 0, 0); o.fits = 1; } if (mode === 'mouse' && o === picked) { o.grip.rest.set(0, w < 3.4 ? .3 : .2, 0); o.fits = 1; } });
}
function resize() { W = innerWidth; H = innerHeight; const r = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(r); renderer.setSize(W, H, false); ink.width = W * r; ink.height = H * r; pen.setTransform(r, 0, 0, r, 0, 0); shared.uPx.value = r; camera.aspect = W / H; const tall = Math.max(3.1, 2.15 / camera.aspect); camera.position.z = tall / 2 / Math.tan(Math.PI / 12); unit = H / tall; camera.updateProjectionMatrix(); place(); }
const hands = new HandSet(); let mode = 'demo', cam = null, clock = 0, lastFrame = -1, step = 0, seen = 0, wait = 0, picked = null, act = 0; const shut = new Map(), opened = new Set(), spread = s => { s = Math.max(0, Math.min(1, (s - 1.1) / .3)); return s * s * (3 - 2 * s); };
addEventListener('resize', resize); resize();
const plane = (x, y) => new THREE.Vector3((x - W / 2) / unit, (H / 2 + lift - y) / unit, 0);

/* one line of coaching that moves on when you've done it */
const TIPS = { camera: ['Hold up a hand', 'Pinch any of these to grab it', 'Keep hold and turn your wrist', 'Now grab it with your other hand too, and pull', ''], mouse: [matchMedia('(pointer: coarse)').matches ? 'Drag to spin it, pinch to pull it open' : 'Drag to spin it, scroll to pull it open'] };
const say = t => { if ($('#tip').textContent !== t) $('#tip').textContent = t; };
function coach(dt) {
  const now = things.find(o => o.grip === grip), apart = now && spread(grip.scale) > .6; if (apart) opened.add(now);
  if (mode === 'mouse') return say(apart ? now.about : TIPS.mouse[0]); if (mode !== 'camera') return; const n = hands.list.length, held = Math.max(0, ...things.map(o => o.grip.held.length)); seen = n ? 0 : seen + dt;
  if (step === 0 && n) step = 1; if (step === 1 && held) step = 2; if (step === 2 && held && grip.turned > .9) step = 3; if (step === 3 && opened.size) step = 4;
  say(seen > 2.5 ? (step ? 'I can\u2019t see your hands. Try more light, or move back a little.' : TIPS.camera[0]) : apart ? now.about : step === 4 ? (things.every(o => opened.has(o)) ? 'That\u2019s all of them. You\u2019re good at this.' : 'Try pulling the others open too') : TIPS.camera[step]);
}
function go(m) { endClip(false); mode = body.dataset.mode = m; hands.clear(); shut.clear(); opened.clear(); fingers.clear(); step = seen = 0; act = 0; clock = 0; for (const o of things) { o.grip.home(); o.grip.scale = 1; o.grip.vel.set(0, 0, 0); o.grip.spin.set(0, 0, 0); o.U.uShow.value = calm.matches ? 1 : 0; } choosePicked(m === 'mouse' ? 0 : -1); for (const o of things) o.grip.pos.copy(o.grip.rest); }
function choosePicked(i) { picked = things[i] || null; if (picked) { grip = picked.grip; grip.idle = 0; } for (const o of things) if (o !== picked) o.grip.home(); names(); place(); }
const button = (text, go) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', go); return b; };
function names() { $('#pick').replaceChildren(...things.map((o, i) => { const b = button(o.name, () => choosePicked(i)); b.setAttribute('aria-pressed', o === picked); return b; })); }

/* bringing your own */
const add = $('#add'), word = $('#word'), bad = $('#bad'), pickFile = $('#file'); let busy = false;
const outfit = o => { o.grip = new Grip(o.r); o.grip.idle = 9; o.i = Math.random() * 9; o.U.uShow.value = calm.matches ? 1 : 0; o.part(0); o.k = 0; return o; };
const bin = o => o.g.traverse(m => { m.geometry?.dispose(); if (m.material) { m.material.uniforms?.map?.value?.dispose(); m.material.dispose(); } });
const drop = old => { scene.remove(old.g); bin(old); opened.delete(old); for (const [id, g] of shut) if (g === old.grip) shut.set(id, null); };
function swapIn(o) { // the first thing you add clears away the random ones; after four, the oldest makes room
  outfit(o); o.mine = true; o.when = performance.now(); if (things.some(q => !q.mine)) { things.forEach(drop); things = []; }
  const same = things.filter(q => q.base === o.name).map(q => q.name); o.base = o.name; for (let n = 2; same.includes(o.name); n++) o.name = `${o.base} ${n}`;
  let at = things.length; if (at > 3) { at = things.reduce((m, q, i) => q.when < things[m].when ? i : m, 0); drop(things[at]); } things[at] = o; scene.add(o.g); if (!things.some(q => q.grip === grip)) grip = o.grip;
  if (mode === 'mouse') choosePicked(at); else { if (mode === 'demo') { act = -1; clock = at * LOOP; } place(); } o.grip.pos.copy(o.grip.rest); names();
}
async function bring(make) {
  if (busy || !things.length) return; busy = true; bad.textContent = ''; add.setAttribute('aria-busy', true);
  try { const o = await make(); swapIn(o); add.close(); word.value = ''; guess(); $('#note').className = ''; if (mode === 'demo') $('#note').textContent = 'That\u2019s in. Turn on your camera to pick it up.'; } catch (e) { if (!(e instanceof Oops)) console.error(e); bad.textContent = e instanceof Oops ? e.message : 'That didn\u2019t work. Try a different file.'; if (!add.open) add.showModal(); }
  busy = false; add.removeAttribute('aria-busy');
}
const files = async list => { for (const f of [...list].slice(0, 4)) { await bring(() => fromFile(f)); if (bad.textContent) break; } };
for (const b of document.querySelectorAll('.add')) b.addEventListener('click', () => { bad.textContent = ''; add.showModal(); add.focus(); }); for (const d of document.querySelectorAll('dialog')) { d.querySelector('.shut').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
const guess = () => { const f = word.value.trim() && find(word.value); $('#guess').textContent = f ? f.face === f.name ? f.face : `${f.face} ${f.name}` : ''; }; word.addEventListener('input', guess);
const object = () => { const t = word.value.trim(); if (!t) throw new Oops('Type a word first.'); const f = find(t), o = f && fromFind(f, t); if (!o) throw new Oops(f ? 'Your device can\u2019t draw that one. Try another word.' : `I don\u2019t know \u201c${[...t].slice(0, 18).join('')}\u201d yet. Try something like guitar, dog or pizza, or make it into letters.`); return o; };
$('#words').addEventListener('submit', e => { e.preventDefault(); bring(async () => object()); }); $('#letters').addEventListener('click', () => bring(() => fromWords(word.value))); $('#lucky').addEventListener('click', () => bring(async () => surprise(1, things.map(o => o.name.toLowerCase()))[0])); pickFile.addEventListener('change', async () => { await files(pickFile.files); pickFile.value = ''; });
let over = 0; addEventListener('dragover', e => { e.preventDefault(); body.classList.add('drop'); clearTimeout(over); over = setTimeout(() => body.classList.remove('drop'), 180); }); addEventListener('drop', e => { e.preventDefault(); body.classList.remove('drop'); if (e.dataTransfer.files.length) files(e.dataTransfer.files); });
addEventListener('paste', e => { const f = e.clipboardData?.files; if (f?.length) { e.preventDefault(); files(f); } });

/* saving a clip */
const SECONDS = 8, save = $('#save'), clipBox = $('#clip'), show = $('#show'), share = $('#share'), keep = $('#keep'); let clip = null, count = 0, file = null; if (!canFilm) save.remove();
const startClip = () => { count = 0; try { clip = new Clip(W, H); save.classList.add('live'); } catch (e) { console.error(e); endClip(false); } };
async function endClip(use) {
  const c = clip; clip = null; count = 0; save.textContent = 'Save a clip'; save.classList.remove('live'); if (!c) return; const f = await c.stop().catch(e => { if (use) console.error(e); }); if (!use) return;
  $('#cliph').textContent = f ? 'Your clip' : 'That clip didn\u2019t save'; $('#clipnote').textContent = f ? 'It stays on this device until you share it.' : 'Close this and try again.'; show.hidden = keep.hidden = !f; share.hidden = !f || !navigator.canShare?.({ files: [f] }); if (f) { file = f; show.src = keep.href = URL.createObjectURL(f); keep.download = f.name; show.play().catch(() => 0); } if (!clipBox.open) clipBox.showModal();
}
save.addEventListener('click', () => { if (clip || count) endClip(true); else if (mode === 'camera') { count = 3; save.textContent = 'Cancel'; } else startClip(); }); // on camera there's a moment to get your hands up
share.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => 0)); clipBox.addEventListener('close', () => { URL.revokeObjectURL(show.src); show.removeAttribute('src'); show.load(); file = null; });
for (const e of ['resize', 'visibilitychange']) (e === 'resize' ? window : document).addEventListener(e, () => { if (clip) endClip(true); });

/* camera */
let turnOn = 0; const fail = t => { $('#note').textContent = t; $('#note').className = 'oops'; };
const WHY = { NotAllowedError: 'The camera is blocked. Allow it from the icon in your address bar, then try again.', NotFoundError: 'I can\u2019t find a camera on this device. You can still use your mouse or finger.', NotReadableError: 'Another app is using your camera. Close it, then try again.' };
$('#start').addEventListener('click', async () => {
  const b = $('#start'), note = $('#note'), was = b.textContent; b.disabled = true; b.textContent = 'Waiting for your camera'; note.className = ''; let ticking = 0;
  const mine = ++turnOn;
  try { if (!navigator.mediaDevices) throw { name: 'NotFoundError' }; const got = await openCamera(video, () => { // runs up to 99% straight away, then waits there for the real thing
    const from = performance.now(), step = () => { const t = (performance.now() - from) / 1000; b.textContent = `Getting ready ${Math.min(99, Math.round(103 * (1 - Math.exp(-t * 2.4))))}%`; if (t > 7) note.textContent = 'Nearly there. The first time takes a little longer.'; }; step(); ticking = setInterval(step, 50); }); if (mine !== turnOn) got.stop(); else { cam = got; cam.stream.getVideoTracks()[0].onended = () => { if (cam === got) { leave(); fail('Your camera was turned off.'); } }; lastFrame = -1; go('camera'); $('#stop').focus({ preventScroll: true }); } }
  catch (e) { console.warn(e); if (mine === turnOn) fail(WHY[e.name] || 'The hand tracking didn\u2019t load. Check your connection and try again.'); }
  clearInterval(ticking); if (/^Nearly/.test(note.textContent)) note.textContent = 'Your video and files never leave this device.'; b.disabled = false; b.textContent = was;
});
const leave = () => { cam?.stop(); cam = null; say(''); go('demo'); };
$('#stop').addEventListener('click', () => { leave(); $('#start').focus({ preventScroll: true }); }); $('#mouse').addEventListener('click', () => { turnOn++; go('mouse'); }); addEventListener('pagehide', () => cam?.stop());
$('#hide').addEventListener('click', e => { const off = body.classList.toggle('unseen'); e.currentTarget.setAttribute('aria-pressed', off); });

/* mouse, finger and keys */
const fingers = new Map(); let apart = 0, size = 1; const up = new THREE.Vector3(0, 1, 0), spin = new THREE.Quaternion(), axis = new THREE.Vector3(), stage = $('#holo'); let px = 0, py = 0;
const turn = (dx, dy, dt) => { const a = Math.hypot(dx, dy) * .0085; if (!a) return; axis.set(dy, dx, 0).normalize(); grip.q.premultiply(spin.setFromAxisAngle(axis, a)); grip.spin.lerp(axis.multiplyScalar(Math.min(12, a / dt)), .4); grip.idle = 0; };
const zoom = k => { if (!grip) return; grip.scale = Math.max(SMALL, Math.min(BIG, grip.scale * k)); grip.idle = 0; };
stage.addEventListener('pointerdown', e => { if (mode !== 'mouse' || !picked) return; stage.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); grip.spin.set(0, 0, 0); grip.squash = .7; if (fingers.size === 2) { const [a, b] = [...fingers.values()]; apart = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; size = grip.scale; } });
stage.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; if (fingers.size === 1) { px += e.clientX - f[0]; py += e.clientY - f[1]; } f[0] = e.clientX; f[1] = e.clientY; if (fingers.size === 2) { const [a, b] = [...fingers.values()]; zoom(size * Math.hypot(a[0] - b[0], a[1] - b[1]) / apart / grip.scale); } });
const lift_ = e => { fingers.delete(e.pointerId); }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(k, lift_);
stage.addEventListener('wheel', e => { if (mode !== 'mouse') return; e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0016)); }, { passive: false });
addEventListener('keydown', e => { if ($('dialog[open]')) return; if (e.key === 'Escape' && mode !== 'demo') return $('#stop').click(); if (mode !== 'mouse') return; const k = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }[e.key]; if (k) { px += k[0]; py += k[1]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.12); else if (e.key === '-') zoom(1 / 1.12); });

/* the hands, drawn as thin light */
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]];
function drawHands(list, dim) {
  pen.clearRect(0, 0, W, H); pen.lineCap = pen.lineJoin = 'round';
  for (const h of list) {
    const p = h.draw, k = Math.hypot(p[10] - p[34], p[11] - p[35], (p[0] - p[18]) * .7, (p[1] - p[19]) * .7) / 130, on = things.some(o => o.grip.held.includes(h.id)), c = on ? '255,196,46' : '150,180,255'; h.fade = Math.min(1, (h.fade || 0) + .06); pen.globalAlpha = h.fade * dim;
    const path = () => { pen.beginPath(); for (const b of BONES) b.forEach((i, n) => pen[n ? 'lineTo' : 'moveTo'](p[i * 2], p[i * 2 + 1])); };
    path(); pen.strokeStyle = `rgba(${c},.13)`; pen.lineWidth = 11 * k; pen.stroke(); pen.strokeStyle = `rgba(${c},.75)`; pen.lineWidth = Math.max(1.2, 1.7 * k); pen.stroke();
    for (let i = 0; i < 21; i++) { const tip = i && i % 4 === 0; pen.beginPath(); pen.arc(p[i * 2], p[i * 2 + 1], (tip ? 4.2 : 2.4) * k, 0, 7); pen.fillStyle = tip ? '#fff' : `rgb(${c})`; pen.fill(); }
    // the ring closes as you pinch, so you can see a grab coming
    if (!on) { const r = (30 - 19 * h.close) * k; pen.beginPath(); pen.arc(h.x, h.y, r, 0, 7); pen.strokeStyle = mode === 'camera' && things.some(o => o.grip.over(plane(h.x, h.y))) ? '#ffc42e' : 'rgba(255,255,255,.4)'; pen.lineWidth = 1.6; pen.stroke(); }
  }
  pen.globalAlpha = 1;
}

let last = 0;
requestAnimationFrame(function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; if (document.hidden) return; clock += dt; shared.uTime.value = calm.matches ? 0 : clock;
  if (!things.length) return; const demo = mode === 'demo', side = demo && W >= 700; lift += ((demo && !side ? H * -.19 : 0) - lift) * .1;
  if (mode === 'camera' && cam && video.readyState > 1 && video.currentTime !== lastFrame) { lastFrame = video.currentTime; try { hands.feed(read(cam.model, video, W, H), now); } catch (e) { console.error(e); leave(); fail('The hand tracking stopped. Try turning the camera on again.'); } }
  else if (demo) {
    const n = calm.matches ? 0 : Math.floor(clock / LOOP) % things.length; if (n !== act) { act = n; const o = things[n]; o.U.uShow.value = calm.matches ? 1 : 0; o.grip.home(); o.grip.pos.set(0, 0, 0); o.grip.scale = 1; }
    hands.feed(ghosts(calm.matches ? 2.9 : clock, side ? W * .715 : W / 2, H / 2 + lift, unit, things[act].half), now);
  }
  const off = side ? W * .215 / unit : 0, list = hands.glide(dt), near = list.map(h => { const p = plane(h.x, h.y); p.x -= off; return { id: h.id, p, q: h.q, grab: h.grab }; }), live = demo ? [things[act]] : things; choose(live.map(o => o.grip), near, shut);
  if (mode === 'mouse') { if (px || py) { turn(px, py, dt); px = py = 0; } else if (fingers.size === 1) grip.spin.multiplyScalar(Math.exp(-dt * 14)); if (fingers.size) grip.idle = 0; }
  for (const o of live) { const g = o.grip; g.calm.setFromAxisAngle(up, calm.matches ? 0 : Math.sin(clock * .7 + o.i) * .42); g.step(dt, near); if (g.held.length) grip = g; }
  // whatever is in your hands comes forward and the rest dims behind it
  const front = mode === 'mouse' ? picked : live.find(o => o.grip.held.length) || live.find(o => o.grip === grip && o.grip.scale > 1.25), ease = k => 1 - Math.exp(-dt * k);
  for (const o of things) {
    const g = o.grip, on = live.includes(o), held = g.held.length || (o === picked && fingers.size), k = spread(g.scale), behind = front && front !== o && !g.held.length; o.g.visible = on && o.U.uDim.value > .02; if (!on) continue;
    g.size += ((behind ? o.fits * .86 : front === o ? 1 : o.fits) - g.size) * ease(9); o.back = (o.back || 0) + ((behind ? -1.5 : 0) - (o.back || 0)) * ease(8); o.U.uDim.value += ((behind ? (mode === 'mouse' ? 0 : .3) : 1) - o.U.uDim.value) * ease(8);
    o.U.uGrip.value += ((held ? 1 : 0) - o.U.uGrip.value) * ease(12); o.U.uShow.value = Math.min(1, o.U.uShow.value + dt / 1.3); if (Math.abs(k - (o.k ?? -1)) > .0005) o.part(o.k = k);
    o.g.position.set(g.pos.x + off, g.pos.y - lift / unit, o.back); o.g.quaternion.copy(g.q); o.g.scale.setScalar(g.scale * g.size * (1 + (o.fit * (W < H ? .84 : 1) - 1) * k) * (1 - .05 * g.squash));
  }
  if (count) { count = Math.max(0, count - dt); if (count) say(`Filming in ${Math.ceil(count)}`); else startClip(); } else coach(dt);
  drawHands(list, demo ? .8 : 1); renderer.render(scene, camera);
  if (clip) { clip.draw(mode === 'camera' && !body.classList.contains('unseen') ? video : null, [renderer.domElement, ink]); const left = Math.ceil(SECONDS - clip.time), t = `Finish ${Math.max(1, left)}`; if (save.textContent !== t) save.textContent = t; if (clip.time > SECONDS) endClip(true); }
});
document.fonts.load('750 40px Bricolage').catch(() => 0).then(() => { things = surprise(4).map(outfit); for (const o of things) scene.add(o.g); grip = things[0].grip; renderer.compile(scene, camera); clock = 0; names(); place(); if (mode !== 'demo') go(mode); });
