// Echte Schätzungen der App aus diesen Fotos (November 2026).
const LOTS = [
  { img: 'kitchenaid', name: 'KitchenAid Artisan', basis: 'Guter Zustand, 80 Vergleichsangebote', low: 240, high: 360, alt: 'Dunkelrote KitchenAid Artisan Küchenmaschine auf einer Holzkommode' },
  { img: 'technics', name: 'Technics SL-1200', basis: 'Guter Zustand, 25 Vergleichsangebote', low: 480, high: 720, alt: 'Technics Plattenspieler mit aufgelegter Schallplatte' },
  { img: 'makita', name: 'Makita Akkuschrauber 18 V', basis: 'Guter Zustand, 14 Vergleichsangebote', low: 55, high: 100, alt: 'Türkiser Makita Akkuschrauber auf einer gelben Holzbank' },
  { img: 'walkman', name: 'Sony Walkman WM-EX116', basis: 'Guter Zustand, 11 Vergleichsangebote', low: 30, high: 60, alt: 'Silberner Sony Walkman mit Kopfhörern' },
  { img: 'thermomix', name: 'Thermomix TM5', basis: 'Sehr guter Zustand, 78 Vergleichsangebote', low: 320, high: 450, alt: 'Thermomix mit Varoma-Aufsatz auf einer Arbeitsplatte' },
];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const src = (lot) => `./assets/img/${lot.img}.webp`;
const pic = document.querySelector('.lot-pic');
const buttons = [...document.querySelectorAll('.lot-pick button')];
let current = 0;
let request = 0;

function countTo(el, to) {
  const from = Number(el.textContent);
  el.dataset.to = to;
  if (calm) { el.textContent = to; return; }
  const start = performance.now();
  const tick = (now) => {
    if (Number(el.dataset.to) !== to) return;
    const t = Math.min(1, (now - start) / 500);
    el.textContent = Math.round(from + (to - from) * (1 - (1 - t) ** 4));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function show(i) {
  if (i === current) return;
  current = i;
  const mine = ++request;
  const lot = LOTS[i];
  buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));

  const next = new Image();
  next.src = src(lot);
  next.alt = lot.alt;
  // Erst zeigen, wenn das Bild da ist. Ein schnellerer Klick danach gewinnt.
  await next.decode().catch(() => {});
  if (mine !== request) return;

  $('lot-name').textContent = lot.name;
  $('lot-basis').textContent = lot.basis;
  countTo($('lot-low'), lot.low);
  countTo($('lot-high'), lot.high);

  const old = [...pic.querySelectorAll('img')];
  pic.classList.add('swap');
  pic.insertBefore(next, pic.querySelector('.corners'));
  const clear = () => old.forEach((img) => img.remove());
  if (calm) { clear(); return; }
  next.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 620, easing: 'cubic-bezier(.76,0,.24,1)' }).finished.then(clear, clear);
}

buttons.forEach((b, i) => {
  b.addEventListener('click', () => show(i));
  b.addEventListener('pointerenter', () => { new Image().src = src(LOTS[i]); }, { once: true });
});

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el));
