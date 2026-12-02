"use client";

import { useEffect, useRef, useState } from "react";
import { src, srcSet, type Shot as ShotT } from "@/lib/work";

/** A project screen. Reserves its space, and says so if the image fails. */
export function Shot({
  shot,
  sizes,
  eager,
  className,
}: {
  shot: ShotT;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // an image that failed before React woke up never fires onError
  useEffect(() => {
    const i = img.current;
    if (i && i.complete && i.naturalWidth === 0 && i.currentSrc) setFailed(true);
  }, []);
  const big = shot.widths[shot.widths.length - 1];
  return (
    <span className={`shot ${className ?? ""}`} style={{ aspectRatio: `${shot.w} / ${shot.h}` }}>
      {failed ? (
        <span className="shot-failed">{shot.alt}. The picture did not load.</span>
      ) : (
        <picture>
          <source type="image/avif" srcSet={srcSet(shot, "avif")} sizes={sizes} />
          <img
            ref={img}
            src={src(shot.name, big, "webp")}
            srcSet={srcSet(shot, "webp")}
            sizes={sizes}
            alt={shot.alt}
            width={shot.w}
            height={shot.h}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            onError={() => setFailed(true)}
          />
        </picture>
      )}
    </span>
  );
}
