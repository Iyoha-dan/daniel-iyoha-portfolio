import { test, expect } from '@playwright/test';
import { education, experience, hireRoutes, projects, skills, testimonials } from '../src/data/profile';
import { caseStudies } from '../src/data/case-studies';
import { deskItems } from '../src/data/desk';
import { bugs as allBugs } from '../src/data/bug-hunt';

test.beforeEach(async ({ page }, testInfo) => {
  // Tests never write to the real feedback database.
  await page.route('**/firestore.googleapis.com/**', (route) => route.fulfill({ status: 200, body: '{}' }));
  // The loading screen plays on the first page of a visit. Every test but its own starts after it,
  // so nothing waits on it (the 'intro' tests at the end of this file cover it).
  if (testInfo.titlePath.includes('intro')) return;
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem('intro-seen', '1');
    } catch {}
  });
  await page.goto('/');
});

// The Work page shows eight projects first; press its button to see the rest.
const showAllWork = async (page) => {
  const more = page.locator('[data-more-btn]');
  if (await more.isVisible()) await more.click();
};

test.describe('home', () => {
  test('has one h1 and a descriptive title', async ({ page }) => {
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/Daniel Iyoha/);
  });

  test('the Work page lists every project once, with what was checked', async ({ page }) => {
    await page.goto('/work');
    const rows = page.locator('[data-work-list] [data-row]');
    await expect(rows).toHaveCount(projects.length);
    await showAllWork(page);
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const [i, p] of projects.entries()) {
      const row = rows.nth(i);
      await expect(row.locator('.row-title')).toHaveText(p.title);
      // Plain words, not "Lighthouse 93 · 96 · 96 · 100": two scores anyone can read.
      if (p.scores) await expect(row.locator('[data-proof]')).toHaveText(`Speed ${p.scores.values[0].value} · Accessibility ${p.scores.values[1].value}`);
      // The row's button is named by its own text (no aria-label to drift from what's on screen):
      // the title first, then the kind of work. (Browsers put a space around grid items.)
      const btn = row.locator('[data-row-btn]');
      await expect(btn).not.toHaveAttribute('aria-label');
      await expect(btn).toHaveAccessibleName(new RegExp(`^${esc(p.title)}\\s*,\\s*${esc(p.kind)}\\s*\\.`));
      // The panel speaks the proof in words (the visual reports are hidden from screen readers).
      if (p.scores) await expect(row.locator('.side .sr-only')).toContainText(`Performance ${p.scores.values[0].value}`);
      if (p.results) await expect(row.locator('.side .sr-only')).toContainText(`${p.results.failed} failed`);
      if (caseStudies[p.slug]) await expect(row.locator('[data-cta]')).toHaveAttribute('href', `/work/${p.slug}`);
    }
  });

  test('links to sections that moved land on their new pages', async ({ page }) => {
    for (const [from, to] of [
      ['/#work', '/work'],
      ['/#websites', '/work'],
      ['/#qa', '/work'],
      ['/#experience', '/about#experience'],
      ['/#skills', '/about#skills'],
      ['/#bug-hunt', '/playground#bug-hunt'],
      ['/de#skills', '/de/about#skills'],
    ]) {
      await page.goto('/cv'); // so that only the #part changing still loads the page
      await page.goto(from);
      await expect(page, from).toHaveURL((url) => url.pathname + url.hash === to);
    }
  });

  test('three projects stand for the rest, with their real results', async ({ page }) => {
    const heading = page.getByRole('heading', { name: 'Selected projects' });
    await heading.scrollIntoViewIfNeeded();
    expect((await heading.boundingBox())!.height).toBeGreaterThan(20); // really shown, not only for screen readers
    const cards = page.locator('#projects .card');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      const href = await card.getAttribute('href');
      const p = projects.find((q) => `/work/${q.slug}` === href)!;
      await expect(card.locator('.card-proof')).toContainText(p.scores ? `Speed ${p.scores.values[0].value} · Accessibility ${p.scores.values[1].value}` : p.stat!);
    }
    await expect(page.getByRole('link', { name: `All ${projects.length} projects` })).toHaveAttribute('href', '/work');
  });
});

test.describe('project cards that play', () => {
  const shots = (page) => page.locator('#projects .shot');
  const clips = (page) => page.locator('#projects video');
  /** Notes every clip that starts, and when. */
  const watch = async (page) => {
    await page.goto('about:blank'); // leave the page opened before each test, or its cards count too
    const asked: string[] = [];
    page.on('request', (r) => r.url().includes('.mp4') && asked.push(r.url()));
    await page.addInitScript(() => {
      (window as any).played = [];
      document.addEventListener('play', (e) => (window as any).played.push({ src: (e.target as HTMLVideoElement).src, at: performance.now() }), true);
    });
    return asked;
  };
  const played = (page) => page.evaluate(() => (window as any).played as { src: string; at: number }[]);

  test('each plays once when you reach it, then leaves its last picture', async ({ page }) => {
    test.slow();
    const asked = await watch(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?intro=0');
    await page.waitForLoadState('load');
    await page.waitForTimeout(400);
    expect(asked).toHaveLength(0); // nothing is fetched until a card is near
    await shots(page).nth(0).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await played(page)).length).toBe(1);
    expect((await played(page))[0].src).toContain('card-wimika.');
    await shots(page).nth(1).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect.poll(async () => (await played(page)).length, { timeout: 12_000 }).toBe(3);
    const [, second, third] = await played(page);
    expect(second.src).toContain('card-ojo-perfume.');
    expect(third.src).toContain('card-drewsvisualz.');
    expect(third.at - second.at).toBeGreaterThan(2000); // never two at the same moment
    await expect(clips(page)).toHaveCount(0, { timeout: 12_000 });
    await shots(page).nth(0).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(1200);
    expect(await played(page)).toHaveLength(3); // once is enough
    await expect(shots(page).nth(0).locator('img:visible')).toHaveCount(1);
  });

  test('phones get the phone versions', async ({ page }) => {
    const asked = await watch(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/de?intro=0');
    await shots(page).nth(0).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await played(page)).length).toBe(1);
    await shots(page).nth(2).scrollIntoViewIfNeeded();
    await expect.poll(() => asked.map((u) => u.match(/card-([\w-]+?)\./)![1]).sort().join(' ')).toBe('drewsvisualz-phone ojo-perfume wimika-phone');
    for (const i of [0, 2]) await expect(shots(page).nth(i).locator('img:visible')).toHaveAttribute('src', /-phone/);
  });

  test('reduced motion shows the pictures and never fetches a clip', async ({ page }) => {
    const asked = await watch(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const shot of await shots(page).all()) {
      await shot.scrollIntoViewIfNeeded();
      await expect(shot.locator('img:visible')).toHaveCount(1);
    }
    await page.waitForTimeout(600);
    expect(asked).toHaveLength(0);
    await expect(clips(page)).toHaveCount(0);
  });

  test('a clip that will not load leaves the picture', async ({ page }) => {
    await page.route(/\.mp4/, (r) => r.abort());
    await page.goto('/?intro=0');
    await shots(page).nth(0).scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await expect(shots(page).nth(0).locator('video')).toHaveCount(0);
    expect(await shots(page).nth(0).locator('img:visible').evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
  });
});

test.describe('testimonials', () => {
  test('the homepage quotes a client’s own words, and their project page has the whole quote', async ({ page }) => {
    const t = testimonials.find((q) => q.highlight)!;
    // The line on the homepage is part of the full quote, never reworded.
    expect(t.quote).toContain(t.highlight!);
    const quote = page.locator('#testimonials figure');
    await expect(quote).toHaveCount(1);
    await expect(quote.locator('blockquote')).toContainText(t.highlight!);
    await expect(quote).toContainText(`${t.name}, ${t.role} at ${t.company}`);
    await expect(quote.getByRole('link', { name: t.name })).toHaveAttribute('href', `/work/${t.project}`);
    await page.goto(`/work/${t.project}`);
    await expect(page.locator('figure.quote blockquote')).toHaveText(t.quote);
  });
});

test.describe('navigation', () => {
  const pages = [
    ['Home', '/', 'Work'],
    ['Work', '/work', 'Playground'],
    ['Playground', '/playground', 'About'],
    ['About', '/about', 'Home'],
  ] as const;

  test('the header leads to every page and marks the one you are on', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Pages' });
    for (const [name, path] of pages.slice(1)) {
      await nav.getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('h1')).toHaveText(name);
      await expect(page).toHaveTitle(`${name} · Daniel Iyoha`);
      await expect(nav.locator('[aria-current]')).toHaveText([name]);
    }
    // Case studies belong to Work, the desk to the Playground.
    await page.goto(`/work/${projects[0].slug}`);
    await expect(nav.locator('[aria-current]')).toHaveText(['Work']);
    await page.goto('/desk');
    await expect(nav.locator('[aria-current]')).toHaveText(['Playground']);
  });

  test('every page ends with a way to get in touch and the next page', async ({ page }) => {
    for (const [, path, next] of pages) {
      await page.goto(path);
      const end = page.locator('#contact');
      await expect(end.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:/);
      await expect(end.locator('[data-next-page]')).toContainText(next);
      await expect(end.locator('[data-next-page]')).toHaveAttribute('href', pages.find(([n]) => n === next)![1]);
    }
  });

  test('the next page appears behind the tick, and it lands beside the title', async ({ page }) => {
    await page.goto('/work');
    await page.locator('[data-next-page]').click();
    await expect(page).toHaveURL(/\/playground$/);
    // data-turned: the browser ran the page turn. data-turning goes when it's over.
    await expect(page.locator('html')).toHaveAttribute('data-turned', '');
    await expect(page.locator('html')).not.toHaveAttribute('data-turning');
    await expect(page.locator('.turn')).toBeHidden();
    const [t, h] = [(await page.locator('[data-tick]').boundingBox())!, (await page.locator('h1').boundingBox())!];
    expect(t.y).toBeGreaterThan(h.y);
    expect(t.y).toBeLessThan(h.y + h.height);
    // Back again: nothing is left hidden.
    await page.goBack();
    await expect(page.locator('h1')).toHaveText('Work');
    await expect(page.locator('html')).not.toHaveAttribute('data-turning');
    await expect(page.locator('[data-tick]')).toBeVisible();
  });

  test('leaving for a page without the page turn is a plain page load, with no errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const path of ['/desk', '/work/linkhut', '/websites']) {
      await page.goto('/playground');
      await page.evaluate((to) => location.assign(to), path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('h1')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('with reduced motion the next page is simply there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/work');
    await page.locator('[data-next-page]').click();
    await expect(page.locator('h1')).toHaveText('Playground');
    await expect(page.locator('html')).not.toHaveAttribute('data-turned');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test('the menu opens over the page, closes with Escape, and leads to every page', async ({ page }) => {
      await page.goto('/about');
      const button = page.getByRole('button', { name: 'Menu', exact: true });
      const menu = page.locator('[data-menu]');
      await expect(page.getByRole('navigation', { name: 'Pages' })).toBeHidden();
      await expect(menu).toBeHidden();
      await button.click();
      await expect(menu).toBeVisible();
      await expect(menu.getByRole('listitem')).toHaveText(pages.map(([name]) => name));
      await expect(menu.locator('[aria-current]')).toHaveText('About');
      // Everything in it is big enough to tap and on screen; the tick is out of the way.
      for (const link of await menu.locator('a, button').all()) {
        await expect(link).toBeInViewport();
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await expect(page.locator('[data-tick]')).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(button).toBeFocused();
      await button.click();
      await menu.getByRole('link', { name: 'Work' }).click();
      await expect(page.locator('h1')).toHaveText('Work');
    });

    test('the theme and the language are in the menu', async ({ page }) => {
      await page.getByRole('button', { name: 'Menu', exact: true }).click();
      const menu = page.locator('[data-menu]');
      const before = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await menu.getByRole('button', { name: /Switch to (dark|light) theme/ }).click();
      await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(before);
      await expect(menu.getByRole('link', { name: 'Diese Seite auf Deutsch' })).toHaveAttribute('href', '/de');
    });
  });
});

