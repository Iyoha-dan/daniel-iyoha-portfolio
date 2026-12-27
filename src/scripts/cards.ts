// The homepage's project cards: when you reach one, it plays a short scene from the real site once,
// then rests on a picture of the last moment. The picture is what's in the page, so it is also what
// people get with reduced motion, data saving, no JavaScript, or a clip that won't load or play.
// The clips are made by scripts/film-cards.mjs.

const FADE = 200;
const FIRST = 500; // let the card finish arriving before it plays
const APART = 2600; // two cards on screen: the second starts when the first has made its point
const STUCK = 1200;

type Card = { shot: HTMLElement; video?: HTMLVideoElement; ready: boolean; seen: boolean; timer: number; done: boolean };

const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !saving && 'IntersectionObserver' in window) {
  const phone = matchMedia('(max-width: 560px)'); // same width as the pictures' switch in HomePage.astro
  const cards = new Map<Element, Card>();
  let last = -APART;

  const finish = (card: Card) => {
    card.done = true;
    const video = card.video;
    video?.classList.remove('on');
    setTimeout(() => video?.remove(), FADE + 50);
    near.unobserve(card.shot);
    reach.unobserve(card.shot);
  };

  const queue = (card: Card) => {
    if (card.done || !card.ready || !card.seen || card.timer) return;
    const at = Math.max(performance.now() + FIRST, last + APART);
    last = at;
    card.video!.classList.add('on');
    card.timer = window.setTimeout(() => {
      card.timer = 0;
      if (!card.seen) return; // scrolled past: it waits for the next visit
      card.done = true;
      card.video!.play().catch(() => finish(card)); // e.g. an iPhone in Low Power Mode
    }, at - performance.now());
  };

  // Fetch a clip only when its card is about a screen away.
  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const card = cards.get(target)!;
        if (!isIntersecting || card.video) continue;
        near.unobserve(target);
        const video = (card.video = document.createElement('video'));
        Object.assign(video, { muted: true, playsInline: true, preload: 'auto', disablePictureInPicture: true, tabIndex: -1 });
        video.setAttribute('aria-hidden', 'true');
        video.addEventListener('loadeddata', () => {
          card.ready = true;
          // Still below the screen: put the first moment in place now, so nothing changes in view.
          if (target.getBoundingClientRect().top > innerHeight) video.classList.add('on');
          queue(card);
        });
        // A busy phone can get stuck halfway: after a moment, show the picture instead.
        let stuck = 0;
        video.addEventListener('waiting', () => (stuck = window.setTimeout(() => finish(card), STUCK)));
        video.addEventListener('playing', () => clearTimeout(stuck));
        video.addEventListener('ended', () => finish(card));
        video.addEventListener('error', () => finish(card));
        video.src = (phone.matches && card.shot.dataset.clipPhone) || card.shot.dataset.clip!;
        card.shot.append(video);
      }
    },
    { rootMargin: '80% 0px' },
  );

  const reach = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        const card = cards.get(target)!;
        card.seen = intersectionRatio >= 0.6;
        queue(card);
      }
    },
    { threshold: [0, 0.6] },
  );

  const start = () => {
    for (const shot of document.querySelectorAll<HTMLElement>('[data-clip]')) {
      cards.set(shot, { shot, ready: false, seen: false, timer: 0, done: false });
      near.observe(shot);
      reach.observe(shot);
    }
  };
  // Never compete with the page itself for the connection.
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}
