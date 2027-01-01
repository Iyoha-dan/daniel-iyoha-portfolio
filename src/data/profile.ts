// Everything the page says lives here. Sources: Daniel_Iyoha_CV_new.docx and the project folders (Oct 2026).

export const person = {
  name: 'Daniel Iyoha',
  role: 'QA & Web Development',
  location: 'Lagos, Nigeria',
  email: 'danieliyoha6@gmail.com',
  linkedin: 'https://www.linkedin.com/in/daniel-iyoha-574b53313',
  github: 'https://github.com/Iyoha-dan',
  x: 'https://x.com/DanielIyoha9',
  // This site's code; the test panel and footer link to its Playwright suite.
  repo: 'https://github.com/Iyoha-dan/daniel-iyoha-portfolio',
  // Opens a WhatsApp chat with a message already started (same number as on the CV).
  whatsapp: `https://wa.me/2349030851695?text=${encodeURIComponent('Hi Daniel, I saw your portfolio and ')}`,
  // The same chat, started as a website enquiry (small-business page and the "Hiring?" menu).
  whatsappWebsite: `https://wa.me/2349030851695?text=${encodeURIComponent("Hi Daniel, I'd like a website for my business. ")}`,
  // Path to a PDF in public/, e.g. '/Daniel_Iyoha_CV.pdf'. While null, the "Download CV" buttons stay hidden.
  cv: '/Daniel_Iyoha_CV.pdf' as string | null,
  headline: 'I build websites, then I try to break them.',
  intro:
    'QA tester at a Nigerian fintech who also builds production websites. I ship sites with the checks built in (automated tests, accessibility, real-phone performance) and test products end to end before they launch.',
  openTo: 'Open to test automation & web dev roles',
};

export type Score = { label: string; value: number };

export type Project = {
  slug: string;
  group: 'web' | 'qa';
  kind: string;
  title: string;
  role: string;
  summary: string;
  // Web projects: what was built and how it was checked. QA projects: the report card.
  built?: string[];
  checked?: string[];
  checks?: string[];
  checksLabel?: string;
  // QA projects: real results for the report card (a pass/fail bar and the bugs logged).
  results?: { label: string; passed: number; failed: number };
  bugs?: { id: string; severity: 'High' | 'Medium' | 'Low'; title: string }[];
  // Lighthouse, mobile, measured on the live site.
  scores?: { date: string; values: Score[] };
  outcome?: string;
  stack?: string[];
  // preview: the site isn't launched yet, so the project page labels the link "Preview", not "Live".
  link?: { href: string; label: string; preview?: boolean };
  // Public source code, shown as a Code link on the project page.
  code?: { href: string; label: string };
  // Screenshot slugs in src/assets/work (desktop + mobile).
  shots?: string;
  shotLabel?: string;
  note?: string;
  // Work index card: brand colour behind the screenshot, and one line of proof.
  accent?: string;
  stat?: string;
  // QA work: whose product it was, for the Work list's "Built" column (Daniel's part is the testing).
  builtBy?: string;
};

