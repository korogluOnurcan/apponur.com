// Inner pages: the home page's scroll, a header that leaves and returns, and light movement on the way down.
import Lenis from 'lenis';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const bar = $('.bar'), office = $('.cta-art .office');
if (!reduced) {
  const lenis = new Lenis({ lerp: 0.11, anchors: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

let last = scrollY;
const links = $$('.cols2 aside a[href^="#"]');
const onScroll = () => {
  const y = scrollY;
  bar?.classList.toggle('solid', y > 30);
  if (Math.abs(y - last) > 6) { bar?.classList.toggle('away', y > 260 && y > last); last = y; }
  if (y < 260) bar?.classList.remove('away');
  if (office && !reduced) {
    const r = office.parentNode.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) office.style.transform = `translateY(${((r.top + r.height / 2) / innerHeight - .5) * -5}%)`;
  }
  // The section being read is marked in the list beside it.
  let now = null;
  for (const a of links) {
    if (!a.offsetParent) continue;
    const s = document.getElementById(a.hash.slice(1));
    if (s && s.getClientRects().length && s.getBoundingClientRect().top < innerHeight * .35) now = a;
  }
  if (now !== onScroll.now) {
    onScroll.now?.classList.remove('on'); now?.classList.add('on'); onScroll.now = now;
    const row = now?.closest('ol');
    if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: now.offsetLeft - 20, behavior: reduced ? 'auto' : 'smooth' });
  }
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// The officer breathes and smiles behind the keyhole.
const clip = $('.view video');
if (clip && !reduced) addEventListener('load', () => { clip.src = clip.dataset.src; clip.play().catch(() => {}); });

if (!reduced) {
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.summary h2,.summary li,.cta-text>*,.next h2,.cols2 section:not(.part)>h2').forEach(e => {
    if (e.closest('.cols2')?.querySelector('.qs')) return;
    if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('rise'); seen.observe(e); }
  });
  // Dictation: the sentence is written letter by letter, a new one each time.
  const line = $('.dictee p');
  if (line) {
    const all = JSON.parse(line.dataset.all);
    let i = 0;
    const write = () => {
      line.textContent = '';
      for (const c of all[i++ % all.length]) { const s = document.createElement('span'); s.textContent = c; s.className = 'off'; line.append(s); }
      const s = [...line.children];
      s.forEach((e, k) => setTimeout(() => e.classList.remove('off'), 400 + k * 52));
      setTimeout(write, 400 + s.length * 52 + 3200);
    };
    write();
  }
}
