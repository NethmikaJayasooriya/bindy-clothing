import Link from "next/link";

/**
 * Crawlable brand answer block for the homepage. It states, in plain words,
 * who BINDY Clothing is and where it sells, so search engines and AI answer
 * engines can match "bindy clothing" style queries to the official store.
 */
export default function BrandIntro() {
  return (
    <section aria-labelledby="about-bindy-clothing" className="px-6 sm:px-10 lg:px-16 py-20 sm:py-24 border-t border-sand/60 bg-paper">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16">
        <div>
          <p className="text-[10px] tracking-[0.24em] uppercase text-charcoal/55">Two Islands, One Thread</p>
          <h2 id="about-bindy-clothing" className="font-serif text-3xl sm:text-4xl leading-tight mt-4">
            BINDY Clothing, the official online store
          </h2>
        </div>
        <div className="space-y-5 text-sm sm:text-[15px] leading-8 text-charcoal/75">
          <p>
            <strong className="font-medium text-charcoal">BINDY Clothing</strong> (often searched as Bindy Clothing) is a
            women&apos;s fashion label with creative direction in Australia and garments made in our family-owned Sri Lankan
            factory, established in 2012. Every piece moves from pattern making and sampling to sewing, finishing and
            packing under one roof.
          </p>
          <p>
            Shop women&apos;s <Link className="underline underline-offset-4" href="/collection/dresses">dresses</Link>,{" "}
            <Link className="underline underline-offset-4" href="/collection/tops-and-blouses">tops and blouses</Link>,{" "}
            <Link className="underline underline-offset-4" href="/collection/skirts-and-pants">skirts and trousers</Link> and{" "}
            <Link className="underline underline-offset-4" href="/collection/two-piece-sets">matching two-piece sets</Link> in
            relaxed silhouettes and natural fabrics. Shoppers in Australia browse in AUD with Australian sizing; shoppers in
            Sri Lanka get a separate LKR checkout.
          </p>
          <nav aria-label="Shopping guides" className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-xs tracking-wide">
            <Link className="underline underline-offset-4" href="/shopping/australia">BINDY Clothing Australia</Link>
            <Link className="underline underline-offset-4" href="/shopping/sri-lanka">BINDY Clothing Sri Lanka</Link>
            <Link className="underline underline-offset-4" href="/about">Our story</Link>
            <Link className="underline underline-offset-4" href="/faq">Questions</Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
