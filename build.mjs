// Hollydam Autos static site generator. Zero dependencies.
//   node build.mjs   →  writes the whole site to ./dist
// Edit data/cars.json to add/sell cars and site.config.mjs for NAP, then rebuild.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import site from './site.config.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const OUT = path.join(ROOT, 'dist');
const cars = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cars.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const year = new Date().getFullYear();

// ── helpers ──────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const km = n => n.toLocaleString('en-NG') + ' km';
const abs = p => site.url + p;
const wa = text => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
const A = site.address;
const fullAddress = `${A.street}, ${A.locality}, ${A.area}, ${A.city}`;
const mapsQuery = site.geo.lat ? `${site.geo.lat},${site.geo.lng}` : `${site.name}, ${fullAddress}`;
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery)}`;
const carName = c => `${c.year} ${c.make} ${c.model}${c.trim ? ' ' + c.trim : ''}`;
const carSlug = c => `${slugify(carName(c))}-${c.id}`;
const carUrl = c => `/cars/${carSlug(c)}/`;
const monthly = (price, L = site.loan) => {
  const loan = price * (1 - L.downPct / 100), r = L.rate / 100 / 12, n = L.defaultTenor;
  return loan * r / (1 - Math.pow(1 + r, -n));
};
const live = cars.filter(c => c.status !== 'sold');
const sold = cars.filter(c => c.status === 'sold');
const uniq = k => [...new Set(live.map(c => c[k]))].sort();

const hash = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
const V = { css: hash('assets/css/style.css'), js: hash('assets/js/main.js') };

// ── icons ────────────────────────────────────────────────────
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const I = {
  wa: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.2-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.9.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7a11.8 11.8 0 0 0 5.6 1.4A11.8 11.8 0 0 0 20.5 3.5z"/></svg>`,
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>'),
  cash: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
  doc: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>'),
  star: svg('<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'),
  swap: svg('<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'),
  pin: svg('<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  key: svg('<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>'),
  menu: svg('<path d="M3 6h18M3 12h18M3 18h18"/>'),
};

// Placeholder car art until real photos are uploaded.
const carArt = (label = '') => `<svg viewBox="0 0 400 250" role="img" aria-label="${esc(label ? label + ' — photo coming soon' : 'Car')}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22262c"/><stop offset="1" stop-color="#0e1013"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".85" r=".6"><stop offset="0" stop-color="#c9a24a" stop-opacity=".35"/><stop offset="1" stop-color="#c9a24a" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="250" fill="url(#g)"/><ellipse cx="205" cy="205" rx="190" ry="40" fill="url(#glow)"/>
<path d="M40 170q0-20 20-25l60-10q30-35 70-40h70q30 2 55 35l35 10q20 5 20 25v15q0 5-5 5h-30a30 30 0 0 0-60 0H135a30 30 0 0 0-60 0H45q-5 0-5-5z" fill="#2c3038" stroke="#c9a24a" stroke-width="2"/>
<path d="M138 135q24-27 54-30h22v30zM225 105h33q24 3 41 30h-74z" fill="#15181c" stroke="#c9a24a" stroke-opacity=".5"/>
<circle cx="105" cy="185" r="24" fill="#0e1013" stroke="#c9a24a" stroke-width="3"/><circle cx="105" cy="185" r="9" fill="#c9a24a"/>
<circle cx="305" cy="185" r="24" fill="#0e1013" stroke="#c9a24a" stroke-width="3"/><circle cx="305" cy="185" r="9" fill="#c9a24a"/>
<text x="200" y="238" text-anchor="middle" fill="#e3c477" font-family="Manrope,Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="2">${esc((label || 'HOLLYDAM AUTOS').toUpperCase())}</text></svg>`;

const carImg = (c, eager = false) => c.images?.length
  ? `<img src="${esc(c.images[0])}" alt="${esc(carName(c))} for sale at ${esc(site.name)}, Lagos" width="800" height="500" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  : carArt(`${c.make} ${c.model}`);

// Responsive <picture> for images made by scripts/optimize_image.py (base-<w>.webp/.jpg).
const photo = (base, widths, alt, { w, h, sizes = '100vw', eager = false, cls = '' } = {}) => {
  const set = ext => widths.map(x => `${base}-${x}.${ext} ${x}w`).join(', ');
  return `<picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img${cls ? ` class="${cls}"` : ''} src="${base}-${widths.at(-1)}.jpg" srcset="${set('jpg')}" sizes="${sizes}" alt="${esc(alt)}" width="${w}" height="${h}" ` +
    `${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
};
const YARD = [
  ['/assets/img/yard-flags', 'Hollydam Autos car yard with flags and covered parking on LASU Road'],
  ['/assets/img/yard-front-row', 'Row of tokunbo cars for sale at Hollydam Autos, Isheri Olofin'],
  ['/assets/img/yard-suv', 'White Toyota RAV4 SUV for sale at Hollydam Autos, Lagos'],
  ['/assets/img/yard-canopy', 'Toyota Highlander and Avalon under the canopy at Hollydam Autos'],
];

