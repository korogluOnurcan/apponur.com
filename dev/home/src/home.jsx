import { render } from 'preact/compat';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText as Split } from 'gsap/SplitText';
import Lenis from 'lenis';
import FlowingMenu from './reactbits/FlowingMenu';
import ScrollReveal from './reactbits/ScrollReveal';
import SplitText from './reactbits/SplitText';

gsap.registerPlugin(ScrollTrigger, Split);
gsap.defaults({ ease: 'expo.out', duration: 0.9 });
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Lenis: one scroll for the whole page ---------- */
if (!reduced) {
  const lenis = new Lenis({ lerp: 0.11, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- the door: the keyhole opens into the interview room ---------- */
const door = $('.door');
const bar = $('.bar');
const ask = $('.ask');
const copy = $('.hero-copy');
const pos = { p: 0 };
let wanted = 0;
const draw = () => {
  window.__door(pos.p);
  const open = pos.p > 0.5;
  bar.classList.toggle('room-open', pos.p > 0.62 && !bar.classList.contains('solid'));
  // While the gold rim passes behind the links they step aside.
  bar.classList.toggle('nav-off', pos.p > 0.1 && pos.p < 0.62 && innerWidth > 860);
  // On a phone the keyhole grows over the words, so they leave first.
  copy.style.opacity = innerWidth <= 860 && innerWidth < innerHeight ? Math.max(0, 1 - pos.p / 0.12) : '';
  ask.inert = !open;
  copy.inert = open;
};
const openTo = p => {
  if (reduced) p = p > 0.4 ? 1 : 0;
  if (p === wanted) return;
  wanted = p;
  if (reduced) { pos.p = p; draw(); }
  else gsap.to(pos, { p, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: draw });
};
ScrollTrigger.create({
  trigger: door, start: 'top top', end: 'bottom bottom',
  onUpdate: s => openTo(Math.min(1, s.progress / 0.72)),
  onRefresh: s => openTo(Math.min(1, s.progress / 0.72))
});
draw();
addEventListener('resize', draw);
document.fonts?.ready.then(draw);

// The menu stays with the door, then leaves on the way down and comes back on the way up.
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY;
  const past = y > door.offsetHeight - innerHeight * 0.9;
  bar.classList.toggle('solid', past);
  if (past) bar.classList.remove('room-open', 'nav-off');
  else draw();
  if (Math.abs(y - lastY) > 6 || !past) {
    bar.classList.toggle('away', past && y > lastY);
    lastY = y;
  }
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- the officer: a real clip that waits, asks and reacts ---------- */
// officer-ask.mp4 holds three parts: the question, a silent wait, then “That’s correct.”
const WAIT = 4.87, RIGHT = 12.54;
const stage = $('.stage');
const idle = $('.v-idle'), talk = $('.v-ask');
const qEl = $('.ask-q'), verdict = $('.verdict');
const load = v => { if (!v.src) { v.src = v.dataset.src; v.load(); } };
const roll = v => { load(v); v.play().catch(() => {}); };
let phase = 'idle', asked = false, sound = false, near = true;
const face = on => stage.classList.toggle('asking', on);
const toAsk = (at, next) => {
  phase = next;
  load(talk);
  talk.muted = !sound;
  talk.currentTime = at;
  talk.play().then(() => face(true)).catch(() => {});
};
// React Bits SplitText brings the question in word by word, at the pace she speaks.
const sayQuestion = () => {
  if (reduced) return;
  const q = qEl.dataset.q || (qEl.dataset.q = qEl.textContent);
  render(null, qEl);
  qEl.textContent = '';
  render(<SplitText key={performance.now()} text={q} tag="span" splitType="words" delay={250} duration={0.8} ease="expo.out" from={{ opacity: 0, y: 24 }} to={{ opacity: 1, y: 0 }} textAlign="left" threshold={0} rootMargin="0px" />, qEl);
};
const askNow = () => { asked = true; sayQuestion(); toAsk(0, 'ask'); };
const watch = () => {
  if (talk.paused || talk.seeking) return;
  const t = talk.currentTime;
  if (phase === 'ask' && t >= WAIT) phase = 'wait';
  if (phase === 'wait' && t >= RIGHT - 0.06) talk.currentTime = WAIT;
};
gsap.ticker.add(watch);
talk.addEventListener('ended', () => { phase = 'idle'; roll(idle); face(false); });
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  if (reduced) { if (!near) talk.pause(); return; }
  if (near) { if (phase === 'idle') roll(idle); else talk.play().catch(() => {}); }
  else { idle.pause(); talk.pause(); }
}).observe(stage);

ask.addEventListener('click', e => {
  const pick = e.target.closest('.pick');
  if (e.target.closest('[data-do=play]')) {
    sound = true;
    ask.classList.remove('told', 'solved');
    $$('.pick', ask).forEach(b => b.classList.remove('no', 'yes'));
    verdict.textContent = '';
    askNow();
  }
  if (pick) {
    const right = 'right' in pick.dataset;
    pick.classList.add(right ? 'yes' : 'no');
    verdict.textContent = pick.dataset.say;
    ask.classList.add('told');
    ask.classList.toggle('solved', right);
    if (right) toAsk(RIGHT + 0.02, 'right');
    if (!reduced) gsap.fromTo(verdict, { y: 16, opacity: 0 }, { y: 0, opacity: 1 });
  }
});
// She asks by herself, without sound, the first time you step into the room.
const stepIn = () => {
  if (pos.p > 0.03) load(talk);
  if (!reduced && !asked && pos.p > 0.7 && near) askNow();
};
if (!reduced) gsap.ticker.add(stepIn);

/* ---------- the showcase: the interview clip and the lesson scene ---------- */
const talkFrame = $('.talk-frame');
if (talkFrame) {
  const v = $('video', talkFrame);
  let part = '';
  const set = p => { if (p !== part) { part = p; talkFrame.dataset.part = p; } };
  if (reduced) set('right');
  else {
    gsap.ticker.add(() => {
      if (v.paused || v.seeking) return;
      const t = v.currentTime;
      if (t < 0.3) set('');
      else if (t < 5.6) set('ask');
      else if (t < 6.6) set('you');
      else if (t < RIGHT) v.currentTime = RIGHT + 0.02;
      else if (t > RIGHT + 1) set('right');
    });
    v.addEventListener('ended', () => setTimeout(() => { set(''); v.currentTime = 0; v.play().catch(() => {}); }, 1400));
    new IntersectionObserver(([e]) => { if (e.isIntersecting) roll(v); else v.pause(); }, { rootMargin: '10% 0px' }).observe(talkFrame);
  }
}
const liberty = $('.liberty');
if (liberty && !reduced) {
  new IntersectionObserver(([e]) => liberty.classList.toggle('live', e.isIntersecting)).observe(liberty);
  // Each layer sits at its own depth, so the scene opens up as you scroll and turns with the pointer.
  const st = { trigger: liberty, start: 'top bottom', end: 'bottom top', scrub: 0.5 };
  const go = (sel, from, to) => gsap.fromTo($(sel, liberty), from, { ...to, ease: 'none', scrollTrigger: st });
  go('.lady img', { yPercent: 13 }, { yPercent: -5 });
  go('.flare', { y: '13cqw' }, { y: '-5cqw' });
  go('.city1', { yPercent: 22 }, { yPercent: -14 });
  go('.city2', { yPercent: 46 }, { yPercent: -20 });
  go('.clouds', { yPercent: -18 }, { yPercent: 36 });
  gsap.from($('.teacher', liberty), { yPercent: 90, duration: 1.1, scrollTrigger: { trigger: liberty, start: 'top 45%' } });
  gsap.from($('.onthetest', liberty), { y: 70, opacity: 0, duration: 1, delay: 0.1, scrollTrigger: { trigger: liberty, start: 'top 45%' } });
  const layers = [['.lady', 16], ['.teacher', 26], ['.onthetest', 34], ['.sky', -10]].map(([q, d]) => {
    const el = $(q, liberty);
    return { d, x: gsap.quickTo(el, 'x', { duration: 0.9 }), ry: gsap.quickTo(el, 'rotationY', { duration: 0.9 }) };
  });
  if (matchMedia('(hover: hover)').matches) liberty.addEventListener('pointermove', e => {
    const r = liberty.getBoundingClientRect(), k = (e.clientX - r.left) / r.width - 0.5;
    layers.forEach(l => { l.x(k * l.d); if (l.d > 0) l.ry(k * 9); });
  }, { passive: true });
  liberty.addEventListener('pointerleave', () => layers.forEach(l => { l.x(0); l.ry(0); }));
}

/* ---------- the stars: all of them, then the ones asked, then the ones you need ---------- */
if (!reduced) {
  $$('.test').forEach(test => {
    const all = $$('.stars use', test);
    const asked = $$('.s2, .s3', test), need = $$('.s3', test), rest = $$('.s1', test);
    const rows = $$('.key li', test);
    const spread = { amount: 0.7, from: 'random' };
    gsap.set(rows.slice(1), { opacity: 0.25 });
    gsap.timeline({ scrollTrigger: { trigger: $('.stars', test), start: 'top 82%', end: 'top 18%', scrub: 0.6 }, defaults: { ease: 'none', duration: 0.25 } })
      .fromTo(all, { fill: '#274276' }, { fill: '#9DB4E0', stagger: { amount: 0.7, grid: 'auto', from: 'start' } })
      .to(rest, { fill: '#35528C', stagger: spread }, '+=0.15')
      .to(asked, { fill: '#FFFFFF', stagger: spread }, '<')
      .to(rows[1], { opacity: 1 }, '<0.3')
      .to(need, { fill: '#FF6B70', stagger: spread }, '+=0.15')
      .to(rows[2], { opacity: 1 }, '<0.3')
      .to({}, { duration: 0.3 });
  });
}

/* ---------- which test: the filing date decides ---------- */
const checker = $('.checker');
if (checker) {
  checker.hidden = false;
  const out = $('p', checker), { filed, old } = checker.elements;
  filed.max = new Date().toLocaleDateString('en-CA');
  const decide = () => {
    const ok = /^20\d\d-/.test(filed.value), is25 = filed.value >= '2025-10-20';
    $$('.test').forEach(t => t.classList.toggle('other', ok && (t.dataset.v === '2025') !== is25));
    out.innerHTML = ok ? checker.dataset[(old.checked ? 's' : 'r') + (is25 ? '25' : '08')] : '';
    if (ok && !reduced) gsap.from(out, { y: 14, opacity: 0, duration: 0.7 });
  };
  checker.addEventListener('change', decide);
  checker.addEventListener('submit', e => e.preventDefault());
}

/* ---------- today's question: the same one for everybody, a new one each day ---------- */
const today = $('.today');
if (today) {
  const es = document.documentElement.lang === 'es', qd = $('.today-q', today), ad = $('.today-a', today);
  const near2 = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near2.disconnect();
    fetch('/assets/civics.json').then(r => r.json()).then(bank => {
      const list = bank['2025'].filter(q => q.a), d = new Date();
      const q = list[(Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) * 37) % list.length];
      qd.textContent = es ? q.qe : q.q;
      ad.textContent = (es ? q.ae : q.a).slice(0, /\b(three|five)\b/i.test(q.q) ? 5 : 2).join(' · ');
    }).catch(() => {});
  }, { rootMargin: '600px 0px' });
  near2.observe(today);
  $('button', today).addEventListener('click', e => { ad.hidden = false; e.currentTarget.remove(); if (!reduced) gsap.from(ad, { y: 16, opacity: 0 }); });
}

