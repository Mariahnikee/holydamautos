// Hollydam Autos static site generator. Zero dependencies.
//   node build.mjs   →  writes the whole site to ./dist
// Edit data/cars.json to add/sell cars, site.config.mjs for business details,
// and content/guides.mjs for the buyer guides. Then rebuild.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import site from './site.config.mjs';
import guides from './content/guides.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
const cars = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cars.json'), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const year = new Date().getFullYear();

// ── helpers ──────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const km = n => Math.round(n).toLocaleString('en-NG') + ' km';
const abs = p => site.url + p;
const wa = text => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
const A = site.address;
const L = site.loan;
const fullAddress = `${A.street}, ${A.locality}, ${A.area}, ${A.city}`;
const mapsQuery = site.geo.lat ? `${site.geo.lat},${site.geo.lng}` : `${site.name}, ${fullAddress}`;
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery)}`;
const carName = c => `${c.year} ${c.make} ${c.model}${c.trim ? ' ' + c.trim : ''}`;
const carSlug = c => `${slugify(carName(c))}-${c.id}`;
const carUrl = c => `/cars/${carSlug(c)}/`;
const makeUrl = m => `/cars/${slugify(m)}/`;
const ref = c => c.id.toUpperCase();
const monthly = price => {
  const loan = price * (1 - L.downPct / 100), r = L.rate / 100 / 12, n = L.defaultTenor;
  return loan * r / (1 - Math.pow(1 + r, -n));
};
const fmtDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Owner placeholders: visible in preview mode, gone when site.preview is false.
const todo = (what) => site.preview ? `<p class="todo"><strong>To add before launch</strong>${what}</p>` : '';
const todos = [];

// Stock. Sample cars only exist in preview mode; sold cars become 301s.
const visible = cars.filter(c => site.preview || !c.sample);
const live = visible.filter(c => c.status !== 'sold');
const sold = cars.filter(c => c.status === 'sold' || (!site.preview && c.sample && c.status !== 'sold'));
const count = (k, v) => live.filter(c => c[k] === v).length;
const uniq = (k, list = live) => [...new Set(list.map(c => c[k]).filter(Boolean))].sort();
const makes = uniq('make').sort((a, b) => count('make', b) - count('make', a) || a.localeCompare(b));

const hash = f => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
const V = { css: hash('assets/css/style.css'), js: hash('assets/js/main.js') };

// ── icons ────────────────────────────────────────────────────
const svg = (d, sw = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  wa: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.2-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.9.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7a11.8 11.8 0 0 0 5.6 1.4A11.8 11.8 0 0 0 20.5 3.5z"/></svg>`,
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  pin: svg('<path d="M20 10c0 6.5-8 12-8 12s-8-5.5-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="2.6"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 1.8).replace('<svg', '<svg class="arrow"'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
};

// Line-art silhouettes for the photo placeholder, by body type.
const SIL = {
  sedan: '<path d="M18 112c0-10 6-15 16-17l46-9c22-22 44-34 76-36h62c30 2 52 14 76 34l44 10c14 3 22 9 22 20v12h-28M93 126H158M300 126h-80M18 112v14h20"/><path d="M110 85c18-16 34-24 54-25h34v25zM214 60h30c22 1 38 9 52 25h-82z"/><circle cx="65" cy="126" r="24"/><circle cx="252" cy="126" r="24"/><circle cx="65" cy="126" r="9"/><circle cx="252" cy="126" r="9"/>',
  suv: '<path d="M18 110c0-10 5-15 14-18l38-8c16-26 34-40 62-42h132c20 0 34 10 44 34l38 10c14 4 22 10 22 22v18h-26M96 136h126M306 136h-30M18 110v26h22"/><path d="M106 82c12-18 24-27 42-28h48v28zM210 54h50c14 0 24 8 32 28h-82z"/><circle cx="68" cy="134" r="25"/><circle cx="250" cy="134" r="25"/><circle cx="68" cy="134" r="9"/><circle cx="250" cy="134" r="9"/>',
};
const placeholder = c => `<div class="ph" role="img" aria-label="Photos of the ${esc(carName(c))} coming soon"><div><svg viewBox="0 0 400 170" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">${/suv|truck|van/i.test(c.body) ? SIL.suv : SIL.sedan}</svg><span>Photos coming soon</span></div></div>`;

// Car photos: either a file ("/assets/cars/hd001/1.jpg") or a base made by
// scripts/optimize_image.py ("/assets/cars/hd001/1" → 1-640/1-1200 .webp/.jpg).
const IMG_W = [640, 1200];
const imgEntry = e => {
  const src = typeof e === 'string' ? e : (e.src || e.base);
  const isBase = !/\.(jpe?g|png|webp|avif)$/i.test(src);
  return {
    alt: typeof e === 'object' ? e.alt : '',
    jpg: isBase ? `${src}-${IMG_W.at(-1)}.jpg` : src,
    jpgSet: isBase ? IMG_W.map(w => `${src}-${w}.jpg ${w}w`).join(', ') : '',
    webpSet: isBase ? IMG_W.map(w => `${src}-${w}.webp ${w}w`).join(', ') : '',
  };
};
const carAlt = (c, i = 0, e) => e?.alt || `${carName(c)}${c.color ? ' in ' + c.color : ''}${i ? ` (photo ${i + 1})` : ''}, for sale at ${site.name}, Lagos`;
const carPic = (c, i = 0, { eager = false, sizes = '100vw' } = {}) => {
  if (!c.images?.length) return placeholder(c);
  const e = imgEntry(c.images[i]);
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const img = `<img src="${esc(e.jpg)}"${e.jpgSet ? ` srcset="${esc(e.jpgSet)}" sizes="${sizes}"` : ''} alt="${esc(carAlt(c, i, e))}" width="1200" height="750" ${load} decoding="async">`;
  return e.webpSet ? `<picture><source type="image/webp" srcset="${esc(e.webpSet)}" sizes="${sizes}">${img}</picture>` : img;
};