test.describe('about', () => {
  test('has the job, skills and training from the data', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('#experience h2')).toHaveText('Software Tester at Wimika');
    for (const g of experience.groups.slice(0, 2)) for (const item of g.items) await expect(page.locator('#experience')).toContainText(item);
    const more = page.locator('#experience details');
    await expect(more.locator('li').first()).toBeHidden();
    await more.locator('summary').click();
    await expect(more.locator('li').first()).toBeVisible();
    await expect(page.locator('#skills dt')).toHaveCount(skills.length);
    await expect(page.locator('#training dt')).toHaveText(education.map((e) => e.title));
  });
});

test.describe('sentence', () => {
  test('lights up as it scrolls into view', async ({ page }) => {
    const words = page.locator('[data-say] p > span');
    const dim = page.locator('[data-say] p .dim');
    await page.setViewportSize({ width: 1440, height: 700 });
    await expect(dim).toHaveCount(await words.count());
    await page.locator('#projects').scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollTo(0, document.querySelector('#projects')!.getBoundingClientRect().top + scrollY));
    await expect(dim).toHaveCount(0);
  });

  test('is fully lit with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.locator('[data-say] p')).toContainText('someone trying to break it.');
    await expect(page.locator('[data-say] p .dim')).toHaveCount(0);
  });
});

