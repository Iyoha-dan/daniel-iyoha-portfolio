// The tick on the test panel (src/components/Tick.astro).
// - Mouse or pen: drag it onto the headline or a Work row and let go; it checks that, then walks
//   back. Let go anywhere else and it walks straight back.
// - Touch, or a click without dragging: it lifts, a card says "tap something", the next tap on the
//   headline or a row is checked; a tap anywhere else (or "Put it back", or Escape) puts it down.
// - Its eyes follow the mouse. Reduced motion: no eyes moving, no walking, no hop.
// Checking a row sends it `tick:check` (WorkIndex opens it and replays its checks); checking the
// broken headline presses "Run tests"; an intact headline gets a passing line.

const tick = document.querySelector<HTMLElement>('[data-tick]');
const home = document.querySelector<HTMLElement>('[data-tick-home]');
const pupils = document.querySelector<SVGGElement>('[data-tick-pupils]');
const toast = document.querySelector<HTMLElement>('[data-tick-toast]');
const card = document.querySelector<HTMLElement>('[data-tick-card]');
const cancel = document.querySelector<HTMLButtonElement>('[data-tick-cancel]');
const headline = document.querySelector<HTMLElement>('#hero-title');
const rubble = document.querySelector<HTMLElement>('[data-rubble]');
const runTests = document.querySelector<HTMLButtonElement>('[data-run-tests]');

