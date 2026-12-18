// /desk page controller: picks list or 3D view, keeps the object list, the panels, the address
// (#camera opens the camera) and the 3D scene in step. The scene itself (Three.js) is loaded
// only once the 3D view is on, so the list view never downloads it.
import type { DeskScene } from './desk-scene';

const root = document.documentElement;
const main = document.querySelector<HTMLElement>('[data-desk]');

if (main) {
  const sceneBox = main.querySelector<HTMLElement>('[data-scene]')!;
  const tag = main.querySelector<HTMLElement>('[data-tag]')!;
  const toggle = main.querySelector<HTMLButtonElement>('[data-view-toggle]')!;
  const picks = [...main.querySelectorAll<HTMLButtonElement>('[data-pick]')];
  const panels = [...main.querySelectorAll<HTMLElement>('[data-panel]')];
  const ids = picks.map((b) => b.dataset.pick!);
  const names = Object.fromEntries(picks.map((b) => [b.dataset.pick!, b.textContent!.replace(/^\s*\d+\s*/, '').trim()]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const darkDevice = matchMedia('(prefers-color-scheme: dark)');
  const phone = matchMedia('(max-width: 960px)');

  const webgl = (() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  })();

  let scene: DeskScene | null = null;
  let loading: Promise<void> | null = null;
  let selected: string | null = null;

  const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && darkDevice.matches);

  function select(id: string | null, { scroll = false } = {}) {
    selected = id && ids.includes(id) ? id : null;
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === selected)));
    panels.forEach((p) => p.toggleAttribute('data-open', p.dataset.panel === (selected ?? '')));
    main!.dataset.selected = selected ?? '';
    history.replaceState(null, '', selected ? `#${selected}` : location.pathname + location.search);
    scene?.focus(selected);
    if (!scroll || !selected || main!.dataset.view !== '3d') return;
    const behavior: ScrollBehavior = reduceMotion.matches ? 'auto' : 'smooth';
    // On phones the object list scrolls sideways: keep the chosen one in sight.
    const chip = picks.find((b) => b.dataset.pick === selected)!;
    const list = chip.closest('ol')!;
    const offset = chip.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + offset - (list.clientWidth - chip.offsetWidth) / 2, behavior });
    if (phone.matches) {
      // The sheet covers the bottom half, so bring the desk up under the sticky header.
      const header = document.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0;
      scrollTo({ top: sceneBox.getBoundingClientRect().top + scrollY - header - 8, behavior });
    } else sceneBox.scrollIntoView({ block: 'nearest', behavior });
  }

  function loadScene() {
    loading ??= import('./desk-scene')
      .then(({ createDesk }) => {
        scene = createDesk({
          container: sceneBox,
          tag,
          names,
          reduceMotion: reduceMotion.matches,
          dark: isDark(),
          onPick: (id) => {
            if (id === 'lamp') switchTheme();
            select(id === selected && id !== 'lamp' ? null : id, { scroll: true });
          },
        });
        sceneBox.dataset.ready = '';
        if (selected) scene.focus(selected);
      })
      .catch(() => setView('list', false));
    return loading;
  }

  function setView(view: 'list' | '3d', remember = true) {
    main!.dataset.view = view;
    toggle.setAttribute('aria-pressed', String(view === 'list'));
    if (remember) {
      try {
        localStorage.setItem('desk-view', view);
      } catch {}
    }
    if (view === '3d') loadScene();
  }

  // The lamp works the header's theme switch, so the choice is saved the same way.
  function switchTheme() {
    document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.click();
  }

  // ---------- wiring ----------
  picks.forEach((b, i) => {
    b.addEventListener('click', () => select(b.dataset.pick === selected ? null : b.dataset.pick!, { scroll: true }));
    b.addEventListener('focus', () => scene?.preview(b.dataset.pick!));
    b.addEventListener('blur', () => scene?.preview(null));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      picks[(i + step + picks.length) % picks.length].focus();
    });
  });

  main.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((b) =>
    b.addEventListener('click', () => {
      const was = selected;
      select(null);
      picks.find((p) => p.dataset.pick === was)?.focus();
    }),
  );
  main.querySelectorAll<HTMLButtonElement>('[data-theme-action]').forEach((b) => b.addEventListener('click', switchTheme));

  main.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !selected || main.dataset.view !== '3d') return;
    const was = selected;
    select(null);
    picks.find((p) => p.dataset.pick === was)?.focus();
  });

  toggle.hidden = !webgl;
  toggle.addEventListener('click', () => setView(main.dataset.view === 'list' ? '3d' : 'list'));

  // The scene follows the theme, whichever way it changes.
  new MutationObserver(() => scene?.setDark(isDark())).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  darkDevice.addEventListener('change', () => scene?.setDark(isDark()));

  // ---------- start ----------
  let saved: string | null = null;
  try {
    saved = localStorage.getItem('desk-view');
  } catch {}
  if (webgl && saved !== 'list') setView('3d', false);
  select(location.hash.slice(1) || null);
  // A link to another object while already on the page (or Back/Forward) changes only the hash.
  addEventListener('hashchange', () => select(location.hash.slice(1) || null));
}
