# Hollydam Autos website: audit and redesign notes
*18 December 2026*

## 1. Audit of the previous build

### What already worked
- A sound architecture: a static build script with no dependencies, one config file for business details and a JSON stock file. Fast, cheap to host and hard to break.
- A strong SEO base: `AutoDealer` / `Car` / `Offer` / `BreadcrumbList` / `FAQPage` schema, canonicals, sitemap, sold-car 301s, and sample cars kept out of the index.
- Conversion plumbing: a prefilled WhatsApp message per car, click-to-call, GA4 events, WhatsApp-only forms that store no personal data.
- Real yard photos with EXIF/GPS stripped and served as responsive WebP.

### What needed improvement
- **Unverified claims presented as fact:** "Verified, licensed dealer", "Genuine papers on every car", "inspected before sale", "From 30% deposit", "up to 48 months", and monthly repayments on every car card based on an invented 28% rate.
- **Wrong Instagram account:** the config linked `@hollydamautos` (empty). The active sales account is `@hollydam_autos`.
- **Thin inventory tools:** no model, transmission or minimum-price filters, filters not reflected in the URL, and no gallery interaction.
- **No content beyond service pages:** nothing answered buyer questions such as tokunbo vs Nigerian-used.
- **Duplicate SVG gradient IDs:** each placeholder used `id="g"`, invalid when several share a page.
- **No `Car` image fallback rule:** the yard photo was used as the car image in schema, which misrepresents the vehicle.

### Design opportunities (from the reference sites)
- **Autochek, Cars.ng, AutoQ** are marketplaces. They lead with search widgets, show monthly-payment pricing on every card, and use condition tags (Tokunbo / Local) and "Verified" badges. Their weakness is sameness: dense grids, stock car-studio imagery, and no sense of a real place or person.
- **Joshlink** (your previous build) uses a centred hero over a stock night-road photo, red accent, mission/vision blocks, counters that read 0 and testimonials. Hollydam needs a distinct identity: left-aligned editorial layout, real yard photography, champagne rather than red, no counters, no stock imagery.
- **Hollydam's edge:** it's one physical yard with real cars. The design leans into that with real photos, a "visit the yard" section and a WhatsApp chat about one exact car.

### SEO opportunities
- Make landing pages (`/cars/toyota/` …) for "Toyota/Lexus/Mercedes-Benz cars for sale in Lagos", indexed only when real stock exists.
- Buyer guides for informational queries (tokunbo vs Nigerian-used, checklists, budget) that link into stock and the loan page.
- Tighter titles and descriptions; `Article`, `ItemList` and `CollectionPage` schema; descriptive alt text built from year/make/model/colour.

### Performance and accessibility concerns
- The site was already light. Risks to watch: hero LCP (now preloaded at 720/1100/1600 WebP), web-font swap (two families, `display=swap`), and the map iframe (lazy-loaded, contact page only).
- Accessibility: focus styles, skip link, labelled forms and `aria-live` results existed. Added: menu Escape/close handling, `aria-current` on gallery thumbs, table captions, reduced-motion support for every animation, and checked contrast on gold-on-light text (`#7a5f2c`).

## 2. What changed
- **Identity:** charcoal `#0b0c0e`, bone `#f5f2ec`, champagne `#c4a165` used as an accent. Instrument Serif display with Manrope text. Squared 6 px radii and hairline borders.
- **Motion:** hero image clip-reveal and settle, staggered text rise, scroll reveals with per-card stagger, card hover lift and image zoom, animated mobile menu, cross-page fade via the View Transitions API. All CSS plus one IntersectionObserver. Disabled under `prefers-reduced-motion`. Content is never hidden without JS.
- **Homepage:** purposeful sections in the order from the brief. Testimonials render only when real ones exist.
- **Inventory:** make, model (depends on make), body, condition, transmission, min/max price and sort, all kept in the URL. Clear-filters control, a collapsible filter panel on phones, and an empty state that routes to WhatsApp.
- **Car pages:** gallery with thumbnails, key-spec strip, features, spec table (only known fields), a "Papers and condition" section that says nothing unverified, a sticky buy box, related cars, and a mobile bar with a WhatsApp message for this car.
- **Content:** 4 buyer guides, a rewritten About page in plain language with clearly marked placeholders, and contact-page FAQs.
- **Honesty switches:** `preview` (samples and placeholders), `loan.confirmed` (rates/terms), `testimonials`, and optional `documents`/`inspection`/`vin`/`mileageKm` per car.

## 3. Still needed from the business
Listed by the build on every run, and in README → "Before launch".
