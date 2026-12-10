"use client";
import ResponsiveImage from "@/components/ResponsiveImage";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, Eye, Plus, Check, ArrowRight, Flame } from "lucide-react";
import type { Product } from "@/lib/products";
import { getAverageRating } from "@/lib/products";
import { isInWishlist, toggleWishlist, subscribeWishlist } from "@/lib/wishlist";
import { addToCart } from "@/lib/cart";
import StarRating from "./StarRating";
import Price from "./Price";
import Badge from "./Badge";
import ProductCardPhoto from "./ProductCardPhoto";
import { purchaseContents } from "@/lib/purchase-contents";
import { useStorefront } from "@/components/StorefrontProvider";
import { productDisplayName, productOptions, hasCrochetDesignOptions } from '@/lib/product-variants';
import cardExtensions from '@/data/product-card-extensions.json';
import reviewedHoverPhotos from '@/data/product-card-hover.json';
import { productPhotoFraming } from '@/lib/product-photo-framing';
import { isSizeSoldOut, isProductSoldOut, getFirstAvailableSize } from "@/lib/stock";

const extendedCardPhotos: Partial<Record<string, { src: string; srcSet: string; width: number; height: number }>> = cardExtensions;

export interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  onQuickAdd?: (product: Product, size: string) => void;
  showQuickAdd?: boolean;
  priority?: boolean;
  imageSizes?: string;
  stockStatus?: "in_stock" | "low_stock" | "sold_out";
  stockText?: string;
  className?: string;
}

