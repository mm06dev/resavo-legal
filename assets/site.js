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
const things = $('.things');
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
  // Die Dinge bekommen genau den Platz, der unter dem Text frei ist, egal wie er umbricht.
  things.style.removeProperty('--u');
  const base = things.getBoundingClientRect().bottom;
  const high = base - Math.min(...flight.map(({ el }) => el.getBoundingClientRect().top));
  const room = things.offsetTop + things.offsetHeight - hero.offsetTop - hero.offsetHeight - 24;
  if (high > room) things.style.setProperty('--u', `${(flight[0].el.offsetWidth / 34) * Math.max(0.3, room / high)}px`);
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
  [hero, phone, things, sum, finder, ...bill, ...flight.map((f) => f.el)].forEach((el) => el.removeAttribute('style'));
  $('#sum').textContent = '1.400';
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
addEventListener('resize', measure);
addEventListener('load', measure);
document.fonts.ready.then(measure);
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
  // Immer eine ganze Dreiergruppe weiter.
  const group = rail.children[3].offsetLeft - rail.children[0].offsetLeft;
  rail.scrollBy({ left: Number(b.dataset.dir) * group, behavior: calm.matches ? 'auto' : 'smooth' });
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
  const goal = Math.min(pan.scrollWidth - pan.clientWidth, marks[0].offsetLeft + marks[0].offsetWidth / 2 - pan.clientWidth / 2);
  if (goal <= 0) return;
  if (calm.matches) { pan.scrollLeft = goal; return; }
  // Handy: einmal von rechts durch den Raum fahren und beim Stuhl halten. Ein Finger auf dem Bild stoppt die Fahrt.
  const from = pan.scrollWidth - pan.clientWidth;
  const start = performance.now();
  let stop = false;
  pan.addEventListener('pointerdown', () => { stop = true; }, { once: true });
  const ride = (now) => {
    if (stop) return;
    const t = clamp((now - start) / 2600);
    pan.scrollLeft = from + (goal - from) * smooth(t);
    if (t < 1) requestAnimationFrame(ride);
  };
  pan.scrollLeft = from;
  requestAnimationFrame(ride);
}, { threshold: 0.5 }).observe(room);

/* Menü am Handy */
const root = document.documentElement;
const burger = $('.burger');
const links = [...document.querySelectorAll('#menu a')];
links.forEach((a, i) => a.style.setProperty('--n', i));
const menu = (on) => {
  root.classList.toggle('menu', on);
  burger.setAttribute('aria-expanded', String(on));
  burger.setAttribute('aria-label', on ? 'Menü schließen' : 'Menü');
};
burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
links.forEach((a) => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
narrow.addEventListener('change', () => menu(false));

/* Kartenstapel am Handy: die verdeckte Karte tritt etwas zurück */
const cards = [...document.querySelectorAll('.how .card')];
function stack() {
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next || !narrow.matches || calm.matches) { card.style.transform = ''; return; }
    const covered = clamp(1 - (next.getBoundingClientRect().top - 76) / (innerHeight * 0.8));
    card.style.transform = `scale(${1 - covered * 0.06})`;
  });
}
addEventListener('scroll', () => requestAnimationFrame(stack), { passive: true });
narrow.addEventListener('change', stack);

/* Drehteller am Handy: ziehen, schwingt mit der Geschwindigkeit des Fingers aus und rastet ein */
(() => {
  const items = [...rail.children].map((li) => ({ name: li.querySelector('h3').textContent, price: li.querySelector('p').textContent, img: li.querySelector('img') }));
  const n = items.length;
  const ring = document.createElement('div');
  ring.className = 'ring';
  ring.setAttribute('role', 'group');
  ring.setAttribute('aria-label', 'Beispiele mit geschätztem Wert');
  ring.innerHTML = '<div class="ring-stage"><div class="ring-disc"></div></div><div class="ring-label" aria-live="polite"><p class="ring-name"></p><p class="ring-price"></p></div><div class="ring-dots"></div>';
  const plate = ring.querySelector('.ring-stage');
  const label = ring.querySelector('.ring-label');
  const dots = ring.querySelector('.ring-dots');
  const els = items.map((it, i) => {
    const el = document.createElement('div');
    el.className = 'ring-item';
    const img = it.img.cloneNode();
    img.alt = '';
    img.draggable = false;
    el.append(img);
    plate.append(el);
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', it.name);
    dot.addEventListener('click', () => { goal = pos + near(i - pos); run(); });
    dots.append(dot);
    return el;
  });
  rail.after(ring);
  $('#werte').classList.add('ringed');

  let pos = 0;
  let goal = 0;
  let speed = 0; // Dinge pro Sekunde
  let active = -1;
  let frame = 0;
  let last = 0;
  let drag = null;
  let labelTimer = 0;
  const near = (d) => d - Math.round(d / n) * n; // kürzester Weg im Kreis

  function paint() {
    const R = Math.min(plate.clientWidth * 0.52, 330);
    els.forEach((el, i) => {
      const a = (near(i - pos) / n) * Math.PI * 2;
      const depth = (Math.cos(a) + 1) / 2;
      el.style.transform = `translate(${Math.sin(a) * R}px, ${-(1 - depth) * plate.clientHeight * 0.13}px) scale(${0.26 + 0.74 * depth ** 1.6})`;
      el.style.opacity = 0.25 + 0.75 * depth;
      el.style.zIndex = Math.round(depth * 100);
    });
    const now = ((Math.round(pos) % n) + n) % n;
    if (now === active) return;
    const first = active < 0;
    active = now;
    [...dots.children].forEach((d, i) => d.setAttribute('aria-current', String(i === now)));
    const write = () => {
      label.querySelector('.ring-name').textContent = items[active].name;
      label.querySelector('.ring-price').textContent = items[active].price;
      label.classList.remove('off');
    };
    if (first) { write(); return; }
    label.classList.add('off');
    clearTimeout(labelTimer);
    labelTimer = setTimeout(write, 130);
  }

  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    // Kritisch gedämpfte Feder, kein Nachwippen.
    const w = 9;
    speed += (w * w * (goal - pos) - 2 * w * speed) * dt;
    pos += speed * dt;
    if (Math.abs(goal - pos) < 0.002 && Math.abs(speed) < 0.02) { pos = goal; speed = 0; frame = 0; paint(); return; }
    paint();
    frame = requestAnimationFrame(step);
  }
  function run() {
    if (calm.matches) { pos = goal; speed = 0; paint(); return; }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  plate.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { id: e.pointerId, x: e.clientX, from: pos, log: [[e.timeStamp, e.clientX]] };
    plate.setPointerCapture(e.pointerId);
  });
  plate.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    pos = drag.from - (e.clientX - drag.x) / (plate.clientWidth * 0.42);
    drag.log.push([e.timeStamp, e.clientX]);
    if (drag.log.length > 6) drag.log.shift();
    paint();
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [t0, x0] = drag.log[0];
    const [t1, x1] = drag.log[drag.log.length - 1];
    const fresh = e.timeStamp - t1 < 80 && t1 > t0;
    speed = fresh ? (-(x1 - x0) / (t1 - t0)) * 1000 / (plate.clientWidth * 0.42) : 0;
    goal = Math.round(pos + Math.max(-3, Math.min(3, speed * 0.22)));
    drag = null;
    run();
  };
  plate.addEventListener('pointerup', release);
  plate.addEventListener('pointercancel', release);
  addEventListener('resize', paint);

  // Dreht sich beim ersten Auftauchen einmal herein.
  if (!calm.matches) pos = -3;
  paint();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.4 }).observe(plate);
})();
