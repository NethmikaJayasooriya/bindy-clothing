"use client";

import { useCallback, useState, type ComponentPropsWithoutRef } from "react";
import ResponsiveImage from "@/components/ResponsiveImage";
import styles from "./ProductSkeleton.module.css";

type PhotoStatus = "loading" | "ready" | "failed";

export default function ProductCardPhoto({ className, ...props }: ComponentPropsWithoutRef<typeof ResponsiveImage>) {
  const [status, setStatus] = useState<PhotoStatus>("loading");
  const checkCachedImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) setStatus(image.naturalWidth ? "ready" : "failed");
  }, []);

  return (
    <>
      {status === "loading" && (
        <span aria-hidden="true" data-product-image-skeleton className={`block h-full w-full ${styles.placeholder}`} />
      )}
      {status === "failed" && (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center px-3 text-center text-xs text-charcoal/70">
          Photo unavailable
        </span>
      )}
      <ResponsiveImage
        {...props}
        ref={checkCachedImage}
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("failed")}
        className={`${className ?? ""}${status === "failed" ? " invisible" : ""}`}
      />
    </>
  );
}
