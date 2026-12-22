# Marea Alta — SEO & search strategy (shrimp / camarón)

## Realistic goal

Ranking **#1 for generic “shrimp” / “camarón”** globally is not achievable for a single brand site (Wikipedia, retailers, news, aggregators dominate). The winnable game is **long-tail + local + differentiation**:

| Priority | Intent examples | Where we compete |
|----------|-----------------|------------------|
| P0 | `camarón ecuatoriano`, `camarón premium Ecuador`, `camarón El Oro` | Home, structured data |
| P0 | `comprar camarón Ecuador`, `camarón sin antibióticos` | `/tienda`, product pages |
| P1 | `recetas camarón`, `ceviche de camarón` | `/recetas` (+ one page per recipe) |
| P1 | `trazabilidad camarón`, `QR camarón` | `/trace` |
| P2 | B2B / food service | Landing copy, outbound, LinkedIn, WhatsApp CTAs |

English mirror: `Ecuadorian shrimp`, `premium shrimp Ecuador`, `buy shrimp Ecuador`, `shrimp traceability`.

## Technical baseline (Phase 4 — implemented in `web/`)

- Route-aware meta title, description, keywords, canonical, Open Graph, Twitter cards (`SeoService` + `SeoCoordinatorService`).
- JSON-LD on home: `Organization`, `WebSite` (+ `SearchAction` → `/recetas`), flagship `Product`.
- Per-recipe `Recipe` and per-SKU `Product` schema on detail pages.
- `robots.txt` + static `sitemap.xml` at site root; operator console and checkout paths `noindex`.
- `environment.publicSiteUrl` = `https://www.marea-alta.ec` for production canonicals.

### Next technical upgrades (recommended)

1. **Dynamic sitemap** — Nest endpoint `/sitemap.xml` listing all published `/recetas/:slug` and `/tienda/:slug` (regenerate daily).
2. **Prerender or SSR** for `/`, `/tienda`, `/recetas` and top content URLs (Angular Universal or hosted prerender) so crawlers get HTML without waiting on JS.
3. **Search Console + Bing Webmaster** — verify `www.marea-alta.ec`, submit sitemap, monitor queries for “camarón” variants.
4. **GA4** — set `googleAnalyticsMeasurementId` in `environment.prod.ts` when ready.
5. **hreflang** — if you add `/en/...` URL prefixes later, add `link rel="alternate" hreflang` pairs (cookie-only language is weaker for SEO).

## Content & on-page (ongoing)

- **One H1 per page** aligned with target keyword (landing: camarón premium / trazabilidad).
- **Internal links**: home → tienda, recetas, trace; every recipe links to tienda and “Marea Alta product”.
- **Publish 2–4 shrimp recipe articles/month** targeting specific dishes (ceviche, encocado, aguachile) — each URL is a ranking entry point.
- **E-E-A-T**: founder story, El Oro origin, certifications, partners — already on landing; keep copy factual and dated where relevant.

## Off-page & local

- **Google Business Profile** (if applicable for sales/office in Ecuador).
- **Backlinks**: gastronomy press, restaurant partners using QR trace, export / aquaculture associations, Bitflow case study.
- **YouTube / short video**: intro + “scan the QR” — embed on landing (watch completion helps engagement signals).
- **WhatsApp / email** are conversion channels, not SEO — use UTM on shared links.

## Measurement (30 / 60 / 90 days)

| Metric | Tool | Target direction |
|--------|------|------------------|
| Impressions for “camarón*” / “shrimp*” | Search Console | Up week over week |
| Average position (brand + long-tail) | Search Console | Top 10 for brand; top 20 for 5+ long-tail |
| Indexed URLs | Search Console | Home + tienda + recetas hub + all published recipes/products |
| Organic sessions | GA4 | Up vs baseline |
| Lighthouse SEO | CI or manual | 100 on public URLs |

## Launch checklist

- [ ] Verify domain in Google Search Console; submit `https://www.marea-alta.ec/sitemap.xml`.
- [ ] Request indexing for `/`, `/tienda`, `/recetas`.
- [ ] Confirm `robots.txt` and canonicals live on production (not legacy host).
- [ ] Set GA4 measurement ID when property exists.
- [ ] Plan dynamic sitemap + prerender sprint after content volume grows.