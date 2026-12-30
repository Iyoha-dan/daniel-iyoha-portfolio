// The tick (src/components/Tick.astro). It tests the page you're reading.
// - It starts on the homepage's test panel (perch), or beside the title on the other pages. When you
//   stop scrolling it hops to the section you've reached, checks one thing there, stamps a small ✓
//   (or ✗) after the heading, and stands still until you move on.
// - Which sections, and what it checks there, is in the markup: data-tick-stop="contrast" and so on
//   (see `checks` below). Every result is measured in this browser when it is shown, except the test
//   count, which comes from the last real run (Numbers.astro).
// - Mouse or pen: drag it onto a heading or a Work row and let go; it checks that, then walks back.
//   Let go anywhere else and it walks straight back.
// - Touch, or a click without dragging: it lifts, a card says "tap something", the next tap on a
//   heading or a row is checked; a tap anywhere else (or "Put it back", or Escape) puts it down.
// - Its eyes follow the mouse. Reduced motion: it is simply there, with no hops, walks or wiggles.
// A row opens and replays its checks (WorkIndex listens for `tick:check`); the broken homepage
// headline gets its tests run.

const tick = document.querySelector<HTMLElement>('[data-tick]');
const home = document.querySelector<HTMLElement>('[data-tick-home]');
const pupils = document.querySelector<SVGGElement>('[data-tick-pupils]');
const toast = document.querySelector<HTMLElement>('[data-tick-toast]');
const card = document.querySelector<HTMLElement>('[data-tick-card]');
const cancel = document.querySelector<HTMLButtonElement>('[data-tick-cancel]');
const headline = document.querySelector<HTMLElement>('#hero-title');
const rubble = document.querySelector<HTMLElement>('[data-rubble]');
const runTests = document.querySelector<HTMLButtonElement>('[data-run-tests]');