// Responsive <picture> for site photos made by scripts/optimize_image.py.
const photo = (base, widths, alt, { w, h, sizes = '100vw', eager = false } = {}) => {
  const set = ext => widths.map(x => `${base}-${x}.${ext} ${x}w`).join(', ');
  return `<picture><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="${base}-${widths.at(-1)}.jpg" srcset="${set('jpg')}" sizes="${sizes}" alt="${esc(alt)}" width="${w}" height="${h}" ` +
    `${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
};

// ── schema ───────────────────────────────────────────────────
const dealerId = abs('/#dealer');
const dealer = {
  '@type': 'AutoDealer',
  '@id': dealerId,
  name: site.name,
  url: abs('/'),
  logo: abs('/assets/img/logo-512.png'),
  image: [abs('/assets/img/hero-showroom-1600.jpg'), abs('/assets/img/yard-gate-1000.jpg'), abs('/assets/img/story-canopy-1200.jpg'), abs('/assets/img/story-flags-900.jpg')],
  telephone: site.phone,
  email: site.email,
  description: `Car dealer in ${A.locality}, ${A.area}, Lagos, selling tokunbo and Nigerian-used cars, with car financing through partner lenders and car swaps.`,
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
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car financing', url: abs('/car-loan/') } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car swap and trade-in', url: abs('/sell-or-swap/') } },
  ],
};
const website = { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: site.name, inLanguage: 'en-NG', publisher: { '@id': dealerId } };
const crumbsLd = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(url) })) });
const faqLd = qa => ({ '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

// ── layout ───────────────────────────────────────────────────
const NAV = [['/cars/', 'Cars for sale'], ['/car-loan/', 'Car loans'], ['/sell-or-swap/', 'Sell or swap'], ['/guides/', 'Buyer guides'], ['/about/', 'About'], ['/contact/', 'Contact']];
const brand = `<img class="brand-mark" src="/assets/img/logo-96.png" width="42" height="42" alt=""><span class="brand-word">Hollydam<small>Autos · Lagos</small></span>`;
const DEFAULT_WA = 'Hello Hollydam Autos, I have an enquiry.';

const crumbsHtml = list => `<nav class="crumbs" aria-label="Breadcrumb">${list.map(([n, u], i) => i < list.length - 1 ? `<a href="${u}">${esc(n)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>`;
const pageHero = ({ h1, lead, crumbs, eyebrow, extra = '' }) => `<section class="page-hero on-ink"><div class="wrap">${crumbs ? crumbsHtml(crumbs) : ''}${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ''}<h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${extra}</div></section>`;

function layout(p) {
  const graph = { '@context': 'https://schema.org', '@graph': [website, dealer, ...(p.crumbs ? [crumbsLd(p.crumbs)] : []), ...(p.schema || [])] };
  const ga = site.ga4 ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${site.ga4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${site.ga4}');</script>` : '';
  const waMsg = p.waMsg || DEFAULT_WA;
  const cur = u => p.path === u || (u !== '/' && p.path.startsWith(u)) ? ' aria-current="page"' : '';
  return `<!doctype html>
<html lang="en-NG" class="no-js" data-wa="${site.whatsapp}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>document.documentElement.className='js'</script>
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${abs(p.path)}">
<meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="#0b0c0e">
<meta name="geo.region" content="NG-LA"><meta name="geo.placename" content="${esc(A.locality)}, ${esc(A.area)}, Lagos">
<meta property="og:type" content="${p.ogType || 'website'}"><meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(p.ogTitle || p.title)}"><meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${abs(p.path)}"><meta property="og:locale" content="en_NG">
<meta property="og:image" content="${abs(p.ogImage || '/assets/img/og.jpg')}">${p.ogImage ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/logo-96.png" type="image/png"><link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
${p.preload || ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/assets/css/style.css?v=${V.css}">
<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
${ga}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="topbar"><div class="wrap"><span class="addr">${esc(A.street)}, ${esc(A.locality)}, Lagos · ${esc(site.hoursDisplay[0][0])} ${esc(site.hoursDisplay[0][1])}</span><span>Call or WhatsApp <a href="tel:${site.phone}" data-loc="topbar">${site.phoneDisplay}</a></span></div></div>
<header class="header"><div class="wrap">
<a class="brand" href="/" aria-label="${esc(site.name)} home">${brand}</a>
<nav class="nav" id="nav" aria-label="Main"><ul>${NAV.map(([u, n]) => `<li><a href="${u}"${cur(u)}>${n}</a></li>`).join('')}</ul>
<div class="nav-extra"><div class="btns"><a class="btn btn-gold" href="tel:${site.phone}" data-loc="menu">${I.phone}Call</a><a class="btn btn-wa" href="${wa(waMsg)}" target="_blank" rel="noopener" data-loc="menu">${I.wa}WhatsApp</a></div>
<span>${esc(fullAddress)}</span><span>${site.hoursDisplay.map(([d, h]) => `${esc(d)}: ${esc(h)}`).join(' · ')}</span></div></nav>
<div class="nav-cta"><a class="btn btn-line btn-sm btn-call" href="tel:${site.phone}" data-loc="header">${I.phone}${site.phoneDisplay}</a><a class="btn btn-wa btn-sm" href="${wa(waMsg)}" target="_blank" rel="noopener" data-loc="header">${I.wa}WhatsApp</a>
<button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav"><span></span></button></div>
</div></header>
<main id="main">
${p.body}
</main>
${footer()}
<a class="wa-float" href="${wa(waMsg)}" target="_blank" rel="noopener" data-loc="float" ${p.car ? `data-car="${p.car}"` : ''}>${I.wa}<span>Chat with us</span></a>
<div class="mobile-bar"><a class="btn btn-line" href="tel:${site.phone}" data-loc="mobile-bar">${I.phone}Call</a><a class="btn btn-wa" href="${wa(waMsg)}" target="_blank" rel="noopener" data-loc="mobile-bar" ${p.car ? `data-car="${p.car}"` : ''}>${I.wa}${p.car ? 'Ask about this car' : 'WhatsApp us'}</a></div>
<script src="/assets/js/main.js?v=${V.js}" defer></script>
</body>
</html>`;
}

function footer() {
  const soc = Object.entries(site.social).filter(([, u]) => u);
  return `<footer class="footer on-ink"><div class="wrap">
<div class="footer-top">
<div><a class="brand" href="/">${brand}</a>
<p>Tokunbo and Nigerian-used cars, car financing and swaps from our yard in ${esc(A.locality)}, ${esc(A.area)}, Lagos.</p>
${soc.length ? `<p>${soc.map(([k, u]) => `<a href="${u}" rel="noopener" target="_blank">${k[0].toUpperCase() + k.slice(1)}</a>`).join(' · ')}</p>` : ''}</div>
<div><h2>Explore</h2><ul>${NAV.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>
<div><h2>Shop by make</h2><ul>${makes.slice(0, 6).map(m => `<li><a href="${makeUrl(m)}">${esc(m)} for sale</a></li>`).join('')}<li><a href="/cars/?cond=Tokunbo">Tokunbo cars</a></li><li><a href="/cars/?cond=Nigerian+used">Nigerian-used cars</a></li></ul></div>
<div><h2>Buyer guides</h2><ul>${guides.map(g => `<li><a href="/guides/${g.slug}/">${esc(g.h1)}</a></li>`).join('')}</ul></div>
<div><h2>Visit the yard</h2>
<address class="nap">${esc(site.name)}<br>${esc(A.street)},<br>${esc(A.locality)}, ${esc(A.area)},<br>${esc(A.city)}, Nigeria<br>
<a href="tel:${site.phone}" data-loc="footer">${site.phoneDisplay}</a><br><a href="mailto:${site.email}">${site.email}</a></address>
<p>${site.hoursDisplay.map(([d, h]) => `${esc(d)}: ${esc(h)}`).join('<br>')}</p>
<a class="link-arrow" data-track="directions" href="${directionsUrl}" target="_blank" rel="noopener">Get directions${I.arrow}</a></div>
</div>
<div class="footer-base"><span>© ${year} ${esc(site.name)}${site.rcNumber ? ` · RC ${esc(site.rcNumber)}` : ''}</span><span>Prices can change and cars can sell at any time. Car loans are provided by partner lenders and subject to their approval.</span></div>
</div></footer>`;
}

// ── shared components ────────────────────────────────────────
const cardSizes = '(max-width: 640px) 100vw, (max-width: 980px) 50vw, 400px';
function carCard(c, i = 0) {
  const msg = `Hello Hollydam Autos, I'm interested in the ${carName(c)} (ref ${ref(c)}). Is it still available?`;
  const specs = [c.transmission, c.mileageKm ? km(c.mileageKm) : null, c.fuel, c.body].filter(Boolean);
  return `<article class="car-card" data-reveal style="--i:${i % 3}" data-make="${esc(c.make)}" data-model="${esc(c.model)}" data-body="${esc(c.body)}" data-cond="${esc(c.condition)}" data-trans="${esc(c.transmission)}" data-price="${c.price || ''}" data-year="${c.year}" data-km="${c.mileageKm || ''}">
<div class="car-media">${carPic(c, 0, { sizes: cardSizes })}<div class="badges"><span class="badge">${esc(c.condition)}</span>${c.status === 'reserved' ? '<span class="badge reserved">Reserved</span>' : ''}${c.sample ? '<span class="badge sample">Sample listing</span>' : ''}</div></div>
<div class="car-body">
<h3 class="car-title"><a href="${carUrl(c)}"><span class="yr">${c.year}</span>${esc(c.make)} ${esc(c.model)}${c.trim ? ` <span class="trim">${esc(c.trim)}</span>` : ''}</a></h3>
<ul class="specs" aria-label="Key details">${specs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
<div class="car-foot"><div>${c.price ? `<div class="price">${naira(c.price)}</div>` : '<div class="price ask">Price on request</div>'}${c.price && L.confirmed ? `<small class="fine" style="margin:0">or ~${naira(monthly(c.price))}/month*</small>` : ''}</div>
<div class="car-actions"><a class="view-link" href="${carUrl(c)}" tabindex="-1" aria-hidden="true">Details${I.arrow}</a><a class="icon-btn" data-car="${c.id}" data-loc="card" href="${wa(msg)}" target="_blank" rel="noopener" aria-label="Ask about the ${esc(carName(c))} on WhatsApp">${I.wa}</a></div></div>
</div></article>`;
}
const faqHtml = qa => `<div class="faq">${qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const LOAN_NOTE = L.confirmed ? `*Estimates assume ${L.downPct}% deposit over ${L.defaultTenor} months at ${L.rate}% a year. The lender sets the final terms after assessment.` : '';
const hoursTable = `<table class="hours"><caption class="sr-only">Opening hours</caption><tbody>${site.hoursDisplay.map(([d, h]) => `<tr><td>${esc(d)}</td><td>${esc(h)}</td></tr>`).join('')}</tbody></table>`;
const sampleNote = () => live.some(c => c.sample) && site.preview ? `<p class="notice" style="margin-bottom:24px">Preview: the cars marked “Sample listing” show how real stock will look. They are hidden from Google and disappear when <code>preview</code> is switched off.</p>` : '';

// ── pages ────────────────────────────────────────────────────
const pages = [];

// Home
{
  const featured = (live.filter(c => c.featured).length >= 3 ? live.filter(c => c.featured) : live).slice(0, 6);
  const bodies = uniq('body');
  const conds = uniq('condition');
  const S = site.story;
  if (!S.beginning) todos.push('About: Kareem’s story (site.story.beginning)');
  if (!S.quote) todos.push('Pull quote from Kareem (site.story.quote)');
  pages.push({
    path: '/',
    preload: '<link rel="preload" as="image" type="image/webp" imagesrcset="/assets/img/hero-showroom-720.webp 720w, /assets/img/hero-showroom-1100.webp 1100w, /assets/img/hero-showroom-1600.webp 1600w" imagesizes="(max-width: 900px) 100vw, 55vw" fetchpriority="high">',
    title: `${site.name} | Tokunbo & Used Cars for Sale, LASU Road, Lagos`,
    description: `Car dealer on LASU Road, Isheri Olofin, Alimosho: tokunbo and Nigerian-used cars to inspect and test-drive, with car loans and swaps. Call ${site.phoneDisplay}.`,
    body: `
<section class="hero on-ink"><div class="hero-grid">
<div class="hero-copy">
<span class="eyebrow">Car dealer · ${esc(A.locality)}, LASU Road</span>
<h1>Tokunbo and Nigerian-used cars you can <em>see, drive</em> and finance.</h1>
<p class="lead">Our yard is in Royal Estate, 1 LASU Road, Isheri Olofin. See what’s in stock here, then come and look the car over in person, or ask us about it on WhatsApp first.</p>
<div class="actions"><a class="btn btn-gold" href="/cars/">Explore available cars${I.arrow}</a><a class="btn btn-line" href="${wa('Hello Hollydam Autos, I would like to speak with your team.')}" target="_blank" rel="noopener" data-loc="hero">${I.wa}Speak with our team</a></div>
<ul class="hero-meta"><li>${I.pin}${esc(A.street)}</li><li>${I.clock}${esc(site.hoursDisplay[0][0])}, ${esc(site.hoursDisplay[0][1])}</li><li>${I.phone}<a href="tel:${site.phone}" data-loc="hero">${site.phoneDisplay}</a></li></ul>
</div>
<figure class="hero-media">${photo('/assets/img/hero-showroom', [720, 1100, 1600], `A white Toyota RAV4 at the gate of ${site.name}, Royal Estate, LASU Road, Lagos`, { w: 1600, h: 1400, sizes: '(max-width: 900px) 100vw, 55vw', eager: true })}<figcaption>At our gate, Royal Estate, LASU Road</figcaption></figure>
</div></section>

<section class="section paper"><div class="wrap split center">
<p class="statement" data-reveal>One yard on LASU Road, with real cars you can <em>walk round</em> before you decide.</p>
<div class="intro-body" data-reveal style="--i:1">
<p>${esc(site.name)} sells tokunbo and Nigerian-used cars from Royal Estate in ${esc(A.locality)}, ${esc(A.area)}. Every car on this website has its own page with the year, condition and price, and a button that starts a WhatsApp chat about that exact car.</p>
<p>Pay outright, spread the cost with a car loan from a partner lender, or put the car you drive now toward your next one.</p>
<ul class="intro-facts">
<li><strong>Where</strong>${esc(A.locality)}, ${esc(A.area)}</li>
<li><strong>Open</strong>${esc(site.hoursDisplay[0][0])}</li>
<li><strong>We sell</strong>Tokunbo &amp; Nigerian-used</li>
<li><strong>Ways to pay</strong>Cash, transfer, car loan, swap</li>
</ul>
</div>
</div></section>

<section class="section"><div class="wrap">
<div class="section-head"><div data-reveal><span class="eyebrow">Available now</span><h2>Cars for sale at the yard</h2><p>A selection from current stock. Open any car for photos, full specifications and a WhatsApp button for that car.</p></div>
<a class="btn btn-dark" href="/cars/" data-reveal>${live.length ? 'View all ' + plural(live.length, 'car') : 'Cars for sale'}${I.arrow}</a></div>
${sampleNote()}
${live.length ? `<div class="grid-3">${featured.map(carCard).join('')}</div>` : `<div class="empty"><h2>New stock is on its way</h2><p>We’re updating the website with the cars at the yard. Ask us on WhatsApp what’s available today.</p><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, which cars do you have available today?')}" target="_blank" rel="noopener" data-loc="home-empty">${I.wa}Ask what’s available</a></div>`}
${LOAN_NOTE ? `<p class="fine">${LOAN_NOTE}</p>` : ''}
</div></section>

${live.length ? '' : '<!--'}<section class="section sand"><div class="wrap">
<div class="section-head"><div data-reveal><span class="eyebrow">Browse</span><h2>Shop by make or body type</h2><p>Jump straight to the cars you’re interested in.</p></div></div>
<div class="browse">
<ul class="make-list" data-reveal>${makes.map(m => `<li><a href="${makeUrl(m)}"><span class="mk">${esc(m)}</span><span class="n">${plural(count('make', m), 'car')}</span></a></li>`).join('')}</ul>
<ul class="body-list" data-reveal style="--i:1">${bodies.map(b => `<li><a href="/cars/?body=${encodeURIComponent(b)}">${esc(b)}s<span class="n">${count('body', b)}</span></a></li>`).join('')}${conds.map(cd => `<li><a href="/cars/?cond=${encodeURIComponent(cd)}">${esc(cd)}<span class="n">${count('condition', cd)}</span></a></li>`).join('')}</ul>
</div>
</div></section>${live.length ? '' : '-->'}

<section class="section paper"><div class="wrap">
<div class="section-head"><div data-reveal><span class="eyebrow">Why buy from us</span><h2>Buying a car should feel <em>straightforward</em>.</h2></div></div>
<ol class="reasons">
<li data-reveal><h3>See it, drive it, then decide</h3><p>The cars are at our yard in ${esc(A.locality)}. Walk round the car, start it from cold, take it for a test drive and bring your own mechanic if you like.</p></li>
<li data-reveal style="--i:1"><h3>Papers you can check</h3><p>Ask to see the documents for any car before you pay, and we’ll go through them with you. Not sure what to look for? Read our <a href="/guides/buying-a-used-car-in-lagos/">guide to used-car papers</a>.</p></li>
<li data-reveal><h3>More than one way to pay</h3><p>Pay by cash or transfer, or spread the cost with a <a href="/car-loan/">car loan</a> from a partner lender, subject to their approval.</p></li>
<li data-reveal style="--i:1"><h3>Swap the car you drive now</h3><p>Bring your current car for a valuation and put its value toward your next one. <a href="/sell-or-swap/">How swapping works</a>.</p></li>
</ol>
</div></section>

<section class="section on-ink"><div class="wrap finance">
<div data-reveal><span class="eyebrow">Car financing</span><h2>Drive it home now, <em>pay monthly</em>.</h2>
<p>If you can’t pay the full price at once, a partner lender can pay part of it. You pay a deposit, drive the car home and repay the lender every month. The lender assesses your income and sets the final rate and terms; we help you get your documents ready.</p>
${L.confirmed ? `<ul class="checks"><li>Deposit from ${L.downPct}% of the price</li><li>${L.tenors[0]} to ${L.tenors.at(-1)} months to repay</li>${L.lender ? `<li>Financing by ${esc(L.lender)}</li>` : ''}</ul>` : ''}
<div class="btn-row" style="margin-top:28px"><a class="btn btn-gold" href="/car-loan/#calculator">Estimate a monthly payment${I.arrow}</a><a class="btn btn-line" href="${wa('Hello Hollydam Autos, I would like to ask about car financing.')}" target="_blank" rel="noopener" data-loc="finance">${I.wa}Ask about financing</a></div></div>
<ol class="finance-steps" data-reveal style="--i:1">
<li><strong>Choose a car</strong>From the website or at the yard.</li>
<li><strong>Send your details</strong>We tell you which documents the lender needs.</li>
<li><strong>The lender assesses</strong>They review your income and confirm an offer.</li>
<li><strong>Pay your deposit and drive</strong>Collect the keys and repay monthly.</li>
</ol>
</div></section>

<section class="section"><div class="wrap">
<div class="section-head"><div data-reveal><span class="eyebrow">Services</span><h2>Buy, swap, finance, or ask for a car</h2></div></div>
<div class="services" data-reveal>
<div class="service"><span class="num">01</span><h3>Sell or swap</h3><p>Trade in the car you drive now, or sell it to us outright. Send details and photos on WhatsApp for a first estimate.</p><a class="link-arrow" href="/sell-or-swap/">Sell or swap your car${I.arrow}</a></div>
<div class="service"><span class="num">02</span><h3>Car financing</h3><p>Spread the cost of any car in our stock with a loan from a partner lender. Try the calculator to see what fits your income.</p><a class="link-arrow" href="/car-loan/">How car loans work${I.arrow}</a></div>
<div class="service"><span class="num">03</span><h3>Looking for something?</h3><p>Not seeing the car you want? Tell us the make, model, year and budget, and we’ll tell you if we have it or something close.</p><a class="link-arrow" href="${wa('Hello Hollydam Autos, I am looking for this car: ')}" target="_blank" rel="noopener" data-loc="services">Tell us what you want${I.arrow}</a></div>
</div>
</div></section>

<section class="section paper"><div class="wrap story">
<div class="story-photos" data-reveal>
<figure>${photo('/assets/img/story-canopy', [800, 1200], `Toyota Highlanders and an Avalon parked under the canopy at ${site.name}`, { w: 1200, h: 900, sizes: '(max-width: 860px) 60vw, 360px' })}</figure>
<figure class="tall">${photo('/assets/img/story-flags', [600, 900], `Cars under the canopy beside the flags at the ${site.name} yard`, { w: 900, h: 1125, sizes: '(max-width: 860px) 38vw, 230px' })}</figure>
</div>
<div data-reveal style="--i:1"><span class="eyebrow">The people behind the yard</span>
<h2>A car dealer you can <em>visit, call and come back to</em>.</h2>
<p>${esc(site.name)} is owned by ${esc(site.owner)} and run from our yard in Royal Estate on LASU Road. The cars are parked under cover, the gate is open six days a week, and the phone number on this website is the one we answer.</p>
${S.beginning ? `<p>${esc(S.beginning)}</p>` : todo('Two or three sentences from Kareem: when Hollydam started, and why.')}
${S.quote ? `<blockquote>“${esc(S.quote)}”<cite>${esc(site.owner)}</cite></blockquote>` : todo('A short line from Kareem to buyers, shown here as a quote.')}
<div class="signature"><img src="/assets/img/logo-96.png" width="52" height="52" alt="" loading="lazy"><div><strong>${esc(site.owner)}</strong><span>Owner, ${esc(site.name)}</span></div></div>
<p style="margin-top:24px"><a class="link-arrow" href="/about/">More about us${I.arrow}</a></p>
</div>
</div></section>

${site.testimonials.length ? `<section class="section"><div class="wrap">
<div class="section-head"><div data-reveal><span class="eyebrow">From our customers</span><h2>What buyers say</h2></div>${site.reviewUrl ? `<a class="btn btn-line" href="${site.reviewUrl}" target="_blank" rel="noopener">Read reviews on Google${I.arrow}</a>` : ''}</div>
<div class="quotes">${site.testimonials.map((t, i) => `<figure class="quote" data-reveal style="--i:${i % 3}"><p>“${esc(t.quote)}”</p><footer>${esc(t.name)}${t.car ? `, bought a ${esc(t.car)}` : ''}${t.source ? ` · ${esc(t.source)}` : ''}</footer></figure>`).join('')}</div>
</div></section>` : ''}

<section class="section"><div class="wrap">
<div class="visit" data-reveal>
<div class="visit-photo">${photo('/assets/img/visit-front-row', [700, 1100], `Cars lined up along the fence at the ${site.name} yard, Royal Estate, LASU Road`, { w: 1100, h: 825, sizes: '(max-width: 860px) 100vw, 640px' })}</div>
<div class="visit-info"><span class="eyebrow">Visit the yard</span><h2>Find us on LASU Road</h2>
<address class="nap">${esc(site.name)}<br>${esc(A.street)}, ${esc(A.locality)},<br>${esc(A.area)}, ${esc(A.city)}</address>
${hoursTable}
<div class="btn-row"><a class="btn btn-dark" data-track="directions" href="${directionsUrl}" target="_blank" rel="noopener">${I.pin}Get directions</a><a class="btn btn-line" href="tel:${site.phone}" data-loc="visit">${I.phone}Call the yard</a></div>
<p class="fine" style="margin-top:22px">Close to ${site.areas.filter(a => a !== A.locality && a !== 'LASU Road' && a !== A.area).join(', ')} and the rest of ${esc(A.area)}.</p>
</div></div>
</div></section>

<section class="section on-ink cta-final"><div class="wrap" data-reveal>
<span class="eyebrow">Ready when you are</span>
<h2>Seen a car you like? <em>Ask us about it.</em></h2>
<p>Send the car’s name or a screenshot on WhatsApp, or call the yard. We’ll tell you if it’s still available and when you can come and see it.</p>
<div class="btn-row"><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I saw a car on your website and I would like to ask about it.')}" target="_blank" rel="noopener" data-loc="final-cta">${I.wa}Chat on WhatsApp</a><a class="btn btn-line" href="tel:${site.phone}" data-loc="final-cta">${I.phone}Call ${site.phoneDisplay}</a></div>
</div></section>`,
  });
}

// Inventory
{
  const opts = (arr, all, label = v => v) => `<option value="">${all}</option>` + arr.map(v => `<option value="${esc(v)}">${esc(label(v))}</option>`).join('');
  const models = [...new Map(live.map(c => [`${c.make}|${c.model}`, c])).values()].sort((a, b) => a.make.localeCompare(b.make) || a.model.localeCompare(b.model));
  const money = [3, 5, 10, 15, 20, 30, 50, 75].map(m => m * 1e6);
  const itemList = { '@type': 'ItemList', name: 'Cars for sale', numberOfItems: live.length, itemListElement: live.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(carUrl(c)), name: carName(c) })) };
  const crumbs = [['Home', '/'], ['Cars for sale', '/cars/']];
  pages.push({
    path: '/cars/',
    title: `Cars for Sale in Lagos: Tokunbo & Nigerian-Used | ${site.name}`,
    description: `${plural(live.length, 'car')} for sale on LASU Road, Alimosho, Lagos: ${makes.slice(0, 4).join(', ')}. Filter by make, price and body type, then ask on WhatsApp.`,
    crumbs, schema: [itemList],
    body: `${pageHero({ h1: 'Cars for sale in Lagos', eyebrow: `${plural(live.length, 'car')} available`, lead: `Tokunbo and Nigerian-used cars at our yard in ${esc(A.locality)}, on LASU Road. Filter by make, price or body type, then open any car for photos, specifications and a WhatsApp button.`, crumbs })}
<section class="section tight"><div class="wrap">
${sampleNote()}
<details class="filters" id="filters" open>
<summary>Filter cars <span id="filters-summary-n"></span></summary>
<form onsubmit="return false" aria-label="Filter cars">
<div class="filter-grid">
<div><label for="f-make">Make</label><select id="f-make">${opts(makes, 'All makes')}</select></div>
<div><label for="f-model">Model</label><select id="f-model"><option value="">All models</option>${models.map(c => `<option value="${esc(c.model)}" data-make="${esc(c.make)}">${esc(c.model)}</option>`).join('')}</select></div>
<div><label for="f-body">Body type</label><select id="f-body">${opts(uniq('body'), 'All body types')}</select></div>
<div><label for="f-cond">Condition</label><select id="f-cond">${opts(uniq('condition'), 'Any condition')}</select></div>
<div><label for="f-trans">Transmission</label><select id="f-trans">${opts(uniq('transmission'), 'Any')}</select></div>
<div><label for="f-min">Min price</label><select id="f-min">${opts(money.slice(0, -1).map(String), 'No minimum', v => `From ₦${v / 1e6}m`)}</select></div>
<div><label for="f-max">Max price</label><select id="f-max">${opts(money.slice(1).map(String), 'No maximum', v => `Up to ₦${v / 1e6}m`)}</select></div>
<div><label for="f-sort">Sort by</label><select id="f-sort"><option value="">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="year-desc">Newest first</option><option value="km-asc">Lowest mileage</option></select></div>
</div>
<div class="filter-foot"><p class="results-count" id="results-count" aria-live="polite">${plural(live.length, 'car')} available</p><button type="button" class="btn-clear" id="f-clear" hidden>Clear filters</button></div>
</form>
</details>
<div class="grid-3" id="inventory">${live.map(carCard).join('')}</div>
<div class="empty" id="empty"${live.length ? ' hidden' : ''}><h2>Nothing matches that search yet</h2><p>Stock changes often, and some cars sell before they reach the website. Tell us what you’re after and we’ll let you know what we have.</p><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I am looking for a car that is not on your website: ')}" target="_blank" rel="noopener" data-loc="empty-state">${I.wa}Tell us what you want</a></div>
<p class="fine">Cars that have been sold are taken off this page. Cars with a price set filter by price; “price on request” cars show when no price filter is set.${LOAN_NOTE ? ' ' + LOAN_NOTE : ''}</p>
</div></section>
<section class="section paper"><div class="wrap split">
<div data-reveal><span class="eyebrow">Can’t see it?</span><h2>Tell us the car you want</h2><p>Send the make, model, year and budget. If we have it, or something close, we’ll send photos and details on WhatsApp.</p>
<a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I am looking for this car: ')}" target="_blank" rel="noopener" data-loc="inventory-request">${I.wa}Ask on WhatsApp</a></div>
<div data-reveal style="--i:1"><span class="eyebrow">Before you buy</span><h2>Read our buyer guides</h2>
<ul class="checks">${guides.map(g => `<li><a href="/guides/${g.slug}/">${esc(g.h1)}</a></li>`).join('')}</ul></div>
</div></section>`,
  });
}

// Make pages: /cars/toyota/ etc. Indexed only when at least one real (non-sample) car is listed.
const MAKE_NOTES = {
  Toyota: 'Toyota is the most familiar name on Lagos roads, and for good reason: parts are easy to find, almost every mechanic knows them, and models like the Corolla, Camry and Highlander hold their value well.',
  Lexus: 'Lexus is Toyota’s luxury brand, so many Lexus models share engines and parts with Toyotas. That makes a car like the RX 350 a comfortable premium SUV that is still practical to maintain in Lagos.',
  'Mercedes-Benz': 'A Mercedes-Benz brings comfort and technology, and it rewards careful ownership. Ask for any service history we have, and budget for specialist diagnostics and parts.',
  Honda: 'Honda saloons and SUVs such as the Accord, Civic and CR-V are known for dependable engines and good fuel economy, and parts are widely available in Lagos.',
};
for (const m of makes) {
  const list = live.filter(c => c.make === m);
  const real = list.filter(c => !c.sample).length;
  const murl = makeUrl(m);
  const crumbs = [["Home", "/"], ["Cars for sale", "/cars/"], [m, murl]];
  pages.push({
    path: murl, noindex: real === 0,
    title: `${m} Cars for Sale in Lagos | ${site.name}, LASU Road`,
    description: `${plural(list.length, `${m} car`)} for sale at ${site.name} in ${A.locality}, Alimosho, Lagos: ${[...new Set(list.map(c => c.model))].join(', ')}. Prices, specs and WhatsApp enquiry for every car.`,
    crumbs,
    schema: [{ '@type': 'ItemList', name: `${m} cars for sale`, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(carUrl(c)), name: carName(c) })) }],
    body: `${pageHero({ h1: `${esc(m)} cars for sale in Lagos`, eyebrow: `${plural(list.length, 'car')} in stock`, lead: esc(MAKE_NOTES[m] || `Every ${m} we have for sale at our yard on LASU Road, ${A.locality}.`), crumbs })}
<section class="section tight"><div class="wrap">
${sampleNote()}
<div class="grid-3">${list.map(carCard).join('')}</div>
<p style="margin-top:36px"><a class="link-arrow" href="/cars/">See all cars for sale${I.arrow}</a></p>
</div></section>`,
  });
}

// Car detail pages
for (const c of live) {
  const name = carName(c);
  const url = carUrl(c);
  const crumbs = [['Home', '/'], ['Cars for sale', '/cars/'], [name, url]];
  const imgs = (c.images || []).map(imgEntry);
  const ld = {
    '@type': 'Car', name, url: abs(url), sku: ref(c),
    brand: { '@type': 'Brand', name: c.make }, model: c.model, vehicleModelDate: String(c.year),
    ...(c.trim ? { vehicleConfiguration: c.trim } : {}),
    ...(c.body ? { bodyType: c.body } : {}), ...(c.color ? { color: c.color } : {}),
    ...(c.transmission ? { vehicleTransmission: c.transmission } : {}), ...(c.fuel ? { fuelType: c.fuel } : {}),
    ...(c.drive ? { driveWheelConfiguration: c.drive } : {}),
    ...(c.engine ? { vehicleEngine: { '@type': 'EngineSpecification', name: c.engine } } : {}),
    ...(c.mileageKm ? { mileageFromOdometer: { '@type': 'QuantitativeValue', value: c.mileageKm, unitCode: 'KMT' } } : {}),
    ...(c.vin ? { vehicleIdentificationNumber: c.vin } : {}),
    itemCondition: c.condition === 'Brand new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    ...(c.description ? { description: c.description } : {}),
    ...(imgs.length ? { image: imgs.map(e => abs(e.jpg)) } : {}),
    ...(c.price ? { offers: { '@type': 'Offer', price: c.price, priceCurrency: 'NGN', availability: c.status === 'reserved' ? 'https://schema.org/LimitedAvailability' : 'https://schema.org/InStock', url: abs(url), seller: { '@id': dealerId } } } : {}),
  };
  const specs = [['Year', c.year], ['Make', c.make], ['Model', c.model], ['Trim', c.trim], ['Condition', c.condition], ['Mileage', c.mileageKm ? km(c.mileageKm) : null], ['Engine', c.engine], ['Transmission', c.transmission], ['Fuel', c.fuel], ['Drive', c.drive], ['Body type', c.body], ['Colour', c.color], ['VIN', c.vin], ['Stock ref', ref(c)]].filter(([, v]) => v);
  const msg = `Hello Hollydam Autos, I'm interested in the ${name} (ref ${ref(c)})${c.price ? ` listed at ${naira(c.price)}` : ''}. Is it still available? ${abs(url)}`;
  const related = [...live.filter(o => o.id !== c.id && o.make === c.make), ...live.filter(o => o.id !== c.id && o.make !== c.make && o.body === c.body), ...live.filter(o => o.id !== c.id && o.make !== c.make && o.body !== c.body)].slice(0, 3);
  const docs = c.documents?.length ? c.documents : null;
  pages.push({
    path: url, ogType: 'product', noindex: !!c.sample, car: c.id, waMsg: msg,
    ogImage: imgs.length ? imgs[0].jpg : null,
    title: `${name} for Sale in Lagos | ${site.name}`,
    description: `${c.condition} ${name}${c.mileageKm ? `, ${km(c.mileageKm)}` : ''}${c.transmission ? `, ${c.transmission.toLowerCase()}` : ''}${c.color ? `, ${c.color}` : ''}. ${c.price ? naira(c.price) : 'Price on request'}. See it at ${site.name}, LASU Road, ${A.locality}, Lagos.`,
    crumbs, schema: [ld],
    body: `${pageHero({ h1: esc(name), eyebrow: `${esc(c.condition)} · ${esc(c.body || '')} · Ref ${ref(c)}`, crumbs, lead: [c.mileageKm ? km(c.mileageKm) : null, c.transmission, c.fuel, c.color].filter(Boolean).map(esc).join(' · '),
      extra: `<div class="detail-head" style="margin-top:22px"><div class="price-big${c.price ? '' : ' ask'}">${c.price ? naira(c.price) : 'Price on request'}</div></div>` })}
<section class="section tight"><div class="wrap">
${c.sample && site.preview ? '<p class="notice" style="margin-bottom:24px">Sample listing: this shows how a real car page will look. It is hidden from Google and will be replaced by real stock.</p>' : ''}
<div class="detail">
<div>
<div class="gallery-main" id="gallery-main">${carPic(c, 0, { eager: true, sizes: '(max-width: 900px) 100vw, 720px' })}</div>
${imgs.length > 1 ? `<div class="thumbs" aria-label="More photos">${imgs.map((e, i) => `<button type="button" aria-label="Show photo ${i + 1} of ${imgs.length}" aria-current="${i === 0}" data-src="${esc(e.jpg)}" data-srcset="${esc(e.jpgSet)}" data-webp="${esc(e.webpSet)}" data-alt="${esc(carAlt(c, i, e))}"><img src="${esc(e.jpg)}" alt="" loading="lazy" width="200" height="150"></button>`).join('')}</div>` : ''}
<dl class="key-specs">
<div><dt>Year</dt><dd>${c.year}</dd></div>
<div><dt>Mileage</dt><dd>${c.mileageKm ? km(c.mileageKm) : 'Ask us'}</dd></div>
<div><dt>Gearbox</dt><dd>${esc(c.transmission || 'Ask us')}</dd></div>
<div><dt>Fuel</dt><dd>${esc(c.fuel || 'Ask us')}</dd></div>
</dl>
${c.description ? `<div class="detail-block"><h2>About this car</h2><p>${esc(c.description)}</p></div>` : ''}
${c.features?.length ? `<div class="detail-block"><h2>Key features</h2><ul class="checks features-list">${c.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
<div class="detail-block"><h2>Specifications</h2>
<table class="spec-table"><caption class="sr-only">Specifications of the ${esc(name)}</caption><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>
<div class="detail-block"><h2>Papers and condition</h2>
${docs ? `<ul class="checks">${docs.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
${c.inspection ? `<p>${esc(c.inspection)}</p>` : ''}
<p>${docs ? 'We’ll show you the original documents at the yard before you pay.' : 'Ask us which documents come with this car and we’ll show you the originals at the yard before you pay.'} New to this? Read <a href="/guides/${c.condition === 'Tokunbo' ? 'tokunbo-car-buying-checklist' : 'buying-a-used-car-in-lagos'}/">what to check before you buy</a>.</p></div>
</div>
<aside class="buy-box" aria-label="Price and enquiry">
<div class="status${c.status === 'reserved' ? ' reserved' : ''}">${c.status === 'reserved' ? 'Reserved: ask to join the waiting list' : 'Available at the yard'}</div>
<div class="price${c.price ? '' : ' ask'}">${c.price ? naira(c.price) : 'Price on request'}</div>
${c.price && L.confirmed ? `<div>or about <strong>${naira(monthly(c.price))}/month</strong> with a car loan*</div>` : ''}
<a class="btn btn-wa btn-block" data-car="${c.id}" data-loc="buy-box" href="${wa(msg)}" target="_blank" rel="noopener">${I.wa}Ask about this car</a>
<a class="btn btn-dark btn-block" data-car="${c.id}" data-loc="buy-box" href="tel:${site.phone}">${I.phone}Call ${site.phoneDisplay}</a>
${c.price ? `<a class="btn btn-line btn-block" href="/car-loan/?price=${c.price}&amp;car=${encodeURIComponent(name)}#calculator">Estimate a car loan</a>` : ''}
<a class="btn btn-line btn-block" href="/sell-or-swap/">Swap my car for this one</a>
<hr>
<div class="where">${I.pin}<span>See it at ${esc(A.street)}, ${esc(A.locality)}. ${esc(site.hoursDisplay[0][0])}, ${esc(site.hoursDisplay[0][1])}.</span></div>
${LOAN_NOTE ? `<p class="fine" style="margin:0">${LOAN_NOTE}</p>` : ''}
</aside>
</div>
</div></section>
${related.length ? `<section class="section paper"><div class="wrap"><div class="section-head"><div><span class="eyebrow">You may also like</span><h2>Similar cars for sale</h2></div><a class="btn btn-line" href="/cars/">All cars${I.arrow}</a></div><div class="grid-3">${related.map(carCard).join('')}</div></div></section>` : ''}`,
  });
}

// Car loan
{
  if (!L.confirmed) todos.push('Car loan terms: lender, rate, deposit, tenors, documents (site.loan)');
  const faq = [
    ['How does buying a car on a loan work?', `You choose a car from our stock and pay a deposit. A partner lender pays the balance, and you repay the lender monthly${L.confirmed ? ` over ${L.tenors[0]} to ${L.tenors.at(-1)} months` : ''}. The lender sets the rate and terms after assessing your application.`],
    ['Who can apply?', 'Salary earners with a verifiable monthly income and business owners with an active business bank account can usually apply. Approval and terms are decided by the lender.'],
    ['What documents will I need?', 'Lenders usually ask for a valid government ID, recent bank statements, proof of income (an employment letter and payslips, or business registration documents), a recent utility bill and passport photographs. We confirm the exact list for your application.'],
    ['How much deposit do I need?', L.confirmed ? `Plans start from about ${L.downPct}% of the car price. A bigger deposit means a smaller loan and lower monthly payments.` : 'The lender sets the minimum deposit. As a rule, a bigger deposit means a smaller loan and lower monthly payments. Ask us for the current figure.'],
    ['How long does approval take?', 'It depends on the lender and how quickly your documents can be verified. We’ll tell you what to expect when you apply.'],
    ['Can I combine a loan with a swap?', 'Yes. You can trade in your current car and use its value toward your deposit, then finance the rest.'],
    ['Do I own the car while I’m paying?', 'You drive and use the car from the day you collect it. Until the loan is repaid, the lender usually keeps an interest in the vehicle and may require comprehensive insurance and a tracker.'],
  ];
  const service = { '@type': 'Service', name: 'Car financing', serviceType: 'Car financing', provider: { '@id': dealerId }, areaServed: { '@type': 'City', name: 'Lagos' }, url: abs('/car-loan/'), description: 'Buy a car on monthly repayments at Hollydam Autos with financing from partner lenders, subject to approval.' };
  const tenorOpts = L.tenors.map(t => `<option value="${t}"${t === L.defaultTenor ? ' selected' : ''}>${t} months</option>`).join('');
  const crumbs = [['Home', '/'], ['Car loans', '/car-loan/']];
  pages.push({
    path: '/car-loan/',
    title: `Car Loans in Lagos: Buy a Car on Monthly Payments | ${site.name}`,
    description: `Buy a tokunbo or Nigerian-used car in Lagos and pay monthly. Estimate your repayments with our calculator, see the documents lenders ask for, and apply on WhatsApp.`,
    crumbs, schema: [service, faqLd(faq)],
    waMsg: 'Hello Hollydam Autos, I would like to ask about a car loan.',
    body: `${pageHero({ h1: 'Car loans: drive now, <em>pay monthly</em>', eyebrow: 'Car financing', lead: `Pay a deposit, drive your car home from ${esc(A.locality)}, and repay a partner lender every month. Here’s how it works and what you’ll need.`, crumbs })}

<section class="section" id="calculator"><div class="wrap split">
<div data-reveal>
<span class="eyebrow">Calculator</span><h2>Estimate your monthly payment</h2>
<p>Move the sliders to see roughly what a car would cost you each month.</p>
${L.confirmed
  ? `<ul class="checks"><li>Deposit from ${L.downPct}% of the price</li><li>${L.tenors[0]} to ${L.tenors.at(-1)} months to repay</li>${L.lender ? `<li>Financing by ${esc(L.lender)}</li>` : ''}</ul>`
  : `<p class="notice">The starting rate, deposit and repayment periods in this calculator are examples, not a lender’s offer. Ask us for the current terms before you plan around them.</p>`}
<p class="fine">Uses a standard reducing-balance formula. The lender sets the final rate, fees, insurance and tracker requirements after assessing your application.</p>
</div>
<div class="calc" id="loan-calc" data-reveal style="--i:1">
<p id="calc-car" class="notice" hidden></p>
<div class="row"><label for="c-price">Car price (₦)</label><input id="c-price" type="number" inputmode="numeric" min="0" step="100000" value="15000000"></div>
<div class="row"><label for="c-down">Deposit <output id="o-down" for="c-down">${L.downPct}%</output></label><input id="c-down" type="range" min="10" max="80" step="5" value="${L.downPct}"></div>
<div class="row"><label for="c-tenor">Repayment period <output id="o-tenor" for="c-tenor">${L.defaultTenor} months</output></label><select id="c-tenor">${tenorOpts}</select></div>
<div class="row"><label for="c-rate">Interest rate a year <output id="o-rate" for="c-rate">${L.rate}%</output></label><input id="c-rate" type="range" min="10" max="45" step="0.5" value="${L.rate}"></div>
<div class="calc-result" aria-live="polite"><div>Estimated monthly payment</div><div class="m" id="r-monthly">—</div>
<dl><dt>Your deposit</dt><dd id="r-equity">—</dd><dt>Loan amount</dt><dd id="r-loan">—</dd><dt>Total you’d pay (est.)</dt><dd id="r-total">—</dd></dl></div>
<p class="fine">An estimate only, not a loan offer.</p>
</div>
</div></section>

<section class="section on-ink"><div class="wrap">
<div class="section-head"><div><span class="eyebrow">Step by step</span><h2>How a car loan works</h2></div></div>
<ol class="steps">
<li><strong>Choose your car</strong>Pick any car from our stock, online or at the yard.</li>
<li><strong>Apply</strong>Send your details on WhatsApp. We tell you which documents to bring.</li>
<li><strong>Assessment</strong>The lender reviews your income and documents and confirms an offer.</li>
<li><strong>Pay your deposit</strong>Pay your share of the price and sign the loan agreement.</li>
<li><strong>Drive home</strong>Collect the keys and papers, then repay monthly.</li>
</ol>
</div></section>

<section class="section paper"><div class="wrap split">
<div data-reveal>
<span class="eyebrow">Eligibility</span><h2>Who can apply</h2>
<ol class="reasons" style="grid-template-columns:1fr">
<li><h3>Salary earners</h3><p>Employees of registered companies, civil servants and professionals with a steady, verifiable salary.</p></li>
<li><h3>Business owners</h3><p>Traders, SME owners and self-employed professionals with an active business account and a record of income.</p></li>
</ol>
</div>
<div data-reveal style="--i:1">
<span class="eyebrow">Documents</span><h2>What lenders usually ask for</h2>
${L.confirmed ? '' : todo('The partner lender’s exact document checklist (this list is the usual set).')}
<ul class="checks">
<li>Valid government ID (NIN slip, international passport, driver’s licence or voter’s card)</li>
<li>Recent bank statements</li>
<li>Employment letter and recent payslips, <em>or</em> business registration documents</li>
<li>Recent utility bill as proof of address</li>
<li>Passport photographs</li>
</ul>
<p class="fine">We never ask for your BVN, PIN or passwords on WhatsApp. Sensitive details go only to the licensed lender during assessment.</p>
</div>
</div></section>

<section class="section"><div class="wrap split">
<div data-reveal>
<span class="eyebrow">Apply</span><h2>Start your application</h2>
<p>Fill this in and tap send. It opens WhatsApp with your answers already typed, so you can check them and send them to us. Nothing is saved on this website.</p>
<ul class="checks"><li>No commitment</li><li>We explain the lender’s process</li><li>We reply during opening hours</li></ul>
</div>
<form class="form" id="loan-form" data-wa="Hello Hollydam Autos, I'd like to apply for a car loan." data-reveal style="--i:1">
<div class="two"><div class="field"><label for="a-name">Full name *</label><input id="a-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="a-phone">Phone number *</label><input id="a-phone" name="phone" type="tel" required autocomplete="tel" inputmode="tel"></div></div>
<div class="two"><div class="field"><label for="a-type">Employment *</label><select id="a-type" name="employment" required><option value="">Select…</option><option>Salary earner</option><option>Business owner / self-employed</option><option>Other</option></select></div>
<div class="field"><label for="a-income">Monthly income</label><select id="a-income" name="income"><option value="">Prefer not to say</option><option>Below ₦300k</option><option>₦300k – ₦700k</option><option>₦700k – ₦1.5m</option><option>Above ₦1.5m</option></select></div></div>
<div class="field"><label for="a-car">Car you’re interested in</label><input id="a-car" name="car" placeholder="e.g. 2018 Toyota Camry, or not sure yet"></div>
<div class="two"><div class="field"><label for="a-down">Deposit available</label><input id="a-down" name="deposit" placeholder="e.g. ₦5m"></div>
<div class="field"><label for="a-tenor">Preferred period</label><select id="a-tenor" name="tenor">${tenorOpts}</select></div></div>
<button class="btn btn-wa btn-block" type="submit">${I.wa}Continue on WhatsApp</button>
<p class="hint">Opens WhatsApp. Your message is only sent when you press send there.</p>
</form>
</div></section>

<section class="section paper"><div class="wrap split">
<div class="prose" data-reveal>
<h2 style="margin-top:0">Buying a car on monthly payments in Lagos</h2>
<p>Paying for a car in one go is hard for many families and business owners. A car loan lets you get the car you need now and match the cost to your monthly income. At ${esc(site.name)} you can combine a loan with a trade-in: swap your current car, use its value toward your deposit, and finance the rest.</p>
<p>Before you apply, work out a monthly payment you can comfortably carry alongside rent, school fees and fuel. A larger deposit or a shorter repayment period lowers the total you pay. Our guide to <a href="/guides/choosing-a-car-on-your-budget/">choosing a car on your budget</a> covers the running costs to plan for.</p>
</div>
<div data-reveal style="--i:1"><h2>Questions</h2>${faqHtml(faq)}</div>
</div>
<div class="wrap"><p class="fine">${esc(site.name)} is a car dealer, not a lender. Car loans are provided by partner lenders and are subject to their assessment, terms and conditions.</p></div></section>`,
  });
}

// Sell or swap
{
  const crumbs = [['Home', '/'], ['Sell or swap', '/sell-or-swap/']];
  pages.push({
    path: '/sell-or-swap/',
    title: `Sell or Swap Your Car in Lagos | ${site.name}`,
    description: `Swap your car for a newer one or sell it to ${site.name} on LASU Road, Lagos. Send photos on WhatsApp for a first estimate, then bring it in.`,
    crumbs, waMsg: 'Hello Hollydam Autos, I want to sell / swap my car.',
    schema: [{ '@type': 'Service', name: 'Car swap and trade-in', serviceType: 'Vehicle trade-in', provider: { '@id': dealerId }, areaServed: { '@type': 'City', name: 'Lagos' }, url: abs('/sell-or-swap/') }],
    body: `${pageHero({ h1: 'Sell or swap <em>your car</em>', eyebrow: 'Trade-in', lead: 'Upgrade without the stress of selling privately. Put your current car’s value toward one from our stock, or sell it to us outright.', crumbs })}
<section class="section"><div class="wrap split">
<div data-reveal>
<span class="eyebrow">How it works</span><h2>Four steps to your next car</h2>
<ol class="reasons" style="grid-template-columns:1fr">
<li><h3>Send the details</h3><p>Share the make, model, year, mileage and a few photos on WhatsApp.</p></li>
<li><h3>Get a first estimate</h3><p>We give you a guide figure, then confirm it after we inspect the car at the yard.</p></li>
<li><h3>Choose your next car</h3><p>Pick from <a href="/cars/">our stock</a>. We take your car’s agreed value off the price.</p></li>
<li><h3>Pay the difference</h3><p>Pay the balance outright, or use your car’s value as the deposit for a <a href="/car-loan/">car loan</a>.</p></li>
</ol>
<h3 style="margin-top:28px">What to bring</h3>
<ul class="checks"><li>Customs papers or purchase receipt</li><li>Proof of ownership</li><li>Current vehicle licence and roadworthiness certificate</li><li>All keys and any service records</li></ul>
</div>
<form class="form" id="swap-form" data-wa="Hello Hollydam Autos, I want to sell / swap my car." data-reveal style="--i:1">
<div class="field"><label for="s-goal">I want to *</label><select id="s-goal" name="goal" required><option>Swap my car for another</option><option>Sell my car</option></select></div>
<div class="two"><div class="field"><label for="s-name">Your name *</label><input id="s-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="s-phone">Phone *</label><input id="s-phone" name="phone" type="tel" required autocomplete="tel" inputmode="tel"></div></div>
<div class="two"><div class="field"><label for="s-car">Make &amp; model *</label><input id="s-car" name="car" required placeholder="e.g. Toyota Corolla"></div>
<div class="field"><label for="s-year">Year *</label><input id="s-year" name="year" required inputmode="numeric" placeholder="e.g. 2014"></div></div>
<div class="two"><div class="field"><label for="s-km">Mileage</label><input id="s-km" name="mileage" placeholder="e.g. 120,000 km"></div>
<div class="field"><label for="s-want">Car you want (if swapping)</label><input id="s-want" name="want"></div></div>
<div class="field"><label for="s-notes">Condition / notes</label><textarea id="s-notes" name="notes" placeholder="Accident history, repairs, anything that needs fixing"></textarea></div>
<button class="btn btn-wa btn-block" type="submit">${I.wa}Continue on WhatsApp</button>
<p class="hint">Opens WhatsApp with your details typed in. Attach 4–6 clear photos there: front, back, both sides, interior and the dashboard showing mileage.</p>
</form>
</div></section>`,
  });
}

// Guides
{
  const crumbs = [['Home', '/'], ['Buyer guides', '/guides/']];
  pages.push({
    path: '/guides/',
    title: `Car Buyer Guides for Lagos | ${site.name}`,
    description: 'Plain advice for buying a car in Lagos: tokunbo vs Nigerian-used, what to check before you buy, the papers you need, and choosing a car on your budget.',
    crumbs,
    schema: [{ '@type': 'CollectionPage', name: 'Car buyer guides', url: abs('/guides/'), hasPart: guides.map(g => ({ '@type': 'Article', headline: g.title, url: abs(`/guides/${g.slug}/`) })) }],
    body: `${pageHero({ h1: 'Buyer guides', eyebrow: 'Before you buy', lead: 'Straight answers to the questions we hear most at the yard. Read them before you buy a car, from us or anyone else.', crumbs })}
<section class="section"><div class="wrap"><div class="guide-list">${guides.map((g, i) => `<article class="guide-card" data-reveal style="--i:${i % 3}"><span class="kicker">${esc(g.kicker)}</span><h3><a href="/guides/${g.slug}/">${esc(g.h1)}</a></h3><p>${esc(g.description)}</p></article>`).join('')}</div></div></section>`,
  });
  for (const g of guides) {
    const url = `/guides/${g.slug}/`;
    const gc = [...crumbs, [g.h1, url]];
    const toc = [...g.body.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map(m => [m[1], m[2]]);
    const words = g.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    const others = guides.filter(o => o.slug !== g.slug);
    pages.push({
      path: url, ogType: 'article',
      title: `${g.title} | ${site.name}`.length <= 66 ? `${g.title} | ${site.name}` : g.title,
      description: g.description, crumbs: gc,
      schema: [{ '@type': 'Article', headline: g.title, description: g.description, url: abs(url), mainEntityOfPage: abs(url), datePublished: g.published, dateModified: g.updated, inLanguage: 'en-NG', image: abs('/assets/img/og.jpg'), author: { '@id': dealerId }, publisher: { '@id': dealerId } }],
      body: `${pageHero({ h1: esc(g.h1), eyebrow: esc(g.kicker), lead: esc(g.lead), crumbs: gc, extra: `<p class="article-meta">Updated ${fmtDate(g.updated)} · ${Math.max(2, Math.round(words / 220))} min read · By ${esc(site.name)}</p>` })}
<section class="section tight"><div class="wrap">
<article class="prose">
${toc.length > 2 ? `<nav class="toc" aria-label="In this guide"><strong>In this guide</strong><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${t.replace(/^\d+\.\s*/, '')}</a></li>`).join('')}</ol></nav>` : ''}
${g.body}
</article>
</div></section>
<section class="section paper"><div class="wrap"><div class="section-head"><div><span class="eyebrow">Keep reading</span><h2>More buyer guides</h2></div></div>
<div class="guide-list">${others.map(o => `<article class="guide-card"><span class="kicker">${esc(o.kicker)}</span><h3><a href="/guides/${o.slug}/">${esc(o.h1)}</a></h3><p>${esc(o.description)}</p></article>`).join('')}</div></div></section>`,
    });
  }
}

// About
{
  const S = site.story;
  if (!S.team) todos.push('About: who buyers meet at the yard (site.story.team)');
  if (!S.credentials) todos.push('About: licence / verified-vendor details (site.story.credentials)');
  const crumbs = [['Home', '/'], ['About', '/about/']];
  pages.push({
    path: '/about/',
    title: `About ${site.name} | Car Dealer on LASU Road, Isheri Olofin`,
    description: `${site.name} is a car dealer at Royal Estate, 1 LASU Road, Isheri Olofin, Lagos, owned by ${site.owner}. Tokunbo and Nigerian-used cars, loans and swaps.`,
    crumbs,
    schema: [{ '@type': 'AboutPage', url: abs('/about/'), about: { '@id': dealerId } }],
    body: `${pageHero({ h1: `About ${esc(site.name)}`, eyebrow: 'Our story', lead: `A car yard in Royal Estate on LASU Road, ${esc(A.locality)}, selling tokunbo and Nigerian-used cars to buyers across ${esc(A.area)} and beyond.`, crumbs })}
<section class="section"><div class="wrap split">
<div class="prose" data-reveal>
<h2 style="margin-top:0">Who we are</h2>
<p>${esc(site.name)} is owned by ${esc(site.owner)} and run from our yard at ${esc(A.street)}, ${esc(A.locality)}. We sell tokunbo and Nigerian-used cars, help buyers spread the cost through partner lenders, and take cars in part-exchange when you want to swap.</p>
${S.beginning ? `<p>${esc(S.beginning)}</p>` : todo('Kareem’s story: when Hollydam started, what he did before, and why he opened the yard. Two or three short paragraphs in his own words.')}
${S.quote ? `<blockquote style="margin:28px 0;padding-left:22px;border-left:2px solid var(--gold);font-family:var(--display);font-size:1.6rem;line-height:1.25">“${esc(S.quote)}”</blockquote>` : ''}
<h2>How we like to do business</h2>
<ul class="checks">
<li><strong>You see the car first.</strong> Inspect it at the yard and take it for a test drive before you decide.</li>
<li><strong>Clear prices.</strong> Where a car has a price, it’s on the website. Where it doesn’t, ask and we’ll tell you.</li>
<li><strong>Papers in the open.</strong> Ask to see the documents for any car before you pay.</li>
<li><strong>Still here after the sale.</strong> Same yard, same phone number, if you have a question later.</li>
</ul>
<h2>Who you’ll meet</h2>
${S.team ? `<p>${esc(S.team)}</p>` : todo('Who buyers will meet at the yard: names and roles, and a team photo if possible.')}
</div>
<div data-reveal style="--i:1">
<figure class="photo-frame">${photo('/assets/img/story-flags', [600, 900], `Cars under the canopy at the ${site.name} yard on LASU Road`, { w: 900, h: 1125, sizes: '(max-width: 760px) 100vw, 560px' })}</figure>
<div class="form">
<h3>Registered business</h3>
<p style="margin:0">${site.rcNumber ? `${esc(site.name)} · RC ${esc(site.rcNumber)}` : esc(site.name)}</p>
${S.credentials ? `<p style="margin-top:10px">${esc(S.credentials)}</p>` : todo('Dealer licence, verified-vendor platform and any associations, with numbers.')}
<hr style="border:0;border-top:1px solid var(--line);margin:20px 0">
<h3>Visit the yard</h3>
<p>${esc(fullAddress)}<br>${site.hoursDisplay.map(([d, h]) => `${esc(d)}: ${esc(h)}`).join('<br>')}</p>
<div class="btn-row"><a class="btn btn-dark btn-sm" href="/contact/">${I.pin}Directions</a><a class="btn btn-line btn-sm" href="tel:${site.phone}" data-loc="about">${I.phone}${site.phoneDisplay}</a></div>
</div>
</div>
</div></section>
<section class="section on-ink cta-final"><div class="wrap" data-reveal><h2>Come and see the cars <em>in person</em>.</h2><p>Browse what’s in stock, then book a time to visit. Bring your mechanic if you like.</p><div class="btn-row"><a class="btn btn-gold" href="/cars/">See cars for sale${I.arrow}</a><a class="btn btn-line" href="${wa('Hello Hollydam Autos, I would like to visit the yard.')}" target="_blank" rel="noopener" data-loc="about-cta">${I.wa}Book a visit</a></div></div></section>`,
  });
}

// Contact
{
  if (!site.directions) todos.push('Contact: directions from LASU main gate (site.directions)');
  if (!site.geo.lat) todos.push('Map pin: site.geo lat/lng from the surviving Google Business Profile');
  const faq = [
    ['Where is Hollydam Autos?', `Our yard is at ${fullAddress}, in Royal Estate along LASU Road.`],
    ['When are you open?', site.hoursDisplay.map(([d, h]) => `${d}: ${h}`).join('. ') + '.'],
    ['Can I inspect and test-drive a car?', 'Yes. Come to the yard to see any car in stock and take it for a test drive. You’re welcome to bring your own mechanic.'],
    ['Do I need to book before I visit?', 'You can walk in during opening hours. If you’re coming to see a particular car, send us a WhatsApp first so we can confirm it’s still available.'],
  ];
  const crumbs = [['Home', '/'], ['Contact', '/contact/']];
  pages.push({
    path: '/contact/',
    title: `Contact & Directions | ${site.name}, LASU Road, Lagos`,
    description: `Visit ${site.name} at ${fullAddress}. Call or WhatsApp ${site.phoneDisplay}. Open ${site.hoursDisplay[0][0]}, ${site.hoursDisplay[0][1]}.`,
    crumbs, waMsg: 'Hello Hollydam Autos, I would like to visit the yard.',
    schema: [{ '@type': 'ContactPage', url: abs('/contact/'), about: { '@id': dealerId } }, faqLd(faq)],
    body: `${pageHero({ h1: 'Contact &amp; directions', eyebrow: 'Visit the yard', lead: `Call, WhatsApp or visit us in Royal Estate on LASU Road, ${esc(A.locality)}.`, crumbs })}
<section class="section"><div class="wrap split">
<div data-reveal>
<h2 style="margin-top:0">${esc(site.name)}</h2>
<address class="nap" style="font-size:1.1rem">${esc(A.street)},<br>${esc(A.locality)}, ${esc(A.area)},<br>${esc(A.city)}, ${esc(A.region)} State, Nigeria</address>
<div class="btn-row"><a class="btn btn-dark" href="tel:${site.phone}" data-loc="contact">${I.phone}${site.phoneDisplay}</a><a class="btn btn-wa" href="${wa('Hello Hollydam Autos, I would like to visit the yard.')}" target="_blank" rel="noopener" data-loc="contact">${I.wa}WhatsApp</a><a class="btn btn-line" data-track="directions" href="${directionsUrl}" target="_blank" rel="noopener">${I.pin}Directions</a></div>
<p style="margin-top:18px">Email: <a href="mailto:${site.email}">${site.email}</a></p>
<h3 style="margin-top:32px">Opening hours</h3>
${hoursTable}
<h3>Finding us</h3>
${site.directions ? `<p>${esc(site.directions)}</p>` : `<p>We’re inside Royal Estate along LASU Road, ${esc(A.locality)}. Call us when you arrive and we’ll guide you to the gate.</p>${todo('Directions from LASU main gate, with a landmark near the estate entrance.')}`}
<h3 style="margin-top:32px">Send us a message</h3>
<form class="form" id="contact-form" data-wa="Hello Hollydam Autos,">
<div class="two"><div class="field"><label for="m-name">Your name *</label><input id="m-name" name="name" required autocomplete="name"></div>
<div class="field"><label for="m-phone">Phone *</label><input id="m-phone" name="phone" type="tel" required autocomplete="tel" inputmode="tel"></div></div>
<div class="field"><label for="m-topic">About</label><select id="m-topic" name="topic"><option>Buying a car</option><option>Car loan</option><option>Selling or swapping</option><option>Booking a visit</option><option>Something else</option></select></div>
<div class="field"><label for="m-msg">Message *</label><textarea id="m-msg" name="message" required></textarea></div>
<button class="btn btn-wa btn-block" type="submit">${I.wa}Continue on WhatsApp</button>
<p class="hint">Opens WhatsApp with your message typed in. Prefer email? Write to <a href="mailto:${site.email}">${site.email}</a>.</p>
</form>
</div>
<div data-reveal style="--i:1">
<figure class="photo-frame">${photo('/assets/img/yard-gate', [1000], `The gate of ${site.name} at Royal Estate, LASU Road: what to look for when you arrive`, { w: 1000, h: 750, sizes: '(max-width: 760px) 100vw, 560px' })}</figure>
<iframe class="map" title="Map showing ${esc(site.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(mapsQuery)}&amp;z=16&amp;output=embed"></iframe>
<h2 style="margin-top:40px;font-size:2rem">Before you visit</h2>
${faqHtml(faq)}
</div>
</div></section>`,
  });
}

// 404
pages.push({
  path: '/404.html', noindex: true, title: `Page not found | ${site.name}`, description: 'This page could not be found. It may have been sold or moved. See the cars for sale at Hollydam Autos.',
  body: `${pageHero({ h1: 'That page has <em>driven off</em>', lead: 'The car or page you’re looking for may have been sold or moved.' })}
<section class="section"><div class="wrap"><div class="btn-row"><a class="btn btn-gold" href="/cars/">See cars for sale${I.arrow}</a><a class="btn btn-line" href="/">Go to the homepage</a></div></div></section>`,
});

// ── write ────────────────────────────────────────────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

const seen = new Set();
for (const p of pages) {
  if (seen.has(p.path)) throw new Error(`Duplicate page path: ${p.path}`);
  seen.add(p.path);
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
// Sold cars 301 to their make page (or the inventory) instead of dying as 404s (Netlify / Cloudflare Pages format).
fs.writeFileSync(path.join(OUT, '_redirects'), sold.map(c => `${carUrl(c)} ${makes.includes(c.make) ? makeUrl(c.make) : '/cars/'} 301`).join('\n') + '\n');
fs.writeFileSync(path.join(OUT, '_headers'), `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n`);
fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({ name: site.name, short_name: 'Hollydam', start_url: '/', display: 'standalone', background_color: '#0b0c0e', theme_color: '#0b0c0e', icons: [{ src: '/assets/img/logo-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/img/logo-512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
fs.copyFileSync(path.join(ROOT, 'assets/img/logo-96.png'), path.join(OUT, 'favicon.png'));

const samples = live.filter(c => c.sample).length;
console.log(`Built ${pages.length} pages → dist/  (${indexable.length} in sitemap, ${sold.length} sold redirects)`);
if (samples) console.log(`⚠  ${samples} sample car(s) shown (preview mode). They are noindexed; set preview: false or replace them before launch.`);
if (site.preview) console.log('⚠  preview is on: owner placeholders are visible. Set preview: false in site.config.mjs for launch.');
if (todos.length) console.log('⚠  Still to confirm:\n   - ' + todos.join('\n   - '));
