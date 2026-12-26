// The tick (src/components/Tick.astro).
// - It lives in one of two places: on the homepage's test panel (perch), or on the bottom edge of
//   the screen (floor), where it walks as you scroll, on a green line that shows how far you are.
//   On the homepage it hops from one to the other as you scroll away from the top and back.
// - Mouse or pen: drag it onto a heading or a Work row and let go; it checks that, then walks back.
//   Let go anywhere else and it walks straight back.
// - Touch, or a click without dragging: it lifts, a card says "tap something", the next tap on a
//   heading or a row is checked; a tap anywhere else (or "Put it back", or Escape) puts it down.
// - Its eyes follow the mouse. Reduced motion: no walking, no hops, no line; on the homepage it stays
//   on its panel, elsewhere it stands at the left of the bottom edge.
// What it checks is real: a row opens and replays its checks (WorkIndex listens for `tick:check`);
// the broken homepage headline gets its tests run; any other heading gets its contrast measured.

const tick = document.querySelector<HTMLElement>('[data-tick]');
const home = document.querySelector<HTMLElement>('[data-tick-home]');
const pupils = document.querySelector<SVGGElement>('[data-tick-pupils]');
const toast = document.querySelector<HTMLElement>('[data-tick-toast]');
const line = document.querySelector<HTMLElement>('[data-walk-line]');
const card = document.querySelector<HTMLElement>('[data-tick-card]');
const cancel = document.querySelector<HTMLButtonElement>('[data-tick-cancel]');
const headline = document.querySelector<HTMLElement>('#hero-title');
const rubble = document.querySelector<HTMLElement>('[data-rubble]');
const runTests = document.querySelector<HTMLButtonElement>('[data-run-tests]');

