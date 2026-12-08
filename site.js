const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const track = document.querySelector('.memory-track');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let timer;

function slide(direction) {
  const starts = [...track.children].map(card => card.offsetLeft - track.firstElementChild.offsetLeft);
  const maxScroll = track.scrollWidth - track.clientWidth;
  const stops = [...new Set(starts.map(start => Math.min(start, maxScroll)))];
  const nearest = stops.reduce((best, stop, index) =>
    Math.abs(stop - track.scrollLeft) < Math.abs(stops[best] - track.scrollLeft) ? index : best, 0);
  const next = (nearest + direction + stops.length) % stops.length;
  track.scrollTo({left: stops[next], behavior: reduced.matches ? 'instant' : 'smooth'});
}

function schedule() {
  clearInterval(timer);
  if (!reduced.matches && visible && !document.hidden && !track.contains(document.activeElement)) {
    timer = setInterval(() => slide(1), 5500);
  }
}
document.querySelector('[data-prev]').addEventListener('click', () => { slide(-1); schedule(); });
document.querySelector('[data-next]').addEventListener('click', () => { slide(1); schedule(); });
track.addEventListener('focusin', schedule);
track.addEventListener('focusout', () => requestAnimationFrame(schedule));
track.addEventListener('pointerdown', schedule, {passive: true});
document.addEventListener('visibilitychange', schedule);
reduced.addEventListener('change', schedule);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}, {threshold: 0.3}).observe(track);


const game = document.querySelector('.game-frame');
const gameDialog = document.querySelector('.game-dialog');
document.querySelectorAll('[data-open-demo]').forEach(trigger => {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    if (!game.hasAttribute('src')) game.src = game.dataset.src;
    gameDialog.showModal();
  });
});
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== game.contentWindow) return;
  if (event.data?.lototoClose === true) {
    gameDialog.close();
    return;
  }
  if (event.data?.lototoOrder === true) {
    gameDialog.close();
    location.hash = 'price';
    return;
  }
  const height = event.data?.lototoHeight;
  if (Number.isFinite(height) && height >= 200 && height <= 900) game.style.height = height + 'px';
});
