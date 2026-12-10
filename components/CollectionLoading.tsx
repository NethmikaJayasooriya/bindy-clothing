import { Sparkles } from "lucide-react";
import CollectionHeroVideo from "@/components/CollectionHeroVideo";
import ResponsiveImage from "@/components/ResponsiveImage";
import styles from "@/components/ui/ProductSkeleton.module.css";

export const collectionGridClassName = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8";

export function CollectionHeader({ playVideo = false }: { playVideo?: boolean }) {
  return (
    <section className="relative isolate flex min-h-[25rem] items-center justify-center overflow-hidden bg-[#221e1b] px-4 pb-16 pt-32 text-center text-white sm:min-h-[29rem] sm:px-6 lg:min-h-[34rem] lg:px-8">
      <div className="absolute inset-0 top-24 min-[701px]:top-0">
        <ResponsiveImage
          src="/images/collection-studio-poster.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_25%]"
        />
        {playVideo && <CollectionHeroVideo />}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/20 via-black/[.58] to-black/[.55]" />
      <div className="relative z-10 mx-auto max-w-4xl space-y-3">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.3em] text-[#ECD09C]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>ORIGINS &amp; SERENDIPITY</span>
        </div>
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
          The Complete Collection
        </h1>
        <p className="mx-auto max-w-2xl font-serif text-base italic leading-relaxed text-[#FAF7F2] sm:text-lg">
          Dresses, thoughtful separates and handmade crochet. Explore the fabric, fit and design details of every BINDY piece.
        </p>
      </div>
    </section>
  );
}

export default function CollectionLoading() {
  const placeholder = styles.placeholder;

  return (
    <main className="min-h-screen bg-paper text-charcoal">
      <CollectionHeader />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <p role="status" className="sr-only">Loading collection products</p>
        <div aria-hidden="true" className="mb-8 flex items-center justify-between gap-4 border-b border-sand/40 pb-6">
          <div className={`h-3 w-24 ${placeholder}`} />
          <div className={`h-8 w-36 rounded-xl ${placeholder}`} />
        </div>
        <div aria-busy="true" className="grid grid-cols-1 gap-8 lg:grid-cols-4">
          <div aria-hidden="true" className="hidden space-y-5 lg:block">
            <div className={`h-4 w-28 ${placeholder}`} />
            <div className={`h-3 w-20 ${placeholder}`} />
            <div className={`h-3 w-24 ${placeholder}`} />
            <div className={`h-3 w-16 ${placeholder}`} />
          </div>
          <div aria-hidden="true" className={`lg:col-span-3 ${collectionGridClassName}`}>
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="border border-[#E7DFD5] bg-white">
                <div className={`aspect-[3/4] ${placeholder}`} />
                <div className="space-y-3 p-3 sm:p-4">
                  <div className={`h-2.5 w-1/3 ${placeholder}`} />
                  <div className={`h-4 w-4/5 ${placeholder}`} />
                  <div className={`h-3 w-3/5 ${placeholder}`} />
                  <div className="flex items-center justify-between gap-2 border-t border-sand/30 pt-3">
                    <div className={`h-4 w-14 ${placeholder}`} />
                    <div className={`h-7 w-16 ${placeholder}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