// In order of weight; websites and QA work sit together (every build is also tested).
export const projects: Project[] = [
  {
    slug: 'wimika-website',
    accent: '#2817f7',
    stat: 'Lighthouse 93 · 96 · 96 · 100',
    group: 'web',
    kind: 'Fintech marketing site',
    title: 'wimika.ng',
    role: 'Built and tested the site, Wimika RMS Technologies',
    summary:
      'Wimika’s site has to win two audiences under one brand: people protecting their money, and banks evaluating a partner. Every statement about cover and reimbursement is regulated, so a wording slip is a compliance problem, not a typo.',
    built: [
      'First version: 10+ pages in React, Vite, Tailwind and shadcn/ui',
      'Rebuild: a 20-page Astro site on Firebase Hosting, with GSAP motion',
      'Incident report, demo request and due-diligence forms wired to a Cloud Function',
      'Old URLs 301-redirected, so links already shared keep working',
    ],
    checked: [
      'Copy controls on every build: a regulated claim without its qualifying wording fails the build',
      'WCAG AA contrast checked on every page, at desktop and phone widths',
    ],
    scores: {
      date: 'Oct 2026',
      values: [
        { label: 'Performance', value: 93 },
        { label: 'Accessibility', value: 96 },
        { label: 'Best practices', value: 96 },
        { label: 'SEO', value: 100 },
      ],
    },
    stack: ['Astro', 'GSAP', 'Firebase Hosting', 'Cloud Functions', 'Puppeteer'],
    link: { href: 'https://wimika.ng', label: 'wimika.ng' },
    shots: 'wimika',
  },
  {
    slug: 'moneyguard-launch',
    stat: '7 launch flows verified',
    group: 'qa',
    kind: 'Release testing · Mobile app',
    title: 'MoneyGuard app launch',
    role: 'QA tester, Wimika RMS Technologies',
    summary:
      'MoneyGuard is an embedded cyber-fraud protection product for banking customers. Before the consumer app went to the app store, I verified every core journey end to end and supported security and abuse testing ahead of the public launch.',
    checksLabel: 'Flows verified',
    checks: [
      'Sign-up and OTP verification',
      'KYC and bank account linking',
      'Paid checkout',
      'Policy issuance and lifecycle',
      'Device binding',
      'Self-service account deletion',
      'Security and abuse cases',
    ],
    outcome: 'Issues surfaced and logged before go-live, not after.',
    note: 'Product screens are not shown: the app is a live financial product.',
    builtBy: 'Wimika’s app',
  },
  {
    slug: 'ellanielos',
    accent: '#e8218a',
    stat: 'Lighthouse 92 · 100 · 100 · 100',
    group: 'web',
    kind: 'Small business site',
    title: 'Ellanielos Concept',
    role: 'Designed and built the site',
    summary:
      'A Lagos monogram, embroidery and printing shop. Customers arrive from WhatsApp links on mid-range Android phones, so the page has one job: turn a visit into a WhatsApp order chat, fast, on mobile data.',
    built: [
      '"See it stitched": type initials or upload a logo and preview it embroidered on a towel, polo or cap',
      'Every service button opens WhatsApp with a pre-filled order message',
      'Content in plain data files, so the family can update it without a developer',
    ],
    checked: ['Kept light for mid-range Android phones on mobile data'],
    scores: {
      date: 'Oct 2026',
      values: [
        { label: 'Performance', value: 92 },
        { label: 'Accessibility', value: 100 },
        { label: 'Best practices', value: 100 },
        { label: 'SEO', value: 100 },
      ],
    },
    stack: ['Astro', 'Tailwind CSS', 'Netlify'],
    link: { href: 'https://ellanielos.com.ng', label: 'ellanielos.com.ng' },
    shots: 'ellanielos',
  },
  {
    slug: 'chidinma',
    accent: '#2a4bff',
    stat: 'Lighthouse 100 · 100 · 100 · 100',
    group: 'web',
    kind: 'Personal portfolio · Data analyst',
    title: 'Chidinma Onyeri',
    role: 'Client site: designed, built and handed over',
    summary:
      'A portfolio for a data analyst at a fintech. She needed to show her dashboards and case studies to recruiters, then keep adding projects herself after handover, without a developer.',
    built: [
      'Three design directions to choose from; she picked the bold fintech look',
      'Case studies are plain text files she adds on github.com, no coding needed',
      'Dashboard screenshots retaken by script from her live Streamlit apps',
      'Publishes itself to her GitHub Pages on every change, through GitHub Actions',
    ],
    checked: [
      'Every claim matched against her live work: the stock dashboard scores 25 stocks, so the site never says 500',
    ],
    scores: {
      date: 'Nov 2026',
      values: [
        { label: 'Performance', value: 100 },
        { label: 'Accessibility', value: 100 },
        { label: 'Best practices', value: 100 },
        { label: 'SEO', value: 100 },
      ],
    },
    stack: ['Astro', 'GitHub Pages', 'GitHub Actions', 'Playwright'],
    link: { href: 'https://dinmajj.github.io', label: 'dinmajj.github.io' },
    shots: 'chidinma',
  },
  {
    slug: 'drewsvisualz',
    accent: '#2e5b44',
    stat: 'Lighthouse 94 · 100 · 100 · 100',
    group: 'web',
    kind: 'Photographer’s website',
    title: 'DREWSVISUALZ',
    role: 'Designed and built the site',
    summary:
      'A Lagos photographer for portraits, graduations, weddings and events. His clients open links from WhatsApp on their phones, so the site is designed phone first and every button opens a WhatsApp chat with the shoot already named.',
    built: [
      'Three design directions, each built and put online for him to compare on his phone; he picked the warm, photo-led one',
      'A camera intro: the lens zooms in and the shutter fires onto his hero photo, once a visit',
      'Every booking button opens WhatsApp with the shoot filled in',
      'Recent shoots open in a full-screen photo viewer',
    ],
    checked: [
      'Checked phone first, because his clients open links inside WhatsApp',
      'If the intro script never loads on mobile data, the page drops the intro instead of leaving the camera over the page',
    ],
    scores: {
      date: 'Dec 2026',
      values: [
        { label: 'Performance', value: 94 },
        { label: 'Accessibility', value: 100 },
        { label: 'Best practices', value: 100 },
        { label: 'SEO', value: 100 },
      ],
    },
    stack: ['HTML', 'CSS', 'JavaScript', 'Firebase Hosting'],
    link: { href: 'https://drewsvisualz.web.app', label: 'drewsvisualz.web.app' },
    shots: 'drewsvisualz',
  },
  {
    slug: 'chew-dental',
    accent: '#4a1f22',
    stat: '17 automated checks',
    group: 'web',
    kind: 'Concept · Dental booking',
    title: 'Chew',
    role: 'Designed and built it',
    summary:
      'A concept site for a Lagos dentist I made up. The page is an open mouth with your appointment card inside. Tap the tooth that hurts, it lights up, and the card fills itself in. Patients don’t need the dental words, and the dentist gets the right tooth number.',
    built: [
      'A booking form you answer by pointing at a tooth, with other choices for people who aren’t sure',
      '32 porcelain teeth modelled in Blender, each with its own picture lit from inside',
      'Earlier times offered to people whose pain keeps them awake',
      'The name, the logo and a mouth drawn separately for phones',
    ],
    checked: [
      '17 automated checks in Chrome, including a full booking on desktop and phone sizes',
      'Every glow measured against its own tooth, at both sizes',
      'Works with a keyboard alone, and without movement for visitors who ask for that',
    ],
    stack: ['Blender', 'JavaScript', 'GSAP', 'Playwright', 'Firebase Hosting'],
    link: { href: 'https://chew-dental.web.app', label: 'chew-dental.web.app' },
    shots: 'chew-dental',
    note: 'A concept piece: Chew is an invented clinic. Times and prices are samples, and the booking sends nothing.',
  },
  {
    slug: 'supercar-teardown',
    accent: '#3b2a12',
    stat: 'Over 100 automated checks',
    group: 'web',
    kind: 'Concept · 3D scroll story',
    title: 'Supercar teardown',
    role: 'Designed and built it',
    summary:
      'A supercar you take apart by scrolling. The wheel slides off, the panels lift away and the V8 comes out, with each part named and measured. Then it all goes back together, and you can turn the car, pick a paint colour and start the engine.',
    built: [
      'An original car, modelled in Blender inside and out: cabin, chassis, twin-turbo V8 and gearbox',
      'Live 3D in the browser, driven by scroll, with real part sizes measured from the model',
      'Six paint colours that change the car and the page around it',
      'An ending with sound: the engine starts, revs and the car drives off',
    ],
    checked: [
      'Over 100 automated checks in Chrome, covering the scroll, turning, colours, sound and phone layouts',
      'Tried on a real iPhone, where I found and fixed the crashes that only happened there',
      'If a device can’t show the 3D, the same story comes in pictures, in all six colours',
    ],
    stack: ['Blender', 'WebGL', 'JavaScript', 'Playwright', 'Firebase Hosting'],
    link: { href: 'https://supercar-teardown.web.app', label: 'supercar-teardown.web.app' },
    shots: 'supercar-teardown',
    note: 'A concept piece: the car is fictional, and so are its power, weight and speed figures.',
  },
  {
    slug: 'ojo-perfume',
    accent: '#7a3b22',
    stat: 'Ten products · 28 automated tests',
    group: 'web',
    kind: 'Concept · 3D online shop',
    title: 'Òjò',
    role: 'Designed and built it',
    summary:
      'A concept shop for a Lagos perfume brand I made up. Òjò is Yoruba for rain, so the homepage is a rainstorm: scroll, and the wind picks up, it pours over the bottle and the ground steams. Then comes a real shop flow, with ten products, a cart and a checkout.',
    built: [
      'A 3D rainstorm driven by scroll, with drops that merge and run down the glass',
      'Ten products, each with its own page: five perfumes and five body sprays',
      'A cart that remembers what is in it, delivery costs and a checkout, all in naira',
      'Every product picture made from the site’s own 3D, with no AI images',
    ],
    checked: [
      '28 Playwright tests, including buying from start to finish',
      'Still pictures of the storm for visitors who ask for reduced motion, or whose browser has no 3D',
      'The storm was tried and measured on an iPhone while I built it',
    ],
    scores: {
      date: 'Dec 2026',
      values: [
        { label: 'Performance', value: 99 },
        { label: 'Accessibility', value: 100 },
        { label: 'Best practices', value: 100 },
      ],
    },
    stack: ['Astro', 'WebGL', 'TypeScript', 'Playwright', 'Firebase Hosting'],
    link: { href: 'https://ojo-perfume.web.app', label: 'ojo-perfume.web.app' },
    shots: 'ojo-perfume',
    note: 'A concept piece: Òjò is an invented brand. The checkout takes no money and sends no order.',
  },
  {
    slug: 'tan-solar',
    accent: '#16243c',
    stat: '9 automated tests',
    group: 'web',
    kind: 'Concept · 3D scroll story',
    title: 'Tàn',
    role: 'Designed and built it',
    summary:
      'A concept site for a Lagos solar company I made up. It follows one street from 7:00 am to 8:30 pm: the panels charge, the grid goes, and one home stays lit, then the next. After the story, a calculator works out the inverter and battery a home would need.',
    built: [
      'One continuous camera move in Three.js, driven by scroll: over the roofs, down to the battery and into the living room',
      'A clock and a count of lit homes that follow the story',
      'A load calculator that suggests an inverter and battery, then carries them into the quote form',
      'A sunrise loading screen, with a way past the 3D on slow connections',
    ],
    checked: [
      '9 Playwright tests, including the whole day on desktop and phone',
      'Reduced motion gets pictures and every line of the story, and never downloads the 3D',
    ],
    stack: ['Astro', 'Three.js', 'TypeScript', 'Playwright', 'Firebase Hosting'],
    link: { href: 'https://tan-solar-lagos.web.app', label: 'tan-solar-lagos.web.app' },
    shots: 'tan-solar',
    note: 'A concept piece: Tàn is an invented company. The quote form sends nothing.',
  },
  {
    slug: 'lagos-in-3d',
    accent: '#1e5f69',
    stat: '21 automated tests',
    group: 'web',
    kind: 'Concept · 3D scroll story',
    title: 'Lagos in 3D',
    role: 'Designed and built it',
    summary:
      'A concept site for Owa, a same-day parcel service I made up to tell the story. As you scroll, a danfo carries one parcel across a low-poly 3D Lagos: from a kiosk in Yaba, through Ojuelegba and over Third Mainland Bridge, to a door on Victoria Island.',
    built: [
      'A 3D map of the route in Three.js, driven by scroll: the camera follows the danfo and drops to street level at each of the five stops',
      'Ojuelegba as a real junction: a flyover overhead, traders’ umbrellas on the corners and a queue of danfos',
      'A theme switch where the sun or moon rises out of the button, the new theme spreads from it, and the map passes through dusk or dawn',
      'Free (CC0) building and car models, packed down to 680 KB',
    ],
    checked: [
      '21 Playwright tests, including the theme switch halfway down the route and a loading screen that never strands anyone',
      'A still version for browsers without 3D and for visitors who ask for reduced motion',
      'The loading screen draws the route as the 3D really loads, and leaves once the whole map is ready, so the first scroll is smooth',
    ],
    scores: {
      date: 'Dec 2026',
      values: [
        { label: 'Performance', value: 81 },
        { label: 'Accessibility', value: 100 },
        { label: 'Best practices', value: 100 },
        { label: 'SEO', value: 100 },
      ],
    },
    stack: ['Astro', 'Three.js', 'GSAP ScrollTrigger', 'Lenis', 'Motion', 'Playwright', 'Firebase Hosting'],
    link: { href: 'https://owa-lagos-3d.web.app', label: 'owa-lagos-3d.web.app' },
    code: { href: 'https://github.com/Iyoha-dan/lagos-in-3d', label: 'Iyoha-dan/lagos-in-3d' },
    shots: 'lagos-in-3d',
    note: 'A concept piece: Owa is an invented brand, not a real company.',
  },
  {
    slug: 'linkhut',
    stat: '63 test cases · 2 bugs logged',
    group: 'qa',
    kind: 'QA School · Team testing programme',
    title: 'Linkhut',
    role: 'QA tester, one of five on a QA School programme',
    summary:
      'A QA School programme on Linkhut (linkhut.co), a live Nigerian link-in-bio and commerce platform, with one tester per feature area. I owned Hut pages (Creator/Media and Founder/Professional) and wrote the marketplace test cases: user stories first, checked against the PRD, then exploratory testing beyond them.',
    checksLabel: 'Scope',
    checks: ['Hut page setup and customisation', 'Marketplace (Hut store) commerce widget', 'Build checked against the PRD'],
    results: { label: 'Hut pages', passed: 59, failed: 4 },
    bugs: [
      { id: 'MKT-001', severity: 'High', title: 'Stock count did not go down after a purchase' },
      { id: 'MKT-002', severity: 'Medium', title: 'Confirmation showed the unit price, not the total' },
    ],
    outcome: '63 test cases run (59 passed, 4 failed) and 2 marketplace bugs logged, including stock not going down after a sale (High).',
    note: 'A training programme, not client work.',
    builtBy: 'Linkhut’s platform',
  },
];

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
  company: string;
  // How they know Daniel, shown as a tag: 'Manager', 'Client', 'Engineer, worked with my bug reports'.
  relation: string;
  // Optional square photo in src/assets/people/, e.g. 'jane-doe.jpg'.
  photo?: string;
  // Optional link to the original, e.g. a LinkedIn recommendation.
  link?: string;
  // Optional phrase from the quote to emphasise; must appear in the quote exactly.
  highlight?: string;
  // Slug of the project it is about; the quote also appears on that project's page.
  project?: string;
};

