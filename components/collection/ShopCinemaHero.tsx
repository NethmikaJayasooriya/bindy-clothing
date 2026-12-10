"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Sparkles } from "lucide-react";
import styles from "./ShopCinemaHero.module.css";

type Reel = { id: string; label: string; place: string; video: string; poster: string };

const REELS: Reel[] = [
  { id: "shoreline", label: "Shoreline", place: "Southern coast", video: "/videos/shop-reel/shoreline.mp4", poster: "/images/shop-reel/shoreline.webp" },
  { id: "courtyard", label: "Courtyard light", place: "Galle Fort", video: "/videos/shop-reel/courtyard.mp4", poster: "/images/shop-reel/courtyard.webp" },
  { id: "coast", label: "Low tide", place: "Late afternoon", video: "/videos/shop-reel/coast.mp4", poster: "/images/shop-reel/coast.webp" },
];

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

export default function ShopCinemaHero() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [loaded, setLoaded] = useState<boolean[]>(() => REELS.map((_, i) => i === 0));
  const [stillOnly, setStillOnly] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  // Reduced motion or data saver: keep the film still and let the visitor choose.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    if (reduce || saveData) { setStillOnly(true); setPlaying(false); }
  }, []);

  // Play only the active reel; pause the rest.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && playing && !stillOnly) {
        v.currentTime = 0;
        v.play().catch(() => setPlaying(false));
      } else {
        v.pause();
      }
    });
    setProgress(0);
    setSeconds(0);
  }, [active, stillOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const v = videos.current[active];
    if (!v || stillOnly) return;
    if (playing) v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [playing, active, stillOnly]);

  const goTo = useCallback((i: number) => {
    setLoaded((prev) => prev.map((l, k) => l || k === i || k === (i + 1) % REELS.length));
    if (stillOnly) { setStillOnly(false); setPlaying(true); }
    setActive(i);
  }, [stillOnly]);

  const next = useCallback(() => goTo((active + 1) % REELS.length), [active, goTo]);

  const onTime = (i: number) => (e: React.SyntheticEvent<HTMLVideoElement>) => {
    if (i !== active) return;
    const v = e.currentTarget;
    if (v.duration) setProgress(v.currentTime / v.duration);
    setSeconds(v.currentTime);
    // Warm up the next reel a few seconds before the cut.
    if (v.duration && v.duration - v.currentTime < 3) {
      const n = (i + 1) % REELS.length;
      setLoaded((prev) => (prev[n] ? prev : prev.map((l, k) => l || k === n)));
    }
  };

  const reel = REELS[active];

  return (
    <section className={styles.hero} aria-labelledby="collection-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={`${styles.eyebrow} ${styles.rise}`}>
            <Sparkles aria-hidden className="w-3 h-3" />
            <span>Origins &amp; Serendipity</span>
          </p>
          <h1 id="collection-title" className={`${styles.title} ${styles.rise}`} style={{ animationDelay: "120ms" }}>
            The Complete <em>Collection</em>
          </h1>
          <p className={`${styles.lede} ${styles.rise}`} style={{ animationDelay: "220ms" }}>
            Dresses, thoughtful separates and handmade crochet, filmed where they were imagined.
          </p>
          <div className={`${styles.reels} ${styles.rise}`} style={{ animationDelay: "320ms" }} role="group" aria-label="Choose a film reel">
            {REELS.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => goTo(i)}
                aria-pressed={i === active}
                className={`${styles.reelBtn} ${i === active ? styles.reelActive : ""}`}
              >
                <span className={styles.reelNo}>{pad(i + 1)}</span>
                <span>{r.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.screen}>
          {REELS.map((r, i) => (
            <video
              key={r.id}
              ref={(el) => { videos.current[i] = el; }}
              className={`${styles.film} ${i === active ? styles.filmActive : ""}`}
              src={loaded[i] && !stillOnly ? r.video : undefined}
              poster={r.poster}
              muted
              playsInline
              preload={i === active ? "auto" : "none"}
              aria-hidden
              tabIndex={-1}
              onTimeUpdate={onTime(i)}
              onEnded={() => { if (i === active) next(); }}
            />
          ))}
          <div className={styles.vignette} aria-hidden />
          <div className={styles.grain} aria-hidden />
          <div className={`${styles.bar} ${styles.barTop}`} aria-hidden />
          <div className={`${styles.bar} ${styles.barBottom}`} aria-hidden />

          <div className={styles.slate} aria-live="polite">
            <span className={styles.rec} aria-hidden />
            <span>Reel {pad(active + 1)}</span>
            <span className={styles.sep} aria-hidden>/</span>
            <span>{reel.label}</span>
            <span className={styles.place}>· {reel.place}</span>
          </div>
          <div className={styles.timecode} aria-hidden>00:{pad(seconds)}:{pad((seconds % 1) * 24)}</div>

          <button
            type="button"
            className={styles.playBtn}
            onClick={() => { if (stillOnly) { setStillOnly(false); setLoaded((p) => p.map((l, k) => l || k === active)); } setPlaying((p) => !p || stillOnly); }}
            aria-label={playing && !stillOnly ? "Pause collection film" : "Play collection film"}
          >
            {playing && !stillOnly ? <Pause size={13} strokeWidth={1.6} /> : <Play size={13} strokeWidth={1.6} />}
          </button>

          <div className={styles.progress} aria-hidden>
            {REELS.map((r, i) => (
              <span key={r.id} className={styles.track}>
                <span className={styles.fill} style={{ transform: `scaleX(${i < active ? 1 : i === active ? progress : 0})` }} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