/* ---------- the stripes: a sentence you read, a sentence that gets written ---------- */
const reading = $('[data-reveal]');
if (reading && !reduced) {
  const text = reading.textContent;
  reading.textContent = '';
  render(<ScrollReveal baseOpacity={0.25} enableBlur={false} baseRotation={0} stagger={0.9} wordAnimationEnd="top 22%">{text}</ScrollReveal>, reading);
}
const line = $('[data-write]');
if (line && !reduced) {
  const split = Split.create(line, { type: 'words,chars' });
  gsap.from(split.chars, {
    opacity: 0, x: -6, duration: 0.18, stagger: 0.045, ease: 'power1.out',
    scrollTrigger: { trigger: line, start: 'top 72%', toggleActions: 'play none none reset' }
  });
}

/* ---------- app screens ---------- */
if (!reduced) {
  $$('.shot img').forEach((img, i) => gsap.from(img, { yPercent: 34 + i * 9, duration: 1.3, scrollTrigger: { trigger: '.rail', start: 'top 85%' } }));
}

/* ---------- the study pages: React Bits FlowingMenu over the same links ---------- */
const menu = $('#study-menu');
if (!reduced && matchMedia('(hover: hover) and (min-width: 861px)').matches) {
  const items = $$('a', menu).map(a => ({ link: a.getAttribute('href'), text: $('b', a).textContent, meta: $('span', a).textContent, marquee: $('b', a).textContent }));
  menu.style.minHeight = menu.offsetHeight + 'px';
  menu.textContent = '';
  render(<FlowingMenu items={items} align="left" intro={false} speed={70} magnet={0} textColor="#16284A" bgColor="transparent" marqueeBgColor="#C92A36" marqueeTextColor="#FFFFFF" borderColor="rgba(22,40,74,.25)" ariaLabel={$('#sth').textContent} />, menu);
  menu.style.minHeight = '';
}

addEventListener('load', () => ScrollTrigger.refresh());
