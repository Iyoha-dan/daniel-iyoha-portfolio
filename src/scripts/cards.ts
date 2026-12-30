// The project pictures on the homepage and the Work page: when you reach one, it plays a short scene
// from the real site once, then rests on a picture of the last moment. The picture is what's in the
// page, so it is also what people get with reduced motion, data saving, no JavaScript, or a clip that
// won't load or play. The clips are made by scripts/film-cards.mjs.

const FADE = 200;
const FIRST = 500; // let the card finish arriving before it plays
const APART = 2600; // two cards on screen: the second starts when the first has made its point
const STUCK = 1200;

type Card = { shot: HTMLElement; video?: HTMLVideoElement; ready: boolean; seen: boolean; done: boolean };

const cards = new Map<Element, Card>();

const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !saving && 'IntersectionObserver' in window) {
  const phone = matchMedia('(max-width: 560px)'); // same width as the pictures' switch in the page's styles
  let last = -APART;
  let timer = 0;

  const finish = (card: Card) => {
    card.done = true;
    const video = card.video;
    video?.classList.remove('on');
    setTimeout(() => video?.remove(), FADE + 50);
    near.unobserve(card.shot);
    reach.unobserve(card.shot);
  };

  // One clip starts at a time, from the top of the page down. Scrolled past before its turn: it waits
  // for the next visit, and doesn't hold up the others.
  const waiting = () => [...cards.values()].filter((c) => c.ready && c.seen && !c.done);
  const next = () => {
    const all = waiting();
    all.forEach((c) => c.video!.classList.add('on')); // its first moment
    if (timer || !all.length) return;
    timer = window.setTimeout(() => {
      timer = 0;
      const card = waiting().sort((a, b) => a.shot.getBoundingClientRect().top - b.shot.getBoundingClientRect().top)[0];
      if (card) {
        card.done = true;
        last = performance.now();
        card.video!.play().catch(() => finish(card)); // e.g. an iPhone in Low Power Mode
      }
      next();
    }, Math.max(FIRST, last + APART - performance.now()));
  };

  const load = (card: Card) => {
    if (card.video) return;
    near.unobserve(card.shot);
    const video = (card.video = document.createElement('video'));
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto', disablePictureInPicture: true, tabIndex: -1 });
    video.setAttribute('aria-hidden', 'true');
    video.addEventListener('loadeddata', () => {
      card.ready = true;
      // Not on screen yet: put the first moment in place now, so nothing changes in view.
      if (card.shot.getBoundingClientRect().top > innerHeight) video.classList.add('on');
      next();
    });
    // A busy phone can get stuck halfway: after a moment, show the picture instead.
    let stuck = 0;
    video.addEventListener('waiting', () => (stuck = window.setTimeout(() => finish(card), STUCK)));
    video.addEventListener('playing', () => clearTimeout(stuck));
    video.addEventListener('ended', () => finish(card));
    video.addEventListener('error', () => finish(card));
    video.src = (phone.matches && card.shot.dataset.clipPhone) || card.shot.dataset.clip!;
    card.shot.append(video);
  };

  // Fetch a clip only when its card is about a screen away.
  const near = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && load(cards.get(e.target)!)), { rootMargin: '80% 0px' });

  // On the Work page, what's under the pinned titles doesn't count as seen.
  const work = document.querySelector('[data-work-list]');
  const enough = work ? 0.45 : 0.6;
  const reach = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) cards.get(target)!.seen = intersectionRatio >= enough;
      next();
    },
    { threshold: [0, enough], rootMargin: work ? '-110px 0px -80px' : '0px' },
  );

  const start = () => {
    for (const shot of document.querySelectorAll<HTMLElement>('[data-clip]')) {
      const card: Card = { shot, ready: false, seen: false, done: false };
      cards.set(shot, card);
      near.observe(shot);
      reach.observe(shot);
    }
  };
  // Never compete with the page itself for the connection.
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}
