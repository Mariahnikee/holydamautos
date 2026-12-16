# Hollydam Autos — website

Static, SEO-first site with no dependencies. A Node build script turns `site.config.mjs` + `data/cars.json` into plain HTML in `dist/`.

```
npm run dev      # build + preview at http://localhost:4321
npm run build    # writes dist/
```

Deploy `dist/` to Cloudflare Pages or Netlify. `_redirects` and `_headers` are generated in their format.

## Pages and target queries
| URL | Primary intent |
|---|---|
| `/` | used cars / car dealer Alimosho, Isheri, LASU Road |
| `/cars/` | cars for sale Lagos, tokunbo cars, filterable inventory |
| `/cars/<year-make-model-trim-id>/` | one page per car, `Car` + `Offer` JSON-LD |
| `/car-loan/` | car loan Lagos, buy car on installment; calculator + WhatsApp application |
| `/sell-or-swap/` | swap / sell car Lagos |
| `/about/`, `/contact/` | E-E-A-T, NAP, map, hours, directions |

## SEO built in
- `AutoDealer` + `WebSite` JSON-LD sitewide from one config (NAP consistency), `BreadcrumbList` on inner pages, `ItemList` on inventory, `Car`/`Offer` per car, `Service` + `FAQPage` on car loans.
- Canonicals, OG/Twitter tags, `en-NG`, `geo.region`, sitemap.xml (indexable pages only), robots.txt.
- Sold cars (`"status": "sold"`) drop out of the site and get a 301 to `/cars/` in `_redirects`.
- `"sample": true` cars render with a badge and `noindex`, and stay out of the sitemap.
- No framework, ~6 KB JS, CSS/JS cache-busted by content hash; built for slow Nigerian mobile data.
- GA4 events: `whatsapp_click`, `call_click`, `email_click`, `directions_click`, `generate_lead` (set `ga4` in config).
- Forms open WhatsApp with a prefilled message, so no backend and no personal data is stored. The loan form deliberately does not ask for BVN.

## Managing stock
Add an object to `data/cars.json` (unique `id`). Process each photo (resizes, makes WebP + JPG, strips EXIF/GPS):

```
python scripts/optimize_image.py path/to/photo.jpg assets/cars/hd001/1 --ratio 16:10 --widths 1200
```

Then list `/assets/cars/hd001/1-1200.jpg` etc. in the car's `images` and rebuild. Set `"status": "sold"` to retire a car.

## Before launch (TODO)
- [ ] Confirm the surviving GBP listing; make `address`, `phone`, `geo`, `gbpUrl` match it exactly (audit §1.1)
- [ ] Register the domain and set `url`; move email to `sales@<domain>`
- [ ] Replace the 6 sample cars with real stock + photos
- [ ] Car loan: partner lender name, real rate, minimum deposit, tenors, document list (`site.loan` + `TODO(client)` in the car-loan page)
- [ ] About: Kareem's story, CAC number, dealer licence, verified-vendor platform
- [ ] Hours (opening time, Sunday), directions from LASU gate, FB/TikTok handles, GBP review link
- [ ] GA4 ID; link GBP website field as `/?utm_source=gbp&utm_medium=organic&utm_campaign=gbp_listing`
- [ ] Search Console: verify, submit sitemap; check with the Rich Results Test