test.describe('hiring menu', () => {
  const menuButton = (page) => page.getByRole('button', { name: 'Hiring?' });
  const panel = (page) => page.getByRole('group', { name: 'The short route' });
  const expectedHref = (slug: string, home = true) =>
    slug === 'tests' ? `${home ? '' : '/'}#test-run` : slug === 'websites' ? '/websites' : `/work/${slug}`;

  test('each kind of hire gets its own three picks and next step', async ({ page }) => {
    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    for (const route of hireRoutes) {
      await panel(page).getByRole('radio', { name: route.label }).check();
      const shown = panel(page).locator(`[data-route="${route.id}"]`);
      await expect(shown).toBeVisible();
      // Only the picked route is on screen.
      await expect(panel(page).locator('.hire-route:visible')).toHaveCount(1);
      const hrefs = await shown.locator('li a').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      expect(hrefs).toEqual(route.picks.map((p) => expectedHref(p.slug)));
      for (const href of hrefs) if (!href!.startsWith('#')) expect((await page.request.get(href!)).ok()).toBe(true);
      const primary = shown.locator('.hire-actions a.solid');
      if (route.primary === 'cv') await expect(primary).toHaveAttribute('href', '/cv');
      else await expect(primary).toHaveAttribute('href', /wa\.me\/.*website/);
    }
  });

  test('roles are picked like a role-select screen: icon cards, then a line about the role', async ({ page }) => {
    await menuButton(page).click();
    await expect(panel(page).getByRole('group', { name: 'Who are you hiring?' })).toBeVisible();
    const cards = panel(page).locator('.role-card');
    await expect(cards).toHaveCount(hireRoutes.length);
    for (const card of await cards.all()) await expect(card.locator('svg')).toBeVisible();
    await panel(page).getByRole('radio', { name: 'A web developer' }).check();
    await expect(panel(page).locator('[data-route="developer"] .role-line')).toHaveText(/tests built in/);
    // The radios keep their plain names (the icons are hidden from screen readers).
    await expect(panel(page).getByRole('radio', { name: 'A business website', exact: true })).toHaveCount(1);
  });

  test('on desktop it hangs under the header, as wide as the nav, and fits a 720px-tall laptop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await menuButton(page).click();
    const nav = (await page.locator('.top-actions').boundingBox())!;
    const box = (await panel(page).boundingBox())!;
    // Its right edge lines up with the nav's; it never gets narrower than its contents need.
    expect(Math.abs(box.x + box.width - nav.x - nav.width)).toBeLessThan(2);
    expect(Math.abs(box.width - Math.max(nav.width, 460))).toBeLessThan(2);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
  });

  test('role names fit their cards, even the long German ones on a small phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/de');
    await page.getByRole('button', { name: 'Sie suchen?' }).click();
    for (const card of await page.locator('.role-card').all()) {
      const fits = await card.evaluate((el) => [...el.querySelectorAll('.role-name')].every((n) => n.scrollWidth <= el.clientWidth));
      expect(fits).toBe(true);
    }
  });

  test('Escape or a click outside closes it', async ({ page }) => {
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
    await menuButton(page).click();
    await page.mouse.click(5, 500);
    await expect(panel(page)).toBeHidden();
  });

  test('remembers the pick on the next page', async ({ page }) => {
    await menuButton(page).click();
    await panel(page).getByRole('radio', { name: 'A business website' }).check();
    await page.goto('/work/linkhut');
    await menuButton(page).click();
    await expect(panel(page).locator('[data-route="business"]')).toBeVisible();
    await expect(panel(page).getByRole('link', { name: /All the ways to reach me/ })).toHaveAttribute('href', '/#contact');
  });

  test('on a phone it fits the screen, and takes the menu’s place', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await menuButton(page).click();
    await expect(page.locator('[data-menu]')).toBeHidden();
    const box = (await panel(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    await expect(panel(page).getByRole('link', { name: /All the ways to reach me/ })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('numbers', () => {
  const linkhut = projects.find((p) => p.results)!;
  const webCount = projects.filter((p) => p.group === 'web').length;

  test('every number comes from the project data', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    const card = page.locator('[data-stats]');
    await expect(card.getByRole('heading', { name: 'By the numbers' })).toBeAttached();
    const numbers = await card.locator('[data-count]').evaluateAll((els) => els.map((el) => el.textContent!.trim()));
    for (const n of [
      String(linkhut.results!.passed + linkhut.results!.failed),
      String(webCount + 1),
      '74',
    ])
      expect(numbers, n).toContain(n);
    // The numbers it shows are the ones it counts up to.
    for (const el of await card.locator('[data-count]').all()) await expect(el).toHaveText((await el.getAttribute('data-count'))!);
    await expect(card).toContainText(`${linkhut.results!.passed} passed, ${linkhut.results!.failed} failed`);
  });

  test('counts up when it comes into view, and lands on the real numbers', async ({ page }) => {
    await page.locator('[data-stats]').scrollIntoViewIfNeeded();
    const card = page.locator('[data-stats]');
    for (const el of await card.locator('[data-count]').all()) await expect(el).toHaveText((await el.getAttribute('data-count'))!);
  });

  test('speaks German on the German homepage', async ({ page }) => {
    await page.goto('/de');
    await expect(page.locator('[data-stats]').getByRole('heading', { name: 'In Zahlen' })).toBeAttached();
    await expect(page.locator('[data-stats]')).toContainText('bestanden');
  });
});

test.describe('december', () => {
  const at = async (page, iso: string, path = '/') => {
    await page.clock.setFixedTime(new Date(iso));
    await page.goto(path);
  };
  const html = (page) => page.locator('html');

  test('turns itself on in December: lights, snow, the logo hat and a greeting', async ({ page }) => {
    await at(page, '2026-12-10T10:00:00');
    await expect(html(page)).toHaveAttribute('data-season', 'christmas');
    await expect(page.locator('.top .lights')).toBeVisible();
    await expect(page.locator('.top .logo-hat')).toBeVisible();
    await expect(page.locator('[data-snow]')).toBeVisible();
    await expect(page.locator('.foot .greeting')).toHaveText(/Merry Christmas from Lagos/);
    // Decoration only: hidden from screen readers and never in the way of a click.
    await expect(page.locator('.top .lights')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('[data-snow]')).toHaveCSS('pointer-events', 'none');
    await page.goto('/de');
    await expect(page.locator('.foot .greeting')).toHaveText(/Frohe Weihnachten aus Lagos/);
  });

  test('stays off outside December, and ?season=off turns it off', async ({ page }) => {
    await at(page, '2026-11-15T10:00:00');
    await expect(html(page)).not.toHaveAttribute('data-season', /.+/);
    await expect(page.locator('.top .lights')).toBeHidden();
    await expect(page.locator('.top .logo-hat')).toBeHidden();
    await expect(page.locator('.foot .greeting')).toBeHidden();
    await at(page, '2026-12-24T10:00:00', '/?season=off');
    await expect(html(page)).not.toHaveAttribute('data-season', /.+/);
  });

  test('?season=christmas previews it any time', async ({ page }) => {
    await at(page, '2026-07-01T10:00:00', '/?season=christmas');
    await expect(html(page)).toHaveAttribute('data-season', 'christmas');
  });

  test('with reduced motion: no snow, and the lights stay still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await at(page, '2026-12-10T10:00:00');
    await expect(page.locator('.top .lights')).toBeVisible();
    await expect(page.locator('.top .lights span').first()).toHaveCSS('animation-name', 'none');
    await expect(page.locator('[data-snow]')).toBeHidden();
  });
});

test.describe('logo', () => {
  test('the header shows the logo, and the name is still on screen', async ({ page }) => {
    const brand = page.getByRole('link', { name: 'Daniel Iyoha, back to top' });
    await expect(brand.locator('svg.logo')).toBeVisible();
    await expect(brand.locator('svg.logo')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.hero-name')).toHaveText('Daniel Iyoha');
  });

  test('ends on the tick, straight away with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.locator('.top .logo-tick')).toHaveCSS('opacity', '1');
    await expect(page.locator('.top .logo-cursor')).toHaveCSS('opacity', '0');
  });

  test('link previews use the logo image in the page language', async ({ page, request }) => {
    for (const [path, file] of [
      ['/', '/og.png'],
      ['/de', '/og-de.png'],
    ]) {
      await page.goto(path);
      const url = (await page.locator('meta[property="og:image"]').getAttribute('content'))!;
      expect(url.endsWith(file), path).toBe(true);
      const res = await request.get(file);
      expect(res.ok(), file).toBe(true);
      expect(res.headers()['content-type']).toContain('image/png');
    }
  });

  test('tab and home-screen icons are served', async ({ page, request }) => {
    for (const [sel, type] of [
      ['link[rel="icon"][type="image/svg+xml"]', 'image/svg+xml'],
      ['link[rel="apple-touch-icon"]', 'image/png'],
    ] as const) {
      const href = (await page.locator(sel).getAttribute('href'))!;
      const res = await request.get(href);
      expect(res.ok(), href).toBe(true);
      expect(res.headers()['content-type'], href).toContain(type);
    }
  });
});

test.describe('links', () => {
  test('external links open safely in a new tab', async ({ page }) => {
    const external = page.locator('a[href^="http"]');
    expect(await external.count()).toBeGreaterThan(0);
    for (const link of await external.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });

  test('the footer links to this suite on GitHub', async ({ page }) => {
    await expect(page.locator('.foot').getByRole('link', { name: /read the tests/ })).toHaveAttribute(
      'href',
      'https://github.com/Iyoha-dan/daniel-iyoha-portfolio/blob/main/tests/site.spec.ts',
    );
    await expect(page.locator('.foot')).toContainText('Tested with Playwright: read the tests');
  });

  test('every CV button leads to the CV page, which offers the PDF', async ({ page, request }) => {
    // Hero, contact section and the contact strip all read "View CV" and open /cv.
    const buttons = page.getByRole('link', { name: /^View CV/ });
    expect(await buttons.count()).toBeGreaterThanOrEqual(2);
    for (const b of await buttons.all()) await expect(b).toHaveAttribute('href', '/cv');
    await page.goto('/cv');
    const download = page.getByRole('link', { name: /Download PDF/ });
    await expect(download).toHaveAttribute('download', '');
    const response = await request.get((await download.getAttribute('href'))!);
    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('application/pdf');
  });

  test('WhatsApp links open a chat with a message started', async ({ page }) => {
    const links = page.locator('#contact a[href^="https://wa.me/"]');
    await expect(links).toHaveCount(1);
    for (const link of await links.all()) {
      const url = new URL((await link.getAttribute('href'))!);
      expect(url.pathname).toBe('/2349030851695');
      expect(url.searchParams.get('text')).toMatch(/^Hi Daniel/);
    }
  });

  test('email link opens a new message', async ({ page }) => {
    await expect(page.locator('.contact-email')).toHaveAttribute('href', 'mailto:danieliyoha6@gmail.com');
  });
});

test.describe('accessibility', () => {
  test('every image has alt text', async ({ page }) => {
    for (const path of ['/', '/work', '/playground', '/about']) {
      await page.goto(path);
      for (const img of await page.locator('img').all()) await expect(img).toHaveAttribute('alt', /.*/);
    }
  });

  test('skip link moves focus to the content', async ({ page }) => {
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await skip.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });
});

test.describe('work index', () => {
  test.beforeEach(({ page }) => page.goto('/work'));
  const rows = (page) => page.locator('[data-work-list] [data-row]');
  const row = (page, slug: string) => page.locator(`[data-work-list] [data-row][data-slug="${slug}"]`);
  const btn = (page, slug: string) => row(page, slug).locator('[data-row-btn]');
  const openRow = async (page, slug: string) => {
    await showAllWork(page);
    // Every project is laid out; scrolling to it is all it takes to see it.
    await row(page, slug).locator('.stage').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(row(page, slug).locator('.stage')).toBeInViewport();
  };
  const order = (page) => rows(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.slug));
  const desktop = async (page) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('#work').scrollIntoViewIfNeeded();
  };
  const [first, second] = projects;

  test('every project opens its case study', async ({ page }) => {
    for (const a of await page.locator('[data-work-list] [data-cta]').all()) {
      expect((await page.request.get((await a.getAttribute('href'))!)).ok()).toBe(true);
    }
  });

  // What is on top at a point on the screen: which row, and is it the title or the project?
  const under = (page, y: number) =>
    page.evaluate((y: number) => {
      const el = document.elementsFromPoint(innerWidth * 0.3, y).find((e) => !e.closest('[data-tick], [data-tick-toast]'));
      return [el?.closest<HTMLElement>('[data-row]')?.dataset.slug, el?.closest('.row-head') ? 'title' : 'project'];
    }, y);
  const toPanel = (page, slug: string, y: number) =>
    row(page, slug).locator('.panel').evaluate((el, y) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - y, behavior: 'instant' }), y);

  for (const [name, width, height] of [
    ['desktop', 1440, 900],
    ['phone', 390, 760],
  ] as const) {
    test(`${name}: the next title waits at the bottom, and a project folds away under its own title`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const shown = await page.locator('[data-row]:not([hidden])').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.slug!));
      for (const [n, slug] of shown.entries()) {
        const next = shown[n + 1];
        const tall = (await row(page, slug).locator('.panel').boundingBox())!.height;
        await toPanel(page, slug, height - tall / 2); // half unrolled
        if (next) expect(await under(page, height - 20), slug).toEqual([next, 'title']);
        await expect(row(page, slug)).toHaveAttribute('data-shown', '');
        await toPanel(page, slug, 0); // its top is now behind the header
        expect(await under(page, 65 + 24), slug).toEqual([slug, 'title']);
        expect((await under(page, 65 + (await btn(page, slug).boundingBox())!.height + 30))[1], slug).toBe('project');
      }
    });
  }

  test('nothing on the page moves unless you scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(500);
    const places = () => page.locator('.panel:visible').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
    const before = await places();
    for (let n = 0; n < 12; n++) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(120);
      expect(await places()).toEqual(before);
    }
  });

  test('a click on a waiting title brings that project up; on an open one, closes it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await toPanel(page, first.slug, 300);
    await btn(page, second.slug).click();
    await expect.poll(async () => Math.round((await btn(page, second.slug).boundingBox())!.y)).toBeLessThan(70);
    await btn(page, second.slug).click();
    await expect(btn(page, second.slug)).toHaveAttribute('aria-expanded', 'false');
    // A closed row's links are out of reach, not just squeezed to zero height.
    await expect(row(page, second.slug).locator('[data-cta]')).toBeHidden();
    await btn(page, second.slug).click();
    await expect(btn(page, second.slug)).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, second.slug).locator('[data-cta]')).toBeVisible();
  });

  test('closing a project you are halfway through keeps its title where it is', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await toPanel(page, first.slug, -100);
    const before = (await btn(page, first.slug).boundingBox())!.y;
    await btn(page, first.slug).click();
    await expect(btn(page, first.slug)).toHaveAttribute('aria-expanded', 'false');
    expect(Math.abs((await btn(page, first.slug).boundingBox())!.y - before)).toBeLessThan(2);
    await expect(btn(page, second.slug)).toBeInViewport();
  });

  test('links reached with the keyboard are never hidden behind the pinned titles', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await btn(page, first.slug).focus();
    for (let n = 0; n < 9; n++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(700); // the page glides to it
      const seen = await page.evaluate(() => {
        const el = document.activeElement!;
        const r = el.getBoundingClientRect();
        const top = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((e) => !e.closest('[data-tick], [data-tick-toast], .garland'));
        return el === top || el.contains(top!) ? '' : el.textContent;
      });
      expect(seen).toBe('');
    }
  });

  test('reduced motion: every project is simply open, and no clip is fetched', async ({ page }) => {
    const asked: string[] = [];
    await page.goto('about:blank'); // leave the page opened before each test, or its clips count too
    await page.emulateMedia({ reducedMotion: 'reduce' });
    page.on('request', (r) => r.url().includes('.mp4') && asked.push(r.url()));
    await page.goto('/work');
    await expect(page.locator('[data-row]:not([data-open])')).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(asked).toHaveLength(0);
  });

  test('every website plays its own scene, fetched about a screen before you reach it', async ({ page }) => {
    for (const p of projects.filter((q) => q.shots)) {
      await expect(row(page, p.slug).locator('[data-clip]'), p.slug).toHaveAttribute('data-clip', new RegExp(`card-${p.shots}\\.`));
    }
    await page.goto('about:blank');
    const asked = new Set<string>();
    page.on('request', (r) => r.url().includes('.mp4') && asked.add(r.url()));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work');
    const video = row(page, first.slug).locator('video');
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime).catch(() => 9)).toBeGreaterThan(0); // playing, or already over
    await expect(video).toHaveCount(0, { timeout: 10_000 });
    expect(asked.size).toBe(1);
    const films = projects.filter((q) => q.shots);
    await toPanel(page, second.slug, 400); // the next film is just below the screen
    await expect.poll(() => [...asked].some((u) => u.includes(`card-${films[1].shots}.`))).toBe(true);
    expect(asked.size).toBeLessThanOrEqual(3); // the far ones wait their turn
  });

  test('coming back from a case study lands on the same project', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openRow(page, projects[3].slug);
    await page.waitForTimeout(700);
    await row(page, projects[3].slug).locator('[data-cta]').click();
    await expect(page).toHaveURL(new RegExp(`/work/${projects[3].slug}$`));
    await page.goBack();
    await expect(btn(page, projects[3].slug)).toHaveAttribute('aria-expanded', 'true');
    await expect(btn(page, projects[3].slug)).toBeInViewport();
  });

  test('the open row runs its checks and lands on the real results', async ({ page }) => {
    await desktop(page);
    for (const p of projects) {
      await openRow(page, p.slug);
      const body = row(page, p.slug).locator('[data-panel]');
      if (p.scores || p.results || p.checks) await expect(body).toHaveClass(/is-running/);
      const counters = body.locator('[data-count]');
      // Every number counts up to the figure in profile.ts, never past it or short of it.
      for (const el of await counters.all()) await expect(el).toHaveText((await el.getAttribute('data-count'))!);
      if (p.scores) await expect(counters).toHaveText(p.scores.values.map((s) => String(s.value)));
      if (p.results) await expect(counters).toHaveText([String(p.results.passed + p.results.failed)]);
      if (!p.results && p.checks) await expect(body.locator('.summary')).toHaveText(`${p.checks.length}/${p.checks.length} ${p.checksLabel!.toLowerCase()}`);
    }
  });

  test('with reduced motion the results show at once, without a replay', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await desktop(page);
    const p = projects.find((q) => q.results)!;
    await page.reload();
    await expect(btn(page, p.slug)).toHaveAttribute('aria-expanded', 'true');
    const body = row(page, p.slug).locator('[data-panel]');
    await expect(body).not.toHaveClass(/is-running/);
    await expect(body.locator('[data-count]')).toHaveText(String(p.results!.passed + p.results!.failed));
  });

  test('arrow keys move between rows, Enter opens one', async ({ page }) => {
    await desktop(page);
    await btn(page, first.slug).focus();
    await page.keyboard.press('ArrowDown');
    await expect(btn(page, second.slug)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(btn(page, second.slug)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(btn(page, first.slug)).toBeFocused();
  });

  test('"Show first" puts the matching work on top and never hides any', async ({ page }) => {
    await desktop(page);
    const picks = hireRoutes.find((r) => r.id === 'tester')!.picks.map((k) => k.slug).filter((s) => projects.some((p) => p.slug === s));
    await page.locator('[data-lens="tester"]').click();
    await expect(page.locator('[data-lens="tester"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-lens="all"]')).toHaveAttribute('aria-pressed', 'false');
    const now = await order(page);
    expect(now.slice(0, picks.length)).toEqual(picks);
    expect([...now].sort()).toEqual(projects.map((p) => p.slug).sort());
    await expect(btn(page, picks[0])).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-lens-status]')).toHaveText('Showing testing first');
    await page.locator('[data-lens="all"]').click();
    expect(await order(page)).toEqual(projects.map((p) => p.slug));
  });

  test('a pick in the Hiring? menu reorders the work too', async ({ page }) => {
    const picks = hireRoutes.find((r) => r.id === 'developer')!.picks.map((k) => k.slug).filter((s) => projects.some((p) => p.slug === s));
    await page.getByRole('button', { name: 'Hiring?' }).click();
    await page.getByRole('radio', { name: 'A web developer' }).check();
    await expect(page.locator('[data-lens="developer"]')).toHaveAttribute('aria-pressed', 'true');
    expect((await order(page))[0]).toBe(picks[0]);
  });

  test('opens on everything, whatever was picked in the Hiring? menu before', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Hiring?' }).click();
    await page.getByRole('radio', { name: 'A business website' }).check();
    await page.goto('/work');
    await expect(page.locator('[data-lens="all"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await order(page)).toEqual(projects.map((p) => p.slug));
    await expect(btn(page, projects[0].slug)).toHaveAttribute('aria-expanded', 'true');
  });

  test('a long list opens on eight projects, and one button shows the rest', async ({ page }) => {
    test.skip(projects.length < 10, 'short enough to show in full');
    const shown = page.locator('[data-work-list] [data-row]:visible');
    await expect(shown).toHaveCount(8);
    await page.getByRole('button', { name: `Show ${projects.length - 8} more projects` }).click();
    await expect(shown).toHaveCount(projects.length);
    await expect(btn(page, projects[8].slug)).toBeFocused(); // the first one that was hidden
    await expect(page.locator('[data-more-btn]')).toBeHidden();
  });

  test('phones: the same rows, stacked, with nothing sideways', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.locator('#work').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await showAllWork(page);
    // Every row is a full-width tap target, and the "Show first" buttons are big enough to tap.
    for (const b of await rows(page).locator('[data-row-btn]').all()) {
      const box = (await b.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThan(340);
    }
    for (const b of await page.locator('[data-lens]').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const p = projects[3];
    await openRow(page, p.slug);
    await expect(row(page, p.slug).locator('[data-cta]')).toBeVisible();
    await expect(row(page, p.slug).locator('.row-meta')).toContainText(p.kind);
  });
});

test.describe('headline', () => {
  test('breaks on click and the tests put it back', async ({ page }) => {
    const root = page.locator('html');
    await expect(page.locator('h1')).toHaveText('I build websites, then I try to break them.');
    await page.getByRole('button', { name: 'break them.' }).click();
    await expect(root).toHaveAttribute('data-headline', 'broken');
    await expect(page.locator('.term-body li.sim-only')).toBeVisible();
    const runTests = page.getByRole('button', { name: 'Run tests' });
    await runTests.click();
    await expect(root).not.toHaveAttribute('data-headline');
    await expect(runTests).toBeHidden();
    await expect(page.locator('.term-body li.sim-only')).toBeHidden();
  });
});

test.describe('underline', () => {
  test('a dashed underline sits under each breakable word', async ({ page }) => {
    const words = page.locator('.breakable .word');
    await expect(words).toHaveCount(2);
    for (const word of await words.all()) {
      expect(await word.evaluate((w) => getComputedStyle(w, '::after').borderBottomStyle)).toBe('dashed');
    }
  });
});

test.describe('theme', () => {
  test('toggle switches the theme and remembers it', async ({ page }) => {
    const root = page.locator('html');
    const toggle = page.getByRole('button', { name: /Switch to (dark|light) theme/ });
    const before = (await toggle.getAttribute('aria-label'))!.includes('dark') ? 'light' : 'dark';
    const after = before === 'dark' ? 'light' : 'dark';
    await toggle.click();
    await expect(root).toHaveAttribute('data-theme', after);
    await expect(toggle).toHaveAttribute('aria-label', `Switch to ${before} theme`);
    await page.reload();
    await expect(root).toHaveAttribute('data-theme', after);
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('test results collapse to one line and open on tap', async ({ page }) => {
    const panel = page.locator('#test-run');
    await expect(panel).not.toHaveAttribute('open');
    // The summary shows the previous run's result, passed or failed; this test is about the collapse.
    await expect(panel.locator('summary')).toContainText(/tests? (passed|failed)/);
    await expect(panel.locator('li:not(.sim-only)').first()).toBeHidden();
    await panel.locator('summary').click();
    await expect(panel.locator('li:not(.sim-only)').first()).toBeVisible();
  });
});

test.describe('project pages', () => {
  const withPages = projects.filter((p) => caseStudies[p.slug]);

  for (const p of withPages) {
    test(`${p.slug} page tells the story and links on`, async ({ page }) => {
      await page.goto(`/work/${p.slug}`);
      await expect(page.locator('h1')).toHaveText(p.title);
      await expect(page.locator('.lede')).toHaveText(caseStudies[p.slug].lede);
      await expect(page.locator('.case-body h2').first()).toBeVisible();
      await expect(page.getByRole('link', { name: 'All work' })).toHaveAttribute('href', '/work');
      // Websites say how they were built and how they were checked.
      if (p.group === 'web') {
        await expect(page.getByRole('heading', { name: 'What I built' })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'How I checked it' })).toBeVisible();
      }
      // "Next project" leads to another real page.
      const next = (await page.getByRole('navigation', { name: 'Next project' }).getByRole('link').getAttribute('href'))!;
      expect((await page.request.get(next)).ok()).toBe(true);
      // It ends with a way to get in touch.
      const cta = page.locator('.cta');
      await expect(cta.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:/);
      await expect(cta.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\//);
    });
  }

  test('every work row opens a case study page', async ({ page }) => {
    await page.goto('/work');
    const hrefs = await page.locator('[data-work-list] [data-cta]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.filter((h) => h?.startsWith('/work/'))).toHaveLength(withPages.length);
  });

  test('a project page has no sideways scroll on a 360px phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(`/work/${withPages[0].slug}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('QA pages show real results, not placeholders', async ({ page }) => {
    for (const p of withPages.filter((q) => q.group === 'qa')) {
      await page.goto(`/work/${p.slug}`);
      const report = page.locator('[data-report]');
      await expect(report.locator('.redacted')).toHaveCount(0);
      if (p.results) {
        await expect(report).toContainText(`${p.results.passed} passed`);
        await expect(report).toContainText(`${p.results.failed} failed`);
      }
      for (const b of p.bugs ?? []) await expect(report).toContainText(b.id);
      for (const c of p.results ? [] : p.checks ?? []) await expect(report).toContainText(c);
    }
  });

  test('a project page says each thing once', async ({ page }) => {
    await page.goto('/work/linkhut');
    // "What I found" already gives the results, so there is no separate Outcome block.
    await expect(page.getByRole('heading', { name: 'Outcome' })).toHaveCount(0);
    for (const p of withPages.filter((q) => q.stack)) {
      await page.goto(`/work/${p.slug}`);
      // The stack is listed under "Built with", not repeated in the facts strip.
      await expect(page.locator('.facts dt', { hasText: 'Stack' })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Built with' })).toBeVisible();
    }
  });

  test('"Next project" says where you are in the list', async ({ page }) => {
    await page.goto(`/work/${withPages[0].slug}`);
    await expect(page.getByRole('navigation', { name: 'Next project' })).toContainText(`2 of ${withPages.length}`);
    await page.goto(`/work/${withPages.at(-1)!.slug}`);
    await expect(page.getByRole('navigation', { name: 'Next project' })).toContainText(`1 of ${withPages.length}`);
  });
});

test.describe('missing pages', () => {
  test('an unknown address gets a 404 with a way back', async ({ page }) => {
    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('This page failed its test.');
    await expect(page.locator('[data-path]')).toHaveText('/no-such-page');
    await expect(page.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '/work');
    await expect(page.getByRole('navigation', { name: 'Projects' }).getByRole('link')).toHaveCount(projects.length);
  });
});

test.describe('cv page', () => {
  test('draws the CV and keeps its text selectable', async ({ page }) => {
    await page.goto('/cv');
    const sheets = page.locator('[data-cv-sheets]');
    await expect(sheets).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });
    const sheet = sheets.locator('.sheet').first();
    await expect(sheet).toBeVisible();
    // The loading placeholder goes away once the CV is drawn.
    await expect(sheets.locator('[data-cv-placeholder]')).toBeHidden();
    // The canvas has real ink on it, not a blank page.
    const inked = await sheet.locator('canvas').evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 16) if (d[i] < 128) dark++;
      return dark;
    });
    expect(inked).toBeGreaterThan(500);
    await expect(sheet.locator('.textLayer')).toContainText('Daniel');
  });

  test('fits a 360px phone without sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/cv');
    await expect(page.locator('[data-cv-sheets]')).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });
    const box = (await page.locator('.sheet').first().boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('dark theme', () => {
  test('QA project panels stand out from the dark page', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/work');
    for (const p of projects.filter((q) => !q.accent)) {
      const bg = await page.locator(`[data-row][data-slug="${p.slug}"] .stage`).evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg).toBe('rgb(43, 110, 79)');
    }
  });
});