// Real quotes only, each from someone who has agreed to be named here.
// The homepage quotes the highlight; the project's page has the whole quote.
export const testimonials: Testimonial[] = [
  {
    quote:
      'Daniel did an amazing job with my portfolio website. All I gave him was a draft of my skills and my one-page portfolio, and he was able to turn it into something really beautiful and appealing. The entire process was smooth, everything worked just as it should, and I didn’t have to ask for a single correction. He was also very proactive and quick to deliver. I really enjoyed working with him and would definitely recommend him to anyone looking to build a great website that is not only visually appealing but also responsive and works seamlessly across devices.',
    name: 'Chidinma Onyeri',
    role: 'Data Analyst',
    company: 'BudPay',
    relation: 'Client',
    project: 'chidinma',
    highlight: 'I didn’t have to ask for a single correction',
  },
];

export const experience = {
  company: 'Wimika RMS Technologies',
  title: 'Software Tester & Executive Assistant',
  // Shown as the role line; the full title stays in the meta line below it.
  headline: 'Software Tester',
  dates: 'Jul 2024 – Present',
  context: 'Nigerian fintech startup building MoneyGuard, embedded cyber-fraud protection for banking customers.',
  groups: [
    {
      label: 'Testing',
      items: [
        'Test lead on Wimika’s own products and client work: test plans, test cases and bug reports.',
        'Verified the MoneyGuard consumer app end to end ahead of its app store release.',
        'Supported security and abuse testing before the public launch.',
        'Converting manual QA workflows into Playwright and TypeScript suites.',
      ],
    },
    {
      label: 'Building',
      items: [
        'Built the first Wimika and MoneyGuard website in React, 10+ pages.',
        'Rebuilt it as the current 20-page Astro site, with forms wired to a Cloud Function.',
        'Added checks to every build, so regulated wording and contrast are tested before anything goes live.',
      ],
    },
    {
      label: 'Regulatory & compliance',
      items: [
        'Sprint manager for a 5-day NDPA compliance sprint with engineering and product: records-of-processing register, gap register and checklist.',
        'Wrote the full PIA Zambia regulatory sandbox application for Wimika’s market entry.',
        'Prepared CBN VASP sandbox responses and NAICOM/CBN regulatory documentation.',
      ],
    },
    {
      label: 'Business development',
      items: [
        'Built a six-sheet Excel pricing workbook (protection design, pricing engine, business case) for a bank partnership pitch.',
        'Produced a fraud intelligence report from public NIBSS/CBN data.',
        'Compiled and vetted a ranked outreach list of 50 Nigerian microfinance banks.',
        'Led MoneyGuard’s social media revival, including AI-generated video ads.',
      ],
    },
  ],
};

