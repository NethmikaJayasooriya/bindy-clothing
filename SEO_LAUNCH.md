# Search & measurement launch

Production: https://bindyclothing.com.au

## Implemented

- Server-rendered route titles, descriptions, canonical URLs, social previews and index controls. Invalid categories, regional guides and withdrawn product URLs return HTTP 404 before streaming; the known product alias redirects permanently. Other dynamically missing products use Next.js notFound/noindex (a streamed response can carry HTTP 200).
- Sitemap includes active products, image URLs, all four categories, client-care pages and the Australia/Sri Lanka guides. Retired products stay excluded. The www host redirects to the apex; Vercel aliases and private flows carry noindex headers.
- Organization, WebSite, BreadcrumbList, CollectionPage/ItemList and basic Product JSON-LD. No seeded ratings, addresses, certification claims or mock prices. Merchant Offers are enabled only when AUD ordering and a live payment gateway are actually enabled. Until then, Google merchant-rich-result eligibility is intentionally incomplete.
- Reciprocal en-AU/en-LK/x-default annotations apply to the regional shopping-guide family. The homepage serves both markets from one URL, so it self-references en-AU, en-LK and x-default. No nonexistent translations, forced regional redirects or city keyword pages.
- Visible shopping answers explain outfit contents, sizing, currencies, current demo COD, returns and AI-preview limitations. Footer links make these guides crawlable.
- Admin → Store settings → Search & analytics accepts the public GA4 measurement ID and optional URL-prefix Search Console HTML token. Normal settings saves cannot overwrite these fields.
- Optional Google Analytics uses basic opt-in consent, production apex only, denied ad permissions and no Google Signals. Cookie preferences can withdraw consent and clear GA cookies. No tag is loaded before consent. Query strings, fragments and raw external-referrer URLs are omitted; private checkout/account/admin/payment pages are excluded.
- Manual page_view, view_item, add_to_cart, view_cart and begin_checkout catalogue events. Enhanced measurement must be OFF in the Google stream to avoid duplicate/automatic URL/form collection. Consent-denied visits are intentionally absent from GA4.
- No purchase event is sent while the store uses demo COD and an unapproved gateway. Real purchase measurement must be connected to validated live receipts when real payments/orders launch; TEST-BIN orders must never become revenue. Catalogue funnel values are AUD; demo LKR is not a sales currency.

## Brand-query, AEO and GEO update (December 2026)

Goal: "bindy clothing" (and Bindy Clothings / Bindi Clothing) should resolve to this store in Australia and Sri Lanka, in Google and in AI answer engines.

- One factual brand summary (`BRAND_SUMMARY` in lib/seo.ts) feeds the homepage brand block, Organization/Brand schema and llms.txt, so every surface states the same facts.
- Schema graph: OnlineStore + Brand + WebSite with stable @ids, 512px PNG logo (Google ignores SVG logos), real 1200x630 OG image, slogan, contactPoint, AU/LK areaServed and the owner's Brisbane / Colombo locations. Products reference the Brand @id and carry a sku.
- sameAs now uses canonical profile URLs (tracking params stripped). Facebook `/share/` links are dropped because they are redirects, not profiles. Add the real facebook.com/PageName URL in Admin settings to restore it.
- Removed "bindy.clothing" from alternateName: @bindy.clothing on Instagram is an unrelated brand. Removed the WebSite SearchAction (Google retired the sitelinks search box and /collection?q= was not a real search).
- Homepage: crawlable "BINDY Clothing, the official online store" section with links to every category and both regional guides. H1 spacing fixed ("of being").
- Titles: brand-first homepage title; "BINDY Clothing Australia / Sri Lanka" regional guide titles; product titles now "Name · Women's Dress" with a 155-character brand-led description; category titles no longer double the brand suffix.
- FAQ: brand/entity questions added (what is BINDY, official site, where from, AU + LK) with matching FAQPage JSON-LD.
- /llms.txt lists the brand facts, shopping guides, social profiles and every product for AI assistants. robots.txt explicitly allows Google, Bing and AI answer crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended and others) on public pages.

## Off-site ranking plan (code cannot do these)

1. Search Console: verify the Domain property, submit the sitemap, then URL-inspect and "Request indexing" for /, /faq, /shopping/australia, /shopping/sri-lanka and the four categories. Do the same in Bing Webmaster Tools (feeds ChatGPT search and Copilot).
2. Consistent name everywhere: "BINDY Clothing" with a link to https://bindyclothing.com.au in the Instagram, TikTok and Facebook bios. Use a proper Facebook Page with a vanity URL.
3. Google Business Profile: only if there is a real address or service area the owner can verify. Never invent a storefront.
4. Australian citations: ABN business listing, Australian fashion/brand directories and Brisbane local press or blogs. Sri Lankan citations: Sri Lankan fashion pages, local marketplaces where the brand is genuinely listed, and Sri Lankan Instagram creators.
5. Earn mentions with the real story (family factory since 2012, Two Islands, One Thread). AI engines quote brands that third-party sites describe consistently.
6. Watch Search Console queries for "bindy", "bindy clothing", "bindi clothing" per country after 2 to 6 weeks.



1. Use the user's selected, currently signed-in Google account. Check existing properties/streams first; avoid duplicate Google assets.
2. Prefer Search Console Domain property for bindyclothing.com.au. Add only Google's actual TXT verification value to DNS, preserving mail/other records. Alternatively verify the HTTPS URL-prefix property with the exact HTML content token in the admin setting. Do not remove verification after setup.
3. Submit https://bindyclothing.com.au/sitemap.xml. Inspect the homepage, a category, a product and each regional guide. A sitemap submission is not an indexing/ranking guarantee.
4. GA4 property: BINDY Clothing, Australia reporting timezone and AUD currency. Track Sri Lankan geographic visits in the same property, with the region-guide page paths; no mock LKR revenue. Create a Web stream for the canonical HTTPS domain. Keep enhanced measurement OFF, Google Signals OFF and advertising integrations OFF. Avoid enabling optional data-sharing features.
5. Save its actual G- measurement ID in the store's tracking settings. Check consent denied/allowed/withdrawn, route changes, query stripping and no duplicate page views in Realtime/DebugView. Do not generate a fake purchase to test reports.
6. Review Search Console coverage, query/country impressions and Core Web Vitals after Google processes data. Review GA4 Acquisition and country reports. Search performance develops over time; no first-place or AI citation guarantee is possible.

## Before live commerce

Confirm real product specifications, SKU/brand information, final LKR prices, delivery fees, tax handling, returns, domain ownership, approved payment provider and owner-reviewed policies. Disable COD demo only after these checks. Do not invent GTINs or customer reviews. Add legitimate transaction-level analytics only after that transition.

## References

- https://developers.google.com/search/docs/appearance/ai-features
- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
- https://developers.google.com/search/docs/specialty/international/localized-versions
- https://support.google.com/webmasters/answer/9008080
- https://support.google.com/analytics/answer/14009635
- https://developers.google.com/analytics/devguides/collection/ga4/ecommerce

## Verification

13 SEO/consent checks, 30 security/payment checks and 17 COD checks passed. The local production crawl checked 16 routes, 49 sitemap URLs, private noindex headers, filtered collections, retired product 404s, category/region 404s and the permanent alias redirect. Mobile guide layout and cookie-preferences controls were checked at 390px.

Run `node scripts/check-seo.cjs`, `npm run test:security`, `node scripts/check-cod.cjs`, TypeScript and an isolated production build. Check generated HTML/headers/sitemap against the local production server, then the deployed canonical host. Google account verification and actual measurement IDs are recorded separately only after the UI confirms them.
