# Hollydam Autos — website

Static site focused on search ranking (SEO), with no npm dependencies. A Node build script turns `site.config.mjs`, `data/cars.json` and `content/guides.mjs` into plain HTML in `dist/`.

```
npm run dev      # build + preview at http://localhost:4321
npm run build    # writes dist/
```

## Deploying on Netlify
`netlify.toml` is already set up (build command `node build.mjs`, publish directory `dist`). In Netlify choose **Add new site → Import an existing project**, pick this GitHub repo, and keep the detected settings. Each push to the chosen branch redeploys, and other branches get preview URLs.

The build writes `_redirects` (sold cars 301 to their make page) and `_headers` (long caching for `/assets/*`, security headers), and Netlify serves `404.html` for missing pages. Cloudflare Pages reads the same files if you ever switch.

## Where things live
| File | What it controls |
|---|---|
| `site.config.mjs` | Name, address, phone, hours, socials, About page details, testimonials, loan terms, `preview` switch |
| `data/cars.json` | Stock. One object per car |
| `content/guides.mjs` | Buyer guides (`/guides/…`) |
| `assets/css/style.css` | Design system: palette, type, layout, motion |
| `assets/js/main.js` | Mobile menu, scroll reveals, filters, gallery, loan calculator, WhatsApp forms, GA4 events |
| `WEBSITE-AUDIT.md` | Audit and design rationale for the December 2026 redesign |

## Pages and target queries
| URL | Primary intent |
|---|---|
| `/` | car dealer Alimosho / Isheri Olofin / LASU Road |
| `/cars/` | cars for sale Lagos, tokunbo / Nigerian-used; filter by make, model, body, condition, gearbox, price |
| `/cars/<make>/` | Toyota / Lexus / Mercedes-Benz… cars for sale in Lagos (indexed once a real car of that make is listed) |
| `/cars/<year-make-model-trim-id>/` | one page per car, `Car` + `Offer` JSON-LD |
| `/car-loan/` | car loan Lagos, buy a car on monthly payments; calculator + WhatsApp application |
| `/sell-or-swap/` | swap / sell car Lagos |
| `/guides/…` | tokunbo vs Nigerian-used, tokunbo checklist, buying used in Lagos, budget |
| `/about/`, `/contact/` | trust signals (E-E-A-T), NAP, map, hours, directions |

## Preview mode vs launch
`preview: true` (the default for now) shows the six **sample** cars and the dashed **"To add before launch"** boxes, so the business can see what is missing. Set `preview: false` for launch: samples and placeholders disappear, and any sample URL 301s to `/cars/`. Each build lists the details still to confirm.

Nothing unconfirmed is stated as fact on the site:
- Car-loan rate, deposit and tenors are shown only as calculator starting points until `loan.confirmed` is `true`. Monthly estimates on car cards appear only after that.
- Testimonials render only when `testimonials` has genuine entries; there is no review schema.
- Documents, VIN and features render only when present on the car. Mileage is not shown on the site.

## Managing stock
Add an object to `data/cars.json` with a unique `id`:

```json
{
  "id": "hd007", "status": "available", "featured": true,
  "year": 2018, "make": "Toyota", "model": "Camry", "trim": "SE", "body": "Sedan",
  "condition": "Tokunbo", "price": 21000000,
  "transmission": "Automatic", "fuel": "Petrol", "engine": "2.5L 4-cylinder",
  "color": "Black", "drive": "FWD", "vin": "",
  "features": ["Reverse camera"],
  "documents": ["Customs duty papers"],
  "inspection": "",
  "description": "One or two honest sentences about this car.",
  "images": ["/assets/cars/hd007/1", "/assets/cars/hd007/2"]
}
```

- `price: null` shows "Price on request". Leave out any field you don't know and it isn't shown.
- `status`: `available`, `reserved` (stays listed with a badge) or `sold` (removed from the site, URL 301s to the make page).
- `documents` and `inspection` are optional. Fill them only with what has been checked.

Process each photo (resizes, makes WebP + JPG, strips EXIF/GPS):

```
python scripts/optimize_image.py path/to/photo.jpg assets/cars/hd007/1 --ratio 16:10 --widths 640,1200
```

List the base path without size or extension (`/assets/cars/hd007/1`) in `images`, then rebuild. The first image is the card photo and the social share image. Add `--grade` for a subtle contrast/colour lift on hero shots.

## SEO built in
- `AutoDealer` + `WebSite` JSON-LD sitewide from one config (NAP consistency), `BreadcrumbList` on inner pages, `ItemList` on inventory and make pages, `Car`/`Offer` per car, `Service` + `FAQPage` on car loans, `Article` on guides.
- Unique titles and descriptions, canonicals, OG/Twitter tags, `en-NG`, `geo.region`, sitemap.xml (indexable pages only), robots.txt.
- Sample cars and make pages with only sample stock are `noindex` and stay out of the sitemap.
- No framework, ~12 KB JS, CSS/JS cache-busted by content hash, responsive WebP images, preloaded hero; built for slow mobile data.
- GA4 events: `whatsapp_click`, `call_click`, `email_click`, `directions_click`, `generate_lead`, each with `link_location` (and `car_id` where relevant). Set `ga4` in config.
- Forms open WhatsApp with a prefilled message and say so on the button. Nothing is stored and the loan form doesn't ask for BVN.

## Before launch (TODO)
- [ ] Confirm the surviving GBP listing; make `address`, `phone`, `geo`, `gbpUrl` match it exactly
- [ ] Register the domain and set `url`; move email to `sales@<domain>`
- [ ] Replace the 6 sample cars with real stock + photos, then set `preview: false`
- [ ] Car loan: partner lender, real rate, minimum deposit, tenors, document list → `site.loan`, then `confirmed: true`
- [ ] Team and credentials → `site.story`; confirm RC number against the CAC certificate
- [ ] Opening time and Sunday hours, directions from LASU gate, Facebook/TikTok handles, GBP review link
- [ ] Genuine testimonials (with permission) → `site.testimonials`
- [ ] GA4 ID; link GBP website field as `/?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_listing`
- [ ] Search Console: verify, submit sitemap; check car pages with the Rich Results Test