export const skills = [
  { label: 'Web development', items: ['Astro', 'React', 'Vite', 'TypeScript', 'Tailwind CSS', 'shadcn/ui', 'GSAP'] },
  { label: 'Test automation', items: ['Playwright', 'TypeScript', 'GitHub'], note: 'in progress' },
  {
    label: 'Manual and exploratory',
    items: ['Test plans', 'test case design', 'cross-feature testing', 'PRD verification', 'security and abuse testing'],
  },
  { label: 'API testing', items: ['Postman', 'request and response validation'] },
  { label: 'Hosting and delivery', items: ['Firebase Hosting', 'Cloud Functions', 'Netlify'] },
  { label: 'Bug tracking', items: ['Azure DevOps', 'structured bug logs'] },
];

export const education = [
  { title: 'B.Sc. Software Engineering', detail: 'Babcock University, Second Class Upper, 2024' },
  { title: 'QA School', detail: 'Playwright, Postman API testing, Scandium' },
  { title: 'National Youth Service Corps', detail: 'Completed March 2026' },
];

// The "Hiring?" menu in the header: for each kind of visitor, the shortest path to the proof that
// matters to them. A pick is a project slug, or 'tests' (this site's own test run) or 'websites'
// (the small-business page). `proof` replaces the project's stat line where the visitor cares about
// something else.
export type HireRoute = {
  id: string;
  label: string;
  picks: { slug: string; proof?: string }[];
  primary: 'cv' | 'whatsapp';
};

export const hireRoutes: HireRoute[] = [
  {
    id: 'tester',
    label: 'A tester',
    picks: [{ slug: 'moneyguard-launch' }, { slug: 'linkhut' }, { slug: 'tests' }],
    primary: 'cv',
  },
  {
    id: 'developer',
    label: 'A web developer',
    picks: [{ slug: 'wimika-website' }, { slug: 'chidinma' }, { slug: 'ellanielos' }],
    primary: 'cv',
  },
  {
    id: 'business',
    label: 'A business website',
    picks: [
      { slug: 'websites' },
      { slug: 'ellanielos', proof: 'A shop’s site that turns visits into WhatsApp orders' },
      { slug: 'chidinma', proof: 'A client site she updates herself, no developer needed' },
    ],
    primary: 'whatsapp',
  },
];
