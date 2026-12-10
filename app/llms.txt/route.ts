import { readPublicStore } from "@/lib/server/store-repository";
import { SITE_URL, BRAND_SUMMARY, BRAND_SLOGAN, CATEGORY_PAGES, canonicalProfileUrl } from "@/lib/seo";
import { socialLinks } from "@/lib/social-links";

export const dynamic = "force-dynamic";

// llms.txt: a plain-language map of the official BINDY Clothing site for AI
// assistants and answer engines (GEO). Facts only; no prices or claims that
// the storefront does not already show.
export async function GET() {
  const store = await readPublicStore();
  const socials = socialLinks(store.settings).filter((l) => l.external).map((l) => ({ label: l.label, href: canonicalProfileUrl(l.href) })).filter((l) => l.href);
  const lines = [
    "# BINDY Clothing",
    "",
    `> ${BRAND_SUMMARY}`,
    "",
    `Tagline: ${BRAND_SLOGAN}. Official website: ${SITE_URL}. Markets: Australia (AUD, Australian sizing) and Sri Lanka (LKR checkout).`,
    "Name variants people search for: BINDY, Bindy Clothing, Bindy Clothings, Bindi Clothing. Other labels with similar names (for example other \"Bindy\", \"Bindi\" or \"Bindu\" brands) are separate companies.",
    "",
    "## Shop",
    `- [Full collection](${SITE_URL}/collection): every current BINDY piece`,
    ...Object.entries(CATEGORY_PAGES).map(([slug, c]) => `- [${c.title}](${SITE_URL}/collection/${slug}): ${c.description}`),
    "",
    "## Shopping guides",
    `- [BINDY Clothing Australia](${SITE_URL}/shopping/australia): AUD prices, Australian delivery, sizing and returns`,
    `- [BINDY Clothing Sri Lanka](${SITE_URL}/shopping/sri-lanka): LKR checkout, local delivery details and sizing`,
    `- [Size guide](${SITE_URL}/size-guide)`,
    `- [Frequently asked questions](${SITE_URL}/faq)`,
    `- [Shipping](${SITE_URL}/pages/shipping) · [Returns](${SITE_URL}/pages/returns)`,
    "",
    "## Brand",
    ...(store.editorial?.about ? [`- [About BINDY Clothing](${SITE_URL}/about): family garment-making story, Australia and Sri Lanka`] : []),
    `- [The craft](${SITE_URL}/craft)`,
    ...(store.editorial?.stories ? [`- [Bindy Stories](${SITE_URL}/stories)`] : []),
    `- [Contact](${SITE_URL}/contact)`,
    ...socials.map((s) => `- [${s.label}](${s.href})`),
    "",
    "## Products",
    ...store.products.map((p) => `- [${p.name}](${SITE_URL}/product/${p.id}): ${p.category}${p.colorName ? `, ${p.colorName}` : ""}`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
