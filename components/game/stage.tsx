"use client"

import { useCallback, useState } from "react"

import { DigimonAvatar, DotSprite } from "@/components/game/bits"
import type { AnimSize, DigimonMini } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The stage of the game screens: the floor rings and the Digimon standing on them.

/**
 * The stage (DESIGN.md): a rounded scene with a soft glow, a field of dots and a checkered floor in
 * perspective. `className` sets its size; the children go over it.
 */
export function StageScene({
  className,
  children,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "stage-scene relative isolate overflow-hidden rounded-[14px]",
        className
      )}
      {...props}
    >
      <div
        aria-hidden
        className="stage-dots pointer-events-none absolute inset-0 -z-10"
      />
      <div
        aria-hidden
        className="stage-floorwrap pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[42%]"
      >
        <div
          className="stage-floor absolute opacity-55"
          style={{ inset: "-40% -40% -10%" }}
        />
      </div>
      {children}
    </section>
  )
}

/** The rings on the floor under a Digimon; `className` sets its size and place */
export function StageFloor({
  className,
  tone = "brand",
}: {
  className?: string
  tone?: "brand" | "gold" | "muted"
}) {
  return (
    <div aria-hidden className={cn("pointer-events-none", className)}>
      <div
        className={cn(
          "absolute inset-0 rounded-[50%] border-2",
          tone === "brand" &&
            "border-brand/80 shadow-[0_0_30px_color-mix(in_oklab,var(--brand)_35%,transparent)]",
          tone === "gold" &&
            "border-highlight/80 shadow-[0_0_30px_color-mix(in_oklab,var(--highlight)_35%,transparent)]",
          tone === "muted" && "border-muted-foreground/50"
        )}
      />
      <div className="absolute inset-[18%] rounded-[50%] border border-primary/60" />
      <div className="absolute -inset-[12%] rounded-[50%] border border-dashed border-muted-foreground/25" />
      <div className="absolute inset-[30%] rounded-[50%] bg-black/35 blur-lg dark:bg-black/60" />
    </div>
  )
}

/**
 * A Digimon standing on the stage: its animated idle, else its dot sprite, else its portrait.
 * Fills its box (which needs a height) and stands at the bottom of it.
 */
export function DigimonFigure({
  d,
  anim,
  dot,
  dotSize = 160,
  className,
}: {
  d: DigimonMini
  anim: AnimSize | null
  dot: boolean
  dotSize?: number
  className?: string
}) {
  return (
    <div
      className={cn(
        "pointer-events-none flex items-end justify-center select-none",
        className
      )}
    >
      {anim ? (
        <AnimStage key={d.slug} slug={d.slug} size={anim} label={d.name} />
      ) : dot ? (
        <DotSprite
          slug={d.slug}
          size={dotSize}
          className="relative z-10 animate-[dot-idle_1s_steps(1)_infinite,digi-float_4.5s_ease-in-out_infinite] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] motion-reduce:animate-none"
        />
      ) : (
        <DigimonAvatar digimon={d} size={Math.round(dotSize * 0.75)} />
      )}
    </div>
  )
}

/**
 * The animated idle (WebP recorded in the DSTS Model Viewer), as tall as its share of the stage
 * (by generation: a Mega stands taller than a Rookie). A spinner holds its place until it loads.
 */
export function AnimStage({
  slug,
  size,
  label,
}: {
  slug: string
  size: AnimSize
  label: string
}) {
  const [loaded, setLoaded] = useState(false)
  // The file's version in the URL: a new recording isn't hidden behind the old one in the cache
  const v = size.version ? `?v=${size.version}` : ""
  // Already in the cache: it can finish before React attaches onLoad
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) setLoaded(true)
  }, [])
  // Both pictures fill one box sized like the recording: the first frame (a small still, cut from
  // the same file) shows at once, the animation fades in over it once loaded, then the still goes,
  // or it would show through the animation's transparent parts.
  return (
    <span
      role="img"
      aria-label={label}
      aria-busy={!loaded}
      className="relative max-w-full"
      // Never taller than the recording: scaling it up would blur it. Shifted so the Digimon's body,
      // not the middle of the picture, stands over the middle of the circle.
      style={{
        height: `${size.share * 100}%`,
        maxHeight: size.height,
        aspectRatio: `${size.width} / ${size.height}`,
        transform: `translate(${((0.5 - size.centre) * 100).toFixed(1)}%, 6%)`,
      }}
    >
      {!loaded && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/digimon/anim/poster/${slug}.webp${v}`}
          alt=""
          width={size.width}
          height={size.height}
          fetchPriority="high"
          draggable={false}
          className="absolute inset-0 size-full object-contain object-bottom"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={`/digimon/anim/${slug}.webp${v}`}
        alt=""
        width={size.width}
        height={size.height}
        fetchPriority="high"
        draggable={false}
        onLoad={() => setLoaded(true)}
        className={cn(
          "absolute inset-0 z-10 size-full object-contain object-bottom transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0"
        )}
      />
    </span>
  )
}