test.describe('bug hunt', () => {
  const hunt = (page) => page.locator('#bug-hunt');
  const part = (page, id) => page.locator(`#bug-hunt [data-spot="${id}"]`);
  const button = (page, name) => hunt(page).getByRole('button', { name });
  const says = async (page, id) => (await part(page, id).innerText()).trim();
  const arm = (page) => page.locator('#bug-hunt [data-arm]');
  const report = async (page, id) => {
    await arm(page).click();
    await part(page, id).locator('[data-hit]').click();
  };
  const play = (page, bugs = 'typo,dollars,total,twice,stock', path = '/playground') => page.goto(`${path}?bugs=${bugs}`);

  // How each planted bug shows itself, starting from a fresh shop.
  // `force`: on a healthy shop these buttons are off (aria-disabled), and pressing them must do nothing.
  const shows: Record<string, (page) => Promise<boolean>> = {
    typo: async (page) => (await says(page, 'pay')) === 'Procced to payment',
    dollars: async (page) => (await says(page, 'delivery')).includes('$'),
    sticks: async (page) => {
      const [button, shop] = await Promise.all([page.locator('#bug-hunt [data-apply]').boundingBox(), page.locator('#bug-hunt [data-shop]').boundingBox()]);
      return button!.x + button!.width > shop!.x + shop!.width;
    },
    photo: (page) => hunt(page).getByRole('img', { name: 'Photo missing' }).isVisible(),
    pale: (page) => part(page, 'secure').evaluate((el) => getComputedStyle(el).color === 'rgb(230, 227, 238)'),
    total: async (page) => {
      await button(page, 'One more').click();
      return (await says(page, 'total')).includes('₦14,000');
    },
    twice: async (page) => {
      for (let i = 0; i < 2; i++) await page.locator('#bug-hunt [data-apply]').click({ force: true });
      return (await says(page, 'discount')).includes('−₦2,500');
    },
    below: async (page) => {
      await button(page, 'One fewer').click({ force: true });
      return (await page.locator('#bug-hunt [data-qty]').innerText()) === '0';
    },
    over: async (page) => {
      for (let i = 0; i < 5; i++) await button(page, 'One more').click({ force: true });
      return (await page.locator('#bug-hunt [data-qty]').innerText()) === '6';
    },
    letters: async (page) => {
      await hunt(page).getByLabel('Phone', { exact: true }).fill('08012ab4567');
      return (await hunt(page).getByLabel('Phone', { exact: true }).inputValue()).includes('ab');
    },
    short: async (page) => {
      await hunt(page).getByLabel('Phone', { exact: true }).fill('0801234567');
      await page.locator('#bug-hunt [data-pay]').click();
      return hunt(page).getByText('Order placed. Thank you.').isVisible();
    },
    stock: async (page) => {
      await page.locator('#bug-hunt [data-pay]').click();
      return (await says(page, 'stock')) === '5 left';
    },
  };
  const rounds = ['typo,dollars,total,twice,stock', 'photo,pale,below,letters,stock', 'sticks,pale,over,short,total'];
  for (const id of Object.keys(shows)) {
    test(`the "${id}" bug is there when planted, gone when not, and fixed once reported`, async ({ page }) => {
      await play(page, rounds.find((r) => !r.split(',').includes(id)));
      expect(await shows[id](page)).toBe(false);
      await play(page, rounds.find((r) => r.split(',').includes(id)));
      expect(await shows[id](page)).toBe(true);
      await report(page, allBugs[id].at[0]);
      await expect(page.locator('#bug-hunt [data-found]')).toHaveText('1');
      await expect(page.locator('#bug-hunt [data-status]')).toHaveText(`${allBugs[id].en.title}: fixed.`);
      await button(page, 'Reload the shop').click();
      expect(await shows[id](page)).toBe(false);
    });
  }

  test('the shop does its sums right once its bugs are fixed', async ({ page }) => {
    await play(page, 'photo,pale,below,letters,stock');
    await button(page, 'One more').click();
    await button(page, 'Apply').click();
    expect(await says(page, 'subtotal')).toContain('₦25,000');
    expect(await says(page, 'discount')).toContain('−₦2,500');
    expect(await says(page, 'total')).toContain('₦24,000');
    await page.locator('#bug-hunt [data-pay]').click();
    await report(page, 'stock');
    await expect(part(page, 'stock')).toHaveText('3 left');
  });

  test('reporting all five ends the round, and the score is kept', async ({ page }) => {
    await play(page);
    for (const id of ['pay', 'delivery', 'total', 'coupon', 'stock']) await report(page, id);
    await expect(page.locator('#bug-hunt [data-verdict]')).toHaveText('Ready to ship');
    await expect(page.locator('#bug-hunt [data-rows] li.is-fixed')).toHaveCount(5);
    const score = Number(await page.locator('#bug-hunt [data-score]').innerText());
    expect(score).toBeGreaterThan(500);
    await page.reload();
    await expect(page.locator('#bug-hunt [data-best]')).toHaveText(`Your best: ${score}`);
  });

  test('a wrong report costs five seconds, and using the shop costs nothing', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await play(page);
    await page.clock.pauseAt(Date.now() + 60_000);
    await button(page, 'One more').click();
    await expect(page.locator('#bug-hunt [data-time]')).toHaveText('60');
    await report(page, 'name');
    await expect(page.locator('#bug-hunt [data-time]')).toHaveText('55');
    await expect(page.locator('#bug-hunt [data-status]')).toHaveText('Product name: that works. −5 seconds.');
    await expect(page.locator('#bug-hunt [data-found]')).toHaveText('0');
  });

  test('gives a hint when nothing is found for a while, then ends when time runs out', async ({ page }) => {
    // Reduced motion keeps the arcade's demo still, so fast-forwarding a minute doesn't draw 3,600 frames.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await play(page);
    await report(page, 'pay');
    await page.clock.runFor(13_000);
    await expect(page.locator('#bug-hunt [data-status]')).toHaveText('Hint: check every amount.');
    await page.clock.runFor(48_000);
    await expect(page.locator('#bug-hunt [data-verdict]')).toHaveText('Shipped with 4 bugs');
    await expect(page.locator('#bug-hunt [data-rows] li.is-missed')).toHaveCount(4);
    await expect(page.locator('#bug-hunt [data-score]')).toHaveText('100');
  });

  test('every round mixes two bugs you can see with three you can’t, and brings new ones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto('/playground');
    let last: string[] = [];
    for (let i = 0; i < 6; i++) {
      await arm(page).click();
      await page.clock.runFor(61_000);
      const titles = await page.locator('#bug-hunt [data-rows] strong').allInnerTexts();
      const round = titles.map((title) => Object.keys(allBugs).find((id) => allBugs[id].en.title === title)!);
      expect(new Set(round).size).toBe(5);
      expect(round.filter((id) => allBugs[id].look)).toHaveLength(2);
      expect(new Set(round.map((id) => allBugs[id].at[0])).size).toBe(5);
      expect(round.filter((id) => last.includes(id)).length).toBeLessThanOrEqual(3);
      last = round;
      await button(page, 'Play again with new bugs').click();
    }
  });

  test('can be played with a keyboard', async ({ page }) => {
    await play(page);
    await arm(page).focus();
    await page.keyboard.press('Enter');
    await expect(part(page, 'brand').locator('[data-hit]')).toBeFocused();
    // While reporting, the shop's own controls are out of the way.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(part(page, 'brand').locator('[data-hit]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(arm(page)).toBeFocused();
    await expect(part(page, 'total').locator('[data-hit]')).toBeHidden();
    await page.keyboard.press('Enter');
    const total = button(page, 'Total: ₦14,000');
    for (let i = 0; i < 14 && !(await total.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('#bug-hunt [data-found]')).toHaveText('1');
    await expect(arm(page)).toBeFocused();
  });

  test('on a phone, the clock and the Report button stay in view while playing, and the tick makes way', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await play(page, 'sticks,pale,over,short,total');
    await button(page, 'One more').click();
    await page.locator('#bug-hunt [data-shop]').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(page.locator('#bug-hunt [data-clock]')).toBeInViewport({ ratio: 1 });
    await expect(arm(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-tick]')).toBeHidden();
    // The two are one bar: no gap between them for the shop to show through.
    const [bar, controls] = await Promise.all([page.locator('#bug-hunt .bar').boundingBox(), page.locator('#bug-hunt [data-controls]').boundingBox()]);
    expect(bar!.y + bar!.height).toBeGreaterThanOrEqual(controls!.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test('in German, the game speaks German and the shop stays English', async ({ page }) => {
    await play(page, 'typo,dollars,total,twice,stock', '/de/playground');
    await expect(arm(page)).toHaveText('Bug melden');
    await expect(part(page, 'pay')).toHaveText('Procced to payment');
    await report(page, 'pay');
    await expect(page.locator('#bug-hunt [data-status]')).toHaveText('Tippfehler auf dem Bezahl-Button: behoben.');
  });
});

test.describe('private inbox', () => {
  test('asks for sign-in, reads nothing before it, and stays out of search', async ({ page }) => {
    const reads: string[] = [];
    page.on('request', (r) => r.url().includes('firestore.googleapis.com') && reads.push(r.url()));
    await page.goto('/inbox');
    await expect(page.getByRole('heading', { name: 'Private inbox' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.waitForTimeout(500);
    expect(reads).toHaveLength(0);
  });

  test('is not linked from the site', async ({ page }) => {
    for (const path of ['/', '/work', '/playground', '/about', '/websites', '/work/linkhut']) {
      await page.goto(path);
      await expect(page.locator('a[href*="inbox"]')).toHaveCount(0);
    }
  });
});

test.describe('german pages', () => {
  for (const [path, enPath, h1] of [
    ['/de', '/', /Ich baue Websites/],
    ['/de/work', '/work', /^Arbeiten$/],
    ['/de/playground', '/playground', /^Spielwiese$/],
    ['/de/about', '/about', /^Über mich$/],
    ['/de/websites', '/websites', /Eine Website, die Ihre Kunden/],
  ] as const) {
    test(`${path} is in German and points to its English twin`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      await expect(page.locator('h1')).toHaveText(h1);
      // Search engines see both versions as translations of each other.
      await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', new RegExp(`${enPath === '/' ? '/$' : enPath + '$'}`));
      await expect(page.locator('link[hreflang="de"]')).toHaveAttribute('href', new RegExp(`${path}$`));
      // The switch leads to the same page in English.
      await expect(page.getByRole('link', { name: 'This page in English' })).toHaveAttribute('href', enPath);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('the German homepage keeps visitors on German pages where they exist', async ({ page }) => {
    await page.goto('/de');
    await expect(page.getByRole('navigation', { name: 'Seiten' }).getByRole('link', { name: 'Arbeiten' })).toHaveAttribute('href', '/de/work');
    await expect(page.locator('[data-next-page]')).toHaveAttribute('href', '/de/work');
    await expect(page.locator('#contact').getByRole('link', { name: /So arbeite ich/ })).toHaveAttribute('href', '/de/websites');
    await page.getByRole('button', { name: 'Sie suchen?' }).click();
    await page.getByRole('radio', { name: 'Eine Firmen-Website' }).check();
    await expect(page.locator('[data-route="business"] li a').first()).toHaveAttribute('href', '/de/websites');
    // Case studies are English, and say so.
    await page.goto('/de/work');
    await expect(page.locator('[data-work-list] [data-cta]').first()).toContainText('(EN)');
  });

  test('the German headline fits its column at every width', async ({ page }) => {
    for (const width of [1440, 1180, 1000, 390, 360]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/de');
      const word = (await page.getByRole('button', { name: 'kaputtzumachen.' }).boundingBox())!;
      const copy = (await page.locator('.hero-copy').boundingBox())!;
      expect(word.x + word.width, `at ${width}px`).toBeLessThanOrEqual(copy.x + copy.width + 1);
    }
  });

  test('the German headline breaks and the tests put it back', async ({ page }) => {
    await page.goto('/de');
    await page.getByRole('button', { name: 'kaputtzumachen.' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-headline', 'broken');
    await page.getByRole('button', { name: 'Tests ausführen' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-headline', 'broken');
  });

  test('German pages fit small phones, down to 320px', async ({ page }) => {
    for (const path of ['/de', '/de/work', '/de/playground', '/de/about', '/de/websites']) {
      await page.goto(path);
      for (const width of [360, 320]) {
        await page.setViewportSize({ width, height: 780 });
        // Polled: the tick needs a moment to step back in after the window shrinks under it.
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}`).toBeLessThanOrEqual(width);
      }
    }
  });

  test('English pages offer German, but only suggest it to German browsers', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Diese Seite auf Deutsch' }).first()).toHaveAttribute('href', '/de');
    await expect(page.locator('[data-lang-suggest]')).toBeHidden();
  });
});

test.describe('german browser', () => {
  test.use({ locale: 'de-DE' });

  test('gets a one-line suggestion, never a redirect, and the choice is remembered', async ({ page }) => {
    await expect(page).toHaveURL((url) => url.pathname === '/');
    const bar = page.locator('[data-lang-suggest]');
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: /Auf Deutsch lesen/ })).toHaveAttribute('href', '/de');
    await bar.getByRole('button', { name: 'Auf Englisch bleiben' }).click();
    await expect(bar).toBeHidden();
    await page.reload();
    await expect(page.locator('[data-lang-suggest]')).toBeHidden();
  });
});

test.describe('bug blaster', () => {
  test.beforeEach(({ page }) => page.goto('/playground'));
  const game = (page) => page.locator('[data-blaster-dialog]');
  const play = (page) => page.locator('[data-blaster]').getByRole('button', { name: 'Play' });

  test('opens from the mini player, scores, and closes back to the button', async ({ page }) => {
    await play(page).click();
    await expect(page.getByRole('dialog', { name: 'Bug blaster' })).toBeVisible();
    await expect(game(page)).toHaveAttribute('data-state', 'ready');
    await page.keyboard.press('Space');
    await expect(game(page)).toHaveAttribute('data-state', 'play');
    // Sprint 1 sends its bugs straight down the middle, so holding fire from the start scores.
    await page.keyboard.down('Space');
    await expect(game(page)).not.toHaveAttribute('data-score', '0', { timeout: 10_000 });
    await page.keyboard.up('Space');
    await page.keyboard.press('Escape');
    await expect(game(page)).toBeHidden();
    await expect(play(page)).toBeFocused();
  });

  test('P pauses and Space carries on', async ({ page }) => {
    await play(page).click();
    await page.keyboard.press('Space');
    await page.keyboard.press('KeyP');
    await expect(game(page)).toHaveAttribute('data-state', 'paused');
    await page.keyboard.press('Space');
    await expect(game(page)).toHaveAttribute('data-state', 'play');
  });

  test('sound stays off until turned on, and is remembered', async ({ page }) => {
    await play(page).click();
    const sound = game(page).getByRole('button', { name: /Sound/ });
    await expect(sound).toHaveAttribute('aria-pressed', 'false');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await play(page).click();
    await expect(game(page).getByRole('button', { name: /Sound/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('on a phone it fills the screen and a tap starts it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await play(page).click();
    const canvas = game(page).locator('canvas');
    for (const el of [game(page), canvas, game(page).getByRole('button', { name: 'Close the game' })]) {
      const box = (await el.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
    await canvas.click();
    await expect(game(page)).toHaveAttribute('data-state', 'play');
  });
});

test.describe('site feedback', () => {
  test.beforeEach(({ page }) => page.goto('/playground?bugs=typo,dollars,total,twice,stock'));
  const card = (page) => page.locator('[data-feedback]');
  const winGame = async (page) => {
    await page.locator('#bug-hunt').scrollIntoViewIfNeeded();
    for (const id of ['pay', 'delivery', 'total', 'coupon', 'stock']) {
      await page.locator('#bug-hunt [data-arm]').click();
      await page.locator(`#bug-hunt [data-spot="${id}"] [data-hit]`).click();
    }
  };
  // Catches what would be sent to Firestore and answers with the given status.
  const capture = async (page, status = 200) => {
    const sent: any[] = [];
    await page.route('**/firestore.googleapis.com/**', async (route) => {
      sent.push(route.request().postDataJSON());
      await route.fulfill({ status, body: '{}' });
    });
    return sent;
  };
  const fields = (body) => body.writes[0].update.fields;

  test('appears only after a game, then sends the rating and the note', async ({ page }) => {
    const sent = await capture(page);
    await expect(card(page)).toBeHidden();
    await winGame(page);
    await expect(card(page)).toBeVisible();
    await expect(card(page).locator('[data-fb-next]')).toBeDisabled();
    await card(page).getByRole('radio', { name: '4' }).check();
    await card(page).getByRole('button', { name: 'Next' }).click();
    await card(page).getByLabel('Anything broken or confusing?').fill('The coupon button looked off on my phone.');
    await card(page).getByRole('button', { name: 'Send' }).click();
    await expect(card(page).locator('[data-fb-done]')).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(fields(sent[0])).toEqual({
      device: { stringValue: 'desktop' },
      ease: { integerValue: '4' },
      note: { stringValue: 'The coupon button looked off on my phone.' },
    });
    expect(sent[0].writes[0].updateTransforms).toEqual([{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }]);
    // Never asks the same visitor twice.
    await page.reload();
    await winGame(page);
    await page.waitForTimeout(1200);
    await expect(card(page)).toBeHidden();
  });

  test('Skip sends the rating alone', async ({ page }) => {
    const sent = await capture(page);
    await winGame(page);
    await card(page).getByRole('radio', { name: '2' }).check();
    await card(page).getByRole('button', { name: 'Next' }).click();
    await card(page).getByRole('button', { name: 'Skip' }).click();
    await expect(card(page).locator('[data-fb-done]')).toBeVisible();
    expect(fields(sent[0])).toEqual({ device: { stringValue: 'desktop' }, ease: { integerValue: '2' } });
  });

  test('"Not now" closes it for good and sends nothing', async ({ page }) => {
    const sent = await capture(page);
    await winGame(page);
    await card(page).getByRole('button', { name: 'Not now' }).first().click();
    await expect(card(page)).toBeHidden();
    await page.reload();
    await winGame(page);
    await page.waitForTimeout(1200);
    await expect(card(page)).toBeHidden();
    expect(sent).toHaveLength(0);
  });

  test('a failed send says so and keeps the answers', async ({ page }) => {
    await capture(page, 500);
    await winGame(page);
    await card(page).getByRole('radio', { name: '5' }).check();
    await card(page).getByRole('button', { name: 'Next' }).click();
    await card(page).getByLabel('Anything broken or confusing?').fill('Nothing, nice site.');
    await card(page).getByRole('button', { name: 'Send' }).click();
    await expect(card(page).getByRole('alert')).toBeVisible();
    await expect(card(page).getByLabel('Anything broken or confusing?')).toHaveValue('Nothing, nice site.');
    await expect(card(page).locator('[data-fb-done]')).toBeHidden();
  });
});

test.describe('small-business page', () => {
  test('is linked from the homepage and leads with Ellanielos', async ({ page }) => {
    await page.getByRole('link', { name: 'See how I work' }).click();
    await expect(page).toHaveURL(/\/websites$/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Ellanielos Concept' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read the full story' })).toHaveAttribute('href', '/work/ellanielos');
  });

  test('every WhatsApp button starts a website enquiry', async ({ page }) => {
    await page.goto('/websites');
    const links = page.locator('a[href^="https://wa.me/"]');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      const url = new URL((await link.getAttribute('href'))!);
      expect(url.searchParams.get('text')).toMatch(/website for my business/);
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });

  test('has no sideways scroll on a 360px phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/websites');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('responsive', () => {
  test('no sideways scroll, from a 360px phone to a laptop', async ({ page }) => {
    for (const path of ['/', '/work', '/playground', '/about']) {
      await page.goto(path);
      for (const width of [360, 600, 721, 900, 1280]) {
        await page.setViewportSize({ width, height: 780 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe('3D desk', () => {
  // Still camera and instant glides, so every check is about where things end up.
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('the homepage and the Playground lead to it, with a picture of it', async ({ page }) => {
    await page.goto('/playground');
    await expect(page.locator('[data-desk-band] img')).toHaveAttribute('alt', /3D desk/);
    await expect(page.getByRole('link', { name: 'Open the desk' })).toHaveAttribute('href', '/desk');
    await page.goto('/');
    await page.getByRole('link', { name: 'Open the desk' }).click();
    await expect(page).toHaveURL(/\/desk$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pick something up.');
  });

  test('list view shows every object as a card, each project with its case study', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('desk-view', 'list'));
    await page.goto('/desk');
    await expect(page.locator('[data-desk]')).toHaveAttribute('data-view', 'list');
    await expect(page.locator('[data-scene] canvas')).toHaveCount(0); // no Three.js download in list view
    for (const item of deskItems) {
      const card = page.locator(`#desk-${item.id}`);
      await expect(card).toBeVisible();
      await expect(card.getByRole('heading')).toHaveText(item.title);
    }
    for (const p of projects.filter((x) => caseStudies[x.slug])) {
      await expect(page.locator('[data-panel]').getByRole('link', { name: 'Read the case study →' }).and(page.locator(`[href="/work/${p.slug}"]`))).toHaveCount(1);
    }
  });

  test('a shared link to an object marks its card in list view', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('desk-view', 'list'));
    await page.goto('/desk#jar');
    await expect(page.locator('#desk-jar')).toHaveAttribute('data-open', '');
    await expect(page.locator('#desk-jar')).toBeInViewport();
  });

  test('the view is settled before the page paints, so nothing jumps', async ({ page }) => {
    await page.goto('/desk');
    const cls = await page.evaluate(
      () =>
        new Promise<number>((done) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) total += e.value;
          }).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => done(total), 1500);
        }),
    );
    expect(cls).toBeLessThan(0.1);
  });

  test.describe('in 3D', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/desk');
      test.skip((await page.locator('[data-desk]').getAttribute('data-view')) !== '3d', 'this browser has no WebGL');
      await expect(page.locator('[data-scene][data-ready] canvas')).toHaveAttribute('aria-hidden', 'true');
    });

    test('picking an object opens its project, and Escape goes back to the whole desk', async ({ page }) => {
      const camera = page.getByRole('button', { name: /DREWSVISUALZ \(camera\)/ });
      await camera.click();
      await expect(camera).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#desk-camera')).toBeVisible();
      await expect(page.locator('#desk-camera h2')).toHaveText('DREWSVISUALZ');
      await expect(page).toHaveURL(/#camera$/);
      await expect(page.locator('[data-desk-status]')).toHaveText(/^Opened DREWSVISUALZ/);
      await page.keyboard.press('Escape');
      await expect(page.locator('#desk-camera')).toBeHidden();
      await expect(camera).toHaveAttribute('aria-pressed', 'false');
      await expect(camera).toBeFocused();
      await expect(page).toHaveURL(/\/desk$/);
    });

    test('Escape still steps back when focus has left the object list', async ({ page }) => {
      await page.getByRole('button', { name: /DREWSVISUALZ/ }).click();
      // A click on the page (or the canvas) leaves focus on <body>, outside the desk.
      await page.getByRole('heading', { level: 1 }).click();
      await page.keyboard.press('Escape');
      await expect(page.locator('#desk-camera')).toBeHidden();
    });

    test('a second click on an object opens its case study', async ({ page }) => {
      // Arriving with the camera open, as from the homepage's desk, its close-up sits mid-picture.
      await page.goto('/desk#camera');
      await expect(page.locator('#desk-camera')).toBeVisible();
      const canvas = page.locator('[data-scene][data-ready] canvas');
      await expect(canvas).toBeVisible();
      await page.waitForTimeout(1500); // the camera move
      const { width, height } = (await canvas.boundingBox())!;
      await canvas.click({ position: { x: width / 2, y: height / 2 } });
      await expect(page).toHaveURL(/\/work\/drewsvisualz$/);
    });

    test('a click on empty space steps back to the whole desk', async ({ page }) => {
      await page.getByRole('button', { name: /DREWSVISUALZ/ }).click();
      await expect(page.locator('#desk-camera')).toBeVisible();
      // Below the desk's front edge, in the bottom right corner of the close-up, is open floor.
      const canvas = page.locator('[data-scene] canvas');
      const { width, height } = (await canvas.boundingBox())!;
      await canvas.click({ position: { x: width - 6, y: height - 6 } });
      await expect(page.locator('#desk-camera')).toBeHidden();
      await expect(page).toHaveURL(/\/desk$/);
    });

    test('the object list is one Tab stop, so the open project comes straight after it', async ({ page }) => {
      await page.getByRole('button', { name: /DREWSVISUALZ/ }).click();
      await page.keyboard.press('Tab');
      await expect(page.locator('#desk-camera').getByRole('link').first()).toBeFocused();
    });

    test('only one project shows at a time', async ({ page }) => {
      await page.getByRole('button', { name: /wimika\.ng/ }).click();
      await page.getByRole('button', { name: /MoneyGuard/ }).click();
      await expect(page.locator('[data-panel][data-open]')).toHaveCount(1);
      await expect(page.locator('[data-panel][data-open] h2')).toHaveText('MoneyGuard app launch');
    });

    test('arrow keys walk through the objects in order', async ({ page }) => {
      const buttons = page.locator('[data-pick]');
      await buttons.first().focus();
      await page.keyboard.press('ArrowRight');
      await expect(buttons.nth(1)).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expect(buttons.last()).toBeFocused(); // wraps round to the lamp
    });

    test('a shared link to an object opens it', async ({ page }) => {
      await page.goto('/desk#jar');
      await expect(page.locator('#desk-jar')).toBeVisible();
      await expect(page.locator('#desk-jar h2')).toHaveText('Linkhut');
    });

    test('the lamp switches the whole site between light and dark', async ({ page }) => {
      const root = page.locator('html');
      await page.getByRole('button', { name: /Light or dark/ }).click();
      const before = (await root.getAttribute('data-theme')) ?? 'unset';
      await page.getByRole('button', { name: 'Switch the light' }).click();
      await expect(root).not.toHaveAttribute('data-theme', before);
      expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(await root.getAttribute('data-theme'));
    });

    test('List view swaps the desk for cards and is remembered', async ({ page }) => {
      await page.getByRole('button', { name: 'List view' }).click();
      await expect(page.locator('[data-desk]')).toHaveAttribute('data-view', 'list');
      await expect(page.locator('[data-scene]')).toBeHidden();
      await page.reload();
      await expect(page.locator('[data-desk]')).toHaveAttribute('data-view', 'list');
    });
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 360, height: 780 } });

    test('no sideways scroll, and a project opens as a sheet with its buttons in reach', async ({ page }) => {
      await page.goto('/desk');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      test.skip((await page.locator('[data-desk]').getAttribute('data-view')) !== '3d', 'this browser has no WebGL');
      await page.getByRole('button', { name: /Linkhut QA/ }).click();
      const sheet = page.locator('#desk-jar');
      const box = (await sheet.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(780 + 1); // pinned to the bottom of the screen
      expect(box.height).toBeLessThanOrEqual(780 * 0.5);
      await expect(sheet.getByRole('link', { name: 'Read the case study →' })).toBeInViewport();
      // The desk scrolls up clear of the sheet. It glides there, so wait for it to arrive.
      await expect
        .poll(async () => {
          const scene = (await page.locator('[data-scene]').boundingBox())!;
          return scene.y + scene.height * 0.5;
        })
        .toBeLessThan(box.y);
    });
  });
});

test.describe('tick', () => {
  // Reduced motion: it jumps instead of walking, so the tests don't wait on animations.
  test.use({ reducedMotion: 'reduce' });
  const tick = (page) => page.locator('[data-tick]');
  const center = async (loc) => {
    const r = (await loc.boundingBox())!;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  // Picks the tick up and lets go with its feet on `to`.
  const dragTo = async (page, to: { x: number; y: number }) => {
    const from = await center(tick(page));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - 20, from.y + 10, { steps: 4 });
    await page.mouse.move(to.x, to.y - 20, { steps: 10 });
    await page.mouse.up();
  };
  const atHome = (page) => expect(page.locator('.term-wrap > [data-tick]')).toHaveCount(1);
  // Back in the page, beside a heading.
  const inPage = (page) => expect(page.locator('body > [data-tick].is-out:not(.is-away)')).toHaveCount(1);

  test('sits on the top edge of the test panel, hidden from screen readers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(tick(page)).toBeVisible();
    await expect(tick(page)).toHaveAttribute('aria-hidden', 'true');
    const t = (await tick(page).boundingBox())!;
    const panel = (await page.locator('.term').boundingBox())!;
    expect(Math.abs(t.y + 41 - panel.y)).toBeLessThanOrEqual(6);
    // Resting, it covers nothing: no text or button under it.
    const under = await page.evaluate(({ x, y }) => document.elementsFromPoint(x, y).map((e) => e.tagName), { x: t.x + t.width / 2, y: t.y + 10 });
    expect(under.filter((tag) => ['BUTTON', 'A', 'H1', 'P'].includes(tag))).toEqual([]);
  });

  test('dropped on a closed project row, it opens that row and goes back', async ({ page }) => {
    await page.goto('/work');
    await page.setViewportSize({ width: 1440, height: 2600 });
    const p = projects[2];
    const btn = page.locator(`[data-row][data-slug="${p.slug}"] [data-row-btn]`);
    await btn.click(); // with reduced motion every row starts open
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await dragTo(page, await center(btn));
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await inPage(page);
  });

  test('dropped on any other heading, it measures its contrast', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/about');
    const heading = page.locator('#contact-title');
    await heading.scrollIntoViewIfNeeded();
    await expect(page.locator('[data-tick-toast]')).toContainText('Say hello?');
    const box = (await heading.boundingBox())!;
    await dragTo(page, { x: box.x + 60, y: box.y + 30 });
    // The ratio for the heading's two colours, worked out here on its own.
    const ratio = await heading.evaluate((h) => {
      const light = (c: string) => {
        const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((v) => (Number(v) / 255 <= 0.04045 ? Number(v) / 255 / 12.92 : ((Number(v) / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [a, b] = [light(getComputedStyle(h).color), light(getComputedStyle(h.closest('section')!).backgroundColor)];
      return ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(1);
    });
    await expect(page.locator('[data-tick-toast]')).toContainText(`contrast ${ratio}:1, easy to read`);
    await inPage(page);
  });

  test('dropped on the broken headline, it runs the tests and puts it back', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('[data-break]').click();
    await expect(page.locator('html')).toHaveAttribute('data-headline', 'broken');
    await dragTo(page, await center(page.locator('#hero-title')));
    await expect(page.locator('html')).not.toHaveAttribute('data-headline');
    await atHome(page);
  });

  test('dropped on the intact headline, it reports a pass', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await dragTo(page, await center(page.locator('#hero-title')));
    await expect(page.locator('[data-tick-toast]')).toBeVisible();
    await expect(page.locator('[data-tick-toast]')).toBeHidden({ timeout: 5000 });
    await atHome(page);
  });

  test('dropped anywhere else, it goes straight home', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await dragTo(page, { x: 700, y: 860 });
    await atHome(page);
    await expect(page.locator('.tick-can')).toHaveCount(0);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('tap it, then tap a project to check it', async ({ page }) => {
      await page.goto('/work');
      const btn = page.locator(`[data-row][data-slug="${projects[3].slug}"] [data-row-btn]`);
      await btn.tap(); // with reduced motion every row starts open
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
      await tick(page).tap();
      await expect(page.locator('[data-tick-card]')).toBeVisible();
      await btn.tap();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('[data-tick-card]')).toBeHidden();
      await inPage(page);
    });

    test('"Put it back" puts it down without checking anything', async ({ page }) => {
      await page.goto('/work');
      const open = await page.locator('[data-row][data-open]').count();
      await tick(page).tap();
      await page.getByRole('button', { name: 'Put it back' }).tap();
      await expect(page.locator('[data-tick-card]')).toBeHidden();
      await expect(page.locator('[data-row][data-open]')).toHaveCount(open);
      await expect(tick(page)).not.toHaveClass(/is-lifted/);
    });
  });
});

test.describe('tick, checking the page', () => {
  const tick = (page) => page.locator('[data-tick]');
  const toast = (page) => page.locator('[data-tick-toast]');
  const stop = (page, kind: string) => page.locator(`[data-tick-stop="${kind}"]`).first();
  // Brings a stop to the middle of the screen, far enough down that the page isn't "at the top".
  const read = (page, kind: string) =>
    stop(page, kind).evaluate((el) => {
      const a = el.querySelector('.tick-anchor')!.getBoundingClientRect();
      scrollTo({ top: Math.max(130, a.top + scrollY - innerHeight / 2), behavior: 'instant' });
    });
  const stamped = (page, kind: string) => expect(stop(page, kind).locator('.tick-anchor')).toHaveClass(/is-pass/);

  test('hops from the panel to each section you reach, checks it, stamps it, and hops back', async ({ page }) => {
    test.slow(); // it really hops and waits: about 15 seconds
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('.term-wrap > [data-tick]')).toHaveCount(1);
    // The number is from the last run of these tests. If that run had a failure the tick says so, which is
    // right on the site but would make this test fail forever after.
    await stop(page, 'tests').evaluate((el) => (el.dataset.passed = el.dataset.of));
    const found = { fits: 'no words run off the screen', pictures: '3 of 3 pictures loaded', contrast: /contrast \d+\.\d:1, easy to read/, tests: /(\d+) of \1 tests passed/ };
    for (const [kind, words] of Object.entries(found)) {
      await read(page, kind);
      await stamped(page, kind);
      await expect(toast(page)).toContainText(words);
      // It stands by the words, and its label is beside it.
      const [t, s, l] = [(await tick(page).boundingBox())!, (await stop(page, kind).boundingBox())!, (await toast(page).boundingBox())!];
      expect(t.y + t.height).toBeGreaterThan(s.y - 12);
      expect(t.y).toBeLessThan(s.y + s.height);
      expect(l.x - (t.x + t.width)).toBeLessThan(16);
    }
    await read(page, 'end');
    await expect(toast(page)).toContainText('4 checks, all passed. Say hello?');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('.term-wrap > [data-tick]')).toHaveCount(1);
    await expect(toast(page)).toBeHidden();
  });

  test('stands still while you read, and the green line is gone', async ({ page }) => {
    await page.goto('/about');
    await stamped(page, 'contrast');
    await expect(toast(page)).toBeHidden({ timeout: 9000 }); // it says two things, about 6.5 seconds in all
    const top = () => tick(page).evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const before = await top();
    await page.evaluate(() => scrollTo({ top: 60, behavior: 'instant' }));
    await page.waitForTimeout(500);
    expect(Math.abs((await top()) - before)).toBeLessThan(1);
    await expect(page.locator('[data-walk-line], .walk-line')).toHaveCount(0);
  });

  test('a check that fails says so', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    // Break three things on purpose: words off the screen, a missing picture, pale text.
    await page.route(/card-drewsvisualz/, (r) => r.abort());
    await page.reload();
    await page.evaluate(() => {
      const p = document.querySelector<HTMLElement>('.say + section h3:not([data-tick-stop])')!;
      p.style.cssText = 'position:relative;left:1200px';
      document.querySelector<HTMLElement>('#desk-title')!.style.color = '#2b4a3c';
    });
    const failed = (kind: string) => expect(stop(page, kind).locator('.tick-anchor')).toHaveClass(/is-fail/);
    await read(page, 'fits');
    await failed('fits');
    await expect(toast(page)).toContainText('✗words run off the screen: 1');
    await read(page, 'pictures');
    await failed('pictures');
    await expect(toast(page)).toContainText('2 of 3 pictures loaded');
    await read(page, 'contrast');
    await failed('contrast');
    await expect(toast(page)).toContainText('hard to read');
    await stop(page, 'tests').evaluate((el) => Object.assign(el.dataset, { passed: '9', of: '10' }));
    await read(page, 'tests');
    await failed('tests');
    await expect(toast(page)).toContainText('9 of 10 tests passed');
    await read(page, 'end');
    await expect(toast(page)).toContainText('4 checks, 4 failed.');
  });

  test('every page has checks, and they pass in both languages', async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/work', '/playground', '/about', '/de/work', '/de/playground', '/de/about']) {
      await page.goto(path);
      const kinds = await page.locator('[data-tick-stop]').evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.tickStop!));
      expect(kinds.length).toBeGreaterThanOrEqual(3);
      for (const [i, kind] of kinds.slice(0, -1).entries()) {
        if (i) await read(page, kind);
        await stamped(page, kind);
      }
      await read(page, 'end');
      await expect(toast(page)).toContainText(path.startsWith('/de') ? `${kinds.length - 1} Prüfungen bestanden` : `${kinds.length - 1} checks, all passed`);
    }
  });

  test('the tick, its stamps and its label stay on small screens', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [320, 360, 600]) {
      await page.setViewportSize({ width, height: 740 });
      for (const path of ['/playground', '/de/about']) {
        await page.goto(path);
        await expect(toast(page)).toBeVisible();
        for (const part of [tick(page), toast(page)]) {
          const r = (await part.boundingBox())!;
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.x + r.width).toBeLessThanOrEqual(width);
        }
        expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBeLessThanOrEqual(width);
      }
    }
    // Turning a big screen into a small one leaves nothing hanging out on the right.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work');
    await expect(toast(page)).toBeVisible();
    await page.setViewportSize({ width: 600, height: 740 });
    await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollWidth)).toBeLessThanOrEqual(600);
  });

  test('with reduced motion it is simply there: no hop, no moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/about');
    await read(page, 'fits');
    await stamped(page, 'fits');
    expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-tick], [data-tick-toast], .tick-anchor')).length)).toBe(0);
  });
});

