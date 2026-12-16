// ─────────────────────────────────────────────────────────────
// Hollydam Autos — single source of truth for NAP + site settings.
// Every page, the JSON-LD and the footer read from here, so the
// name / address / phone stay identical everywhere (key for local SEO).
//
// TODO(client): before launch, confirm which Google Business Profile
// listing survives (see hollydam-audit.md §1.1) and make the address,
// phone, geo and gbpUrl below match it character for character.
// ─────────────────────────────────────────────────────────────

export default {
  name: 'Hollydam Autos',
  owner: 'Kareem Oladeji Sikiru',
  // TODO: swap for the registered domain (no trailing slash).
  url: 'https://www.hollydamautos.com',

  phone: '+2348165705753',
  phoneDisplay: '0816 570 5753',
  whatsapp: '2348165705753', // digits only, used for wa.me links
  // TODO: move to sales@<domain> once business email is set up.
  email: 'hollydamservices@gmail.com',

  address: {
    street: 'Royal Estate, 1 LASU Road',
    locality: 'Isheri Olofin',
    area: 'Alimosho',
    city: 'Lagos',
    region: 'Lagos',
    postalCode: '100214',
    country: 'NG',
  },
  // TODO: copy lat/lng from the surviving GBP pin (right-click pin in Maps).
  geo: { lat: null, lng: null },

  // TODO: confirm opening time and Sunday hours (GBP only shows "closes 8 pm").
  hours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:00', closes: '20:00' },
  ],
  hoursDisplay: [
    ['Monday – Saturday', '8:00 am – 8:00 pm'],
    ['Sunday', 'By appointment'],
  ],

  // Neighbourhoods we genuinely serve; used in copy + areaServed schema.
  areas: ['Isheri Olofin', 'LASU Road', 'Igando', 'Ikotun', 'Iba', 'Ojo', 'Egbeda', 'Idimu', 'Ijegun', 'Alimosho'],

  // Google Business Profile share link + socials (feed sameAs in schema).
  // TODO: add the GBP "share" URL and the real Facebook/TikTok handles.
  gbpUrl: '',
  reviewUrl: '', // GBP "Ask for reviews" short link
  social: {
    instagram: 'https://www.instagram.com/hollydamautos/',
    facebook: '',
    tiktok: '',
  },

  // GA4 measurement ID (G-XXXXXXX). Empty = no analytics script loaded.
  ga4: '',

  // Car-loan calculator defaults. These are ILLUSTRATIVE only;
  // TODO: confirm partner lender's real rate, min. equity and tenors.
  loan: {
    rate: 28,          // % per annum, reducing balance
    downPct: 30,       // minimum equity contribution
    tenors: [12, 18, 24, 36, 48],
    defaultTenor: 24,
  },
};
