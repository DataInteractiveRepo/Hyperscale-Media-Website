/**
 * CreativeCard — renders a real Hyperscale showcase asset (image or video)
 * inside the studio-monitor frame. All media is real work produced in-house
 * on Higgsfield-class AI platforms, bundled as data URIs for the single-file
 * build. HUD chrome (REC dot, format, metadata) sits on top of live media.
 */

import {
  ugc_alis, ugc_tryon, ugc_bondi,
  tvc_greenpanther, tvc_patrol,
  cin_serum, cin_croissant,
  static_dymark, static_carmans, static_denu,
  static_minimelts, static_villagehardware,
} from "@/assets/mediaData";

export type Scene = {
  id: string;
  label: string;
  title: string;
  format: string;
  meta: string;
  kind: "video" | "static";
  aspect: string;
  src: string;
  fallback: string; // gradient behind media while loading
};

/* fallback gradients keyed loosely to content warmth */
const warm = "linear-gradient(180deg,#3d1f0a,#170b04)";
const cool = "linear-gradient(160deg,#0d2a33,#1c0d04)";
const slate = "linear-gradient(180deg,#1b2430,#0a1018)";
const green = "linear-gradient(180deg,#0b241c,#050f0c)";

/*
 * NOTE: RenderWall + the mobile hero strip in App.tsx render tiles with
 * video={false}, so they must only reference STATIC scenes:
 * indices 2, 3, 5, 7, 9.
 */
export const SCENES: Scene[] = [
  {
    id: "ugc-alis-cookies",
    label: "AI UGC",
    title: "Creator review \u00b7 gluten-free cookie drop",
    format: "9:16 \u00b7 PAID SOCIAL",
    meta: "AI CREATOR \u00b7 KITCHEN SET",
    kind: "video",
    aspect: "aspect-[9/16]",
    src: ugc_alis,
    fallback: warm,
  },
  {
    id: "tvc-skincare",
    label: "AI TV COMMERCIAL",
    title: "Skincare spot \u00b7 beauty close-up to pack shot",
    format: "16:9 \u00b7 TVC",
    meta: "SHOT 07/09 \u00b7 GRADE: WARM",
    kind: "video",
    aspect: "aspect-video",
    src: tvc_greenpanther,
    fallback: warm,
  },
  {
    id: "static-dymark",
    label: "STATIC AD",
    title: "Trade key art \u00b7 marking paint on site",
    format: "16:9 \u00b7 PAID SOCIAL",
    meta: "VAR 03/12 \u00b7 SCROLL-STOP",
    kind: "static",
    aspect: "aspect-video",
    src: static_dymark,
    fallback: slate,
  },
  {
    id: "static-carmans",
    label: "STATIC AD",
    title: "Retail social \u00b7 lunchbox range",
    format: "4:5 \u00b7 PAID SOCIAL",
    meta: "VAR 01/08 \u00b7 CTR TEST A",
    kind: "static",
    aspect: "aspect-[4/5]",
    src: static_carmans,
    fallback: warm,
  },
  {
    id: "cin-serum",
    label: "PRODUCT CINEMATIC",
    title: "Serum study \u00b7 macro liquid & dropper",
    format: "9:16 \u00b7 4K",
    meta: "CAM: MACRO \u00b7 SLOW-MO",
    kind: "video",
    aspect: "aspect-[9/16]",
    src: cin_serum,
    fallback: green,
  },
  {
    id: "static-denu",
    label: "STATIC AD",
    title: "E-comm tile \u00b7 scent ritual",
    format: "1:1 \u00b7 PAID SOCIAL",
    meta: "VAR 11/16 \u00b7 A/B LIVE",
    kind: "static",
    aspect: "aspect-square",
    src: static_denu,
    fallback: cool,
  },
  {
    id: "ugc-tryon",
    label: "AI UGC",
    title: "Merch try-on \u00b7 front & back print",
    format: "9:16 \u00b7 PAID SOCIAL",
    meta: "AI TALENT \u00b7 V3",
    kind: "video",
    aspect: "aspect-[9/16]",
    src: ugc_tryon,
    fallback: slate,
  },
  {
    id: "static-minimelts",
    label: "STATIC AD",
    title: "Retail partner ad \u00b7 freezer aisle",
    format: "4:5 \u00b7 TRADE SOCIAL",
    meta: "VAR 05/10 \u00b7 B2B SET",
    kind: "static",
    aspect: "aspect-[4/5]",
    src: static_minimelts,
    fallback: cool,
  },
  {
    id: "tvc-patrol",
    label: "AI TV COMMERCIAL",
    title: "4WD spot \u00b7 warehouse light study",
    format: "16:9 \u00b7 TVC",
    meta: "SHOT 04/08 \u00b7 GRADE: DUSK",
    kind: "video",
    aspect: "aspect-video",
    src: tvc_patrol,
    fallback: slate,
  },
  {
    id: "static-vh-garden",
    label: "STATIC AD",
    title: "Local retail \u00b7 weekend garden promo",
    format: "1:1 \u00b7 PAID SOCIAL",
    meta: "VAR 02/06 \u00b7 LOCAL AREA",
    kind: "static",
    aspect: "aspect-square",
    src: static_villagehardware,
    fallback: green,
  },
  {
    id: "ugc-bondi",
    label: "AI UGC",
    title: "Street review \u00b7 Bondi fish & chips",
    format: "3:4 \u00b7 PAID SOCIAL",
    meta: "CAPTIONS ON \u00b7 V2",
    kind: "video",
    aspect: "aspect-[3/4]",
    src: ugc_bondi,
    fallback: warm,
  },
  {
    id: "cin-croissant",
    label: "PRODUCT CINEMATIC",
    title: "Patisserie hero \u00b7 steam push-in",
    format: "9:16 \u00b7 4K",
    meta: "CAM: DOLLY \u00b7 OVEN SET",
    kind: "video",
    aspect: "aspect-[9/16]",
    src: cin_croissant,
    fallback: warm,
  },
];

