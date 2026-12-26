// English and German for the four main pages and the small-business page (/, /work, /playground,
// /about and /websites, and the same under /de). English data lives in src/data/profile.ts; the German versions of those fields
// are below, merged over the English by `profileFor('de')`. Case studies, the CV and the inbox
// stay English. German copy needs a native speaker's proofread before big changes go live.
import * as en from '../data/profile';
import type { Project } from '../data/profile';

export type Lang = 'en' | 'de';

// Pages that exist in both languages, by their English path.
const localized = ['/', '/work', '/playground', '/about', '/websites'];
export const pathFor = (lang: Lang, enPath: string) => (lang === 'de' ? (enPath === '/' ? '/de' : `/de${enPath}`) : enPath);
export const alternatesFor = (enPath: string) =>
  localized.includes(enPath) ? { en: enPath, de: pathFor('de', enPath) } : undefined;

// The four main pages, in the order "Next page" walks through them.
export const mainPages = [
  { id: 'home', path: '/' },
  { id: 'work', path: '/work' },
  { id: 'play', path: '/playground' },
  { id: 'about', path: '/about' },
] as const;
export type PageId = (typeof mainPages)[number]['id'];

/* ---------- German versions of the profile data ---------- */

const dePerson = {
  role: 'QA & Webentwicklung',
  headline: 'Ich baue Websites. Dann versuche ich, sie kaputtzumachen.',
  intro:
    'QA-Tester bei einem nigerianischen Fintech, der auch Websites für den echten Einsatz baut. Meine Websites kommen mit eingebauten Prüfungen (automatisierte Tests, Barrierefreiheit, Tempo auf echten Handys), und Produkte teste ich vor dem Launch von Anfang bis Ende.',
  openTo: 'Offen für Stellen in Testautomatisierung und Webentwicklung',
  whatsapp: `https://wa.me/2349030851695?text=${encodeURIComponent('Hallo Daniel, ich habe Ihr Portfolio gesehen und ')}`,
  whatsappWebsite: `https://wa.me/2349030851695?text=${encodeURIComponent('Hallo Daniel, ich hätte gern eine Website für mein Unternehmen. ')}`,
};

const scoreLabels: Record<string, string> = {
  Performance: 'Performance',
  Accessibility: 'Barrierefreiheit',
  'Best practices': 'Best Practices',
  SEO: 'SEO',
};
const severity: Record<string, string> = { High: 'Hoch', Medium: 'Mittel', Low: 'Niedrig' };

const deProjects: Record<string, Partial<Project>> = {
  'wimika-website': { kind: 'Fintech-Marketingwebsite' },
  'moneyguard-launch': {
    kind: 'Release-Tests · Mobile App',
    title: 'MoneyGuard App-Launch',
    stat: '7 Launch-Abläufe geprüft',
    builtBy: 'App von Wimika',
    checksLabel: 'Abläufe geprüft',
    checks: [
      'Registrierung und OTP-Bestätigung',
      'KYC und Verknüpfung des Bankkontos',
      'Bezahlter Checkout',
      'Policenausstellung und Lebenszyklus',
      'Gerätebindung',
      'Kontolöschung durch Nutzer',
      'Sicherheits- und Missbrauchsfälle',
    ],
  },
  ellanielos: { kind: 'Website für ein kleines Unternehmen' },
  chidinma: { kind: 'Persönliches Portfolio · Datenanalystin' },
  'ojo-perfume': { kind: 'Konzept · 3D-Onlineshop', stat: 'Zehn Produkte · 28 automatische Tests' },
  'tan-solar': { kind: 'Konzept · 3D-Scroll-Story', stat: '9 automatische Tests' },
  'lagos-in-3d': { kind: 'Konzept · 3D-Scroll-Story' },
  drewsvisualz: { kind: 'Website für einen Fotografen' },
  linkhut: { kind: 'QA School · Team-Testprogramm', stat: '63 Testfälle · 2 Bugs gemeldet', builtBy: 'Plattform von Linkhut' },
};
const deBugs: Record<string, string> = {
  'MKT-001': 'Lagerbestand sank nach einem Kauf nicht',
  'MKT-002': 'Bestätigung zeigte den Einzelpreis statt der Summe',
};