if (tick && home && pupils && toast && card && cancel && headline) {
  const nest = tick.parentElement!;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const SIZE = { w: 48, h: 46 };
  const FOOT = 41; // where its feet are, from the top of the tick

  type Target = { kind: 'row'; el: HTMLElement } | { kind: 'headline'; el: HTMLElement };
  const targets = () => [headline, ...document.querySelectorAll<HTMLElement>('[data-work-list] [data-row]:not([hidden]) [data-row-btn]')];
  const targetAt = (x: number, y: number): Target | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (tick.contains(el)) continue;
      const row = el.closest<HTMLElement>('[data-row]');
      if (row) return { kind: 'row', el: row };
      if (headline.contains(el) || (rubble && rubble.contains(el))) return { kind: 'headline', el: headline };
    }
    return null;
  };
  const outline = (on: boolean) => targets().forEach((el) => el.classList.toggle('tick-can', on));
  let over: HTMLElement | null = null;
  const hover = (el: HTMLElement | null) => {
    if (over === el) return;
    over?.classList.remove('tick-over');
    over = el;
    over?.classList.add('tick-over');
  };

  /* Where it is: home (in the panel's corner, absolute) or away (fixed, over the page). */
  const place = (x: number, y: number) => {
    tick.style.left = `${x}px`;
    tick.style.top = `${y}px`;
  };
  const leave = () => {
    if (tick.classList.contains('is-away')) return;
    const r = tick.getBoundingClientRect();
    document.body.append(tick);
    tick.classList.add('is-away');
    place(r.left, r.top);
  };
  const settle = () => {
    tick.classList.remove('is-away', 'is-lifted', 'is-dragging');
    tick.style.left = tick.style.top = tick.style.transition = '';
    nest.insertBefore(tick, home.nextSibling);
  };
  // Walks to a spot (viewport coordinates), or jumps there with reduced motion.
  const walkTo = async (x: number, y: number) => {
    const r = tick.getBoundingClientRect();
    const far = Math.hypot(x - r.left, y - r.top);
    if (reduced() || far < 2) return place(x, y);
    // A steady walk (legs going, a little bob), easing only at the very end.
    const ms = Math.min(1100, 360 + far * 0.7);
    tick.classList.add('is-walking');
    tick.style.transition = `left ${ms}ms cubic-bezier(0.3, 0.1, 0.3, 1), top ${ms}ms cubic-bezier(0.3, 0.1, 0.3, 1)`;
    place(x, y);
    await wait(ms);
    tick.style.transition = '';
    tick.classList.remove('is-walking');
  };
  const goHome = async () => {
    tick.classList.remove('is-lifted', 'is-dragging');
    const h = home.getBoundingClientRect();
    const onScreen = h.bottom > 0 && h.top < innerHeight;
    if (tick.classList.contains('is-away') && onScreen) await walkTo(h.left, h.top);
    settle();
    // Back on its edge: a hop up, a squashed landing with two puffs of dust, a happy wiggle.
    if (reduced()) return;
    tick.classList.add('is-landing');
    await wait(950);
    tick.classList.remove('is-landing');
  };
  const hop = async () => {
    if (reduced()) return;
    tick.classList.add('is-hopping');
    await wait(840);
    tick.classList.remove('is-hopping');
  };

  /* Where it stands while it checks, clear of the words: in a row, in the empty space before the
     arrow (on phones, on the row's top edge above the arrow); on the headline, just after its last
     word (or above the headline's first word when the line runs to the edge). */
  const spotFor = (target: Target) => {
    if (target.kind === 'row') {
      const b = target.el.querySelector<HTMLElement>('[data-row-btn]')!.getBoundingClientRect();
      return innerWidth > 960 ? { x: b.right - SIZE.w - 72, y: b.top + (b.height - SIZE.h) / 2 } : { x: b.right - SIZE.w, y: b.top - FOOT };
    }
    const range = document.createRange();
    range.selectNodeContents(target.el);
    const lines = [...range.getClientRects()].filter((r) => r.width > 0);
    const last = lines[lines.length - 1] ?? target.el.getBoundingClientRect();
    if (last.right + 8 + SIZE.w < innerWidth - 8) return { x: last.right + 8, y: last.bottom - FOOT - 4 };
    const b = target.el.getBoundingClientRect();
    return { x: b.left, y: b.top - FOOT };
  };

  /* Checking something: stand by it, do what its button does, then head home. */
  let busy = false;
  const check = async (target: Target) => {
    busy = true;
    leave();
    tick.classList.remove('is-lifted', 'is-dragging');
    let spot = spotFor(target);
    await walkTo(spot.x, spot.y);
    if (target.kind === 'row') {
      target.el.dispatchEvent(new CustomEvent('tick:check'));
      // The row above may close as this one opens, moving it: follow it.
      await wait(reduced() ? 0 : 460);
      spot = spotFor(target);
      await walkTo(spot.x, spot.y);
      await hop();
      await wait(900);
    } else if (document.documentElement.dataset.headline === 'broken' && runTests) {
      runTests.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await wait(reduced() ? 0 : 700);
      await hop();
    } else {
      toast.hidden = false;
      await hop();
      await wait(1200);
      toast.hidden = true;
    }
    await goHome();
    busy = false;
  };

  /* Mouse and pen: drag. A press that doesn't move counts as a tap. */
  let press: { x: number; y: number; dx: number; dy: number; id: number; dragging: boolean } | null = null;
  tick.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0) return;
    e.preventDefault();
    const r = tick.getBoundingClientRect();
    press = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId, dragging: false };
    // Listened for on the document: the tick moves out of the panel mid-drag, which would drop a
    // pointer capture.
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', onCancel);
  });
  const unlisten = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', release);
    document.removeEventListener('pointercancel', onCancel);
  };
  function onMove(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    if (!press.dragging) {
      if (e.pointerType === 'touch' || Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return;
      press.dragging = true;
      if (picking) stopPicking(false);
      leave();
      tick.classList.add('is-lifted', 'is-dragging');
      outline(true);
    }
    place(e.clientX - press.dx, e.clientY - press.dy);
    const r = tick.getBoundingClientRect();
    const t = targetAt(r.left + r.width / 2, r.top + FOOT + 6);
    hover(t ? (t.kind === 'row' ? t.el.querySelector<HTMLElement>('[data-row-btn]') : t.el) : null);
  }
  function release(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const was = press;
    press = null;
    unlisten();
    if (!was.dragging) return picking ? stopPicking(true) : startPicking();
    outline(false);
    hover(null);
    const r = tick.getBoundingClientRect();
    const t = targetAt(r.left + r.width / 2, r.top + FOOT + 6);
    if (t) check(t);
    else goHome();
  }
  function onCancel(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    const was = press;
    press = null;
    unlisten();
    if (was.dragging) {
      outline(false);
      hover(null);
      goHome();
    }
  }

  /* Tap mode: lifted, a card explains, the next tap decides. */
  let picking = false;
  const onTap = (e: MouseEvent) => {
    const el = e.target as Element;
    if (card.contains(el) || tick.contains(el)) return;
    const t = targetAt(e.clientX, e.clientY);
    stopPicking(!t);
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    check(t);
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stopPicking(true);
  const startPicking = () => {
    picking = true;
    tick.classList.add('is-lifted');
    card.hidden = false;
    outline(true);
    document.addEventListener('click', onTap, true);
    document.addEventListener('keydown', onKey);
  };
  function stopPicking(putDown: boolean) {
    picking = false;
    card.hidden = true;
    outline(false);
    document.removeEventListener('click', onTap, true);
    document.removeEventListener('keydown', onKey);
    if (putDown) tick.classList.remove('is-lifted');
  }
  cancel.addEventListener('click', () => {
    stopPicking(true);
    goHome();
  });

  /* Eyes follow the mouse, at most once a frame. */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let frame = 0;
    let mx = 0;
    let my = 0;
    addEventListener(
      'pointermove',
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (frame || reduced()) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const r = tick.getBoundingClientRect();
          const ax = mx - (r.left + 32);
          const ay = my - (r.top + 16);
          const d = Math.hypot(ax, ay) || 1;
          const k = Math.min(d / 60, 1) * 1.5;
          pupils.style.transform = `translate(${((ax / d) * k).toFixed(2)}px, ${((ay / d) * k - 0.6).toFixed(2)}px)`;
        });
      },
      { passive: true },
    );
  }
}
