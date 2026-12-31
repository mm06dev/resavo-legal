const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Quer gehaltene Handys: zu wenig Höhe für die Bühne, dort steht alles untereinander.
const flat = matchMedia('(max-height: 500px)');
const $ = (s) => document.querySelector(s);
const clamp = (v) => Math.min(1, Math.max(0, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const euro = (n) => Math.round(n).toLocaleString('de-DE');

/* Bühne: Beim Scrollen wandern die Dinge nacheinander ins iPhone und der Betrag zählt mit. */
const stage = $('#stage');
const phone = $('#stage-phone');
const hero = $('.hero-text');
const sum = $('.sum');
const finder = $('.finder');
const bill = [...document.querySelectorAll('.bill li')];
// Reihenfolge wie in der Liste, Beträge wie im Screenshot der App (zusammen 1.400).
const flight = [['.t-kitchenaid', 300], ['.t-thermomix', 380], ['.t-makita', 75], ['.t-technics', 600], ['.t-walkman', 45]]
  .map(([s, value], i) => ({ el: $(s), value, from: 0.24 + i * 0.105 }));
const FLY = 0.15;
let way = [];
let queued = false;

function measure() {
  if (!document.documentElement.classList.contains('live')) return;
  flight.forEach(({ el }) => { el.style.transform = 'none'; });
  phone.style.transform = 'none';
  const p = phone.getBoundingClientRect();
  way = flight.map(({ el }) => {
    const r = el.getBoundingClientRect();
    return { x: p.left + p.width / 2 - (r.left + r.width / 2), y: p.top + p.height / 2 - (r.top + r.height / 2), s: (p.width * 0.52) / r.width };
  });
  draw();
}

function draw() {
  queued = false;
  if (!way.length) return;
  const run = stage.offsetHeight - innerHeight;
  const p = clamp(-stage.getBoundingClientRect().top / run);

  const leave = span(p, 0.02, 0.13);
  hero.style.opacity = 1 - leave;
  hero.style.transform = `translateY(${-leave * 60}px)`;
  hero.style.visibility = leave === 1 ? 'hidden' : 'visible';

  const rise = smooth(span(p, 0.06, 0.24));
  phone.style.transform = `translateY(${(1 - rise) * innerHeight}px)`;

  let total = 0;
  flight.forEach(({ el, value, from }, i) => {
    const t = span(p, from, from + FLY);
    const e = smooth(t);
    const w = way[i];
    // Leichter Bogen statt gerader Linie.
    const arc = Math.sin(e * Math.PI) * -innerHeight * 0.07;
    el.style.transform = `translate(${w.x * e}px, ${w.y * e + arc}px) scale(${1 + (w.s - 1) * e})`;
    el.style.opacity = 1 - span(t, 0.86, 1);
    const landed = span(t, 0.8, 1);
    total += value * landed;
    bill[i].style.opacity = landed;
    bill[i].style.transform = `translateY(${(1 - landed) * 12}px)`;
  });
  $('#sum').textContent = euro(total);
  sum.style.opacity = span(p, 0.14, 0.22);
  finder.style.opacity = 1 - span(p, 0.8, 0.87);
}

function mode() {
  const live = !calm.matches && !flat.matches;
  document.documentElement.classList.toggle('live', live);
  if (live) { measure(); return; }
  way = [];
  [hero, phone, sum, finder, ...bill, ...flight.map((f) => f.el)].forEach((el) => el.removeAttribute('style'));
  $('#sum').textContent = '1.400';
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
addEventListener('resize', measure);
addEventListener('load', measure);
calm.addEventListener('change', mode);
flat.addEventListener('change', mode);
mode();

/* Beispiele: Pfeile */
const rail = $('#rail');
const arrows = [...document.querySelectorAll('.arrows button')];
const edges = () => {
  arrows[0].disabled = rail.scrollLeft < 8;
  arrows[1].disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
};
arrows.forEach((b) => b.addEventListener('click', () => {
  const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
  rail.scrollBy({ left: Number(b.dataset.dir) * step * 2, behavior: calm.matches ? 'auto' : 'smooth' });
}));
rail.addEventListener('scroll', edges, { passive: true });
edges();

/* Verkaufsart: Betrag zählt vom gerade sichtbaren Wert weiter */
const modeN = $('#mode-n');
let shown = 600;
let ticket = 0;
document.querySelectorAll('.seg input').forEach((input, i) => {
  const pick = () => {
    $('.seg').style.setProperty('--s', i);
    const to = Number(input.value);
    const from = shown;
    const mine = ++ticket;
    if (calm.matches) { shown = to; modeN.textContent = to; return; }
    const start = performance.now();
    const tick = (now) => {
      if (mine !== ticket) return;
      const t = clamp((now - start) / 450);
      shown = from + (to - from) * (1 - (1 - t) ** 4);
      modeN.textContent = euro(shown);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  input.addEventListener('change', pick);
  if (input.checked && i !== 1) pick();
});

/* Einblenden */
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-in]').forEach((el) => seen.observe(el));

/* Raum: Tippen auf ein Ding öffnet seine Karte */
const room = $('#room-pic');
const pan = $('#room-pan');
const pop = $('#pop');
const marks = [...document.querySelectorAll('.mk')];
const narrow = matchMedia('(max-width: 900px)');
let open = null;
let hideTimer = 0;

function place(mark) {
  if (narrow.matches) return;
  const f = room.getBoundingClientRect();
  const m = mark.getBoundingClientRect();
  const right = m.right - f.left + 18;
  const fits = right + pop.offsetWidth + 14 <= f.width;
  const left = fits ? right : m.left - f.left - pop.offsetWidth - 18;
  const top = Math.min(f.height - pop.offsetHeight - 14, Math.max(14, m.top - f.top + m.height / 2 - pop.offsetHeight / 2));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  pop.style.setProperty('--ox', fits ? '0%' : '100%');
  pop.style.setProperty('--oy', `${m.top - f.top + m.height / 2 - top}px`);
}

function crop(mark) {
  // Ausschnitt aus dem Raumbild, mittig auf das Ding.
  const el = pop.querySelector('.pop-pic');
  const [l, t, w, h] = ['--l', '--t', '--mw', '--mh'].map((v) => parseFloat(mark.style.getPropertyValue(v)) / 100);
  const W = Math.min(el.clientWidth / (w * 1.25), (el.clientHeight * 1.4996) / (h * 1.2));
  const H = W / 1.4996;
  el.style.backgroundSize = `${W}px ${H}px`;
  el.style.backgroundPosition = `${el.clientWidth / 2 - (l + w / 2) * W}px ${el.clientHeight / 2 - (t + h / 2) * H}px`;
}

function closePop(back) {
  if (!open) return;
  open.setAttribute('aria-expanded', 'false');
  if (back) open.focus({ preventScroll: true });
  open = null;
  pop.classList.add('off');
  hideTimer = setTimeout(() => { pop.hidden = true; }, 220);
}

function openPop(mark) {
  clearTimeout(hideTimer);
  if (open) open.setAttribute('aria-expanded', 'false');
  open = mark;
  mark.setAttribute('aria-expanded', 'true');
  for (const k of ['name', 'meta', 'value', 'basis']) pop.querySelector(`.pop-${k}`).textContent = mark.dataset[k];
  pop.classList.add('off');
  pop.hidden = false;
  place(mark);
  crop(mark);
  if (narrow.matches) pan.scrollTo({ left: mark.offsetLeft + mark.offsetWidth / 2 - pan.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  requestAnimationFrame(() => requestAnimationFrame(() => pop.classList.remove('off')));
}

marks.forEach((m) => m.addEventListener('click', () => (open === m ? closePop() : openPop(m))));
pop.querySelector('.pop-x').addEventListener('click', () => closePop(true));
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(true); });
document.addEventListener('click', (e) => { if (open && !e.target.closest('.mk, .pop')) closePop(); });
addEventListener('resize', () => { if (open) { place(open); crop(open); } });
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  room.classList.add('scan');
  // Handy: das Bild ist breiter als der Schirm, also beim Stuhl anfangen.
  pan.scrollLeft = marks[0].offsetLeft + marks[0].offsetWidth / 2 - pan.clientWidth / 2;
}, { threshold: 0.5 }).observe(room);