const deExperience = {
  title: 'Softwaretester & Executive Assistant',
  headline: 'Softwaretester',
  dates: 'Juli 2024 – heute',
  context: 'Nigerianisches Fintech-Start-up, das MoneyGuard entwickelt: eingebetteten Schutz vor Cyberbetrug für Bankkunden.',
  groups: [
    {
      label: 'Testen',
      items: [
        'Testleitung für Wimikas eigene Produkte und Kundenaufträge: Testpläne, Testfälle und Bug-Reports.',
        'Die MoneyGuard-App vor dem Release im App Store von Anfang bis Ende geprüft.',
        'Sicherheits- und Missbrauchstests vor dem öffentlichen Launch unterstützt.',
        'Überführe manuelle QA-Abläufe in Playwright- und TypeScript-Suites.',
      ],
    },
    {
      label: 'Bauen',
      items: [
        'Die erste Website für Wimika und MoneyGuard mit React gebaut, über 10 Seiten.',
        'Als heutige Astro-Website mit 20 Seiten neu gebaut, Formulare über eine Cloud Function angebunden.',
        'Prüfungen in jeden Build eingebaut, sodass regulierte Formulierungen und Kontraste getestet sind, bevor etwas live geht.',
      ],
    },
    {
      label: 'Regulierung & Compliance',
      items: [
        'Sprint-Manager eines 5-tägigen NDPA-Compliance-Sprints mit Engineering und Produkt: Verzeichnis der Verarbeitungstätigkeiten, Gap-Register und Checkliste.',
        'Den vollständigen Antrag für die Regulatory Sandbox der PIA Sambia für Wimikas Markteintritt geschrieben.',
        'Antworten für die VASP-Sandbox der CBN und regulatorische Unterlagen für NAICOM/CBN vorbereitet.',
      ],
    },
    {
      label: 'Geschäftsentwicklung',
      items: [
        'Eine Excel-Preiskalkulation mit sechs Tabellenblättern (Schutzdesign, Preis-Engine, Business Case) für den Pitch bei einer Partnerbank gebaut.',
        'Einen Betrugslagebericht aus öffentlichen NIBSS/CBN-Daten erstellt.',
        'Eine geprüfte, gerankte Liste von 50 nigerianischen Mikrofinanzbanken für die Ansprache zusammengestellt.',
        'Den Social-Media-Neustart von MoneyGuard geleitet, inklusive KI-generierter Videoanzeigen.',
      ],
    },
  ],
};

const deSkills = [
  { label: 'Webentwicklung', items: ['Astro', 'React', 'Vite', 'TypeScript', 'Tailwind CSS', 'shadcn/ui', 'GSAP'] },
  { label: 'Testautomatisierung', items: ['Playwright', 'TypeScript', 'GitHub'], note: 'in Arbeit' },
  {
    label: 'Manuell und explorativ',
    items: ['Testpläne', 'Testfalldesign', 'funktionsübergreifende Tests', 'Prüfung gegen das PRD', 'Sicherheits- und Missbrauchstests'],
  },
  { label: 'API-Tests', items: ['Postman', 'Request- und Response-Validierung'] },
  { label: 'Hosting und Auslieferung', items: ['Firebase Hosting', 'Cloud Functions', 'Netlify'] },
  { label: 'Bug-Tracking', items: ['Azure DevOps', 'strukturierte Bug-Logs'] },
];

const deEducation = [
  { title: 'B.Sc. Software Engineering', detail: 'Babcock University, Second Class Upper, 2024' },
  { title: 'QA School', detail: 'Playwright, API-Tests mit Postman, Scandium' },
  { title: 'National Youth Service Corps', detail: 'Nigerianischer Nationaldienst, abgeschlossen im März 2026' },
];

const deHireRoutes: Record<string, { label: string; proof?: Record<string, string> }> = {
  tester: { label: 'Einen Tester' },
  // Soft hyphen: on a phone the role card breaks it as "Web-/entwickler".
  developer: { label: 'Einen Web­entwickler' },
  business: {
    label: 'Eine Firmen-Website',
    proof: {
      ellanielos: 'Website eines Ladens, die Besuche in WhatsApp-Bestellungen verwandelt',
      chidinma: 'Kundenseite, die sie selbst pflegt, ohne Entwickler',
    },
  },
};

