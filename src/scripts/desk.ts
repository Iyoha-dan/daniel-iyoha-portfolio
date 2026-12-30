// /desk page controller: keeps the object list, the panels, the address (#camera opens the
// camera) and the 3D scene in step. The view (desk or list) is picked before paint by the inline
// script in desk.astro; this only loads the scene (Three.js) when the desk view is on, so the
// list view never downloads it.
import type { DeskScene } from './desk-scene';

const root = document.documentElement;
const main = document.querySelector<HTMLElement>('[data-desk]');

if (main) {
  const sceneBox = main.querySelector<HTMLElement>('[data-scene]')!;
  const tag = main.querySelector<HTMLElement>('[data-tag]')!;
  const status = main.querySelector<HTMLElement>('[data-desk-status]')!;
  const toggle = main.querySelector<HTMLButtonElement>('[data-view-toggle]')!;
  const picks = [...main.querySelectorAll<HTMLButtonElement>('[data-pick]')];
  const panels = [...main.querySelectorAll<HTMLElement>('[data-panel]')];
  const ids = picks.map((b) => b.dataset.pick!);
  // Name tags read "Camera · DREWSVISUALZ": the object, then the work it opens.
  const names = Object.fromEntries(picks.map((b) => [b.dataset.pick!, b.dataset.tagLabel!]));
  const titleOf = (id: string) => main.querySelector(`#desk-${id} h2`)?.textContent?.trim() ?? id;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const darkDevice = matchMedia('(prefers-color-scheme: dark)');
  const phone = matchMedia('(max-width: 960px)');

  let scene: DeskScene | null = null;
  let loading: Promise<void> | null = null;
  let selected: string | null = null;

  const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && darkDevice.matches);
  const is3d = () => main.dataset.view === '3d';
  const chipFor = (id: string | null) => picks.find((b) => b.dataset.pick === id);

  // The object buttons are one Tab stop (arrow keys move inside), so the project panel is the
  // very next Tab after them.
  function rove(to: HTMLButtonElement) {
    picks.forEach((b) => (b.tabIndex = b === to ? 0 : -1));
  }

  function select(id: string | null, { scroll = false, announce = true } = {}) {
    const was = selected;
    selected = id && ids.includes(id) ? id : null;
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === selected)));
    panels.forEach((p) => p.toggleAttribute('data-open', p.dataset.panel === (selected ?? '')));
    main!.dataset.selected = selected ?? '';
    if (selected) rove(chipFor(selected)!);
    history.replaceState(null, '', selected ? `#${selected}` : location.pathname + location.search);
    scene?.focus(selected);
    if (announce && selected !== was) {
      status.textContent = selected ? `Opened ${titleOf(selected)}. Its details follow the list of objects.` : 'Back to the whole desk.';
    }
    if (!scroll || !selected) return;
    const behavior: ScrollBehavior = reduceMotion.matches ? 'auto' : 'smooth';
    // List view: bring the card into view (it is marked by data-open).
    if (!is3d()) {
      main!.querySelector(`#desk-${selected}`)?.scrollIntoView({ block: 'center', behavior });
      return;
    }
    // On phones the object list scrolls sideways: keep the chosen one in sight.
    const chip = chipFor(selected)!;
    const list = chip.closest('ol')!;
    const offset = chip.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + offset - (list.clientWidth - chip.offsetWidth) / 2, behavior });
    if (phone.matches) {
      // The sheet covers the bottom half, so bring the desk up under the sticky header.
      const header = document.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0;
      scrollTo({ top: sceneBox.getBoundingClientRect().top + scrollY - header - 8, behavior });
    } else sceneBox.scrollIntoView({ block: 'nearest', behavior });
  }

  // Back to the whole desk, with focus on the object that was open.
  function stepBack() {
    const was = selected;
    select(null);
    chipFor(was)?.focus({ preventScroll: true });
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
            // A click on empty space or the bare desk steps back out of a close-up.
            if (!id) return void (selected && select(null));
            if (id === 'lamp') switchTheme();
            // A second click on the open object goes to its page: the case study, the CV or the game.
            const page = id === selected && main!.querySelector<HTMLAnchorElement>(`#desk-${id} .btn-solid[href^="/"]`);
            if (page) return page.click();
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
  rove(picks[0]);
  picks.forEach((b, i) => {
    b.addEventListener('click', () => select(b.dataset.pick === selected ? null : b.dataset.pick!, { scroll: true }));
    // Only keyboard focus previews an object: focus put back after a mouse click shouldn't leave
    // a lifted object and its tag behind.
    b.addEventListener('focus', () => {
      rove(b);
      if (b.matches(':focus-visible')) scene?.preview(b.dataset.pick!);
    });
    b.addEventListener('blur', () => scene?.preview(null));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      picks[(i + step + picks.length) % picks.length].focus();
    });
  });

  main.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((b) => b.addEventListener('click', stepBack));
  main.querySelectorAll<HTMLButtonElement>('[data-theme-action]').forEach((b) => b.addEventListener('click', switchTheme));

  // Esc works wherever focus is: after a click on the canvas it sits on <body>, outside <main>.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !selected || !is3d() || e.defaultPrevented) return;
    // Leave Esc to the header's hiring menu when it's open (capture runs before its own listener
    // closes it, so the menu is still marked open here).
    if (document.querySelector('.top [aria-expanded="true"]')) return;
    stepBack();
  }, true);

  toggle.addEventListener('click', () => setView(is3d() ? 'list' : '3d'));

  // The scene follows the theme, whichever way it changes.
  new MutationObserver(() => scene?.setDark(isDark())).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  darkDevice.addEventListener('change', () => scene?.setDark(isDark()));

  // ---------- start ----------
  setView(is3d() ? '3d' : 'list', false);
  select(location.hash.slice(1) || null, { scroll: !!location.hash, announce: false });
  // A link to another object while already on the page (or Back/Forward) changes only the hash.
  addEventListener('hashchange', () => select(location.hash.slice(1) || null, { scroll: true }));
}
