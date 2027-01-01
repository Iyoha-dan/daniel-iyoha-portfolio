// The objects on the 3D desk (/desk). Each one opens a project or a part of the site.
// Project text comes straight from profile.ts, so the desk never drifts from the Work section.
// The 3D shapes for each id live in src/scripts/desk-scene.ts.
import { person, projects } from './profile';
import { caseStudies } from './case-studies';

export type DeskLink = { href: string; label: string; external?: boolean; primary?: boolean };
export type DeskItem = {
  id: string;
  object: string;
  // Short project name for the object buttons and the name tag ("Camera · DREWSVISUALZ").
  short: string;
  title: string;
  kind: string;
  stat?: string;
  summary: string;
  links: DeskLink[];
  // The lamp switches the site between light and dark instead of linking anywhere.
  action?: 'theme';
};

const project = (id: string, object: string, short: string, slug: string): DeskItem => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error(`desk: no project "${slug}" in profile.ts`);
  const links: DeskLink[] = [];
  if (caseStudies[p.slug]) links.push({ href: `/work/${p.slug}`, label: 'Read the case study →', primary: true });
  if (p.link) links.push({ href: p.link.href, label: `${p.link.preview ? 'Preview' : 'Visit'} ${p.link.label} ↗`, external: true });
  return { id, object, short, title: p.title, kind: p.kind, stat: p.stat, summary: p.summary, links };
};

// In the order the keyboard and the object list walk through them.
export const deskItems: DeskItem[] = [
  project('monitor', 'Monitor', 'wimika.ng', 'wimika-website'),
  project('phone', 'Phone', 'MoneyGuard', 'moneyguard-launch'),
  project('shirt', 'Folded T-shirt', 'Ellanielos', 'ellanielos'),
  project('camera', 'Camera', 'DREWSVISUALZ', 'drewsvisualz'),
  project('tooth', 'Porcelain tooth', 'Chew', 'chew-dental'),
  project('car', 'Model car', 'Supercar teardown', 'supercar-teardown'),
  project('bottle', 'Perfume bottle', 'Òjò', 'ojo-perfume'),
  project('panel', 'Solar panel', 'Tàn', 'tan-solar'),
  project('danfo', 'Toy danfo', 'Lagos in 3D', 'lagos-in-3d'),
  project('chart', 'Printed chart', 'Chidinma Onyeri', 'chidinma'),
  project('jar', 'Bug jar', 'Linkhut QA', 'linkhut'),
  {
    id: 'cv',
    object: 'Paper tray',
    short: 'My CV',
    title: 'My CV',
    kind: 'One page',
    summary: 'My experience, skills and training on one page. Read it here, or download the PDF.',
    links: [{ href: '/cv', label: 'View CV →', primary: true }],
  },
  {
    id: 'handheld',
    object: 'Handheld game',
    short: 'Bug blaster',
    title: 'Bug blaster',
    kind: 'A tiny arcade game',
    summary: 'A retro shooter I made for this site, with my own pixel sprites. Bugs fall in sprints; any that get past you ship to production and cost a life.',
    links: [{ href: '/playground#bug-blaster', label: 'Play it →', primary: true }],
  },
  {
    id: 'mug',
    object: 'Mug',
    short: 'Contact',
    title: 'Say hello',
    kind: 'Contact',
    summary: 'Hiring a tester, or need a website that looks good and works well on every device?',
    links: [
      { href: `mailto:${person.email}`, label: 'Email me', primary: true },
      { href: person.whatsapp, label: 'Message me on WhatsApp ↗', external: true },
    ],
  },
  {
    id: 'lamp',
    object: 'Lamp',
    short: 'Light or dark',
    title: 'Light or dark?',
    kind: 'The lamp',
    summary: 'The lamp switches the whole site between light and dark mode. Your choice is remembered on every page.',
    links: [],
    action: 'theme',
  },
];
