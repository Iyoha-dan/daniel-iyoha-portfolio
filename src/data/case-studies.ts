// Long-form content for the project pages (/work/<slug>). Keyed by the project's slug in profile.ts.
// Sources: notes/project-notes.md. Only facts from there; anything still marked "Confirm" stays out.

export type CaseStudy = {
  // Opening paragraph under the title.
  lede: string;
  // Short label/value pairs in the strip under the lede.
  facts: { label: string; value: string }[];
  sections: { heading: string; paragraphs?: string[]; list?: string[] }[];
  // An optional pulled quote, shown in full with its author.
  quote?: { text: string; name: string; role: string };
  // Skip the Outcome block when a section already says the same thing.
  hideOutcome?: boolean;
};

export const caseStudies: Record<string, CaseStudy> = {
  'wimika-website': {
    lede: 'The marketing site for Wimika and its fraud-protection product, MoneyGuard. One brand speaks to two very different visitors, and every sentence about cover and reimbursement is regulated.',
    facts: [
      { label: 'Role', value: 'Built and tested the site' },
      { label: 'Type', value: 'Fintech marketing site, 20 pages' },
    ],
    sections: [
      {
        heading: 'The brief',
        paragraphs: [
          'Two journeys under one brand. Individuals arrive protecting money they worked for, or in the middle of a fraud and needing to know what to do right now, often on a phone. Banks, fintechs and insurers arrive evaluating a partner and need enough security, regulatory and implementation detail to get through due diligence.',
          'The promise is "Stop fraud before it happens. Get your money back when it does." Because the product is insurance-backed, the wording is a compliance matter: "guaranteed" never appears without "eligible", and claims only go live once they are approved.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'A first version in React, Vite, Tailwind and shadcn/ui with 10+ pages.',
          'The current site: a 20-page Astro rebuild with separate journeys for individuals and institutions, a safety centre, a guide to spotting fake bank callers, claims and covered-fraud pages, team and legal pages.',
          'Incident report, demo request and due-diligence forms, sent through a Firebase Cloud Function.',
          'A claims register: one file of approval switches (app available, proof points, insurer named, regulatory status) that decides which statements the site is allowed to make.',
          'A chat assistant with its own knowledge base about the app.',
          'Old addresses redirected (301), so links already shared keep working.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          'Copy controls run against the built site on every build: a regulated claim without its qualifying wording fails the build.',
          'A contrast check on every page at desktop and phone widths: WCAG AA for all text, no faded text colours, and underlined links inside running text. The earlier build had 74 contrast failures; 62 of them came from faded text, which the check now blocks.',
        ],
      },
    ],
  },

  ellanielos: {
    lede: 'A one-page site for a Lagos monogram, embroidery and printing shop. Customers arrive from WhatsApp on mid-range Android phones, so the site has one job: turn a visit into a WhatsApp order chat, quickly, on mobile data.',
    facts: [
      { label: 'Role', value: 'Designed and built the site' },
      { label: 'Type', value: 'Small business site, one page' },
    ],
    sections: [
      {
        heading: 'The brief',
        paragraphs: [
          'Ellanielos Concept makes custom monograms, embroidery, branded uniforms and printing at a walk-in shop in Shomolu, for individuals (gifts, weddings, aso-ebi) and for schools, churches and companies ordering in bulk. Orders happen in WhatsApp or on the phone; there is no online checkout.',
          'The site is maintained by the family, not a developer, so everything had to be editable without code.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          '"See it stitched": type your initials (choosing a lettering style, thread colour and frame) or upload a logo, and see it embroidered on a polo, cap, towel or shirt pocket. Then send the design straight to WhatsApp for a quote.',
          'Every service button opens WhatsApp with an order message already written.',
          'All content in plain data files: contact details, services, FAQs, gallery. The gallery and testimonials stay hidden until real photos and quotes exist.',
          'Nothing invented: details the shop has not confirmed (hours, prices, delivery areas) point visitors to WhatsApp instead of guessing.',
        ],
      },
      {
        heading: 'How I checked it',
        paragraphs: ['Measured on the live site with Lighthouse, on mobile.'],
      },
    ],
  },

  chidinma: {
    lede: 'A portfolio for a data analyst at a fintech. She needed to show her dashboards and case studies to recruiters, then keep adding projects herself after handover, without a developer.',
    facts: [
      { label: 'Role', value: 'Designed, built and handed over' },
      { label: 'Type', value: 'Client portfolio site' },
    ],
    sections: [
      {
        heading: 'The brief',
        paragraphs: [
          'Chidinma started from a draft of her skills and a one-page portfolio. The site had to make her data work look as strong as it is, and stay in her hands: her account, her existing address, her updates.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'Three design directions to choose from; she picked a bold fintech look in cream, cobalt and ink.',
          'Case studies as plain text files she adds on github.com, with optional live dashboard, code and image links. A short guide in the project walks her through it.',
          'Publishing on her own GitHub Pages: every change goes live by itself through GitHub Actions.',
          'Dashboard screenshots retaken by script from her live Streamlit apps, so they never go stale.',
          'A private preview for her to review before handover.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          'Every claim matched against her live work: her stock dashboard scores 25 companies, so the site never says 500.',
          'Measured on the live site with Lighthouse, on mobile.',
        ],
      },
    ],
  },

  'lagos-in-3d': {
    lede: 'A concept piece to show 3D and scroll motion on the web. Owa is a same-day parcel service I made up; the site follows one of its parcels across Lagos in a low-poly 3D map, from a kiosk in Yaba to a door on Victoria Island. The brand is invented, but the route, the danfo and the junctions are the Lagos I know.',
    facts: [
      { label: 'Role', value: 'Designed and built it' },
      { label: 'Type', value: 'Concept site, one page' },
      { label: 'Brand', value: 'Invented for the piece' },
    ],
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'Parcel tracking usually means a list of timestamps. Here the tracking is the page: each stop on the route is a section, and as you scroll, a danfo carries the parcel along the map. At Obalende it is handed to a runner, who takes it the rest of the way in a small van.',
          'I sketched three directions first (a golden-hour street, a route map and a night chase) and built the route map, the clearest of the three on a phone.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'The map in Three.js: roads, the lagoon, Third Mainland Bridge and the five stops built in code, plus free (CC0) building and car models packed down to 680 KB and drawn efficiently, so a mid-range phone keeps up.',
          'Scroll drives everything (GSAP ScrollTrigger with Lenis): the camera follows the danfo, drops to street level at each stop and lifts back to the overview between them. The words stay real HTML; the 3D sits behind them.',
          'Ojuelegba as a real junction rather than a quiet suburb: a flyover overhead, traders’ umbrellas on the corners, a queue of danfos and shops built up to the pavement.',
          'A theme switch: the sun or moon rises out of the button and the new theme spreads from it. In the 3D map the reveal lands at dusk (or dawn), then settles into night, and the street lamps come on.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          '21 Playwright tests run against the built site in Chrome: the danfo reaches each stop as you scroll, the words are HTML and not drawn into the 3D, the tracker example works, and the theme switch works halfway down the route.',
          'No WebGL, or a request for reduced motion: the page shows still pictures of each stop instead, and never downloads the 3D code. The theme switch is instant for reduced motion.',
          'The loading screen stays until the whole 3D map is drawn. That was a trade: phone Lighthouse performance went from 99 to 71, because the heavy work now happens up front, but on a simulated slow phone the longest freeze on the first scroll went from 374 ms to 17 ms. Drawing only the buildings in view, with simpler ones far away, then brought the score back up to 81.',
          'Checked on desktop and phone in light and dark, including the middle of the route, where the camera is close to the street.',
        ],
      },
    ],
  },

  'chew-dental': {
    lede: 'A concept site for a Lagos dentist I made up. Booking usually starts with a form that asks what’s wrong. Here you point at the tooth instead, and the form fills itself in.',
    facts: [
      { label: 'Role', value: 'Designed and built it' },
      { label: 'Type', value: 'Concept site, one page' },
      { label: 'Brand', value: 'Invented for the piece' },
    ],
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'Someone with toothache knows exactly where it hurts, but not what the tooth is called. So the page is an open mouth, and the headline says “Show us where it hurts.” Tap the tooth and the card writes “Second-last tooth, top left” for you and “Tooth 27” for the dentist.',
          'On a phone the teeth run around the edge of the screen, so the phone itself becomes the mouth.',
        ],
      },
      {
        heading: 'The first version looked cheap',
        paragraphs: [
          'I liked the idea from the start, but not how it looked: flat cartoon teeth, chunky letters, and pink, red and blue all shouting at once.',
          'I kept the idea and rebuilt the look. The teeth became porcelain under soft light, the page became one family of clay and wine, and only one thing is allowed to be bright: the tooth you chose.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          '32 teeth modelled and lit in Blender, in two arrangements: one for desktop and one for phones.',
          'A separate picture of every tooth lit from inside, packed into one file, so the glow falls on the teeth beside it. The mouth and all its glows are about 140 KB on a phone.',
          'A booking card that asks where, how bad and when. Any answer can be changed without losing the others.',
          'A logo where the w is a tooth, with two cusps and two roots.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          '17 automated checks in Chrome: a full booking at desktop and phone sizes, keyboard only, reduced motion, and a short laptop screen.',
          'The light that runs round the teeth stopped partway on my own laptop. The page was asking for 32 small pictures at once, and some never arrived. They now travel as one file.',
          'After that I measured where each glow lands. On phones they were in the wrong places, which a simple pass had missed.',
          'The site is hidden from search engines on purpose, because the clinic isn’t real.',
        ],
      },
    ],
  },
  'supercar-teardown': {
    lede: 'A showcase for a supercar that doesn’t exist. You take it apart by scrolling, from the front wheel to the gearbox, then watch it go back together, start up and drive off.',
    facts: [
      { label: 'Role', value: 'Designed and built it' },
      { label: 'Type', value: 'Concept site, one page' },
      { label: 'Car', value: 'Original, with no real brand' },
    ],
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'Most car sites show you the outside. I wanted to show what is under it, one part at a time, with the visitor in control of the pace.',
          'I first planned it as a long run of finished pictures that play as you scroll. They looked good, but the full journey would have been far too much to download. So I rebuilt it as live 3D, which also means you can turn the car and repaint it at any point.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'The car in Blender, inside and out: bodywork, seats and stitching, chassis, a twin-turbo V8 and its gearbox.',
          'The 3D in WebGL, without a 3D library. Lines run from each name to its part, and follow it as the car moves.',
          'Six paint colours. Picking one repaints the car and shifts the colours of the page with it.',
          'An opening where the car comes together out of the dark, and an ending with a real V8 recording kept in time with the picture.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          'Over 100 automated checks in Chrome: every stop, turning by mouse and touch, the colours, the sound’s timing, and layouts from small phones to large screens.',
          'On a real iPhone, Safari kept shutting the page down. I narrowed it to two drawing steps that only that phone objected to, and changed both.',
          'The car looked rough while it moved, though it was clean when still. Laptops now smooth the edges more in motion, and slower ones step back to lighter settings by themselves.',
          'If the 3D can’t load, visitors get the same story in pictures, in the colour they pick.',
          'The site is hidden from search engines on purpose, because the car isn’t real.',
        ],
      },
    ],
  },

  'ojo-perfume': {
    lede: 'A concept shop for a perfume and body spray brand I made up. Òjò is Yoruba for rain, and the whole site follows that idea: the homepage is a Lagos rainstorm you scroll through, and the shop after it is the calm, clear air.',
    facts: [
      { label: 'Role', value: 'Designed and built it' },
      { label: 'Type', value: 'Concept shop, ten products' },
      { label: 'Brand', value: 'Invented for the piece' },
    ],
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'You can’t smell a website, so this one shows you the weather instead. The opening line is "Smells like the rain just reached Lagos." As you scroll, the wind comes first, then the downpour on the glass, then steam off the ground. The body spray arrives last, as the air clears.',
          'I also wanted it to sell and not only look good, so the storm leads into a full shop. The first catalogue felt bland after the storm. I redesigned it so the sky carries on through the product pages, while prices and buttons stay quick to find.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'The storm in WebGL, without a 3D library: a round rippled glass bottle with a clay cap, wet ground, a changing sky and drops that merge and run down the glass.',
          'A ten-product catalogue: five perfumes in two sizes and five body sprays, each with its own page.',
          'A cart that remembers what is in it, delivery costs for Lagos and other states, and a checkout that explains mistakes next to the field.',
          'A loading screen where the logo fills with rainwater, then lands in the corner as the storm opens. The shop and cart work while it plays.',
          'Every product picture comes from the site’s own 3D. No AI images.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          '28 Playwright tests. One buys from start to finish and checks every total; others cover a damaged saved cart, two tabs open at once and blocked storage.',
          'On a real iPhone, the page froze for a fifth of a second when the spray can arrived. I now draw the can once out of sight while the page loads, and the freeze is gone.',
          'On my Windows laptop, the bottle first took 47 seconds to get ready. Splitting the drawing into smaller steps brought that down to about 7, with a still picture showing meanwhile.',
          'Reduced motion, or no 3D support: six still scenes tell the same story.',
          'The site is hidden from search engines on purpose, because the brand isn’t real, so I left out Lighthouse’s SEO score.',
        ],
      },
    ],
  },

  'tan-solar': {
    lede: 'A concept site for a solar company I made up. It shows one Lagos street from 7:00 am to 8:30 pm, and what happens in one home when the grid goes and the lights stay on.',
    facts: [
      { label: 'Role', value: 'Designed and built it' },
      { label: 'Type', value: 'Concept site, one page' },
      { label: 'Brand', value: 'Invented for the piece' },
    ],
    sections: [
      {
        heading: 'The idea',
        paragraphs: [
          'Solar sites tend to lead with panels and numbers. This one leads with the evening everybody in Lagos knows: the grid goes and the street turns dark. You scroll through the day, see the battery fill, and watch one home stay lit, then all eight.',
          'My first version used simple block houses, and it looked like a toy. I rebuilt the whole page around one camera move with textured models and real light.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'The street in Three.js: the camera flies over the panels, drops to the battery and goes through the window into a furnished living room. Furniture, textures and sky are free (CC0) Poly Haven models.',
          'The words stay real HTML, with a clock and a count of lit homes that follow the scroll.',
          'A calculator: choose what should stay on and for how many hours, and it suggests an inverter and a battery. It shows how it works that out, and carries the answer into the quote form.',
          'A loading screen set in the hour before sunrise, which shows real progress. If the 3D is slow, it offers a way in without it.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          '9 Playwright tests. Two scroll through the whole day, on desktop and phone, and check the clock, the words and the number of lit homes, forwards and back.',
          'The calculator’s sums and the quote form’s error messages have tests of their own.',
          'Reduced motion gets pictures and every line of the story, and never downloads the 3D.',
          'The site is hidden from search engines on purpose, because the company isn’t real.',
        ],
      },
    ],
  },

  drewsvisualz: {
    lede: 'A website for a Lagos photographer who shoots portraits, graduations, weddings, events and church. His clients book him on WhatsApp and open his links on their phones, so the site is built phone first around one action: book a shoot on WhatsApp.',
    facts: [
      { label: 'Role', value: 'Designed and built the site' },
      { label: 'Type', value: 'Photographer’s website, one page' },
    ],
    sections: [
      {
        heading: 'The brief',
        paragraphs: [
          'Charles Onyebuchi Andrew (DREWSVISUALZ) travels to his clients; there is no studio to visit. He prices each shoot on request, so the site never shows prices: every button opens a WhatsApp chat with the kind of shoot already written in.',
        ],
      },
      {
        heading: 'What I built',
        list: [
          'Three design directions, each put online for him to try on his phone: studio backdrop paper, a gallery-first colour-block collage, and a warm cream-and-pine page with his photo framed on its own backdrop.',
          'His first reaction to one of them was that it looked "so much like AI". That, and the fact that he also shoots weddings, events and church, changed the brief: plainer words, sentence case, and his whole range on the page. He picked the warm, photo-led direction, which is now his live site.',
          'A camera intro: on the first visit the lens zooms in, the shutter fires and the shot lands in his hero photo. It plays once a visit, never for visitors who ask for reduced motion, and Skip or Escape cuts it short.',
          'Recent shoots open in a full-screen photo viewer, and every booking button opens WhatsApp with the shoot filled in.',
        ],
      },
      {
        heading: 'How I checked it',
        list: [
          'Phone first: his clients open his links inside WhatsApp, so the phone view is the first impression.',
          'Tested with the intro script missing, as on a dropped mobile connection: the page removes the intro on load instead of leaving the camera over the page.',
          'Every WhatsApp button checked for the right number and the right shoot in the message.',
          'Measured on the live site with Lighthouse, on mobile. A first run scored 84 for performance and 91 for accessibility; I cut the page\'s blocking styles and fonts, sized photos for phones and fixed the contrast and screen-reader issues, then measured again.',
        ],
      },
    ],
  },

  'moneyguard-launch': {
    lede: 'MoneyGuard is an embedded cyber-fraud protection product for banking customers. Before the consumer app went to the app store, I tested every core journey end to end and supported security and abuse testing ahead of the public launch.',
    facts: [
      { label: 'Role', value: 'QA tester, Wimika RMS Technologies' },
      { label: 'Type', value: 'Release testing, mobile app' },
      { label: 'Scope', value: '7 core flows, plus security and abuse' },
    ],
    sections: [
      {
        heading: 'The release',
        paragraphs: [
          'A consumer finance app that links to people’s bank accounts and takes payments has to work the first time: a broken sign-up loses the customer, and a broken payment or policy step loses their trust in a product sold on trust.',
        ],
      },
      // The seven flows are shown in the release checklist above the text (Project.checks).
      {
        heading: 'How',
        paragraphs: [
          'The way I run QA across Wimika’s products: a test plan, structured test cases, and bug reports with steps to reproduce.',
        ],
      },
    ],
  },

  linkhut: {
    hideOutcome: true,
    lede: 'A QA School testing programme on Linkhut, a live Nigerian link-in-bio and commerce platform. Five testers each owned one feature area; mine was Hut pages, plus the marketplace test cases.',
    facts: [
      { label: 'Role', value: 'QA tester, one of five' },
      { label: 'Type', value: 'QA School team testing programme' },
      { label: 'Result', value: '63 test cases, 2 bugs logged' },
    ],
    sections: [
      {
        heading: 'The platform',
        paragraphs: [
          'Linkhut (linkhut.co) combines a link-in-bio page with a full commerce stack: a marketplace, rentals, events, services, gifting campaigns and waitlists, a Buy-Now-Pay-Later product, and a smart link shortener with analytics. Payments run through Paystack.',
        ],
      },
      {
        heading: 'How I tested',
        paragraphs: [
          'The programme’s rule was to test the user stories deliberately, then explore beyond them. I worked from the PRD for my area: setting up and customising Hut pages for the Creator/Media and Founder/Professional types, and listing and buying products in the marketplace (Hut store).',
        ],
      },
      {
        heading: 'What I found',
        list: [
          '63 test cases on Hut pages: 59 passed, 4 failed. All four failures were page customisation not applying correctly: theme colour, text style, header height and button style.',
          'Bug MKT-001 (High): the stock count did not go down after a successful purchase.',
          'Bug MKT-002 (Medium): for quantities above 1, the order confirmation showed the single-unit price instead of the total.',
        ],
      },
    ],
  },
};
