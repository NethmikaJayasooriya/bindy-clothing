import HomePage from "@/components/HomePage";
import { pageMetadata, DEFAULT_DESCRIPTION, BRAND_KEYWORDS, SITE_URL } from "@/lib/seo";

const base = pageMetadata(
  "BINDY Clothing | Official Store · Women's Fashion Australia & Sri Lanka",
  DEFAULT_DESCRIPTION,
  "/",
  undefined,
  BRAND_KEYWORDS
);

// The homepage serves both markets from one URL, so it self-references for
// en-AU and en-LK; the regional shopping guides carry their own hreflang set.
export const metadata = {
  ...base,
  alternates: { canonical: "/", languages: { "en-AU": SITE_URL, "en-LK": SITE_URL, "x-default": SITE_URL } },
};

export default function Home() {
  return <HomePage />;
}