if (tick && pupils && toast && card && cancel) {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  document.body.append(toast, card); // out of the test panel, which would offset them
  const words: Record<string, string> = JSON.parse(tick.dataset.words!);
  const phone = matchMedia('(max-width: 720px)');
  // It is drawn 48 wide, smaller on phones. Its feet are 41/48 of its width below its top.
  const size = () => (phone.matches ? 36 : 48);
  const foot = () => (size() * 41) / 48;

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

  /* The sections it stops at. Each gets an empty, zero-width anchor after its last word: the stamp
     hangs on it, and it tells the tick where the words end. It takes no room, so nothing moves. */
  type Stop = { el: HTMLElement; kind: string; anchor: HTMLElement; result?: boolean };
  const lastWord = (el: HTMLElement) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last: Text | null = null;
    for (let n; (n = walker.nextNode() as Text | null); ) if (n.data.trim()) last = n;
    return last;
  };
  const stops: Stop[] = [...document.querySelectorAll<HTMLElement>('[data-tick-stop]')].map((el) => {
    const anchor = document.createElement('span');
    anchor.className = 'tick-anchor';
    anchor.setAttribute('aria-hidden', 'true');
    // (A number that counts up rewrites its own text, so there it goes after the number.)
    const last = el.querySelector('[data-count]') ?? lastWord(el);
    if (last) last.after(anchor);
    else el.append(anchor);
    return { el, kind: el.dataset.tickStop!, anchor };
  });
  const shown = (s: Stop) => s.el.offsetParent !== null;

  /* Where it stands at a stop: x is its left edge, y its feet (both in the page, not the screen).
     Beside the words and the stamp; on top of the number in the numbers section; above the words
     when the line runs to the edge. */
  const stamp = () => (phone.matches ? 20 : 26);
  const spotAt = (s: Stop) => {
    const a = s.anchor.getBoundingClientRect();
    const page = (x: number, y: number) => ({ x: x + scrollX, y: y + scrollY });
    const number = s.kind === 'tests' ? s.el : null;
    if (number) {
      const r = number.getBoundingClientRect();
      const px = parseFloat(getComputedStyle(number).fontSize);
      return page(r.left + px * 1.12, r.top + px * 0.1);
    }
    const x = a.left + (s.kind === 'end' ? 14 : 10 + stamp() + 8);
    if (x + size() <= document.documentElement.clientWidth - 8) return page(x, a.top + 2);
    const r = s.el.getBoundingClientRect();
    return page(r.left, r.top);
  };

  /* Where it lives now: at a stop, or on the panel (null). */
  let at: Stop | null = null;
  let busy = false;
  let press: { x: number; y: number; dx: number; dy: number; id: number; dragging: boolean } | null = null;
  let hopping: Animation | undefined;
  // The stop nearest the middle of the screen; none in sight means it stays where it is.
  const wanted = (): Stop | null => {
    const top = scrollY < (innerWidth > 1100 ? 90 : 120);
    if (home && top) return null;
    const open = stops.filter(shown);
    if (top) return open[0] ?? at;
    // From the header down to where people read; at the end of the page, all of it.
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let best = at;
    let nearest = Infinity;
    for (const s of open) {
      const y = s.anchor.getBoundingClientRect().top;
      const far = Math.abs(y - innerHeight / 2);
      if (y < innerHeight * 0.16 || y > innerHeight * (end ? 0.98 : 0.8) || far >= nearest) continue;
      nearest = far;
      best = s;
    }
    return best;
  };
  // Puts it there for good. Also called when the page around it moves.
  const settle = (stop: Stop | null) => {
    at = stop;
    tick.classList.remove('is-away', 'is-lifted', 'is-dragging');
    tick.classList.toggle('is-out', !!stop);
    tick.style.transition = '';
    if (!stop) {
      tick.style.left = tick.style.top = '';
      if (home && tick.previousElementSibling !== home) home.after(tick);
      return;
    }
    // A pinned title takes it along (the Work page); otherwise it stands in the page.
    const ride = stop.el.closest<HTMLElement>('[data-tick-ride]');
    if (tick.parentElement !== (ride ?? document.body)) (ride ?? document.body).append(tick);
    const { x, y } = spotAt(stop);
    const r = ride?.getBoundingClientRect();
    tick.style.left = `${x - (r ? r.left + scrollX : 0)}px`;
    tick.style.top = `${y - foot() - (r ? r.top + ride!.clientTop + scrollY : 0)}px`;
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
  // One hop, in an arc. Left behind off screen, it comes in from the nearest edge.
  const hopTo = async (stop: Stop | null) => {
    const from = tick.getBoundingClientRect();
    hopping?.cancel();
    settle(stop);
    if (reduced()) return;
    const to = tick.getBoundingClientRect();
    const dx = from.left - to.left;
    const dy = Math.min(Math.max(from.top, -to.height), innerHeight) - to.top;
    const far = Math.hypot(dx, dy);
    if (far < 2) return;
    const lift = Math.min(150, 50 + far * 0.18);
    const frames = Array.from({ length: 17 }, (_, i) => {
      const p = i / 16;
      const left = 1 - (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);
      return { transform: `translate(${dx * left}px, ${dy * left - Math.sin(Math.PI * p) * lift}px)` };
    });
    hopping = tick.animate(frames, { duration: Math.min(820, 420 + far * 0.4) });
    await hopping.finished.catch(() => {});
  };

  // The stamp's green suits what's behind it: bright on dark bands and in the dark theme.
  const shade = (s: Stop) => s.anchor.classList.toggle('on-dark', contrast(s.el).dark);
  new MutationObserver(() => stops.forEach(shade)).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  /* The checks. Each measures the page as it is in this browser. */
  type Result = { ok: boolean; text: string };
  const fill = (key: string, values: Record<string, number | string> = {}) =>
    words[key].replace(/{(\w+)}/g, (_, k) => (typeof values[k] === 'number' ? values[k].toLocaleString(document.documentElement.lang) : String(values[k])));
  const seen = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => el.offsetParent && !el.closest('dialog'));
  const checks: Record<string, (el: HTMLElement) => Result | Promise<Result>> = {
    // Are these words easy to read against what's behind them?
    contrast: (el) => {
      const { ratio, ok } = contrast(el);
      const n = ratio.toLocaleString(document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      return { ok, text: fill(ok ? 'contrast' : 'contrastBad', { n }) };
    },
    // Does any text, link or button stick out past the sides of the screen? (The page clips what
    // does, so the page's own width can't tell.)
    fits: () => {
      const wide = document.documentElement.clientWidth;
      const out = seen('main :is(h1, h2, h3, p, li, a, button, dt, dd)').filter((el) => {
        if (el.closest('[data-shop]')) return false; // Bug hunt's shop is broken on purpose
        const r = el.getBoundingClientRect();
        return r.width > 1 && (r.left < -1 || r.right > wide + 1);
      });
      return { ok: !out.length, text: fill(out.length ? 'fitsBad' : 'fits', { n: out.length }) };
    },
    // Did this section's pictures load? Ones still below the screen are fetched now.
    pictures: async (el) => {
      const all = [...el.closest('section')!.querySelectorAll('img')].filter((i) => i.offsetParent);
      const loaded = all.map((i) => {
        i.loading = 'eager';
        return i.decode().catch(() => {});
      });
      await Promise.race([Promise.all(loaded), wait(4000)]);
      const n = all.filter((i) => i.complete && i.naturalWidth).length;
      return { ok: n === all.length, text: fill('pictures', { n, of: all.length }) };
    },
    // The last run of this site's own tests.
    tests: (el) => {
      const [n, of] = [Number(el.dataset.passed), Number(el.dataset.of)];
      return { ok: n === of, text: fill('tests', { n, of }) };
    },
    // Is every project row at least 44 pixels tall and wide?
    rows: () => {
      const all = seen('[data-row]:not([hidden]) [data-row-btn]');
      const n = all.filter((b) => Math.min(b.offsetHeight, b.offsetWidth) >= 44).length;
      return { ok: n === all.length, text: fill('rows', { n, of: all.length }) };
    },
    // One main heading, and no level skipped on the way down (h2, then h3).
    headings: () => {
      const levels = seen('main :is(h1, h2, h3, h4, h5, h6)').map((h) => Number(h.tagName[1]));
      const ok = levels.filter((l) => l === 1).length === 1 && levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1);
      return { ok, text: fill(ok ? 'headings' : 'headingsBad', { n: levels.length }) };
    },
  };
  const summary = (): Result => {
    const all = stops.filter((s) => s.kind !== 'end' && s.result !== undefined);
    const bad = all.filter((s) => !s.result).length;
    return { ok: !bad, text: fill(!all.length ? 'end' : bad ? 'endBad' : all.length === 1 ? 'endOne' : 'endAll', { n: all.length, bad }) };
  };

  /* Going to a stop: hop, look, check, stamp, say so, then stand still. Scrolling on, or picking
     the tick up, calls the rest off (turn has moved on). */
  let turn = 0;
  const visit = async (stop: Stop | null, hop = true) => {
    const mine = ++turn;
    const off = () => mine !== turn;
    hush();
    if (hop) await hopTo(stop);
    if (off()) return;
    if (hop) move('is-touching', 420);
    if (!stop || stop.result !== undefined) return;
    await wait(reduced() ? 0 : 420);
    if (off()) return;
    move('is-looking', 640);
    const [r] = await Promise.all([stop.kind === 'end' ? summary() : checks[stop.kind](stop.el), wait(reduced() ? 0 : 560)]);
    if (off()) return;
    stop.result = r.ok;
    settle(stop); // the words may have moved since (a number counting up, a card sliding in)
    if (stop.kind === 'end') {
      say(null, r.text, false);
      move('is-waving', 900);
    } else {
      stop.anchor.classList.add(r.ok ? 'is-pass' : 'is-fail');
      shade(stop);
      say(r.ok, r.text, !!stop.el.closest('[data-row]'));
      move('is-nodding', 420);
    }
    await wait(2800);
    if (off()) return;
    hush();
    if (stop.kind === 'end' || hinted()) return;
    await wait(500);
    if (off()) return;
    say(null, words[matchMedia('(hover: hover) and (pointer: fine)').matches ? 'hintMouse' : 'hintTouch'], !!stop.el.closest('[data-row]'));
    await wait(3200);
    if (!off()) hush();
  };
  // The hint is said once a visit.
  const hinted = () => {
    try {
      const had = sessionStorage.getItem('tick-hint');
      sessionStorage.setItem('tick-hint', '1');
      return !!had;
    } catch {
      return true;
    }
  };

  const playing = () => document.documentElement.hasAttribute('data-hunting');
  const sync = () => {
    if (busy || press?.dragging || playing()) return;
    const stop = wanted();
    if (stop !== at) visit(stop);
  };
  let still = 0;
  addEventListener(
    'scroll',
    () => {
      clearTimeout(still);
      still = window.setTimeout(sync, 140);
      // A pinned title moves on and would leave the label behind.
      if (at?.el.closest('[data-tick-ride]') && toast.classList.contains('is-beside') && !toast.hidden) hush();
    },
    { passive: true },
  );
  // The page grows and shrinks (rows opening, pictures loading) and turns with the phone: it stays
  // with its words.
  const follow = () => {
    // A stamp with no room after the words sits above the last letter instead.
    for (const { anchor } of stops) anchor.classList.toggle('is-tight', anchor.getBoundingClientRect().left + 10 + stamp() > document.documentElement.clientWidth - 2);
    if (!busy && !press?.dragging && at) settle(at);
  };
  new ResizeObserver(follow).observe(document.body);
  addEventListener('resize', () => {
    if (toast.classList.contains('is-beside')) hush(); // it would be left where the page used to end
    follow();
  });
  document.fonts.ready.then(follow);

  settle(wanted());
  // First check once the page is in place: after the page turn, if there is one.
  const root = document.documentElement;
  const begin = () => setTimeout(() => !busy && !press && visit(wanted(), wanted() !== at), reduced() ? 0 : 500);
  if (root.hasAttribute('data-turning'))
    root.addEventListener(
      'turned',
      () => {
        move('is-landing', 950);
        begin();
      },
      { once: true },
    );
  else begin();

  // Away: over the page, at viewport coordinates.
  const place = (x: number, y: number) => {
    tick.style.left = `${x}px`;
    tick.style.top = `${y}px`;
  };
  const leave = () => {
    if (tick.classList.contains('is-away')) return;
    const r = tick.getBoundingClientRect();
    turn++;
    hush();
    hopping?.cancel();
    tick.classList.remove('is-out', 'is-walking', 'is-landing', 'is-touching', 'is-waving', 'is-nodding');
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
      const spot = to && spotAt(to);
      const h = spot ? { left: spot.x - scrollX, top: spot.y - scrollY - foot() } : home!.getBoundingClientRect();
      await walkTo(h.left, h.top);
      to = wanted(); // the page may have been scrolled meanwhile
    }
    settle(to);
    busy = false;
    // A hop up, a squashed landing with two puffs of dust, a happy wiggle.
    move('is-landing', 950);
    if (to && to.result === undefined) visit(to, false);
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
      return innerWidth > 960 ? { x: b.right - size() - 72, y: b.top + (b.height - size()) / 2 } : { x: b.right - size(), y: b.top - foot() };
    }
    const stop = stops.find((s) => s.el === target.el && s.kind !== 'end');
    if (stop) {
      const { x, y } = spotAt(stop);
      return { x: x - scrollX, y: y - scrollY - foot() };
    }
    const range = document.createRange();
    range.selectNodeContents(target.el);
    const lines = [...range.getClientRects()].filter((r) => r.width > 0);
    const last = lines[lines.length - 1] ?? target.el.getBoundingClientRect();
    if (last.right + 8 + size() < innerWidth - 8) return { x: last.right + 8, y: last.bottom - foot() - 4 };
    const b = target.el.getBoundingClientRect();
    return { x: b.left, y: b.top - foot() };
  };

  /* Checking something: stand by it, do what its button does, then head home. */
  // Says it in a small dark label: beside the tick, or above it when that would cover something; on
  // phones at the bottom of the screen, clear of the words.
  function say(ok: boolean | null, text: string, above: boolean) {
    const mark = toast!.querySelector<HTMLElement>('[data-tick-mark]')!;
    mark.hidden = ok === null;
    mark.textContent = ok ? '✓' : '✗';
    mark.classList.toggle('is-bad', ok === false);
    toast!.querySelector<HTMLElement>('[data-tick-what]')!.textContent = text;
    toast!.style.left = toast!.style.top = '';
    toast!.classList.toggle('is-beside', !phone.matches);
    toast!.hidden = false;
    if (phone.matches) return;
    const spot = at && tick!.classList.contains('is-out') ? spotAt(at) : null;
    const r = tick!.getBoundingClientRect();
    const [x, y] = spot ? [spot.x, spot.y - foot()] : [r.left + scrollX, r.top + scrollY];
    const [w, h, wide] = [toast!.offsetWidth, toast!.offsetHeight, document.documentElement.clientWidth];
    const beside = !above && x + size() + 8 + w < wide - 12;
    toast!.style.left = `${beside ? x + size() + 8 : Math.max(12, Math.min(x + size() / 2 - w / 2, wide - 12 - w))}px`;
    toast!.style.top = `${beside ? y + 3 : y - h - 6}px`;
  }
  function hush() {
    toast!.hidden = true;
  }
  // The heading's real contrast ratio (WCAG): its colour against the first solid colour behind it.
  function contrast(el: HTMLElement) {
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
    return { ratio, ok: ratio >= (large ? 3 : 4.5), dark: b < 0.2 };
  }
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
      if (target.el === headline) say(true, words.headline, true);
      else {
        const r = await checks.contrast(target.el);
        say(r.ok, r.text, true);
      }
      await hop();
      await wait(1600);
      hush();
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
    const t = targetAt(r.left + r.width / 2, r.top + foot() + 6);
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
    const t = targetAt(r.left + r.width / 2, r.top + foot() + 6);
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