if (tick && pupils && toast && card && cancel) {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const SIZE = { w: 48, h: 46 };
  const FOOT = 41; // where its feet are, from the top of the tick

  type Target = { kind: 'row'; el: HTMLElement } | { kind: 'headline'; el: HTMLElement };
  const HEADINGS = 'main h1, main h2:not(.row-h), main h3';
  const targets = () =>
    [...document.querySelectorAll<HTMLElement>(`${HEADINGS}, [data-work-list] [data-row]:not([hidden]) [data-row-btn]`)].filter(
      (el) => el.offsetParent && !el.closest('dialog'),
    );
  const targetAt = (x: number, y: number): Target | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (tick.contains(el)) continue;
      const row = el.closest<HTMLElement>('[data-row]');
      if (row) return { kind: 'row', el: row };
      if (headline && rubble?.contains(el)) return { kind: 'headline', el: headline };
      const heading = el.closest<HTMLElement>(HEADINGS);
      if (heading) return { kind: 'headline', el: heading };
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

  /* Where it lives. */
  type Place = 'perch' | 'floor';
  let at: Place = home ? 'perch' : 'floor';
  let busy = false;
  let press: { x: number; y: number; dx: number; dy: number; id: number; dragging: boolean } | null = null;
  const phone = matchMedia('(max-width: 720px)');
  const wanted = (): Place => (home && (reduced() || scrollY < (innerWidth > 1100 ? 90 : 120)) ? 'perch' : 'floor');
  // On the floor: how far along the bottom edge, as far as the page is scrolled.
  const floorX = () => {
    const [margin, w] = phone.matches ? [12, 32] : [24, SIZE.w];
    const most = document.documentElement.scrollHeight - innerHeight;
    const p = reduced() || most <= 0 ? 0 : Math.min(Math.max(scrollY / most, 0), 1);
    return margin + p * (document.documentElement.clientWidth - w - margin * 2);
  };
  const putOnFloor = () => {
    const x = floorX();
    tick.style.translate = `${x}px 0`;
    if (line && !reduced()) line.style.transform = `scaleX(${(x + (phone.matches ? 12 : 18)) / document.documentElement.clientWidth})`;
  };
  const settle = (place: Place) => {
    at = place;
    tick.classList.remove('is-away', 'is-lifted', 'is-dragging');
    tick.classList.toggle('is-floor', place === 'floor');
    tick.style.left = tick.style.top = tick.style.transition = tick.style.translate = '';
    if (place === 'perch') {
      home!.after(tick);
      if (line) line.style.transform = '';
    } else {
      if (tick.parentElement !== document.body) document.body.append(tick);
      putOnFloor();
    }
  };
  // A one-off move (a class with an animation on it), restarted if it's already running.
  const timers = new Map<string, number>();
  const move = (name: string, ms: number) => {
    if (reduced()) return;
    tick.classList.remove(name);
    void tick.offsetWidth;
    tick.classList.add(name);
    clearTimeout(timers.get(name));
    timers.set(name, window.setTimeout(() => tick.classList.remove(name), ms));
  };
  // Panel to bottom edge or back, in one hop.
  const hopTo = (place: Place) => {
    const from = tick.getBoundingClientRect();
    settle(place);
    if (reduced()) return;
    const to = tick.getBoundingClientRect();
    tick.animate(
      [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    move('is-dropping', 640);
  };
  let walking = 0;
  const sync = (scrolled: boolean) => {
    if (busy || press?.dragging) return;
    const place = wanted();
    if (place !== at) return hopTo(place);
    if (at !== 'floor') return;
    putOnFloor();
    if (!scrolled || reduced()) return;
    tick.classList.add('is-walking');
    clearTimeout(walking);
    walking = window.setTimeout(() => tick.classList.remove('is-walking'), 180);
  };
  let queued = false;
  addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        sync(true);
      });
    },
    { passive: true },
  );
  // The page grows and shrinks (rows opening, pictures loading) and turns with the phone.
  new ResizeObserver(() => sync(false)).observe(document.body);
  addEventListener('resize', () => sync(false));
  settle(wanted());
  // Arriving with the page turn: it lands here once the page is in place.
  document.documentElement.addEventListener('turned', () => move('is-landing', 950));

  // Away: over the page, at viewport coordinates.
  const place = (x: number, y: number) => {
    tick.style.left = `${x}px`;
    tick.style.top = `${y}px`;
  };
  const leave = () => {
    if (tick.classList.contains('is-away')) return;
    const r = tick.getBoundingClientRect();
    clearTimeout(walking);
    tick.classList.remove('is-floor', 'is-walking', 'is-landing', 'is-dropping');
    tick.style.translate = '';
    if (tick.parentElement !== document.body) document.body.append(tick);
    tick.classList.add('is-away');
    place(r.left, r.top);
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
    busy = true;
    tick.classList.remove('is-lifted', 'is-dragging');
    let to = wanted();
    if (tick.classList.contains('is-away')) {
      const h = to === 'perch' ? home!.getBoundingClientRect() : { left: floorX(), top: innerHeight - SIZE.h - 1 };
      await walkTo(h.left, h.top);
      to = wanted(); // the page may have been scrolled meanwhile
    }
    settle(to);
    busy = false;
    // A hop up, a squashed landing with two puffs of dust, a happy wiggle.
    move('is-landing', 950);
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
  const say = (ok: boolean, what: string, result: string) => {
    const part = (name: string) => toast.querySelector<HTMLElement>(`[data-tick-${name}]`)!;
    part('mark').textContent = ok ? '✓' : '✗';
    part('mark').style.color = ok ? '' : '#ff8a7a';
    part('what').textContent = what;
    part('result').textContent = result;
    toast.hidden = false;
  };
  // The heading's real contrast ratio (WCAG): its colour against the first solid colour behind it.
  const contrast = (el: HTMLElement) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    const rgba = (colour: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      return ctx.getImageData(0, 0, 1, 1).data;
    };
    const light = (c: Uint8ClampedArray) => {
      const [r, g, b] = [c[0], c[1], c[2]].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    let behind: HTMLElement | null = el;
    while (behind && rgba(getComputedStyle(behind).backgroundColor)[3] < 250) behind = behind.parentElement;
    const [a, b] = [light(rgba(getComputedStyle(el).color)), light(rgba(getComputedStyle(behind ?? document.body).backgroundColor))];
    const style = getComputedStyle(el);
    const px = parseFloat(style.fontSize);
    const large = px >= 24 || (px >= 18.66 && Number(style.fontWeight) >= 700);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return { ratio, ok: ratio >= (large ? 3 : 4.5) };
  };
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
    } else if (target.el === headline && document.documentElement.dataset.headline === 'broken' && runTests) {
      runTests.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await wait(reduced() ? 0 : 700);
      await hop();
    } else {
      if (target.el === headline) say(true, 'headline › is intact', '· 1 passed');
      else {
        const words = target.el.textContent!.trim().replace(/\s+/g, ' ');
        const { ratio, ok } = contrast(target.el);
        say(ok, `${words.length > 18 ? words.slice(0, 17).trim() + '…' : words} › contrast ${ratio.toFixed(1)}:1`, ok ? '· passed' : '· failed');
      }
      await hop();
      await wait(1600);
      toast.hidden = true;
    }
    await goHome();
  };

  /* Mouse and pen: drag. A press that doesn't move counts as a tap. */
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
  cancel.addEventListener('click', () => stopPicking(true));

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