/** Profile data in the given language (German fields over the English ones). */
export const profileFor = (lang: Lang) => {
  if (lang === 'en') return en;
  const projects = en.projects.map((p) => {
    const o = deProjects[p.slug] ?? {};
    return {
      ...p,
      ...o,
      results: p.results && { ...p.results, label: 'Hut-Seiten' },
      bugs: p.bugs?.map((b) => ({ ...b, title: deBugs[b.id] ?? b.title, severity: (severity[b.severity] ?? b.severity) as typeof b.severity })),
      scores: p.scores && { ...p.scores, values: p.scores.values.map((s) => ({ ...s, label: scoreLabels[s.label] ?? s.label })) },
    } as Project;
  });
  return {
    ...en,
    person: { ...en.person, ...dePerson },
    projects,
    experience: { ...en.experience, ...deExperience },
    skills: deSkills,
    education: deEducation,
    testimonials: en.testimonials.map((t) => ({ ...t, relation: t.relation === 'Client' ? 'Kundin' : t.relation })),
    hireRoutes: en.hireRoutes.map((r) => ({
      ...r,
      label: deHireRoutes[r.id]?.label ?? r.label,
      picks: r.picks.map((pk) => ({ ...pk, proof: deHireRoutes[r.id]?.proof?.[pk.slug] ?? pk.proof })),
    })),
  };
};

/* ---------- Interface text ---------- */