// ── schema ───────────────────────────────────────────────────
const dealerId = abs('/#dealer');
const dealer = {
  '@type': 'AutoDealer',
  '@id': dealerId,
  name: site.name,
  url: abs('/'),
  logo: abs('/assets/img/logo-512.png'),
  image: [abs('/assets/img/hero-yard-1200.jpg'), abs('/assets/img/yard-gate-1000.jpg'), ...YARD.map(([b]) => abs(`${b}-600.jpg`))],
  telephone: site.phone,
  email: site.email,
  description: `Car dealer in ${A.locality}, ${A.area}, Lagos selling quality tokunbo and Nigerian-used cars, with car loans and swap deals.`,
  address: { '@type': 'PostalAddress', streetAddress: A.street, addressLocality: `${A.locality}, ${A.area}`, addressRegion: A.region, postalCode: A.postalCode, addressCountry: A.country },
  ...(site.geo.lat ? { geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
  hasMap: site.gbpUrl || directionsUrl,
  openingHoursSpecification: site.hours.map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
  areaServed: site.areas.map(a => ({ '@type': 'Place', name: `${a}, Lagos` })),
  priceRange: '₦₦₦',
  currenciesAccepted: 'NGN',
  paymentAccepted: 'Cash, Bank transfer, Car loan',
  founder: { '@type': 'Person', name: site.owner },
  sameAs: [site.gbpUrl, ...Object.values(site.social)].filter(Boolean),
  makesOffer: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car loans and car financing', url: abs('/car-loan/') } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car swap and trade-in', url: abs('/sell-or-swap/') } },
  ],
};
const website = { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: site.name, inLanguage: 'en-NG', publisher: { '@id': dealerId } };
const crumbsLd = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })) });
const faqLd = qa => ({ '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

// ── layout ───────────────────────────────────────────────────
const NAV = [['/cars/', 'Cars for Sale'], ['/car-loan/', 'Car Loans'], ['/sell-or-swap/', 'Sell / Swap'], ['/about/', 'About'], ['/contact/', 'Contact']];
const brandMark = `<img class="brand-mark" src="/assets/img/logo-96.png" width="48" height="48" alt="">`;

function crumbsHtml(list) {
  return `<nav class="crumbs" aria-label="Breadcrumb">${list.map(([n, u], i) => i < list.length - 1 ? `<a href="${u}">${esc(n)}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>`;
}

function layout(p) {
  const graph = { '@context': 'https://schema.org', '@graph': [website, dealer, ...(p.crumbs ? [crumbsLd(p.crumbs)] : []), ...(p.schema || [])] };
  const ga = site.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${site.ga4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.ga4}');</script>` : '';
  return `<!doctype html>
<html lang="en-NG" data-wa="${site.whatsapp}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${abs(p.path)}">
${p.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta name="theme-color" content="#0e1013">
<meta name="geo.region" content="NG-LA"><meta name="geo.placename" content="${esc(A.locality)}, ${esc(A.area)}, Lagos">
<meta property="og:type" content="${p.ogType || 'website'}"><meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${abs(p.path)}"><meta property="og:locale" content="en_NG">
<meta property="og:image" content="${abs(p.ogImage || '/assets/img/og.jpg')}">${p.ogImage ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/logo-96.png" type="image/png"><link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
${p.preload || ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="/assets/css/style.css?v=${V.css}">
<script type="application/ld+json">${JSON.stringify(graph)}</script>
${ga}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap"><span>${esc(A.street)}, ${esc(A.locality)}, ${esc(A.area)}, Lagos</span><span>Call / WhatsApp: <a href="tel:${site.phone}">${site.phoneDisplay}</a></span></div></div>
<header class="header"><div class="wrap">
<a class="brand" href="/" aria-label="${esc(site.name)} home">${brandMark}<span>HOLLYDAM<small>Autos · Lagos</small></span></a>
<nav class="nav" id="nav" aria-label="Main"><ul>${NAV.map(([u, n]) => `<li><a href="${u}"${p.path.startsWith(u) ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}</ul></nav>
<div class="nav-cta"><a class="btn btn-gold btn-sm btn-call" href="tel:${site.phone}">${I.phone}Call</a><a class="btn btn-wa btn-sm" href="${wa('Hello Hollydam Autos, I found you on your website.')}" target="_blank" rel="noopener">${I.wa}WhatsApp</a>
<button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="nav">${I.menu}</button></div>
</div></header>
<main id="main">
${p.body}
</main>
${footer()}
<a class="wa-float" href="${wa('Hello Hollydam Autos, I have an enquiry.')}" target="_blank" rel="noopener" aria-label="Chat with Hollydam Autos on WhatsApp">${I.wa}</a>
<div class="mobile-bar"><a class="btn btn-gold" href="tel:${site.phone}">${I.phone}Call now</a><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I have an enquiry.')}" target="_blank" rel="noopener">${I.wa}WhatsApp</a></div>
<script src="/assets/js/main.js?v=${V.js}" defer></script>
</body>
</html>`;
}

function footer() {
  const soc = Object.entries(site.social).filter(([, u]) => u);
  return `<footer class="footer"><div class="wrap">
<div class="cols">
<div><a class="brand" href="/" style="color:#fff">${brandMark}<span>HOLLYDAM<small>Autos · Lagos</small></span></a>
<p style="margin-top:14px">Quality tokunbo and Nigerian-used cars, car loans and swap deals in ${esc(A.locality)}, ${esc(A.area)}, Lagos.</p></div>
<div><h3>Explore</h3><ul>${NAV.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>
<div><h3>Popular</h3><ul>${uniq('make').slice(0, 5).map(m => `<li><a href="/cars/?make=${encodeURIComponent(m)}">${esc(m)} for sale</a></li>`).join('')}<li><a href="/car-loan/">Buy a car on installment</a></li></ul></div>
<div><h3>Visit the yard</h3>
<address class="nap"><strong>${esc(site.name)}</strong><br>${esc(A.street)},<br>${esc(A.locality)}, ${esc(A.area)},<br>${esc(A.city)}, Nigeria<br>
<a href="tel:${site.phone}">${site.phoneDisplay}</a><br><a href="mailto:${site.email}">${site.email}</a></address>
${site.hoursDisplay.map(([d, h]) => `<div>${d}: ${h}</div>`).join('')}
${soc.length ? `<p style="margin-top:10px">${soc.map(([k, u]) => `<a href="${u}" rel="noopener" target="_blank">${k[0].toUpperCase() + k.slice(1)}</a>`).join(' · ')}</p>` : ''}
</div></div>
<div class="base"><span>© ${year} ${esc(site.name)}. All rights reserved.</span><span>Finance is subject to lender approval. Prices may change without notice.</span></div>
</div></footer>`;
}

const pageHero = (h1, lead, crumbs) => `<section class="page-hero"><div class="wrap">${crumbs ? crumbsHtml(crumbs) : ''}<h1>${h1}</h1>${lead ? `<p>${lead}</p>` : ''}</div></section>`;

function carCard(c) {
  return `<article class="car-card" data-make="${esc(c.make)}" data-body="${esc(c.body)}" data-cond="${esc(c.condition)}" data-price="${c.price || ''}" data-year="${c.year}">
<div class="car-media">${carImg(c)}<span class="tag">${esc(c.condition)}</span>${c.sample ? '<span class="tag sample">Sample</span>' : ''}</div>
<div class="car-body">
<h3><a href="${carUrl(c)}">${esc(carName(c))}</a></h3>
<ul class="specs"><li>${km(c.mileageKm)}</li><li>${esc(c.transmission)}</li><li>${esc(c.fuel)}</li><li>${esc(c.body)}</li></ul>
<div class="car-foot"><div class="price">${c.price ? naira(c.price) : 'Call for price'}${c.price ? `<small>or from ~${naira(monthly(c.price))}/mo*</small>` : ''}</div>
<a class="btn btn-wa btn-sm" data-car="${c.id}" href="${wa(`Hello Hollydam Autos, I'm interested in the ${carName(c)} (ref ${c.id.toUpperCase()}). Is it still available?`)}" target="_blank" rel="noopener" aria-label="WhatsApp about the ${esc(carName(c))}">${I.wa}Chat</a></div>
</div></article>`;
}

const features = (items, cls = 'grid-3') => `<div class="${cls}">${items.map(([ico, t, d]) => `<div class="feature"><div class="ico">${I[ico]}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`;
const faqHtml = qa => `<div class="faq">${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const LOAN_NOTE = `*Monthly estimates assume ${site.loan.downPct}% down, ${site.loan.defaultTenor} months at ${site.loan.rate}% p.a. They are illustrative only — the final rate and terms come from the lender after approval.`;

// ── pages ────────────────────────────────────────────────────
const pages = [];

// Home
{
  const featured = (live.filter(c => c.featured).length ? live.filter(c => c.featured) : live).slice(0, 6);
  const faq = [
    ['Where is Hollydam Autos located?', `Our car yard is at ${fullAddress}, close to LASU main gate. Call ${site.phoneDisplay} for directions.`],
    ['Do you sell tokunbo (foreign-used) cars?', 'Yes. We sell clean tokunbo cars with genuine customs papers, as well as carefully inspected Nigerian-used cars.'],
    ['Can I buy a car on installment?', 'Yes. Through our car loan partners you can pay an initial deposit and spread the balance over monthly repayments, subject to approval.'],
    ['Can I swap my old car for a newer one?', 'Yes. Bring your car for valuation, and we will offset its value against the car you want.'],
  ];
  pages.push({
    path: '/',
    preload: '<link rel="preload" as="image" type="image/webp" imagesrcset="/assets/img/hero-yard-640.webp 640w, /assets/img/hero-yard-1200.webp 1200w" imagesizes="(max-width: 860px) 100vw, 520px" fetchpriority="high">',
    title: `${site.name} | Used Cars & Car Loans in Isheri, LASU Road, Lagos`,
    description: `Buy quality tokunbo & Nigerian-used cars in Alimosho, Lagos. Car loans, swap deals and verified papers at ${site.name}, ${A.locality}, LASU Road. Call ${site.phoneDisplay}.`,
    schema: [faqLd(faq)],
    body: `
<section class="hero"><div class="wrap">
<div>
<span class="eyebrow">Car dealer · ${esc(A.locality)}, LASU Road</span>
<h1>Quality Tokunbo &amp; Nigerian-Used Cars in Alimosho, Lagos</h1>
<p class="lead">Premium cars at honest prices, with clean papers and flexible car loans. Visit our yard in ${esc(A.locality)} or browse our stock online and chat with us on WhatsApp.</p>
<div class="actions"><a class="btn btn-gold" href="/cars/">${I.search}Browse cars for sale</a><a class="btn btn-ghost" href="/car-loan/">${I.cash}Buy on car loan</a></div>
<ul class="hero-points"><li>Verified customs papers</li><li>Pay monthly with car loans</li><li>Swap your old car</li></ul>
</div>
<div class="hero-art"><div class="frame">${photo('/assets/img/hero-yard', [640, 1200], `Tokunbo Toyota SUV at the gate of ${site.name}, Royal Estate, LASU Road, Lagos`, { w: 1200, h: 900, sizes: '(max-width: 860px) 100vw, 520px', eager: true })}</div>
<div class="hero-badge"><strong>Drive now, pay monthly</strong>Car loans with up to ${site.loan.tenors.at(-1)} months to pay</div></div>
</div></section>

<section class="trust" aria-label="Why buyers trust us"><div class="wrap"><ul>
<li><span class="ico">${I.shield}</span>Verified, licensed dealer</li>
<li><span class="ico">${I.doc}</span>Genuine papers on every car</li>
<li><span class="ico">${I.cash}</span>Car loans &amp; installments</li>
<li><span class="ico">${I.star}</span>Satisfaction guarantee</li>
</ul></div></section>

<section class="section"><div class="wrap">
<div class="section-head"><div><span class="eyebrow" style="color:var(--gold-ink)">Fresh stock</span><h2>Cars for sale in Lagos</h2><p>Hand-picked sedans and SUVs, inspected and ready to drive. Every listing has a WhatsApp button so you can ask about it in one tap.</p></div><a class="btn btn-dark" href="/cars/">View all ${live.length} cars</a></div>
<div class="grid-3">${featured.map(carCard).join('')}</div>
<p class="fine">${LOAN_NOTE}</p>
</div></section>

<section class="section alt"><div class="wrap">
<div class="loan-band">
<div><span class="eyebrow" style="color:#5a4410">Car financing</span><p class="big">Own your dream car today. Pay small-small every month.</p>
<p>Salary earners and business owners can pay a deposit and spread the rest over ${site.loan.tenors[0]}–${site.loan.tenors.at(-1)} months through our car loan partners.</p>
<a class="btn btn-dark" href="/car-loan/">Check your monthly payment</a></div>
<ul><li>From ${site.loan.downPct}% deposit</li><li>${site.loan.tenors[0]} to ${site.loan.tenors.at(-1)} month plans</li><li>For salary earners &amp; business owners</li><li>Fast approval support from our team</li></ul>
</div>
</div></section>

<section class="section"><div class="wrap">
<div class="section-head"><div><h2>Why buy from Hollydam Autos?</h2><p>We run a premium car business at prices that make sense for Lagos buyers.</p></div></div>
${features([
  ['shield', 'Inspected before sale', 'Every car is checked for engine, gearbox, suspension and accident history before it joins our yard.'],
  ['doc', 'Clean, genuine papers', 'Customs duty papers, proof of ownership and registration documents are verified and handed over with the car.'],
  ['cash', 'Flexible payment', 'Pay cash, by transfer, or spread the cost with a car loan. We help you prepare your loan application.'],
  ['swap', 'Swap &amp; trade-in', 'Upgrade by swapping your current car. We value it fairly and offset it against your next car.'],
  ['key', 'Test drive at the yard', `Come to ${esc(A.locality)} on LASU Road, inspect the car yourself and take it for a test drive.`],
  ['star', 'Satisfaction guarantee', 'We stand behind the cars we sell and stay available after the sale for any questions.'],
])}
</div></section>

<section class="section dark"><div class="wrap">
<div class="section-head"><div><h2>How buying works</h2><p>Simple, transparent and fast, from first chat to driving home.</p></div></div>
<ol class="steps">
<li><strong>Pick a car</strong>Browse our stock online or visit the yard.</li>
<li><strong>Chat or call</strong>Ask questions and book an inspection on WhatsApp.</li>
<li><strong>Inspect &amp; test drive</strong>Bring your mechanic if you like. No pressure.</li>
<li><strong>Pay &amp; drive</strong>Pay outright or with a car loan, collect papers and keys.</li>
</ol>
</div></section>

<section class="section"><div class="wrap grid-2">
<div><h2>Car dealer serving Alimosho and West Lagos</h2>
<p>${esc(site.name)} is based in Royal Estate on LASU Road, ${esc(A.locality)}. Buyers come to us from across Alimosho and nearby areas for reliable family cars, executive SUVs and fuel-efficient daily drivers.</p>
<ul class="areas">${site.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
<p style="margin-top:18px"><a class="btn btn-dark" href="/contact/">${I.pin}Get directions</a></p></div>
<div><h2>Common questions</h2>${faqHtml(faq)}</div>
</div></section>

<section class="section alt"><div class="wrap">
<div class="section-head"><div><span class="eyebrow" style="color:var(--gold-ink)">Our yard</span><h2>Come see the cars in person</h2><p>Covered parking, clean cars and a team ready to show you around. Inspect and test drive at Royal Estate, LASU Road.</p></div><a class="btn btn-dark" data-track="directions" href="${directionsUrl}" target="_blank" rel="noopener">${I.pin}Get directions</a></div>
<div class="yard-grid">${YARD.map(([b, alt]) => photo(b, [600], alt, { w: 600, h: 600, sizes: '(max-width: 680px) 50vw, 25vw' })).join('')}</div>
</div></section>

<section class="section"><div class="wrap" style="text-align:center">
<h2>Bought a car from us?</h2>
<p style="color:var(--muted)">Your review helps other Lagos buyers find a dealer they can trust.</p>
${site.reviewUrl ? `<a class="btn btn-gold" href="${site.reviewUrl}" target="_blank" rel="noopener">${I.star}Leave a Google review</a>` : `<a class="btn btn-gold" href="/contact/">${I.star}Talk to us</a>`}
</div></section>`,
  });
}

// Inventory
{
  const opts = (arr, all) => `<option value="">${all}</option>` + arr.map(v => `<option>${esc(v)}</option>`).join('');
  const itemList = { '@type': 'ItemList', name: 'Cars for sale', itemListElement: live.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(carUrl(c)), name: carName(c) })) };
  pages.push({
    path: '/cars/',
    title: `Cars for Sale in Lagos | Tokunbo & Nigerian-Used | ${site.name}`,
    description: `Browse ${live.length} tokunbo and Nigerian-used cars for sale in Alimosho, Lagos: ${uniq('make').join(', ')}. Prices, mileage and WhatsApp enquiry on every car.`,
    crumbs: [['Home', '/'], ['Cars for sale', '/cars/']],
    schema: [itemList],
    body: `${pageHero('Cars for Sale in Lagos', `Tokunbo and Nigerian-used cars at our yard in ${esc(A.locality)}, LASU Road. Filter by make, body type or budget, then chat with us about any car.`, [['Home', '/'], ['Cars for sale', '/cars/']])}
<section class="section"><div class="wrap">
<form class="filters" onsubmit="return false" aria-label="Filter cars">
<div><label for="f-make">Make</label><select id="f-make">${opts(uniq('make'), 'All makes')}</select></div>
<div><label for="f-body">Body type</label><select id="f-body">${opts(uniq('body'), 'All types')}</select></div>
<div><label for="f-cond">Condition</label><select id="f-cond">${opts(uniq('condition'), 'Any')}</select></div>
<div><label for="f-max">Max budget</label><select id="f-max"><option value="">Any budget</option>${[10, 15, 20, 30, 50].map(m => `<option value="${m * 1e6}">Up to ₦${m}m</option>`).join('')}</select></div>
<div><label for="f-sort">Sort</label><select id="f-sort"><option value="">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="year-desc">Newest first</option></select></div>
</form>
<p class="results-count" id="results-count" aria-live="polite">${live.length} cars available</p>
<div class="grid-3" id="inventory">${live.map(carCard).join('')}</div>
<div class="empty" id="empty"><h3>No cars match that search yet</h3><p>Tell us what you want. We source cars on request.</p><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I am looking for a car that is not on your website: ')}" target="_blank" rel="noopener">${I.wa}Request a car</a></div>
<p class="fine">${LOAN_NOTE}</p>
</div></section>
<section class="section alt"><div class="wrap grid-2">
<div><h2>Can't find the car you want?</h2><p>New stock arrives regularly and some cars sell before they reach the website. Send us the make, model, year and budget, and we will find it for you.</p>
<a class="btn btn-wa" href="${wa('Hello Hollydam Autos, please help me source this car: ')}" target="_blank" rel="noopener">${I.wa}Request a car on WhatsApp</a></div>
<div><h2>Buying on a budget?</h2><p>Spread the cost with a car loan. Pay a deposit and drive home, then pay the balance monthly.</p><a class="btn btn-dark" href="/car-loan/">See car loan options</a></div>
</div></section>`,
  });
}

// Car detail pages
for (const c of live) {
  const name = carName(c);
  const url = carUrl(c);
  const crumbs = [['Home', '/'], ['Cars for sale', '/cars/'], [name, url]];
  const ld = {
    '@type': 'Car', name, url: abs(url), brand: { '@type': 'Brand', name: c.make }, model: c.model,
    vehicleModelDate: String(c.year), bodyType: c.body, color: c.color, vehicleTransmission: c.transmission, fuelType: c.fuel,
    driveWheelConfiguration: c.drive, vehicleEngine: { '@type': 'EngineSpecification', name: c.engine },
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: c.mileageKm, unitCode: 'KMT' },
    itemCondition: c.condition === 'Brand new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    description: c.description, image: c.images?.length ? c.images.map(abs) : [abs('/assets/img/og.jpg')], sku: c.id.toUpperCase(),
    ...(c.price ? { offers: { '@type': 'Offer', price: c.price, priceCurrency: 'NGN', availability: 'https://schema.org/InStock', url: abs(url), seller: { '@id': dealerId } } } : {}),
  };
  const specs = [['Year', c.year], ['Make', c.make], ['Model', `${c.model} ${c.trim || ''}`], ['Condition', c.condition], ['Mileage', km(c.mileageKm)], ['Engine', c.engine], ['Transmission', c.transmission], ['Fuel', c.fuel], ['Drive', c.drive], ['Body type', c.body], ['Colour', c.color], ['Stock ref', c.id.toUpperCase()]];
  const msg = `Hello Hollydam Autos, I'm interested in the ${name} (ref ${c.id.toUpperCase()}) — ${abs(url)}`;
  const similar = live.filter(o => o.id !== c.id && (o.body === c.body || o.make === c.make)).slice(0, 3);
  pages.push({
    path: url, ogType: 'product', noindex: c.sample,
    title: `${name} for Sale in Lagos${c.price ? ' – ' + naira(c.price) : ''} | ${site.name}`,
    description: `${c.condition} ${name}, ${km(c.mileageKm)}, ${c.transmission.toLowerCase()}, ${c.color}. ${c.price ? naira(c.price) : 'Call for price'}. Car loan available. View at ${site.name}, ${A.locality}, Lagos.`,
    crumbs, schema: [ld],
    body: `<section class="page-hero"><div class="wrap">${crumbsHtml(crumbs)}<h1>${esc(name)}</h1><p>${esc(c.condition)} · ${km(c.mileageKm)} · ${esc(c.transmission)} · ${esc(c.color)}</p></div></section>
<section class="section"><div class="wrap">
${c.sample ? '<p class="notice" style="margin-bottom:20px">This is a sample listing used to preview the website. Real stock will replace it before launch.</p>' : ''}
<div class="detail">
<div>
<div class="gallery">${carImg(c, true)}</div>
${c.images?.length > 1 ? `<div class="thumbs">${c.images.slice(1, 5).map(src => `<img src="${esc(src)}" alt="${esc(name)}" loading="lazy" width="200" height="150">`).join('')}</div>` : ''}
<h2 style="margin-top:32px">About this car</h2><p>${esc(c.description)}</p>
<h3>Key features</h3><ul class="checks">${c.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
<h3>Specifications</h3>
<table class="spec-table"><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
</div>
<aside class="buy-box" aria-label="Price and enquiry">
<div class="price">${c.price ? naira(c.price) : 'Call for price'}</div>
${c.price ? `<div>or from <strong>~${naira(monthly(c.price))}/month</strong> with a car loan*</div>` : ''}
<a class="btn btn-wa" data-car="${c.id}" href="${wa(msg)}" target="_blank" rel="noopener">${I.wa}Chat about this car</a>
<a class="btn btn-gold" data-car="${c.id}" href="tel:${site.phone}">${I.phone}Call ${site.phoneDisplay}</a>
${c.price ? `<a class="btn btn-ghost" href="/car-loan/?price=${c.price}&car=${encodeURIComponent(name)}#calculator">${I.cash}Calculate my car loan</a>` : ''}
<a class="btn btn-ghost" href="/sell-or-swap/">${I.swap}Swap my car for this</a>
<p class="fine" style="margin:0">${I.pin.replace('<svg', '<svg style="width:14px;display:inline;vertical-align:-2px"')} At our yard: ${esc(A.street)}, ${esc(A.locality)}. ${c.price ? LOAN_NOTE : ''}</p>
</aside>
</div>
</div></section>
${similar.length ? `<section class="section alt"><div class="wrap"><h2>Similar cars</h2><div class="grid-3">${similar.map(carCard).join('')}</div></div></section>` : ''}`,
  });
}

// Car loan
{
  const L = site.loan;
  const faq = [
    ['How does a car loan with Hollydam Autos work?', `You choose a car from our yard, pay an equity contribution (usually from ${L.downPct}% of the price), and our partner lender pays the balance. You then repay the lender in monthly installments over ${L.tenors[0]} to ${L.tenors.at(-1)} months.`],
    ['Who can apply for a car loan?', 'Salaried employees with a verifiable monthly income and self-employed business owners with active business bank accounts can apply. Approval and terms are decided by the lender.'],
    ['What documents do I need for a car loan in Nigeria?', 'Typically a valid government ID, recent bank statements (usually 6 months), proof of income such as an employment letter or payslips, or CAC documents for business owners, a recent utility bill and passport photographs. The lender confirms the final list.'],
    ['How much deposit do I need to buy a car on installment?', `Most plans start from about ${L.downPct}% of the car price. A bigger deposit means a smaller loan and lower monthly payments.`],
    ['How long does car loan approval take?', 'Once all documents are submitted, approval often takes a few working days, depending on the lender and how quickly documents are verified.'],
    ['Can I use a car loan for a tokunbo or Nigerian-used car?', 'Yes. Our financing options cover the tokunbo and Nigerian-used cars in our stock, subject to the lender\'s age and condition rules for the vehicle.'],
    ['Do I own the car while paying?', 'You drive and use the car from day one. Until the loan is fully repaid, the lender usually keeps an interest in the vehicle and may require comprehensive insurance and a tracker.'],
  ];
  const service = { '@type': 'Service', name: 'Car loans in Lagos', serviceType: 'Car financing', provider: { '@id': dealerId }, areaServed: { '@type': 'City', name: 'Lagos' }, url: abs('/car-loan/'), description: 'Buy a car on monthly installments at Hollydam Autos with partner-lender car loans for salary earners and business owners.' };
  const tenorOpts = L.tenors.map(t => `<option value="${t}"${t === L.defaultTenor ? ' selected' : ''}>${t} months</option>`).join('');
  pages.push({
    path: '/car-loan/',
    title: `Car Loan in Lagos | Buy a Car on Installment | ${site.name}`,
    description: `Buy a tokunbo or Nigerian-used car on monthly installments in Lagos. Pay from ${L.downPct}% deposit, spread the balance up to ${L.tenors.at(-1)} months. Calculate your payment and apply on WhatsApp.`,
    crumbs: [['Home', '/'], ['Car loans', '/car-loan/']],
    schema: [service, faqLd(faq)],
    body: `${pageHero('Car Loans in Lagos: Drive Now, Pay Monthly', `Don't wait until you have the full amount. Pay a deposit, drive your car home from ${esc(A.locality)}, and spread the balance over ${L.tenors[0]}–${L.tenors.at(-1)} months through our car loan partners.`, [['Home', '/'], ['Car loans', '/car-loan/']])}

<section class="section" id="calculator"><div class="wrap grid-2">
<div>
<h2>Car loan calculator</h2>
<p>Adjust the car price, your deposit and how long you want to pay to see an estimated monthly repayment.</p>
<ul class="checks"><li>From ${L.downPct}% equity contribution</li><li>${L.tenors[0]} to ${L.tenors.at(-1)} month repayment plans</li><li>For salary earners and business owners</li><li>We help you prepare and submit your application</li></ul>
<p class="fine">The calculator uses a reducing-balance formula. Rates are indicative; your final interest rate, fees, insurance and tracker requirements are set by the lender after assessment.</p>
</div>
<div class="calc" id="loan-calc">
<p id="calc-car" class="notice" hidden></p>
<div class="row"><label for="c-price">Car price (₦)</label><input id="c-price" type="number" inputmode="numeric" min="0" step="100000" value="15000000"></div>
<div class="row"><label for="c-down">Deposit <output id="o-down">${L.downPct}%</output></label><input id="c-down" type="range" min="${L.downPct}" max="80" step="5" value="${L.downPct}"></div>
<div class="row"><label for="c-tenor">Repayment period <output id="o-tenor">${L.defaultTenor} months</output></label><select id="c-tenor">${tenorOpts}</select></div>
<div class="row"><label for="c-rate">Interest rate (p.a.) <output id="o-rate">${L.rate}%</output></label><input id="c-rate" type="range" min="15" max="40" step="0.5" value="${L.rate}"></div>
<div class="calc-result" aria-live="polite"><div>Estimated monthly payment</div><div class="m" id="r-monthly">—</div>
<dl><dt>Deposit you pay</dt><dd id="r-equity">—</dd><dt>Loan amount</dt><dd id="r-loan">—</dd><dt>Total cost (est.)</dt><dd id="r-total">—</dd></dl></div>
<p class="fine">Illustrative only. Not a loan offer.</p>
</div>
</div></section>

<section class="section dark"><div class="wrap">
<div class="section-head"><div><h2>How our car loan works</h2><p>Five steps from choosing a car to driving it home.</p></div></div>
<ol class="steps five">
<li><strong>Choose your car</strong>Pick any car from our stock, online or at the yard.</li>
<li><strong>Apply</strong>Send your details on WhatsApp. We tell you exactly which documents to bring.</li>
<li><strong>Assessment</strong>The lender reviews your income and documents and confirms your offer.</li>
<li><strong>Pay deposit</strong>Pay your equity contribution and sign the loan agreement.</li>
<li><strong>Drive home</strong>Collect your keys and papers, and repay monthly.</li>
</ol>
</div></section>

<section class="section"><div class="wrap grid-2">
<div>
<h2>Who can apply</h2>
${features([
  ['doc', 'Salary earners', 'Employees of registered companies, government workers and professionals with a steady, verifiable monthly salary.'],
  ['cash', 'Business owners', 'Traders, SME owners and self-employed professionals with an active business account and a track record of income.'],
], 'grid-2')}
</div>
<div>
<h2>Documents you'll usually need</h2>
<!-- TODO(client): confirm the partner lender's exact checklist -->
<ul class="checks">
<li>Valid government ID (NIN slip, international passport, driver's licence or voter's card)</li>
<li>Bank statements for the last 6 months</li>
<li>Employment letter and recent payslips, <em>or</em> CAC registration documents for businesses</li>
<li>Recent utility bill (proof of address)</li>
<li>Two passport photographs</li>
<li>Equity contribution (deposit)</li>
</ul>
<p class="fine">We never ask for your BVN, PIN or passwords on WhatsApp. Sensitive details go only to the licensed lender during assessment.</p>
</div>
</div></section>

<section class="section alt"><div class="wrap grid-2">
<div>
<h2>Apply for a car loan</h2>
<p>Fill this in and tap send. It opens WhatsApp with your details filled in, so our team can respond quickly. Nothing is stored on this website.</p>
<ul class="checks"><li>No commitment to apply</li><li>We guide you through the lender's process</li><li>Quick response during working hours</li></ul>
</div>
<form class="form" id="loan-form" data-wa="Hello Hollydam Autos, I'd like to apply for a car loan.">
<div class="two"><div class="field"><label for="a-name">Full name *</label><input id="a-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="a-phone">Phone number *</label><input id="a-phone" name="phone" type="tel" required autocomplete="tel" inputmode="tel"></div></div>
<div class="two"><div class="field"><label for="a-type">Employment type *</label><select id="a-type" name="employment" required><option value="">Select…</option><option>Salary earner</option><option>Business owner / self-employed</option><option>Other</option></select></div>
<div class="field"><label for="a-income">Monthly income</label><select id="a-income" name="income"><option value="">Prefer not to say</option><option>Below ₦300k</option><option>₦300k – ₦700k</option><option>₦700k – ₦1.5m</option><option>Above ₦1.5m</option></select></div></div>
<div class="field"><label for="a-car">Car you're interested in</label><input id="a-car" name="car" placeholder="e.g. 2018 Toyota Camry, or 'not sure yet'"></div>
<div class="two"><div class="field"><label for="a-down">Deposit available</label><input id="a-down" name="deposit" placeholder="e.g. ₦5m"></div>
<div class="field"><label for="a-tenor">Preferred period</label><select id="a-tenor" name="tenor">${tenorOpts}</select></div></div>
<button class="btn btn-wa" type="submit" style="width:100%">${I.wa}Send application on WhatsApp</button>
</form>
</div></section>

<section class="section"><div class="wrap">
<div class="prose">
<h2>Buying a car on installment in Lagos</h2>
<p>Paying cash for a car in one go is hard for many families and business owners in Lagos. A car loan lets you get the car you need now and match the payments to your monthly income. At ${esc(site.name)} on LASU Road, you can combine a car loan with a trade-in: swap your current car, use its value toward your deposit, and finance the rest.</p>
<p>Before you apply, work out a monthly payment you can comfortably afford alongside rent, school fees and fuel. Lenders generally prefer repayments to stay within about a third of your monthly income. A larger deposit or a shorter tenor reduces the total interest you pay.</p>
</div>
<h2 style="margin-top:36px">Car loan FAQs</h2>
${faqHtml(faq)}
<p class="fine">${esc(site.name)} is a car dealer, not a lender. Car loans are provided by our financing partners and are subject to their credit assessment, terms and conditions.</p>
</div></section>`,
  });
}

// Sell or swap
pages.push({
  path: '/sell-or-swap/',
  title: `Sell or Swap Your Car in Lagos | ${site.name}`,
  description: `Sell your car fast or swap it for a newer one at ${site.name}, ${A.locality}, LASU Road, Lagos. Fair valuation, quick payment, and trade-in toward a car loan deposit.`,
  crumbs: [['Home', '/'], ['Sell or swap', '/sell-or-swap/']],
  schema: [{ '@type': 'Service', name: 'Car swap and trade-in', serviceType: 'Vehicle trade-in', provider: { '@id': dealerId }, areaServed: { '@type': 'City', name: 'Lagos' } }],
  body: `${pageHero('Sell or Swap Your Car', 'Upgrade without the stress of selling privately. Get a fair valuation for your current car and swap it toward a newer one, or sell it to us outright.', [['Home', '/'], ['Sell or swap', '/sell-or-swap/']])}
<section class="section"><div class="wrap grid-2">
<div>
<h2>How swapping works</h2>
<ol class="checks" style="list-style:none">
<li><strong>Send details.</strong> Share your car's make, model, year, mileage and photos on WhatsApp.</li>
<li><strong>Get an estimate.</strong> We give you a guide price, then confirm it after a physical inspection at our yard.</li>
<li><strong>Pick your upgrade.</strong> Choose any car in our stock. We deduct your car's value from the price.</li>
<li><strong>Pay the difference.</strong> Pay the balance outright or use your car's value as the deposit for a <a href="/car-loan/">car loan</a>.</li>
</ol>
<p>Bring your original papers: customs/purchase receipt, vehicle licence, proof of ownership and roadworthiness certificate.</p>
</div>
<form class="form" id="swap-form" data-wa="Hello Hollydam Autos, I want to sell / swap my car.">
<div class="field"><label for="s-goal">I want to *</label><select id="s-goal" name="goal" required><option>Swap my car for another</option><option>Sell my car</option></select></div>
<div class="two"><div class="field"><label for="s-name">Your name *</label><input id="s-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="s-phone">Phone *</label><input id="s-phone" name="phone" type="tel" required autocomplete="tel"></div></div>
<div class="two"><div class="field"><label for="s-car">Make &amp; model *</label><input id="s-car" name="car" required placeholder="e.g. Toyota Corolla"></div>
<div class="field"><label for="s-year">Year *</label><input id="s-year" name="year" required inputmode="numeric" placeholder="e.g. 2014"></div></div>
<div class="two"><div class="field"><label for="s-km">Mileage</label><input id="s-km" name="mileage" placeholder="e.g. 120,000 km"></div>
<div class="field"><label for="s-want">Car you want (if swapping)</label><input id="s-want" name="want"></div></div>
<div class="field"><label for="s-notes">Condition / notes</label><textarea id="s-notes" name="notes" placeholder="Accident history, repairs, any faults"></textarea></div>
<button class="btn btn-wa" type="submit" style="width:100%">${I.wa}Send on WhatsApp</button>
<p class="fine">After it opens, attach 4–6 clear photos (front, back, sides, interior, dashboard with mileage).</p>
</form>
</div></section>`,
});

// About
pages.push({
  path: '/about/',
  title: `About ${site.name} | Trusted Car Dealer on LASU Road, Alimosho`,
  description: `${site.name} is a car dealer in Royal Estate, ${A.locality}, LASU Road, Alimosho, Lagos, selling quality tokunbo and Nigerian-used cars with car loans and swap options.`,
  crumbs: [['Home', '/'], ['About', '/about/']],
  schema: [{ '@type': 'AboutPage', url: abs('/about/'), about: { '@id': dealerId } }],
  body: `${pageHero(`About ${esc(site.name)}`, 'A premium car dealer for everyday Lagos buyers: quality cars, honest prices and clean papers.', [['Home', '/'], ['About', '/about/']])}
<section class="section"><div class="wrap grid-2">
<div class="prose">
<!-- TODO(client): replace with Kareem's own story: year started, why, number of cars sold, team. -->
<h2>Our story</h2>
<p>${esc(site.name)} was founded by ${esc(site.owner)} with a simple goal: make buying a good car in Lagos feel safe. Too many buyers have been burnt by fake papers, hidden faults and pressure sales. We do it differently.</p>
<p>From our yard in Royal Estate on LASU Road, ${esc(A.locality)}, we sell carefully selected tokunbo and Nigerian-used cars at prices that make sense. We help buyers who can't pay all at once through car loans, and we make upgrading easy with car swaps.</p>
<h2>What we stand for</h2>
<ul class="checks">
<li><strong>Quality first.</strong> We inspect every car before it is listed.</li>
<li><strong>Honest pricing.</strong> Affordable prices with no hidden charges.</li>
<li><strong>Genuine papers.</strong> Verified customs and ownership documents.</li>
<li><strong>After-sale support.</strong> Our satisfaction guarantee means we stay reachable after you drive off.</li>
</ul>
</div>
<div>
<div style="border-radius:18px;overflow:hidden;margin-bottom:18px">${photo('/assets/img/yard-flags', [600], `${site.name} car yard on LASU Road, Isheri Olofin`, { w: 600, h: 600, sizes: '(max-width: 680px) 100vw, 520px' })}</div>
<div class="feature" style="margin-bottom:18px"><div class="ico">${I.shield}</div><h3>Licensed &amp; verified</h3>
<!-- TODO(client): add business registration (CAC RC/BN number), dealer licence and verified-vendor platform. -->
<p>${esc(site.name)} is a registered, licensed car dealer and a verified vendor. Ask to see our credentials when you visit.</p></div>
<div class="feature"><div class="ico">${I.pin}</div><h3>Visit the yard</h3><p>${esc(fullAddress)}.<br>${site.hoursDisplay.map(([d, h]) => `${d}: ${h}`).join('<br>')}</p>
<p style="margin-top:12px"><a class="btn btn-dark btn-sm" href="/contact/">Get directions</a></p></div>
</div>
</div></section>`,
});

// Contact
pages.push({
  path: '/contact/',
  title: `Contact ${site.name} | Royal Estate, Isheri Olofin, LASU Road, Lagos`,
  description: `Visit ${site.name} at ${fullAddress}. Call or WhatsApp ${site.phoneDisplay}. Open ${site.hoursDisplay[0][0]}, ${site.hoursDisplay[0][1]}. Directions from LASU gate.`,
  crumbs: [['Home', '/'], ['Contact', '/contact/']],
  schema: [{ '@type': 'ContactPage', url: abs('/contact/'), about: { '@id': dealerId } }],
  body: `${pageHero('Contact &amp; Directions', `Call, WhatsApp or visit our car yard in ${esc(A.locality)}, a short drive from LASU main gate.`, [['Home', '/'], ['Contact', '/contact/']])}
<section class="section"><div class="wrap grid-2">
<div>
<h2>${esc(site.name)}</h2>
<address class="nap" style="font-size:1.1rem;margin-bottom:18px">${esc(A.street)},<br>${esc(A.locality)}, ${esc(A.area)},<br>${esc(A.city)}, ${esc(A.region)} State, Nigeria</address>
<p style="display:flex;flex-wrap:wrap;gap:10px">
<a class="btn btn-gold" href="tel:${site.phone}">${I.phone}${site.phoneDisplay}</a>
<a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I would like to visit the yard.')}" target="_blank" rel="noopener">${I.wa}WhatsApp us</a>
<a class="btn btn-dark" data-track="directions" href="${directionsUrl}" target="_blank" rel="noopener">${I.pin}Get directions</a></p>
<p>Email: <a href="mailto:${site.email}">${site.email}</a></p>
<h3 style="margin-top:28px">Opening hours</h3>
<table class="hours"><tbody>${site.hoursDisplay.map(([d, h]) => `<tr><td>${d}</td><td>${h}</td></tr>`).join('')}</tbody></table>
<h3 style="margin-top:28px">Finding us</h3>
<!-- TODO(client): exact turn-by-turn directions and landmark near the gate. -->
<p>We are inside Royal Estate along LASU Road, ${esc(A.locality)}. Coming from LASU main gate, head toward Isheri Olofin and look for Royal Estate. Call us when you arrive and we'll guide you in.</p>
</div>
<div><div style="border-radius:18px;overflow:hidden;margin-bottom:18px">${photo('/assets/img/yard-gate', [1000], `Gate of ${site.name}, Royal Estate, LASU Road: what to look for when you arrive`, { w: 1000, h: 750, sizes: '(max-width: 680px) 100vw, 560px' })}</div>
<iframe class="map" title="Map showing ${esc(site.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(mapsQuery)}&z=16&output=embed"></iframe></div>
</div></section>`,
});

// 404
pages.push({
  path: '/404.html', noindex: true, title: `Page not found | ${site.name}`, description: 'This page could not be found.',
  body: `${pageHero('That page has driven off', 'The car or page you are looking for may have been sold or moved.')}
<section class="section"><div class="wrap"><p><a class="btn btn-gold" href="/cars/">See cars for sale</a> <a class="btn btn-dark" href="/">Go home</a></p></div></section>`,
});

// ── write ────────────────────────────────────────────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

for (const p of pages) {
  const file = p.path.endsWith('.html') ? path.join(OUT, p.path) : path.join(OUT, p.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, layout(p));
}

const indexable = pages.filter(p => !p.noindex);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map(p => `  <url><loc>${abs(p.path)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
// Sold cars 301 to inventory instead of dying as 404s (Netlify / Cloudflare Pages format).
fs.writeFileSync(path.join(OUT, '_redirects'), sold.map(c => `${carUrl(c)} /cars/ 301`).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, '_headers'), `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({ name: site.name, short_name: 'Hollydam', start_url: '/', display: 'standalone', background_color: '#0e1013', theme_color: '#0e1013', icons: [{ src: '/assets/img/logo-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/img/logo-512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
fs.copyFileSync(path.join(ROOT, 'assets/img/logo-96.png'), path.join(OUT, 'favicon.png'));

const samples = live.filter(c => c.sample).length;
console.log(`Built ${pages.length} pages → dist/  (${indexable.length} in sitemap, ${sold.length} sold redirects)`);
if (samples) console.log(`⚠  ${samples} sample car(s) in data/cars.json — they are noindexed; replace with real stock before launch.`);
if (!site.geo.lat) console.log('⚠  site.geo is empty — add lat/lng from the surviving GBP pin.');
if (!fs.existsSync(path.join(ROOT, 'assets/img/og.jpg'))) console.log('⚠  assets/img/og.jpg missing — add a 1200x630 social share image.');
