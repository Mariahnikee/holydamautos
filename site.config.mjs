// ─────────────────────────────────────────────────────────────
// Hollydam Autos — single source of truth for NAP + site settings.
// Every page, the JSON-LD and the footer read from here, so the
// name / address / phone stay identical everywhere (key for local SEO).
//
// Anything marked TODO(client) is unconfirmed. The build lists the open
// items on every run, and nothing unconfirmed is stated as fact on the site.
// ─────────────────────────────────────────────────────────────

export default {
  name: 'Hollydam Autos',
  // The address the site is really served from (no trailing slash). Used in
  // canonicals, share previews, the sitemap and WhatsApp messages, so it must work.
  // TODO(client): change to the registered domain once it is connected in Netlify.
  url: 'https://holydamautos.netlify.app',

  // Preview mode shows placeholders ("To add: …") and the sample cars.
  // Set to false for launch: placeholders and sample listings disappear.
  preview: false,
  // Show the owner-facing labels ("To add before launch" boxes, "Sample listing"
  // tags and banners). Off for client presentations.
  showNotes: false,

  phone: '+2348165705753',
  phoneDisplay: '0816 570 5753',
  whatsapp: '2348165705753', // digits only, used for wa.me links
  // TODO(client): move to sales@<domain> once business email is set up.
  email: 'hollydamservices@gmail.com',

  // From the business's own Instagram bio (@hollydam_autos).
  // TODO(client): confirm against the CAC certificate before launch.
  rcNumber: '1693551',

  address: {
    street: 'Royal Estate, 1 LASU Road',
    locality: 'Isheri Olofin',
    area: 'Alimosho',
    city: 'Lagos',
    region: 'Lagos',
    postalCode: '100214',
    country: 'NG',
  },
  // TODO(client): copy lat/lng from the surviving GBP pin (right-click pin in Maps).
  geo: { lat: null, lng: null },

  // TODO(client): confirm opening time and Sunday hours (GBP only shows "closes 8 pm").
  hours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '20:00' },
  ],
  hoursDisplay: [
    ['Monday – Saturday', '8:00 am – 8:00 pm'],
    ['Sunday', 'By appointment'],
  ],
  // TODO(client): a landmark or turn-by-turn line from LASU main gate.
  directions: '',

  // Neighbourhoods we genuinely serve; used in copy + areaServed schema.
  areas: ['Isheri Olofin', 'LASU Road', 'Igando', 'Ikotun', 'Iba', 'Ojo', 'Egbeda', 'Idimu', 'Ijegun', 'Alimosho'],

  // Google Business Profile share link + socials (feed sameAs in schema).
  // TODO(client): add the GBP "share" URL and the real Facebook/TikTok handles.
  gbpUrl: '',
  reviewUrl: '', // GBP "Ask for reviews" short link
  social: {
    // @hollydam_autos is the active sales account (the audit found @hollydamautos empty).
    instagram: 'https://www.instagram.com/hollydam_autos/',
    facebook: '',
    tiktok: '',
  },

  // GA4 measurement ID (G-XXXXXXX). Empty = no analytics script loaded.
  ga4: '',

  // ── About page details. Empty fields show as "To add" boxes in preview
  // mode and are left out entirely when preview is false.
  story: {
    // TODO(client): who buyers will meet when they visit (names + roles).
    team: '',
    // TODO(client): dealer licence, verified-vendor platform, associations.
    credentials: '',
  },

  // Genuine customer testimonials only, with the customer's permission:
  // { quote: '…', name: 'First name + initial', car: '2018 Toyota Camry', source: 'Google review' }
  testimonials: [],

  // Car loans. The business offers car financing (stated on its Instagram),
  // but no lender terms are confirmed yet.
  // TODO(client): partner lender name, real rate, minimum deposit, tenors, document list.
  loan: {
    confirmed: false,  // true = rate/deposit/tenors below are the lender's real terms
    lender: '',        // partner lender's name, once confirmed
    rate: 28,          // calculator starting point only while unconfirmed
    downPct: 30,
    tenors: [12, 18, 24, 36, 48],
    defaultTenor: 24,
  },
};
