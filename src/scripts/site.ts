/**
 * All client behaviour of the site. Pages are swapped without a reload
 * (Astro's ClientRouter), so this module runs once: it listens on `document`
 * and refreshes what depends on the current page after every navigation.
 */
import { accents } from '../config';

const root = () => document.documentElement;

// Accent color, remembered for the visitor.

let accent = 0;
try {
  accent = Math.max(0, accents.findIndex((item) => item.name === localStorage.getItem('accent')));
} catch {}

function applyAccent() {
  root().style.setProperty('--accent', accents[accent].value);
  document.querySelectorAll('[data-accent-name]').forEach((node) => {
    node.textContent = accents[accent].name;
  });
}

function nextAccent() {
  accent = (accent + 1) % accents.length;
  applyAccent();
  try {
    localStorage.setItem('accent', accents[accent].name);
  } catch {}
}

// Intro. The first run is started by the inline script in <head>.

const introDuration = 3600;
let introTimer: number | undefined;

function finishIntro() {
  window.clearTimeout(introTimer);
  root().classList.remove('booting');
}

function startIntro() {
  finishIntro();
  // Force a reflow so the CSS animations start from the beginning.
  void document.body.offsetWidth;
  root().classList.add('booting');
  introTimer = window.setTimeout(finishIntro, introDuration);
}

// Background music. The <audio> element survives page changes.

const audio = () => document.querySelector<HTMLAudioElement>('[data-audio]');

function updatePlayer() {
  const playing = audio()?.paused === false;
  document.querySelectorAll<HTMLElement>('[data-player]').forEach((player) => {
    const button = player.querySelector('button');
    const label = playing ? player.dataset.pause : player.dataset.play;
    if (button) button.textContent = `[ ${label} ]`;
  });
}

function togglePlayer() {
  const element = audio();
  if (!element) return;
  if (element.paused) element.play().catch(updatePlayer);
  else element.pause();
}

// Home page: mark the section in view in the bottom navigation.

function updateNav() {
  if (!document.querySelector('[data-spy]')) return;
  const atEnd = window.innerHeight + window.scrollY >= root().scrollHeight - 2;
  let active = 'root';
  for (const id of ['apps', 'contact']) {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top < window.innerHeight * 0.5) active = id;
  }
  if (atEnd && window.scrollY > 0) active = 'contact';
  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((link) => {
    if (link.dataset.nav === active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// Archive: the chosen category is kept in the address, so going back restores it.

function showCategory(category: string): string {
  const buttons = [...document.querySelectorAll<HTMLElement>('[data-filter]')];
  const selected = buttons.some((button) => button.dataset.filter === category) ? category : 'all';
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === selected)));
  document.querySelectorAll<HTMLElement>('[data-category]').forEach((item) => {
    item.hidden = selected !== 'all' && item.dataset.category !== selected;
  });
  return selected;
}

function chooseCategory(category: string) {
  const selected = showCategory(category);
  const query = selected === 'all' ? '' : `?category=${selected}`;
  // The router keeps its own data in history.state: pass it on.
  history.replaceState(history.state, '', location.pathname + query);
}

// "I want it on another platform": one click, counted by public/api/vote.php.
// The button itself shows the outcome: a tick, or a cross that fades back.

const wishKey = (app: string, platform: string) => `wish:${app}:${platform}`;

function setOutcome(button: HTMLButtonElement, sign: string) {
  const label = button.querySelector('span');
  if (!label) return;
  label.dataset.label ??= label.textContent ?? '';
  label.textContent = sign || label.dataset.label;
}

function markVoted(button: HTMLButtonElement) {
  button.disabled = true;
  button.dataset.voted = '';
  setOutcome(button, '✓');
}

/** Shows the clicks this browser has already made. The server keeps its own limit. */
function updateWishes() {
  document.querySelectorAll<HTMLElement>('[data-wishes]').forEach((box) => {
    box.querySelectorAll<HTMLButtonElement>('[data-wish]').forEach((button) => {
      try {
        if (localStorage.getItem(wishKey(box.dataset.app ?? '', button.dataset.wish ?? ''))) markVoted(button);
      } catch {}
    });
  });
}

async function sendWish(button: HTMLButtonElement) {
  const app = button.closest<HTMLElement>('[data-wishes]')?.dataset.app;
  const platform = button.dataset.wish;
  if (!app || !platform) return;

  button.disabled = true;
  try {
    const response = await fetch('/api/vote.php', { method: 'POST', body: new URLSearchParams({ app, platform }) });
    const { result } = await response.json();
    if (!response.ok || (result !== 'saved' && result !== 'already')) throw new Error(result);
    markVoted(button);
    try {
      localStorage.setItem(wishKey(app, platform), '1');
    } catch {}
  } catch {
    setOutcome(button, '✕');
    window.setTimeout(() => {
      setOutcome(button, '');
      button.disabled = false;
    }, 2500);
  }
}

// Wiring.

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('[data-boot]')) finishIntro();
  else if (target.closest('[data-replay]')) startIntro();
  else if (target.closest('[data-accent-cycle]')) nextAccent();
  else if (target.closest('[data-player] button')) togglePlayer();
  else {
    const wish = target.closest<HTMLButtonElement>('[data-wish]');
    if (wish) {
      sendWish(wish);
      return;
    }
    const filter = target.closest<HTMLElement>('[data-filter]');
    if (filter) chooseCategory(filter.dataset.filter ?? 'all');
  }
});

document.addEventListener('keydown', () => {
  if (root().classList.contains('booting')) finishIntro();
});

// Media events do not bubble, hence the capture phase.
document.addEventListener('play', updatePlayer, true);
document.addEventListener('pause', updatePlayer, true);
window.addEventListener('scroll', updateNav, { passive: true });

document.addEventListener('astro:before-swap', finishIntro);
// The swap resets the attributes of <html>; restore the color before painting.
document.addEventListener('astro:after-swap', applyAccent);
document.addEventListener('astro:page-load', () => {
  applyAccent();
  updatePlayer();
  updateNav();
  updateWishes();
  if (document.querySelector('[data-filter]')) {
    showCategory(new URLSearchParams(location.search).get('category') ?? 'all');
  }
});

if (root().classList.contains('booting')) {
  introTimer = window.setTimeout(finishIntro, introDuration);
}
