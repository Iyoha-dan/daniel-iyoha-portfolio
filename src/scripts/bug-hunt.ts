// Bug hunt (src/components/BugHunt.astro): a small shop that really works, with five planted bugs
// and 60 seconds to report them. Using the shop and reporting a bug are separate: "Report a bug"
// covers every part of the shop with a button, and the next tap is the report.
// A right report fixes the bug on the spot; a wrong one costs 5 seconds.
// /playground?bugs=typo,dollars,total,twice,stock plays those five (the tests use it).
import { bugs as all } from '../data/bug-hunt';
import type { Lang } from '../i18n';

type Text = Record<string, string>;
const root = document.querySelector<HTMLElement>('[data-hunt]');

if (root) {
  const lang = root.dataset.lang as Lang;
  const text = JSON.parse(root.dataset.text!) as Text;
  const parts = JSON.parse(root.dataset.parts!) as Text;
  const $ = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const spots = [...root.querySelectorAll<HTMLElement>('[data-spot]')];
  const spot = (id: string) => spots.find((s) => s.dataset.spot === id)!;
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const set = (el: HTMLElement, value: string) => el.textContent !== value && (el.textContent = value);

  const [ROUND, BUGS, PENALTY, HINT_AFTER] = [60, 5, 5, 12];
  const [PRICE, FEE, STOCK, PHONE, DIGITS] = [12500, 1500, 5, '08012345678', 11];

  /* The round. */
  let mode: 'ready' | 'playing' | 'over' = 'ready';
  let round: string[] = [];
  let found: string[] = [];
  let left = ROUND;
  let wrong = 0;
  let quiet = 0; // seconds since the last find or hint
  let armed = false;
  let note = '';
  let clock = 0;

  /* The shop. */
  const fresh = () => ({ qty: 1, coupons: 0, stock: STOCK, bought: 0, phone: PHONE, message: '', paid: false });
  let shop = fresh();
  let paidTimer = 0;

  const live = (id: string) => round.includes(id) && !found.includes(id);

  // Two bugs you can see and three you have to make happen, never two with the same main place, and
  // at most three from the last round.
  const pick = () => {
    const asked = new URLSearchParams(location.search).get('bugs')?.split(',') ?? [];
    if (new Set(asked.filter((id) => id in all)).size === BUGS && asked.length === BUGS) return asked;
    const shuffled = Object.keys(all)
      .map((id) => ({ id, n: Math.random() }))
      .sort((a, b) => a.n - b.n)
      .map(({ id }) => id);
    const chosen: string[] = [];
    let repeats = 0;
    for (const want of [true, false]) {
      let more = want ? 2 : 3;
      for (const id of shuffled) {
        if (!more) break;
        if (!!all[id].look !== want || chosen.some((c) => all[c].at[0] === all[id].at[0])) continue;
        if (round.includes(id) && repeats === 3) continue;
        repeats += Number(round.includes(id));
        chosen.push(id);
        more--;
      }
    }
    return chosen;
  };

  /* Drawing: everything on screen follows from the values above. */
  const naira = (n: number) => `${n < 0 ? '−' : ''}₦${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
  const best = () => {
    try {
      return Number(localStorage.getItem('bug-hunt-score')) || 0;
    } catch {
      return 0;
    }
  };
  const minus = $<HTMLButtonElement>('minus');
  const plus = $<HTMLButtonElement>('plus');
  const apply = $<HTMLButtonElement>('apply');
  const pay = $<HTMLButtonElement>('pay');
  const phone = $<HTMLInputElement>('phone');
  const arm = $<HTMLButtonElement>('arm');
  const off = (b: HTMLElement, yes: boolean) => b.setAttribute('aria-disabled', String(yes));

  const draw = () => {
    root.dataset.state = mode;
    root.toggleAttribute('data-armed', armed);
    // On phones the clock and the Report button stick to the bottom of the screen: the tick, which
    // walks there, makes way (PageTurn.astro).
    document.documentElement.toggleAttribute('data-hunting', mode === 'playing');

    set($('time'), String(left));
    $('clock').classList.toggle('is-low', left <= 10 && mode === 'playing');
    set($('found'), String(found.length));
    root.querySelectorAll('[data-dot]').forEach((d, i) => d.classList.toggle('is-on', i < found.length));

    const rest = BUGS - found.length;
    set($('status'), armed ? text.armed : note || (mode === 'ready' ? text.ready : rest === 1 ? text.oneLeft : fill(text.left, { n: rest })));
    set(arm, armed ? text.cancel : text.report);
    $('shop').hidden = $('controls').hidden = mode === 'over';
    $('report').hidden = $('again-row').hidden = mode !== 'over';

    const { qty, coupons, stock } = shop;
    const sub = PRICE * qty;
    const discount = sub * 0.1 * coupons;
    const fee = stock < 1 && qty === 0 ? 0 : FEE;
    set($('stock'), stock ? `${stock} left` : 'Sold out');
    set($('qty'), String(qty).replace('-', '−'));
    off(minus, !(qty > 1 || (live('below') && stock > 0)));
    off(plus, !(qty < stock || (live('over') && stock > 0)));
    set($('subtotal'), naira(sub));
    set($('discount'), discount ? `−${naira(discount).replace('−', '')}` : naira(0));
    set($('delivery'), live('dollars') ? '$1,500' : naira(fee));
    set($('total'), naira((live('total') && qty > 0 ? PRICE : sub) - discount + fee));
    set(apply, coupons && !live('twice') ? 'Applied' : 'Apply');
    off(apply, coupons > 0 && !live('twice'));
    if (phone.value !== shop.phone) phone.value = shop.phone;
    set($('message'), shop.message);
    $('message').classList.toggle('is-good', shop.message.startsWith('Order placed'));
    set(pay, shop.paid ? 'Order placed' : stock < 1 ? 'Sold out' : live('typo') ? 'Procced to payment' : 'Proceed to payment');
    $('photo-ok').hidden = live('photo');
    $('photo-broken').hidden = !live('photo');
    spot('secure').classList.toggle('is-pale', live('pale'));
    spot('coupon').classList.toggle('is-out', live('sticks'));

    const top = best();
    $('best').hidden = !top;
    set($('best'), fill(text.best, { n: top }));
  };

  /* Playing. */
  const start = () => {
    if (mode !== 'ready') return;
    mode = 'playing';
    clock = window.setInterval(() => {
      left--;
      quiet++;
      if (left <= 0) return finish();
      if (left === 10) note = text.tenLeft;
      else if (quiet >= HINT_AFTER) {
        // Stuck for a while: a free nudge towards one of the bugs that's left.
        note = `${text.hint} ${all[round.find(live)!][lang].hint}`;
        quiet = 0;
      }
      draw();
    }, 1000);
  };

  const finish = () => {
    clearInterval(clock);
    const hadFocus = root.contains(document.activeElement);
    mode = 'over';
    left = Math.max(0, left);
    setArmed(false);
    const missed = BUGS - found.length;
    const score = found.length * 100 + (missed ? 0 : left);
    try {
      if (score > best()) localStorage.setItem('bug-hunt-score', String(score));
    } catch {}
    const verdict = $('verdict');
    set(verdict, missed === 0 ? text.shipped : missed === 1 ? text.shippedOne : fill(text.shippedMany, { n: missed }));
    root.classList.toggle('is-won', missed === 0);
    set($('score'), String(score));
    set(
      $('detail'),
      fill(missed ? text.fixed : text.fixedAll, { f: found.length, t: BUGS, s: left }) +
        (wrong === 0 ? text.noWrong : wrong === 1 ? text.oneWrong : fill(text.manyWrong, { n: wrong })),
    );
    $('rows').replaceChildren(
      ...round.map((id) => {
        const li = document.createElement('li');
        const ok = found.includes(id);
        li.className = ok ? 'is-fixed' : 'is-missed';
        const put = (tag: string, words: string) => Object.assign(li.appendChild(document.createElement(tag)), { textContent: words });
        put('strong', all[id][lang].title);
        put('span', ok ? text.tagFixed : text.tagMissed);
        put('p', all[id][lang].how);
        return li;
      }),
    );
    draw();
    // What had focus is gone: move it to the result, which also reads it out.
    if (hadFocus) verdict.focus({ preventScroll: true });
    const top = $('device').getBoundingClientRect().top;
    if (top < 64) $('device').scrollIntoView({ block: 'start' });
    root.dispatchEvent(new CustomEvent('bughunt:over', { bubbles: true }));
  };

  const again = () => {
    clearInterval(clock);
    round = pick();
    [mode, found, left, wrong, quiet, note, shop] = ['ready', [], ROUND, 0, 0, '', fresh()];
    spots.forEach((s) => s.classList.remove('is-just'));
    draw();
    arm.focus({ preventScroll: true });
  };

  /* Reporting. */
  function setArmed(on: boolean) {
    armed = on;
    for (const s of spots) {
      const hit = s.querySelector<HTMLButtonElement>('[data-hit]')!;
      // What it says right now, so it can be judged without seeing it.
      const now = s.dataset.spot === 'phone' ? shop.phone : s.dataset.says === undefined ? '' : (s.querySelector('[data-says-this]')?.textContent ?? '');
      hit.setAttribute('aria-label', [parts[s.dataset.spot!], now].filter(Boolean).join(': '));
      hit.hidden = !on;
      s.querySelector<HTMLElement>('[data-part]')!.inert = on;
    }
    $<HTMLButtonElement>('reload').inert = on;
  }
  const report = (place: string, byKeyboard: boolean) => {
    if (mode !== 'playing') return;
    const open = round.filter(live);
    const id = open.find((b) => all[b].at[0] === place) ?? open.find((b) => all[b].at.includes(place));
    if (id) {
      found.push(id);
      quiet = 0;
      note = fill(text.fixedOne, { b: all[id][lang].title });
      mend(id);
      const s = spot(place);
      s.classList.remove('is-just');
      void s.offsetWidth;
      s.classList.add('is-just');
    } else {
      wrong++;
      left = Math.max(0, left - PENALTY);
      note = fill(text.fine, { p: parts[place] });
    }
    setArmed(false);
    if (byKeyboard) arm.focus({ preventScroll: true });
    if (found.length === BUGS || left === 0) finish();
    else draw();
  };
  // The bug is fixed now, so put back whatever it broke.
  const mend = (id: string) => {
    if (id === 'below' && shop.qty < 1) shop.qty = Math.min(1, shop.stock);
    if (id === 'over') shop.qty = Math.min(shop.qty, shop.stock);
    if (id === 'twice') shop.coupons = Math.min(1, shop.coupons);
    if (id === 'letters') shop.phone = shop.phone.replace(/\D/g, '');
    if (id === 'stock' && shop.bought) {
      shop.stock = Math.max(0, STOCK - shop.bought);
      shop.qty = Math.min(Math.max(shop.qty, shop.stock ? 1 : 0), shop.stock);
    }
  };
  arm.addEventListener('click', (e) => {
    start();
    setArmed(!armed);
    draw();
    if (armed && e.detail === 0) spots[0].querySelector<HTMLElement>('[data-hit]')!.focus({ preventScroll: true });
  });
  spots.forEach((s) => s.querySelector('[data-hit]')!.addEventListener('click', (e) => report(s.dataset.spot!, (e as MouseEvent).detail === 0)));
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !armed) return;
    setArmed(false);
    draw();
    arm.focus({ preventScroll: true });
  });

  /* Using the shop. */
  const step = (by: number) => {
    const to = shop.qty + by;
    const allowed = by < 0 ? to >= 1 || live('below') : to <= shop.stock || live('over');
    if (!allowed || shop.stock < 1 || to < -9 || to > 20) return;
    Object.assign(shop, { qty: to, message: '', paid: false });
  };
  const buy = () => {
    if (shop.paid || shop.stock < 1) return;
    if (shop.qty < 1) return void (shop.message = 'Add at least 1 bag to pay.');
    if (shop.phone.length < DIGITS && !live('short')) return void (shop.message = `Enter all ${DIGITS} digits of your phone number.`);
    const stock = live('stock') ? shop.stock : Math.max(0, shop.stock - shop.qty);
    Object.assign(shop, { paid: true, message: 'Order placed. Thank you.', bought: shop.bought + shop.qty, stock, qty: stock ? 1 : 0, coupons: 0 });
    clearTimeout(paidTimer);
    paidTimer = window.setTimeout(() => {
      shop.paid = false;
      draw();
    }, 1600);
  };
  const use = (what: () => void) => () => {
    start();
    what();
    draw();
  };
  minus.addEventListener('click', use(() => step(-1)));
  plus.addEventListener('click', use(() => step(1)));
  apply.addEventListener('click', use(() => (!shop.coupons || (live('twice') && shop.coupons < 9)) && Object.assign(shop, { coupons: shop.coupons + 1, message: '' })));
  pay.addEventListener('click', use(buy));
  phone.addEventListener('input', use(() => Object.assign(shop, { phone: (live('letters') ? phone.value : phone.value.replace(/\D/g, '')).slice(0, DIGITS), message: '', paid: false })));
  $('reload').addEventListener('click', use(() => (shop = fresh())));
  $('shop').addEventListener('click', use(() => {})); // tapping any part of it starts the clock
  $('again').addEventListener('click', again);

  round = pick();
  draw();
}
