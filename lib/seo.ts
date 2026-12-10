import type { Metadata } from "next";
import type { Product, Category } from "@/lib/products";
import type { StoreSettings, PublicStore } from "@/lib/store-types";
import { socialLinks } from "@/lib/social-links";

export const SITE_URL = "https://bindyclothing.com.au";
export const DEFAULT_DESCRIPTION = "Official BINDY Clothing store. Women's dresses, tops, skirts and matching sets designed in Australia and made in Sri Lanka. Shop in AUD or LKR.";
/** One factual brand summary reused by visible copy, schema and llms.txt (AEO/GEO). */
export const BRAND_SUMMARY = "BINDY Clothing (also searched as Bindy Clothing or Bindy Clothings) is a women's fashion label with creative direction in Australia and garments made in the family's own Sri Lankan garment factory, established in 2012. The official online store, bindyclothing.com.au, sells dresses, tops and blouses, skirts and trousers, and matching two-piece sets to shoppers in Australia and Sri Lanka.";
export const BRAND_SLOGAN = "Two Islands, One Thread";
export const OG_IMAGE = { url: "/images/brand/bindy-clothing-og-1200x630.jpg", width: 1200, height: 630 };
export const LOGO_URL = "/images/brand/bindy-clothing-logo-512.png";
export const BRAND_NAMES = ["BINDY", "Bindy", "Bindy Clothing", "Bindy Clothings", "BINDY Clothing Australia", "BINDY Clothing Sri Lanka", "bindyclothing"];
export const BRAND_KEYWORDS = [
  "bindy",
  "bindy clothing",
  "bindy clothings",
  "bindi clothing",
  "bindyclothing",
  "bindy clothing australia",
  "bindy clothing sri lanka",
  "bindy clothing official store",
  "bindy online store",
  "bindy dresses",
  "bindy two piece sets",
  "women's clothing australia",
  "women's clothing sri lanka",
  "sri lankan made women's clothing",
  "sri lankan fashion brand australia",
  "women's dresses online australia",
  "matching two piece sets australia",
  "two islands one thread",
];
/** Strip tracking/share parameters so sameAs points at canonical profile URLs. */
export function canonicalProfileUrl(href: string) {
  try {
    const u = new URL(href);
    if (u.hostname.endsWith("facebook.com") && u.pathname.startsWith("/share")) return "";
    const path = u.pathname.replace(/\/+$/, "");
    return `https://${u.hostname.startsWith("www.") ? u.hostname : `www.${u.hostname}`}${path}${u.hostname.includes("tiktok") ? "" : "/"}`;
  } catch { return ""; }
}
export const CATEGORY_PAGES: Record<string, { name: Category; title: string; description: string }> = {
  dresses: { name: "Dresses", title: "Women's Dresses Online · Australia & Sri Lanka", description: "Shop BINDY Clothing midi, maxi and everyday dresses. See each dress in detail, compare available Australian sizes and read fabric and care information." },
  "tops-and-blouses": { name: "Tops & Blouses", title: "Women's Tops, Shirts & Blouses Online", description: "Shop BINDY Clothing tops, camisoles, shirts and blouses to style your way. Shop separate pieces and check the product details for sizes, fabric and what is included." },
  "skirts-and-pants": { name: "Skirts & Pants", title: "Women's Skirts, Trousers & Shorts Online", description: "Shop BINDY Clothing skirts, wide-leg trousers and shorts. Outfit photos offer styling ideas; each product page explains exactly which garment is included." },
  "two-piece-sets": { name: "Two Piece Sets", title: "Women's Matching Two-Piece Sets & Co-ords", description: "Shop BINDY Clothing matching two-piece outfits. Compare colours, fabrics and available sizes, and check the included garments before choosing your set." },
};
export function absoluteUrl(path: string) {
  try { return new URL(path, SITE_URL).href; } catch { return SITE_URL; }
}
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  image: string = OG_IMAGE.url,
  keywords: string[] = BRAND_KEYWORDS
): Metadata {
  const fullTitle = title.includes("BINDY") ? title : `${title} | BINDY Clothing`;
  return {
    // Titles that already carry the brand skip the "| BINDY Clothing" template.
    title: title.includes("BINDY Clothing") ? { absolute: title } : title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "BINDY Clothing",
      title: fullTitle,
      description,
      url: path,
      images: [image === OG_IMAGE.url ? { url: absoluteUrl(image), width: OG_IMAGE.width, height: OG_IMAGE.height, alt: "BINDY Clothing: women's fashion designed in Australia, made in Sri Lanka" } : { url: absoluteUrl(image), alt: title }],
      locale: "en_AU",
      alternateLocale: ["en_LK"],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [absoluteUrl(image)],
    },
  };
}
export function breadcrumbs(items: { name: string; path: string }[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absoluteUrl(item.path) })) };
}
export function brandSchema(settings: StoreSettings) {
  const sameAs = Array.from(new Set(socialLinks(settings).filter((l) => l.external).map((l) => canonicalProfileUrl(l.href)).filter(Boolean)));
  const localities = (settings.address || "").split(/[·|;]/).map((part) => part.trim()).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": `${SITE_URL}/#store`,
        name: settings.storeName || "BINDY Clothing",
        alternateName: BRAND_NAMES,
        url: SITE_URL,
        logo: { "@type": "ImageObject", "@id": `${SITE_URL}/#logo`, url: absoluteUrl(LOGO_URL), contentUrl: absoluteUrl(LOGO_URL), width: 512, height: 512, caption: "BINDY Clothing logo" },
        image: { "@type": "ImageObject", url: absoluteUrl(OG_IMAGE.url), width: OG_IMAGE.width, height: OG_IMAGE.height },
        description: BRAND_SUMMARY,
        slogan: BRAND_SLOGAN,
        email: settings.email,
        telephone: settings.phone,
        ...(sameAs.length ? { sameAs } : {}),
        ...(localities.length ? { location: localities.map((name) => ({ "@type": "Place", name })) } : {}),
        areaServed: [
          { "@type": "Country", name: "Australia", identifier: "AU" },
          { "@type": "Country", name: "Sri Lanka", identifier: "LK" },
        ],
        contactPoint: [{
          "@type": "ContactPoint",
          contactType: "customer service",
          ...(settings.email ? { email: settings.email } : {}),
          ...(settings.phone ? { telephone: settings.phone } : {}),
          areaServed: ["AU", "LK"],
          availableLanguage: ["English"],
          url: `${SITE_URL}/contact`,
        }],
        brand: { "@id": `${SITE_URL}/#brand` },
        knowsAbout: [
          "Women's clothing",
          "Women's dresses",
          "Tops and blouses",
          "Skirts and trousers",
          "Matching two-piece sets",
          "Sri Lankan garment manufacturing",
          "Resort wear",
        ],
      },
      {
        "@type": "Brand",
        "@id": `${SITE_URL}/#brand`,
        name: "BINDY",
        alternateName: ["BINDY Clothing", "Bindy Clothing", "Bindy Clothings"],
        url: SITE_URL,
        logo: { "@id": `${SITE_URL}/#logo` },
        slogan: BRAND_SLOGAN,
        description: BRAND_SUMMARY,
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: settings.storeName || "BINDY Clothing",
        alternateName: ["BINDY", "Bindy Clothing", "Bindy Clothings", "bindyclothing.com.au"],
        description: DEFAULT_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#store` },
        inLanguage: "en-AU",
      },
    ],
  };
}
export function productSchema(product: Product, store?: PublicStore) {
  // Only an enabled, live AUD checkout can publish merchant offers.
  const canSellAud = store?.settings.acceptingOrders && store.payments?.enabled && store.payments.mode === "live";
  const inStock = Object.values(product.stock || {}).some(n => n > 0);
  return { "@context": "https://schema.org", "@type": "Product", "@id": `${absoluteUrl(`/product/${product.id}`)}#product`, url: absoluteUrl(`/product/${product.id}`), name: product.name, description: product.description, image: Array.from(new Set([product.image, ...product.gallery])).map(absoluteUrl), category: product.category, color: product.colorName, sku: product.id, brand: { "@type": "Brand", "@id": `${SITE_URL}/#brand`, name: "BINDY" }, audience: { "@type": "PeopleAudience", suggestedGender: "female" }, ...(canSellAud ? {offers:{"@type":"Offer",url:absoluteUrl(`/product/${product.id}`),priceCurrency:"AUD",price:product.priceAud,availability:inStock?"https://schema.org/InStock":"https://schema.org/OutOfStock",itemCondition:"https://schema.org/NewCondition",seller:{"@id":`${SITE_URL}/#store`}}} : {}) };
}
export function collectionSchema(name: string, path: string, products: Product[]) {
  return { "@context": "https://schema.org", "@type": "CollectionPage", name, url: absoluteUrl(path), isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#brand` }, mainEntity: { "@type": "ItemList", numberOfItems: products.length, itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: absoluteUrl(`/product/${p.id}`) })) } };
}
export function faqSchema(questions: [string, string][], path: string) {
  return { "@context": "https://schema.org", "@type": "FAQPage", "@id": `${absoluteUrl(path)}#faq`, url: absoluteUrl(path), mainEntity: questions.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}
/** Search-snippet friendly description: one sentence-ish, at most ~155 characters. */
export function snippet(text: string, max = 155) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 80))}…`;
}
