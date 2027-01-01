/* Menü am Handy, auf der Startseite und den Seiten unter /wert */
{
const narrowNav = matchMedia('(max-width: 900px)');
const root = document.documentElement;
const burger = document.querySelector('.burger');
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
narrowNav.addEventListener('change', () => menu(false));
}