export default function ProductCard({
  product: initialProduct,
  onQuickView,
  onQuickAdd,
  showQuickAdd = true,
  priority = false,
  imageSizes = "(max-width: 640px) 50vw, (max-width: 1024px) 45vw, 25vw",
  stockStatus = "in_stock",
  stockText,
  className = "",
}: ProductCardProps) {
  const { products } = useStorefront();
  const [selection, setSelection] = useState({ initialId: initialProduct.id, colourId: initialProduct.id });
  const selectedId = selection.initialId === initialProduct.id ? selection.colourId : initialProduct.id;
  const product = products.find((p) => p.id === selectedId) ?? initialProduct;
  const displayName=productDisplayName(product);
  const variants=productOptions(product,products);
  const crochetOptions=hasCrochetDesignOptions(product);
  const [, setWishlistTick] = useState(0);
  const [added, setAdded] = useState(false);
  const [addedSize, setAddedSize] = useState<string | null>(null);
  const [hovered,setHovered]=useState(false);
  const [hoverRequested,setHoverRequested]=useState(false);
  const [readyHoverSrc,setReadyHoverSrc]=useState<string|null>(null);
  const cardImage=product.cardImage || product.image;
  const cardExtension = extendedCardPhotos[cardImage];
  const framing=productPhotoFraming(product,cardImage);
  const reviewed=(reviewedHoverPhotos as Record<string,{primary:string;alternate:string}>)[product.id];
  const hoverSrc=!framing&&reviewed?.primary===cardImage?reviewed.alternate:null;
  const hoverExtension = hoverSrc ? extendedCardPhotos[hoverSrc] : undefined;

  useEffect(() => {
    const unsub = subscribeWishlist(() => setWishlistTick((t) => t + 1));
    return () => unsub();
  }, []);

  const inWishlist = isInWishlist(product.id);
  const rating = getAverageRating(product);
  const contents = purchaseContents(product);

  const productSoldOut = isProductSoldOut(product);
  const effectiveStockStatus = productSoldOut ? "sold_out" : (product.inventoryStatus || stockStatus);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultSize = getFirstAvailableSize(product);
    if (!defaultSize || isSizeSoldOut(product.stock, defaultSize)) return;
    if (onQuickAdd) {
      onQuickAdd(product, defaultSize);
    } else {
      addToCart(product, defaultSize, 1);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div
      data-product-card={product.id}
      className={`group flex h-full min-w-0 flex-col bg-white rounded-none border border-[#E7DFD5] hover:border-charcoal/80 transition-all duration-300 shadow-sm hover:shadow-xl ${className}`}
    >
      {/* Image & Media Frame */}
      <div
        className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-[#F2ECE1]"
        onMouseEnter={()=>{if(window.matchMedia('(hover: hover) and (pointer: fine)').matches){setHoverRequested(true);setHovered(true);}}}
        onMouseLeave={()=>setHovered(false)}
      >
        <Link href={`/product/${product.id}`} className="block absolute inset-0" aria-label={`View ${product.name}`}>
          {/* Keep the model visible until the reviewed alternate has decoded. */}
          <ProductCardPhoto
            key={cardImage}
            src={cardExtension?.src ?? cardImage}
            srcSet={cardExtension?.srcSet}
            width={cardExtension?.width}
            height={cardExtension?.height}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            sizes={imageSizes}
            className="absolute inset-0 w-full h-full object-contain"
          />
          {hoverRequested && hoverSrc && (
            <ResponsiveImage
              src={hoverExtension?.src ?? hoverSrc}
              srcSet={hoverExtension?.srcSet}
              width={hoverExtension?.width}
              height={hoverExtension?.height}
              alt={`${product.name} alternate model view`}
              sizes={imageSizes}
              loading="eager"
              decoding="async"
              onLoad={async e => {
                const img = e.currentTarget;
                try {
                  await img.decode();
                  if (img.naturalWidth > 0) setReadyHoverSrc(hoverSrc);
                } catch {
                  // Keep the primary photo visible if the alternate cannot be decoded.
                }
              }}
              className={`absolute inset-0 w-full h-full object-contain bg-[#F2ECE1] pointer-events-none motion-safe:transition-opacity motion-safe:duration-500 ${hovered && readyHoverSrc === hoverSrc ? "opacity-100" : "opacity-0"}`}
            />
          )}

          {/* Bottom vignette overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60 pointer-events-none" />
        </Link>

        {/* Top-Left: Color swatch badge (Box Architectural Style) */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 flex items-center gap-1.5 bg-black/65 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-[10.5px] text-white tracking-[0.14em] uppercase font-sans border border-white/10 pointer-events-none">
          <span
            className="w-2 h-2 border border-white/40 shrink-0"
            style={{ backgroundColor: product.colorHex }}
          />
          <span className="font-medium truncate max-w-[110px]">{product.colorName}</span>
        </div>

        {/* Top-Right: Wishlist Toggle Button (Crisp Minimal Box Style) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={`absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-8 h-8 flex items-center justify-center backdrop-blur-md transition-all duration-300 cursor-pointer z-10 border ${
            inWishlist
              ? "bg-gold text-charcoal border-gold shadow-md"
              : "bg-white/85 hover:bg-white text-charcoal/80 hover:text-[#8E6E34] border-[#DCC7AF]/60 shadow-sm"
          }`}
          title={inWishlist ? "Saved in Wishlist" : "Save to Wishlist"}
          aria-label="Save to Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${inWishlist ? "fill-charcoal text-charcoal" : "text-charcoal/80"}`} />
        </button>

        {/* Micro-Badges: Low Stock or Sold Out */}
        <div className="absolute top-10 sm:top-11 left-2.5 sm:left-3 flex flex-col items-start gap-1 pointer-events-none">
          {effectiveStockStatus === "low_stock" && (
            <div className="bg-[#A46446] text-white text-[9.5px] uppercase tracking-[0.14em] font-semibold px-2 py-0.5 shadow-sm">
              {stockText || "Only 2 Left"}
            </div>
          )}
          {effectiveStockStatus === "sold_out" && (
            <div className="bg-[#181614] text-white text-[9.5px] uppercase tracking-[0.14em] font-semibold px-2 py-0.5 shadow-sm">
              Sold Out
            </div>
          )}
        </div>

        {/* Hover Quick Size Selector Drawer (Box Style) */}
        <div className="product-quick-actions absolute inset-x-0 bottom-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto bg-white/95 backdrop-blur-md p-2.5 sm:p-3 border-t border-[#DCC7AF]/80 shadow-lg flex flex-col gap-1.5 z-20">
          <div className="flex items-center justify-between px-0.5 text-[10.5px] sm:text-xs font-sans">
            <span className="uppercase tracking-[0.14em] text-charcoal-subtle font-semibold">Quick Add:</span>
            {onQuickView && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onQuickView(product);
                }}
                className="text-[#8E6E34] hover:text-charcoal flex items-center gap-1 font-medium transition-colors"
              >
                <Eye className="w-3 h-3" />
                <span>Quick View</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {product.sizes.map((sz) => {
              const short = sz.replace("AU ", "").split(" ")[0];
              const isAdded = addedSize === sz;
              const isSoldOut = isSizeSoldOut(product.stock, sz);

              return (
                <button
                  key={sz}
                  disabled={isSoldOut}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isSoldOut) return;
                    if (onQuickAdd) {
                      onQuickAdd(product, sz);
                    } else {
                      addToCart(product, sz, 1);
                    }
                    setAddedSize(sz);
                    setTimeout(() => setAddedSize(null), 1800);
                  }}
                  className={`py-1.5 text-[11px] font-sans font-medium border text-center transition-all ${
                    isAdded
                      ? "bg-[#5E6C52] text-white border-[#5E6C52] font-semibold"
                      : isSoldOut
                      ? "border-sand/40 bg-[#F2ECE1]/60 text-charcoal/30 line-through cursor-not-allowed select-none"
                      : "border-[#DCC7AF]/70 bg-white text-charcoal hover:bg-charcoal hover:text-white hover:border-charcoal cursor-pointer"
                  }`}
                  title={isSoldOut ? `Size ${short} is sold out` : `Add size ${sz} to bag`}
                  aria-label={isSoldOut ? `Size ${short} sold out` : `Add size ${sz} to bag`}
                >
                  {isAdded ? "✓" : short}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Card Information (Crisp Box Panel) */}
      <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 space-y-2.5 sm:space-y-3 bg-white">
        <div className="space-y-1.5">
          {/* Origin Story Eyebrow */}
          <div className="flex h-4 items-center justify-between text-[10px] sm:text-[10.5px] uppercase font-semibold font-sans tracking-[0.2em] text-[#8E6E34]">
            <span className="truncate">{product.story}</span>
            {product.destinations[0] && (
              <span className="text-charcoal/40 font-normal tracking-normal truncate ml-1 hidden xs:inline">
                · {product.destinations[0]}
              </span>
            )}
          </div>

          <div className="flex h-9 sm:h-6 items-start">
            {contents && (
              <span className="inline-flex w-fit max-w-full items-center border border-[#5E6C52]/35 bg-[#5E6C52]/10 px-2 py-0.5 text-[8px] sm:text-[9px] leading-3 font-sans font-semibold uppercase tracking-[0.12em] text-[#5E6C52]">
                {contents.label}
              </span>
            )}
          </div>

          {/* Product Title */}
          <Link href={`/product/${product.id}`} className="block">
            <h3 className="h-[2.75em] font-serif text-[14.5px] sm:text-[17.5px] text-charcoal font-normal group-hover:text-[#8E6E34] transition-colors leading-snug line-clamp-2">
              {displayName}
            </h3>
          </Link>

          <div className="flex min-h-8 flex-wrap items-center gap-1" role="group" aria-label={variants.length>1?`${variants.length} available ${crochetOptions?'crochet options':'colours'}`:undefined}>
            {variants.length>1&&<>{variants.map(v=><button key={v.id} type="button" aria-label={`Preview ${v.colorName}`} aria-pressed={v.id===product.id} title={v.colorName} onClick={()=>{setSelection({initialId:initialProduct.id,colourId:v.id});setAdded(false);setAddedSize(null);setHovered(false);setHoverRequested(false);setReadyHoverSrc(null);}} className={`flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-charcoal ${v.id===product.id?'ring-1 ring-charcoal':'hover:ring-1 hover:ring-charcoal/40'}`}><span className="block h-5 w-5 rounded-full border border-black/20" style={{backgroundColor:v.colorHex}}/></button>)}<span className="ml-1 text-[10px] text-charcoal-subtle">{variants.length} {crochetOptions?'options':'colours'}</span></>}
          </div>

          {/* Fabric / Material Description */}
          <p className="h-[18px] text-[12px] leading-[18px] font-sans text-charcoal/65 font-light line-clamp-1">
            {product.fabric}
          </p>

          {/* Rating & Bestseller Badge */}
          <div className="h-5 pt-0.5 flex items-center justify-between">
            {product.reviews.length > 0 ? (
              <StarRating
                value={rating}
                count={product.reviews.length}
                size="sm"
              />
            ) : (
              <span className="text-[10px] font-sans font-medium uppercase tracking-[0.16em] text-charcoal/55">
                New arrival
              </span>
            )}

          </div>
        </div>

        {/* Prominent Price & Architectural Action Button */}
        <div className="pt-2.5 sm:pt-3 border-t border-sand/30 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* High-visibility prominent price */}
          <Price product={product} size="sm" />

          {/* Clean architectural CTA */}
          <Link
            href={`/product/${product.id}`}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 border border-charcoal/70 hover:border-charcoal hover:bg-charcoal text-charcoal hover:text-white text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.12em] sm:tracking-[0.16em] font-medium transition-all duration-200 group/btn shrink-0"
          >
            <span>Explore</span>
            <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
