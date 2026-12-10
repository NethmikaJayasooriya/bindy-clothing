import { Sparkles } from "lucide-react";
import styles from "@/components/ui/ProductSkeleton.module.css";

export const collectionGridClassName = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8";

export function CollectionHeader() {
  return (
    <section className="pt-32 pb-14 px-4 sm:px-6 lg:px-8 bg-[#F2ECE1]/60 border-b border-[#DCC7AF]/40 text-center">
      <div className="max-w-4xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] text-[#C5A059] font-medium">
          <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
          <span>ORIGINS &amp; SERENDIPITY</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#1F1E1D] leading-tight">
          The Complete Collection
        </h1>
        <p className="font-serif italic text-base sm:text-lg text-[#78716A] max-w-2xl mx-auto leading-relaxed">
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
