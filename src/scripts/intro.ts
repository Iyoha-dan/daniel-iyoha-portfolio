// The loading screen (components/Intro.astro). CSS types the logo and pops the tick from the first
// paint; this file runs the green line and the hand-off.
//
// The line is real progress: the page parsed, then its fonts ready. It never fills
// faster than 0.6 s and never waits longer than 2.5 s. Once it is full and the tick has popped, the
// big logo shrinks into the header logo (measured, so it lands exactly on it) while the paper fades.
// Any key, click, tap, wheel or scroll skips straight to the page.

const root = document.documentElement;

export function runIntro() {
  const found = document.querySelector<HTMLElement>('[data-intro-screen]');
  if (!found || !root.classList.contains('has-intro')) {
    found?.remove();
    return;
  }
  const el = found;
  const logo = el.querySelector<SVGSVGElement>('[data-intro-logo]')!;
  const paper = el.querySelector<HTMLElement>('[data-intro-paper]')!;
  const line = el.querySelector<HTMLElement>('[data-intro-line]')!;
  const tick = el.querySelector<SVGPathElement>('[data-intro-tick]')!;
  const fades = [...el.querySelectorAll<HTMLElement>('[data-intro-fade]')];
  const target = document.querySelector<SVGSVGElement>('.top .brand .logo');
  // Listening from here on (tests wait for this before pressing keys).
  el.dataset.state = 'playing';

  let over = false;
  let raf = 0;

  // ---------- the line ----------
  // The page is parsed when this runs; the hero is all text, so it's ready when its fonts are.
  // (Waiting for the window's load event would mean waiting for screenshots far down the page.)
  let goal = 0.35;
  let shown = 0;
  let last = performance.now();
  const reach = (p: number) => (goal = Math.max(goal, p));
  document.fonts.ready.then(() => reach(1));
  const cap = window.setTimeout(() => reach(1), 2500);

  // The tick pops at 540 ms (CSS); the logo can start moving once it's most of the way there.
  let ticked = false;
  tick.addEventListener('animationstart', () => window.setTimeout(() => (ticked = true), 220), { once: true });
  // If the animation never starts (a hidden tab), don't wait for it.
  const tickCap = window.setTimeout(() => (ticked = true), 1200);

  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    shown = Math.min(goal, shown + dt / 0.6);
    line.style.transform = `scaleX(${shown})`;
    if (shown >= 1 && ticked) {
      raf = 0;
      handOff();
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  // ---------- the end ----------
  function cleanUp() {
    over = true;
    cancelAnimationFrame(raf);
    clearTimeout(cap);
    clearTimeout(tickCap);
    removeEventListener('keydown', skip, true);
    removeEventListener('pointerdown', skip, true);
    removeEventListener('wheel', skip);
    removeEventListener('touchmove', skip);
    removeEventListener('scroll', onScroll);
  }
  // How it ended, for the tests: 'played' (landed in the header) or 'skipped'.
  function finish(how: 'played' | 'skipped') {
    el.remove();
    root.classList.remove('has-intro');
    root.dataset.introEnd = how;
  }

  async function handOff() {
    if (over) return;
    cleanUp();
    fades.forEach((f) => f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }));
    paper.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 80, easing: 'ease-out', fill: 'forwards' });
    const to = target?.getBoundingClientRect();
    if (!to || !to.width) {
      // No header logo to land on (it shouldn't happen): just fade.
      await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {});
      return finish('played');
    }
    const from = logo.getBoundingClientRect();
    const scale = to.width / from.width;
    await logo
      .animate([{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${scale})` }], {
        duration: 440,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'forwards',
      })
      .finished.catch(() => {});
    finish('played');
  }

  function skip() {
    if (over) return;
    cleanUp();
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' })
      .finished.catch(() => {})
      .then(() => finish('skipped'));
  }
  // A browser putting a reloaded page back where it was counts as a scroll too.
  const onScroll = () => {
    if (scrollY > 0) skip();
  };
  addEventListener('keydown', skip, true);
  addEventListener('pointerdown', skip, true);
  addEventListener('wheel', skip, { passive: true });
  addEventListener('touchmove', skip, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
}
