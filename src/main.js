import { start, theme, pointer, reduced } from './stage.js';
import { createFace } from './face.js';
import { createChain } from './chain.js';
import { createApps } from './apps.js';
import { createProp } from './props.js';
import { makeMedals, makePassport, makeBook } from './objects.js';

const $ = s => document.querySelector(s), root = document.documentElement;

/* theme */
const toggle = $('#theme');
const setTheme = dark => { root.classList.toggle('dark', dark); toggle.setAttribute('aria-checked', dark); theme.target = dark ? 1 : 0; $('meta[name=theme-color]').content = dark ? '#000000' : '#fcfcfa'; };
setTheme(root.classList.contains('dark')); theme.value = theme.target;
toggle.addEventListener('click', () => { const d = !root.classList.contains('dark'); setTheme(d); try { localStorage.setItem('theme', d ? 'dark' : 'light'); } catch {} });

/* hero scroll: headline blurs away, second line arrives, dots lift off */
const hero = $('#hero'), stage = $('#stage'), one = $('#line-one'), two = $('#line-two'), side = document.querySelectorAll('.beside, .j-lights'), words = $('#words');
const progress = () => { const r = hero.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); };
const fade = (el, k, blur = 14, y = 0) => { el.style.opacity = k; el.style.filter = k > .99 ? '' : `blur(${(1 - k) * blur}px)`; el.style.transform = y ? `translateY(${(1 - k) * y}px)` : ''; el.style.visibility = k < .02 ? 'hidden' : 'visible'; };
const ramp = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
let lastY = scrollY, topbar = $('.top');
const up = $('#up');
function onScroll() {
  up.classList.toggle('on', $('#hero').getBoundingClientRect().bottom < innerHeight * .6);
  if (reduced.matches) return; const p = progress(), dy = scrollY - lastY; lastY = scrollY;
  // the bar slips away on the way down through the hero and returns on the way up
  if (p >= 1 || p < .02 || dy < -2) topbar.classList.remove('up'); else if (dy > 2) topbar.classList.add('up');
  fade(one, 1 - ramp(.02, .13, p), 14); side.forEach(e => fade(e, 1 - ramp(.01, .08, p), 8)); fade(words, 1 - ramp(.04, .17, p), 4);
  fade(two, Math.min(ramp(.30, .40, p), 1 - ramp(.8, .97, p)), 14, 30);
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* handwritten notes: each one appears and its arrow draws itself the first time it scrolls into view */
const inked = new IntersectionObserver(seen => seen.forEach(({ target, isIntersecting }) => { if (isIntersecting) { target.classList.remove('wait'); inked.unobserve(target); } }), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.jot:not(.j-lights, .j-top)').forEach(e => { e.classList.add('wait'); inked.observe(e); });

/* drifting words around the face */
const vocab = ['git push', '20,000 users', 'MCP', 'bonjour', '10k', 'XP', 'app store', 'marketing', 'مرحبا', 'BELRA', 'cross country', '{ }', 'streak', 'Claude', 'hello', 'sales', 'gold', 'prompt', 'deadlift', 'v1.1.0'];
const bits = vocab.map((w, i) => {
  const e = document.createElement('span'); e.textContent = w; words.append(e);
  const a = i * 2.399963, depth = (i * 7 % 10) / 10;
  e.style.cssText = `font-size:${11 + depth * 8}px;filter:blur(${((1 - depth) * 1.9).toFixed(1)}px)`;
  return { e, a, depth, rad: .27 + (i * 37 % 100) / 100 * .24, y: ((i * 53 % 100) / 100 - .5) * .74, tilt: ((i * 31 % 100) / 100 - .5) * 18 };
});
let mx = 0, my = 0;
(function drift(now) {
  if (!reduced.matches) requestAnimationFrame(drift);
  if (scrollY > innerHeight * 1.2) return;
  const t = (now || 0) / 1000, w = stage.clientWidth, h = stage.clientHeight;
  mx += ((pointer.seen ? pointer.x / innerWidth - .5 : 0) - mx) * .05; my += ((pointer.seen ? pointer.y / innerHeight - .5 : 0) - my) * .05;
  for (const b of bits) {
    const a = b.a + t * .035, c = Math.cos(a), z = Math.sin(a);
    const x = c * b.rad * 1.75 * w * .5 * 1.1 - mx * (20 + 70 * b.depth), y = (b.y + Math.sin(t * .3 + b.a) * .015) * h * .8 + h * .16 - my * (12 + 40 * b.depth);
    // stay clear of the face, fade as they pass behind it
    const calm = Math.abs(y - h * .17) < h * .13 ? h * .3 + w * .13 : h * .24, clear = Math.min(1, Math.max(0, (Math.abs(x) - calm) / (h * .1)));
    b.e.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(-b.tilt * c).toFixed(1)}deg)`;
    b.e.style.opacity = (clear * (.16 + b.depth * .3 + z * .08)).toFixed(3);
  }
})(0);

/* nav: black pill slides under the hovered word, text inverts exactly at its edge */
const nav = $('#nav'), over = nav.querySelector('.nav-over');
nav.querySelectorAll('.nav-base a').forEach(a => {
  const on = () => { const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect(); over.style.clipPath = `inset(5px ${n.right - r.right - 1}px 6px ${r.left - n.left - 1}px round 99px)`; over.style.opacity = 1; };
  a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
});
const off = () => { over.style.opacity = 0; }; nav.addEventListener('pointerleave', off); nav.addEventListener('focusout', off);

/* copy email */
const live = $('#live');
async function copyMail(mail, from) {
  let ok = true;
  try { await navigator.clipboard.writeText(mail); } catch {
    const t = document.createElement('textarea'); t.value = mail; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); from.focus();
  }
  live.textContent = ok ? 'Email address copied' : `Copying is blocked in this browser. The address is ${mail}`;
  return ok;
}
document.querySelectorAll('[data-copy]').forEach(b => {
  let timer;
  b.addEventListener('click', async () => {
    const ok = await copyMail(b.dataset.copy, b); b.classList.toggle('copied', ok); if (ok) say(COPIED, '', true, 2200);
    clearTimeout(timer); timer = setTimeout(() => { b.classList.remove('copied'); live.textContent = ''; }, 2000);
  });
});

/* the tag: every click says something else, the last one copies the email */
const tag = $('#tag'), bubble = tag.querySelector('.say'), small = tag.querySelector('small'), HELLO = 'Hi, I\u2019m Belal', COPIED = 'Email copied \u2713', EMAIL = document.querySelector('[data-copy]').dataset.copy;
const lines = [[HELLO, ''], ['I build apps solo.', 'BELRA + Dotto'], ['20,000 users later\u2026', 'still shipping'], ['The glasses stay on.', 'until you scroll'], ['Yes, the medals are real.', 'first place'], ['Hello. Bonjour. \u0645\u0631\u062d\u0628\u0627', '3 languages'], ['OK, you can stop \ud83d\ude05', ''], ['Fine. Let\u2019s talk \u2192', 'click to copy my email']];
let line = 0, sayTimer;
function say(text, sub, done, back) {
  clearTimeout(sayTimer); const old = bubble.firstElementChild, b = document.createElement('b'); b.textContent = text;
  bubble.style.setProperty('--w', bubble.offsetWidth + 'px'); old.replaceWith(b); small.textContent = sub; tag.classList.toggle('done', !!done);
  tag.classList.remove('swap'); void tag.offsetWidth; tag.classList.add('swap'); bubble.style.setProperty('--w', b.offsetWidth + 'px');
  // keep long lines on screen (offsets ignore the tilt)
  if (getComputedStyle(tag).transformOrigin.startsWith('0px')) tag.style.translate = Math.min(0, stage.clientWidth - 14 - (tag.offsetLeft + b.offsetWidth + 40)) + 'px 0'; else tag.style.translate = '';
  if (back) sayTimer = setTimeout(() => { line = 0; say(...lines[0]); }, back);
}
tag.addEventListener('click', async () => {
  if (tag.classList.contains('done')) { line = 0; return say(...lines[0]); }
  if (line === lines.length - 1) { if (await copyMail(EMAIL, tag)) say(COPIED, EMAIL, true, 4000); else say('Copying is blocked', EMAIL, false, 6000); return; }
  say(...lines[++line]);
});

/* 3D */
const props = {};
const go = href => {
  const s = $(href); s.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' }); history.replaceState(null, '', href);
  setTimeout(() => { props[href]?.arrive(); }, 450); s.querySelector('h2').focus({ preventScroll: true });
};
document.querySelectorAll('.charm-links a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.getAttribute('href')); }));

const apps = [
  { name: 'BELRA', about: $('#app-about').textContent, line: 'A mobile self-improvement app focused on progress, routines and accountability.', url: 'https://apps.apple.com/gb/app/belra-level-up-your-life/id6839760961', icon: 'assets/apps/belra.jpg', edge: '#0b1233' },
  { name: 'Dotto', about: 'Belal also made Dotto, the classic pen-and-paper game of dots and boxes for iPhone and iPad. Play a friend on one phone or take on the computer at three levels, on boards of 9, 16 or 25 boxes. It\u2019s free, works offline and needs no account.', line: 'The dots-and-boxes classic, for two.', url: 'https://apps.apple.com/gb/app/dotto-dots-and-boxes/id6848826577', icon: 'assets/apps/dotto.jpg', edge: '#ffc93c' },
  { name: 'Holo', about: 'Type a word like guitar and Holo turns it into a hologram. Your webcam follows your hands, so you can grab it, spin it and pull it apart. Belal built it to run right in the browser, and your video never leaves your device.', line: 'Hold holograms in your bare hands.', url: 'holo/', icon: 'assets/apps/holo.jpg', edge: '#6a4dff', go: 'Try Holo in your browser' }
];
const cap = $('#app-caption'), open = $('#app-open'), about = $('#app-about'), more = $('#app-link');
const show = i => {
  const go = apps[i].go || `View ${apps[i].name} on the App Store`;
  for (const e of [cap, about, more]) e.classList.add('swap');
  setTimeout(() => { cap.querySelector('strong').textContent = apps[i].name; cap.querySelector('span').textContent = apps[i].line; open.href = apps[i].url; open.setAttribute('aria-label', go); about.textContent = apps[i].about; more.href = apps[i].url; more.textContent = go; for (const e of [cap, about, more]) e.classList.remove('swap'); }, 150);
};

await Promise.all([document.fonts.load('700 40px Bricolage'), document.fonts.load('500 40px Bricolage')]).catch(() => {});
const carousel = createApps($('#apps-view'), apps, show);
$('#app-next').addEventListener('click', carousel.next); $('#app-prev').addEventListener('click', carousel.prev);
$('#apps-view').addEventListener('keydown', e => { if (e.key === 'ArrowRight') carousel.next(); if (e.key === 'ArrowLeft') carousel.prev(); });
createChain($('#chain-view'), $('#charm-label'), go);
props['#sport'] = createProp($('#sport .prop'), makeMedals(), { scale: .96, y: 1.16, spin: -.12 });
props['#background'] = createProp($('#background .prop'), makePassport(), { scale: 1.42, opens: true, spin: .16, tilt: .12 });
props['#ai'] = createProp($('#ai .prop'), makeBook(), { scale: 1.36, opens: true, spin: -.16, tilt: .12 });
start(); root.classList.add('gl-on');
createFace(stage, () => reduced.matches ? 0 : progress()).then(() => root.classList.add('face-on')).catch(e => console.error('Portrait failed to load', e));
