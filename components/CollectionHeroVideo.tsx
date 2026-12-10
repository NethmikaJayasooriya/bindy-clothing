"use client";

import { useEffect, useState } from "react";

export default function CollectionHeroVideo() {
  const [allowMotion, setAllowMotion] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowMotion(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  if (!allowMotion || failed) return null;

  return (
    <video
      src="/videos/collection-studio-loop.mp4"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_25%]"
      aria-hidden="true"
      autoPlay
      muted
      loop
      playsInline
      onError={() => setFailed(true)}
    />
  );
}