export function CreativeCard({
  s,
  className = "",
  shimmerDelay = 0,
  video = true,
}: {
  s: Scene;
  className?: string;
  shimmerDelay?: number;
  video?: boolean; // allow disabling <video> (e.g. in the drifting hero wall)
}) {
  const showVideo = s.kind === "video" && video;
  return (
    <figure
      className={`creative-card group relative overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel)] ${s.aspect} ${className}`}
    >
      {/* fallback gradient */}
      <div className="absolute inset-0" style={{ background: s.fallback }} />

      {/* real media */}
      {showVideo ? (
        <video
          className="card-scene absolute inset-0 h-full w-full object-cover"
          src={s.src}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      ) : (
        <img
          className="card-scene absolute inset-0 h-full w-full object-cover"
          src={s.src}
          alt={s.title}
          loading="lazy"
          decoding="async"
        />
      )}

      {/* film treatment */}
      <div className="absolute inset-0 noise" />
      {s.kind === "video" && <div className="absolute inset-0 scanlines" />}
      <div
        className="absolute inset-0 shimmer overflow-hidden"
        style={{ "--shimmer-delay": `${shimmerDelay}s` } as React.CSSProperties}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(3,7,14,.5) 0%, transparent 22%, transparent 58%, rgba(3,7,14,.82) 100%)",
        }}
      />

      {/* top HUD */}
      <div className="absolute inset-x-0 top-0 z-[4] flex items-center justify-between px-3 pt-2.5">
        <span className="hud-sm text-[rgba(239,244,246,.9)]">{s.label}</span>
        {s.kind === "video" ? (
          <span className="hud-sm flex items-center gap-1.5 text-[rgba(239,244,246,.8)]">
            <span className="rec-dot h-1.5 w-1.5 rounded-full bg-[var(--ember)]" />
            REC
          </span>
        ) : (
          <span className="hud-sm text-[rgba(239,244,246,.55)]">RAW</span>
        )}
      </div>

      {/* bottom HUD */}
      <figcaption className="absolute inset-x-0 bottom-0 z-[4] px-3 pb-2.5">
        <div className="mb-1 text-[0.72rem] font-medium leading-tight text-[rgba(239,244,246,.95)]">
          {s.title}
        </div>
        <div className="hud-sm flex items-center justify-between text-[rgba(239,244,246,.5)]">
          <span>{s.format}</span>
          <span className="hidden sm:inline">{s.meta}</span>
        </div>
      </figcaption>
    </figure>
  );
}