const words = {
  en: ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'],
  de: ['Keine', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'],
};

export const ui = {
  en: {
    skip: 'Skip to content',
    nav: { home: 'Home', work: 'Work', play: 'Playground', about: 'About', pages: 'Pages', menu: 'Menu', close: 'Close', next: 'Next page', backToTop: 'back to top', homeLink: 'home' },
    lang: { switchTo: 'Deutsch', switchShort: 'DE', switchLabel: 'Diese Seite auf Deutsch', readThis: 'This page in English' },
    theme: { toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
    hire: {
      button: 'Hiring?',
      kicker: 'The short route',
      legend: 'Who are you hiring?',
      roles: {
        tester: 'Release testing, test cases and automation',
        developer: 'Fast, accessible websites with the tests built in',
        business: 'A website your customers can use on their phones',
      } as Record<string, string>,
      testsTitle: 'The tests behind this site',
      testsProof: (n: number) => `${n} tests run before every deploy`,
      websitesTitle: 'How I build business websites',
      websitesProof: 'What you get, how it works, getting a quote',
      viewCv: 'View CV →',
      whatsapp: 'WhatsApp me ↗',
      email: 'Email me',
      more: 'All the ways to reach me →',
    },
    work: {
      lede: (all: number, built: number, tested: number) => `${words.en[all]} projects. ${words.en[built]} I built and tested, ${words.en[tested].toLowerCase()} I only tested.`,
      cta: 'Case study',
      testReport: 'Test report',
      checklist: 'Release checklist',
      testCases: 'test cases',
      passed: 'passed',
      failed: 'failed',
      summary: (n: number, label: string) => `${n}/${n} ${label.toLowerCase()}`,
      spokenScores: 'Lighthouse on mobile',
      spokenCases: (label: string, total: number, passed: number, failed: number, bugs: number) =>
        `${label}: ${total} test cases, ${passed} passed, ${failed} failed, ${bugs} bugs logged`,
      spokenCta: 'Case study',
      show: (title: string) => `Show ${title}`,
      lensLabel: 'Show first',
      lenses: { all: 'Everything', tester: 'Testing', developer: 'Web development', business: 'Business sites' },
      showing: (lens: string) => `Showing ${lens.toLowerCase()} first`,
      showingAll: 'Showing everything',
      checked: 'Checked',
      speed: 'Speed',
      access: 'Accessibility',
      bugs: (n: number) => (n === 1 ? '1 bug logged' : `${n} bugs logged`),
      visit: 'Visit the site',
      more: (n: number) => `Show ${n} more projects`,
    },
    hero: {
      who: ', QA tester and web developer in Lagos.',
      seeWork: 'See my work',
      tickPick: 'Tap a heading or a project and I’ll check it.',
      tickPutBack: 'Put it back',
      viewCv: 'View CV',
      emailMe: 'Email me',
      runTests: 'Run tests',
      breakHint: 'Breaks the headline. Run the tests to put it back.',
      panelLabel: 'Playwright test results for this website',
      caption: "This site's own Playwright suite. The panel is built from the latest real run.",
      readTests: 'Read the tests ↗',
    },
    // What the tick says when it has checked something (src/scripts/tick.ts).
    tick: {
      contrast: 'contrast {n}:1, easy to read',
      contrastBad: 'contrast {n}:1, hard to read',
      fits: 'no words run off the screen',
      fitsBad: 'words run off the screen: {n}',
      pictures: '{n} of {of} pictures loaded',
      tests: '{n} of {of} tests passed',
      rows: '{n} of {of} rows big enough to tap',
      headings: '{n} headings, all in order',
      headingsBad: '{n} headings, some out of order',
      headline: 'the headline is in one piece',
      end: 'Say hello?',
      endOne: '1 check, passed. Say hello?',
      endAll: '{n} checks, all passed. Say hello?',
      endBad: '{n} checks, {bad} failed. Say hello?',
      hintMouse: 'Drag me onto a heading',
      hintTouch: 'Tap me, then tap a heading',
    },
    // *Stars* mark the green words; the sentence lights up as it scrolls into view.
    home: {
      say: 'I *test* software at a Nigerian fintech and I *build* websites. Every site I ship gets tested the way an app does: by scripts, on real phones, and by someone trying to *break* it.',
      more: 'More about me',
      projects: 'Projects',
      all: (n: number) => `All ${n} projects`,
      wimika: 'Built and tested',
      moneyguard: 'Tested before launch',
      // The seven flows in profile.ts, shortened to fit the card.
      flows: ['Sign-up and OTP', 'KYC and bank linking', 'Paid checkout', 'Policy issuance', 'Device binding', 'Account deletion', 'Security and abuse'],
      numbers: 'By the numbers',
      quoteBy: (role: string, company: string) => `, ${role} at ${company}. I built her portfolio.`,
    },
    desk: {
      title: ['My desk,', 'in 3D'],
      text: 'Nearly every object is something I made or tested. Pick up the danfo and you’re in Lagos.',
      open: 'Open the desk',
      alt: 'A low-poly 3D desk with a monitor, a phone, a toy danfo, a camera, a chart, a lamp and a mug',
    },
    play: {
      lede: 'Made for fun, and all playable right here.',
      tick: 'And the tick',
      tickMouse: 'It checks each section as you scroll. Pick it up and drop it on any other heading, and it checks that the words are easy to read against their background.',
      tickTouch: 'It checks each section as you scroll. Tap it, then tap any other heading, and it checks that the words are easy to read against their background.',
    },
    about: {
      intro: 'I’m a QA tester at a Nigerian fintech who also builds production websites. I ship sites with the checks built in, and test products end to end before they launch.',
      role: 'Software Tester at Wimika',
      since: 'Since July 2024. Wimika is the Nigerian startup behind MoneyGuard, fraud protection for banking customers.',
      fullTitle: 'Full title',
      also: 'Also at Wimika: compliance and business development',
      skills: 'Skills',
      training: 'Training',
    },
    contact: {
      title: 'Hiring a tester, or need a website that looks good and works well on every device?',
      email: 'Email me',
      business: 'Need a website for your business?',
      businessLink: 'See how I work →',
      viewCv: 'View CV',
    },
    footer: { built: 'Built with Astro. Tested with Playwright:', readTests: 'read the tests ↗', season: 'Merry Christmas from Lagos' },
    suggest: { text: '', go: '', stay: '' },
  },
  de: {
    skip: 'Zum Inhalt springen',
    nav: { home: 'Start', work: 'Arbeiten', play: 'Spielwiese', about: 'Über mich', pages: 'Seiten', menu: 'Menü', close: 'Schließen', next: 'Nächste Seite', backToTop: 'zurück nach oben', homeLink: 'Startseite' },
    lang: { switchTo: 'English', switchShort: 'EN', switchLabel: 'This page in English', readThis: 'Diese Seite auf Deutsch' },
    theme: { toDark: 'Zum dunklen Design wechseln', toLight: 'Zum hellen Design wechseln' },
    hire: {
      button: 'Sie suchen?',
      kicker: 'Der kurze Weg',
      legend: 'Wen suchen Sie?',
      roles: {
        tester: 'Release-Tests, Testfälle und Automatisierung',
        developer: 'Schnelle, barrierefreie Websites mit eingebauten Tests',
        business: 'Eine Website, die Ihre Kunden am Handy nutzen können',
      } as Record<string, string>,
      testsTitle: 'Die Tests hinter dieser Website',
      testsProof: (n: number) => `${n} Tests laufen vor jedem Deploy`,
      websitesTitle: 'Wie ich Firmen-Websites baue',
      websitesProof: 'Leistungen, Ablauf, Angebot',
      viewCv: 'Lebenslauf ansehen (EN) →',
      whatsapp: 'Per WhatsApp schreiben ↗',
      email: 'E-Mail schreiben',
      more: 'Alle Kontaktwege →',
    },
    work: {
      lede: (all: number, built: number, tested: number) =>
        `${words.de[all]} Projekte. ${words.de[built]} habe ich gebaut und getestet, ${words.de[tested].toLowerCase()} nur getestet. Die Fallstudien sind auf Englisch.`,
      cta: 'Fallstudie (EN)',
      testReport: 'Testbericht',
      checklist: 'Release-Checkliste',
      testCases: 'Testfälle',
      passed: 'bestanden',
      failed: 'fehlgeschlagen',
      summary: (n: number, label: string) => `${n}/${n} ${label}`,
      spokenScores: 'Lighthouse mobil',
      spokenCases: (label: string, total: number, passed: number, failed: number, bugs: number) =>
        `${label}: ${total} Testfälle, ${passed} bestanden, ${failed} fehlgeschlagen, ${bugs} Bugs gemeldet`,
      spokenCta: 'Fallstudie auf Englisch',
      show: (title: string) => `${title} zeigen`,
      lensLabel: 'Zuerst zeigen',
      lenses: { all: 'Alles', tester: 'Testen', developer: 'Webentwicklung', business: 'Firmen-Websites' },
      showing: (lens: string) => `Zuerst: ${lens}`,
      showingAll: 'Alle Projekte',
      checked: 'Geprüft',
      speed: 'Tempo',
      access: 'Barrierefreiheit',
      bugs: (n: number) => `${n} ${n === 1 ? 'Bug' : 'Bugs'} gemeldet`,
      visit: 'Website ansehen',
      more: (n: number) => `${n} weitere Projekte zeigen`,
    },
    hero: {
      who: ', QA-Tester und Webentwickler in Lagos.',
      seeWork: 'Meine Arbeiten',
      tickPick: 'Tippen Sie auf eine Überschrift oder ein Projekt, ich prüfe es.',
      tickPutBack: 'Zurücklegen',
      viewCv: 'Lebenslauf (EN)',
      emailMe: 'E-Mail schreiben',
      runTests: 'Tests ausführen',
      breakHint: 'Zerbricht die Überschrift. Führen Sie die Tests aus, um sie zu reparieren.',
      panelLabel: 'Playwright-Testergebnisse dieser Website',
      caption: 'Die eigene Playwright-Testsuite dieser Website. Das Panel zeigt den letzten echten Testlauf.',
      readTests: 'Tests ansehen ↗',
    },
    tick: {
      contrast: 'Kontrast {n}:1, gut lesbar',
      contrastBad: 'Kontrast {n}:1, schlecht lesbar',
      fits: 'kein Text ragt über den Rand',
      fitsBad: 'Text ragt über den Rand: {n}',
      pictures: '{n} von {of} Bildern geladen',
      tests: '{n} von {of} Tests bestanden',
      rows: '{n} von {of} Zeilen groß genug zum Tippen',
      headings: '{n} Überschriften, alle in Ordnung',
      headingsBad: '{n} Überschriften, Reihenfolge fehlerhaft',
      headline: 'die Überschrift ist heil',
      end: 'Schreiben Sie mir?',
      endOne: '1 Prüfung bestanden. Schreiben Sie mir?',
      endAll: '{n} Prüfungen bestanden. Schreiben Sie mir?',
      endBad: '{n} Prüfungen, {bad} nicht bestanden. Schreiben Sie mir?',
      hintMouse: 'Ziehen Sie mich auf eine Überschrift',
      hintTouch: 'Erst mich antippen, dann eine Überschrift',
    },
    home: {
      say: 'Ich *teste* Software bei einem nigerianischen Fintech und ich *baue* Websites. Jede davon wird geprüft wie eine App: von Skripten, auf echten Handys und von jemandem, der versucht, sie *kaputtzumachen.*',
      more: 'Mehr über mich',
      projects: 'Projekte',
      all: (n: number) => `Alle ${n} Projekte`,
      wimika: 'Gebaut und getestet',
      moneyguard: 'Vor dem Launch getestet',
      flows: ['Registrierung und OTP', 'KYC und Bankkonto', 'Bezahlter Checkout', 'Policenausstellung', 'Gerätebindung', 'Kontolöschung', 'Sicherheit und Missbrauch'],
      numbers: 'In Zahlen',
      quoteBy: (role: string, company: string) => `, ${role} bei ${company}. Ihr Portfolio habe ich gebaut. Original auf Englisch.`,
    },
    desk: {
      title: ['Mein', 'Schreibtisch,', 'in 3D'],
      text: 'Fast jedes Objekt habe ich gebaut oder getestet. Nehmen Sie den Danfo in die Hand und Sie sind in Lagos.',
      open: 'Zum Schreibtisch (EN)',
      alt: 'Ein 3D-Schreibtisch mit Monitor, Handy, Spielzeug-Danfo, Kamera, Diagramm, Lampe und Tasse',
    },
    play: {
      lede: 'Zum Spaß gemacht, und alles direkt hier spielbar.',
      tick: 'Und der Haken',
      tickMouse: 'Er prüft jeden Abschnitt, während Sie scrollen. Ziehen Sie ihn auf eine andere Überschrift, und er prüft, ob sich die Wörter gut vom Hintergrund abheben.',
      tickTouch: 'Er prüft jeden Abschnitt, während Sie scrollen. Tippen Sie erst ihn an, dann eine andere Überschrift, und er prüft, ob sich die Wörter gut vom Hintergrund abheben.',
    },
    about: {
      intro: 'Ich bin QA-Tester bei einem nigerianischen Fintech und baue auch Websites für den echten Einsatz. Meine Websites kommen mit eingebauten Prüfungen, und Produkte teste ich vor dem Launch von Anfang bis Ende.',
      role: 'Softwaretester bei Wimika',
      since: 'Seit Juli 2024. Wimika ist das nigerianische Start-up hinter MoneyGuard, einem Betrugsschutz für Bankkunden.',
      fullTitle: 'Vollständiger Titel',
      also: 'Außerdem bei Wimika: Compliance und Geschäftsentwicklung',
      skills: 'Kenntnisse',
      training: 'Ausbildung',
    },
    contact: {
      title: 'Sie suchen einen Tester oder brauchen eine Website, die gut aussieht und auf jedem Gerät funktioniert?',
      email: 'E-Mail schreiben',
      business: 'Sie brauchen eine Website für Ihr Unternehmen?',
      businessLink: 'So arbeite ich →',
      viewCv: 'Lebenslauf (EN)',
    },
    footer: { built: 'Gebaut mit Astro. Getestet mit Playwright:', readTests: 'Tests ansehen ↗', season: 'Frohe Weihnachten aus Lagos' },
    suggest: { text: 'Diese Seite gibt es auch auf Deutsch.', go: 'Auf Deutsch lesen', stay: 'Auf Englisch bleiben' },
  },
};

export type UI = (typeof ui)['en'];
