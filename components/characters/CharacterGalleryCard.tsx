// rmv-stories/components/characters/CharacterGalleryCard.tsx
import React, { useMemo, useRef, useState } from "react";
import * as T from "../../types";
import * as Common from "../common";

type Props = {
  character: T.Character;
  badge?: React.ReactNode;
  showMeta?: boolean;
  footer?: React.ReactNode;
  className?: string;
  onImageChange?: (index: number, src: string) => void;
  heroHeightClass?: string; // e.g., "h-80 md:h-[28rem]"
  showThumbnails?: boolean;
};

// ---------- Robust image extraction ----------
function pluckUrl(v: any): string | null {
  if (!v) return null;
  if (typeof v === "string") return v || null;
  if (typeof v === "object") {
    const k = v.url ?? v.src ?? v.data ?? v.path ?? v.href ?? v.image ?? v.photo;
    if (typeof k === "string") return k || null;
    if (v.image && typeof v.image === "object") {
      const kk = v.image.url ?? v.image.src ?? v.image.data ?? v.image.path ?? v.image.href;
      if (typeof kk === "string") return kk || null;
    }
  }
  return null;
}

function gatherFrom(value: any): string[] {
  const out: string[] = [];
  const push = (u: string | null) => { if (u) out.push(u); };
  if (!value) return out;

  if (Array.isArray(value)) {
    value.forEach((itm) => {
      if (Array.isArray(itm)) out.push(...gatherFrom(itm));
      else push(pluckUrl(itm));
    });
  } else if (typeof value === "object") {
    push(pluckUrl(value));
    for (const key of Object.keys(value)) {
      const val = (value as any)[key];
      if (Array.isArray(val)) out.push(...gatherFrom(val));
      else {
        const u = pluckUrl(val);
        if (u) out.push(u);
      }
    }
  } else {
    push(pluckUrl(value));
  }
  return out;
}

function extractImages(c: any): string[] {
  const candidates: any[] = [];
  candidates.push(c?.defaultImage, c?.image, c?.photo);
  candidates.push(c?.images, c?.gallery, c?.photos, c?.pictures, c?.imageUrls, c?.imgs, c?.imageList);
  candidates.push(c?.media?.images, c?.media?.gallery);
  candidates.push(c?.additionalImages, c?.extraImages, c?.alternates, c?.variants, c?.sprites);
  const urls = candidates.flatMap(gatherFrom).filter(Boolean);
  const seen = new Set<string>();
  return urls.filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
}

// ---------- Power badge color ----------
function powerBadgeClass(power: number) {
  if (power >= 85) return "bg-emerald-600";
  if (power >= 70) return "bg-green-600";
  if (power >= 55) return "bg-amber-500";
  if (power >= 35) return "bg-orange-500";
  return "bg-rose-600";
}

const CharacterGalleryCard: React.FC<Props> = ({
  character,
  badge,
  showMeta = true,
  footer,
  className,
  onImageChange,
  heroHeightClass = "h-80 md:h-[28rem]",
  showThumbnails = true,
}) => {
  const imgs = useMemo(() => {
    const list = extractImages(character);
    return list.length ? list : [character?.defaultImage].filter(Boolean) as string[];
  }, [character]);

  const [idx, setIdx] = useState(0);
  const main = imgs[idx] || "";
  const power = Number.isFinite(character.power) ? (character.power as number) : 50;

  const setIndex = (next: number) => {
    if (!imgs.length) return;
    const safe = ((next % imgs.length) + imgs.length) % imgs.length;
    setIdx(safe);
    onImageChange?.(safe, imgs[safe]);
  };

  // Thumbs scroll helpers
  const thumbsRef = useRef<HTMLDivElement | null>(null);
  const scrollThumbs = (dir: number) => {
    const el = thumbsRef.current;
    if (!el) return;
    const delta = Math.max(160, el.clientWidth * 0.6) * dir;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  // Utility to stop bubbling from control clicks
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <Common.Card className={`p-0 overflow-hidden relative ${className || ""}`}>
      {/* Optional top-right badge */}
      {badge && (
        <div className="absolute top-2 right-2 z-10" onClick={stop}>
          {typeof badge === "string" ? (
            <span className="px-2 py-1 rounded bg-indigo-600 text-white text-xs uppercase tracking-wide shadow">
              {badge}
            </span>
          ) : (
            badge
          )}
        </div>
      )}

      {/* Hero image with count + power badge + arrows */}
      <div className={`relative w-full ${heroHeightClass} bg-gray-100 dark:bg-gray-800 flex items-center justify-center`}>
        {main ? (
          <img
            src={main}
            alt={character.nameEn || "Character"}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="text-gray-400 text-sm">No Image</div>
        )}

        {/* Count pill */}
        {imgs.length > 0 && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/60 text-white text-xs" onClick={stop}>
            {idx + 1}/{imgs.length}
          </div>
        )}

        {/* Power badge */}
        <div
          className={`absolute bottom-2 left-2 px-2 py-1 rounded-full text-white text-xs font-semibold shadow ${powerBadgeClass(
            power
          )}`}
          title={`Power ${power}`}
          onClick={stop}
        >
          PWR {power}
        </div>

        {/* Nav arrows (stop propagation so the card doesn't navigate) */}
        {imgs.length > 1 && (
          <>
            <button
              type="button"
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 dark:bg-black/60 hover:bg-white dark:hover:bg-black/80 text-black dark:text-white rounded-full w-10 h-10 flex items-center justify-center shadow"
              onClick={(e) => { stop(e); setIndex(idx - 1); }}
              aria-label="Previous image"
            >
              ‹
            </button>
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 dark:bg-black/60 hover:bg-white dark:hover:bg-black/80 text-black dark:text-white rounded-full w-10 h-10 flex items-center justify-center shadow"
              onClick={(e) => { stop(e); setIndex(idx + 1); }}
              aria-label="Next image"
            >
              ›
            </button>
          </>
        )}
      </div>

      {/* Meta + (optional) thumbnails */}
      {showMeta && (
        <div className="p-4">
          <h2 className="text-xl font-bold text-center truncate">
            {character.nameEn || (character as any).displayName || (character as any).name || "Character"}
          </h2>

          {/* Thumbnails (stop propagation on controls + thumbs) */}
          {showThumbnails && imgs.length > 1 && (
            <div className="relative mt-3" onClick={stop}>
              <button
                type="button"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 dark:bg-black/60 hover:bg-white dark:hover:bg-black/80 text-black dark:text-white shadow"
                onClick={(e) => { stop(e); scrollThumbs(-1); }}
                aria-label="Scroll thumbnails left"
              >
                ‹
              </button>

              <div
                ref={thumbsRef}
                className="flex gap-2 overflow-x-auto pb-2 px-10 scroll-smooth"
              >
                {imgs.map((src, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`flex-shrink-0 w-20 h-20 border rounded overflow-hidden ${i === idx ? "ring-2 ring-indigo-500" : ""}`}
                    onClick={(e) => { stop(e); setIndex(i); }}
                    title={`Image ${i + 1}`}
                  >
                    <img
                      src={src}
                      alt={`${character.nameEn || "Character"} ${i + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 dark:bg-black/60 hover:bg-white dark:hover:bg-black/80 text-black dark:text-white shadow"
                onClick={(e) => { stop(e); scrollThumbs(1); }}
                aria-label="Scroll thumbnails right"
              >
                ›
              </button>
            </div>
          )}

          {footer && <div className="mt-3" onClick={stop}>{footer}</div>}
        </div>
      )}
    </Common.Card>
  );
};

export default CharacterGalleryCard;