test.describe('intro', () => {
  // These tests start a fresh visit themselves (the beforeEach above leaves them alone).
  // 'commit': look as soon as the page starts drawing, while the intro is still playing.
  const screen = (page) => page.locator('[data-intro-screen]');
  const html = (page) => page.locator('html');
  const visit = (page, url: string) => page.goto(url, { waitUntil: 'commit' });

  test('plays on the first page of a visit and lands in the header logo', async ({ page }) => {
    await visit(page, '/');
    await expect(screen(page)).toBeVisible();
    // The page is all there underneath, and the intro is hidden from screen readers.
    await expect(page.locator('#hero-title')).toBeAttached();
    await expect(screen(page)).toHaveAttribute('aria-hidden', 'true');
    await expect(html(page)).toHaveAttribute('data-intro-end', 'played', { timeout: 5000 });
    await expect(screen(page)).toHaveCount(0);
    // It did the logo's cursor→tick, so the header logo shows, already ticked, and doesn't blink again.
    await expect(page.locator('.top .brand .logo')).toHaveCSS('opacity', '1');
    await expect(page.locator('.top .logo-tick')).toHaveCSS('animation-name', 'none');
    await expect(page.locator('.top .logo-tick')).toHaveCSS('opacity', '1');
    await expect(page.locator('.top .logo-cursor')).toHaveCSS('opacity', '0');
    // Once a visit: a reload goes straight to the page.
    await page.reload();
    await expect(html(page)).not.toHaveClass(/has-intro/);
    await expect(screen(page)).toBeHidden();
  });

  test('a key, a click or a scroll skips it at once', async ({ page }) => {
    for (const act of [
      () => page.keyboard.press('Escape'),
      () => page.mouse.click(20, 400),
      () => page.mouse.wheel(0, 300),
    ]) {
      await page.evaluate(() => sessionStorage.clear()).catch(() => {});
      await visit(page, '/');
      await expect(screen(page)).toHaveAttribute('data-state', 'playing');
      await act();
      await expect(html(page)).toHaveAttribute('data-intro-end', 'skipped');
      await expect(screen(page)).toHaveCount(0);
    }
  });

  test('is skipped with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(html(page)).not.toHaveClass(/has-intro/);
    await expect(screen(page)).toBeHidden();
    // The header logo is ticked straight away, as on any page with reduced motion.
    await expect(page.locator('.top .logo-tick')).toHaveCSS('opacity', '1');
  });

  test('is skipped when a visit starts at a section, and that uses up the visit', async ({ page }) => {
    await page.goto('/#contact');
    await expect(html(page)).not.toHaveClass(/has-intro/);
    await expect(page.locator('#contact h2')).toBeInViewport();
    await page.goto('/');
    await expect(html(page)).not.toHaveClass(/has-intro/);
  });

  test('plays on the German homepage only, and any first page uses up the visit', async ({ page }) => {
    await page.goto('/websites');
    await expect(screen(page)).toHaveCount(0);
    await page.goto('/');
    await expect(html(page)).not.toHaveClass(/has-intro/);
    await page.evaluate(() => sessionStorage.clear());
    await visit(page, '/de');
    await expect(screen(page)).toBeVisible();
    await expect(screen(page).locator('[data-intro-skip]')).toHaveText('Überspringen');
  });

  test('?intro=0 never shows it and ?intro=1 shows it again', async ({ page }) => {
    await page.goto('/?intro=0');
    await expect(html(page)).not.toHaveClass(/has-intro/);
    await visit(page, '/?intro=1');
    await expect(screen(page)).toBeVisible();
  });
});
