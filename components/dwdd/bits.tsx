import Link from "next/link"
import {
  BirdIcon,
  BugIcon,
  CircleIcon,
  CogIcon,
  FishIcon,
  FlameIcon,
  type LucideIcon,
  PawPrintIcon,
  SkullIcon,
  SparklesIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_SPECIES_COLOR,
  DW_STAGE_HEIGHT,
  dwFaceUrl,
  dwSpriteUrl,
  type Body,
  type DwStage,
  type DwRequirement,
  type DwMini,
  type DwVersion,
} from "@/lib/dwdd-types"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// Small pieces of the Dawn/Dusk screens. They work in Server and Client Components.

/** The battle sprite still, pixel for pixel: whole-number scales stay sharp */
export function DwSprite({
  id,
  w,
  h,
  scale = 1,
  className,
  style,
}: {
  id: number
  w: number
  h: number
  scale?: number
  className?: string
  style?: React.CSSProperties
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, nothing to optimize
    <img
      src={dwSpriteUrl(id)}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      width={w * scale}
      height={h * scale}
      style={{ width: w * scale, height: h * scale, ...style }}
      className={cn("shrink-0 [image-rendering:pixelated] select-none", className)}
    />
  )
}

/** The Digimon's face icon from the game's menus: 32 px native, or the 2× upscale at 64 px (or 48) */
export function DwFace({ id, size = 32, className }: { id: number; size?: 32 | 48 | 64; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, nothing to optimize
    <img
      src={dwFaceUrl(id, size > 32 ? 2 : 1)}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      width={size}
      height={size}
      className={cn("shrink-0 [image-rendering:pixelated] select-none", className)}
    />
  )
}

/** A Digimon as a card: its face, name and stage, linking to its page */
export function FaceCard({
  d,
  locale,
  t,
  className,
}: {
  d: DwMini
  locale: Locale
  t: Dictionary
  className?: string
}) {
  return (
    <Link
      href={`/${locale}/dawn-dusk/${d.slug}`}
      className={cn(
        "grid justify-items-center gap-1.5 rounded-xl border border-border bg-[#1a1e27] px-1.5 pt-3 pb-2.5 text-center transition-colors outline-none hover:border-primary/60 hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <DwFace id={d.id} size={64} />
      <span className="w-full truncate text-[13px] font-semibold">{d.name}</span>
      <span className="text-xs text-muted-foreground">{t.dw.stages[d.stage]}</span>
    </Link>
  )
}

/**
 * The sprite in a square box (list tiles, map cards), cut to its idle body, all about the same
 * size
 */
export function DwSpriteBox({
  id,
  w,
  h,
  body,
  box,
  stage,
  boost = 1,
  className,
}: {
  id: number
  w: number
  h: number
  body: Body
  box: number
  /** Manual size correction (data/manual/dwdd-sizes.json), as a factor */
  boost?: number
  /** Its stage sets how much of the box it fills: a baby small, a Mega big */
  stage?: DwStage
  className?: string
}) {
  const [x0, y0, x1, y1] = body
  // As tall as its stage's share of the box. The scale is rounded to a whole number, so every sprite
  // pixel stays the same size (a fraction like 1.4× stretches some pixel rows and not others), and
  // only drops below 1× when the sprite is bigger than the box at its own size
  const fill = Math.min(1, (stage ? DW_STAGE_HEIGHT[stage].box : 0.85) * boost)
  const bw = x1 - x0
  const bh = y1 - y0
  let s = Math.max(1, Math.round((box * fill) / bh))
  while (s > 1 && (s * bh > box || s * bw > box)) s--
  const shrink = s * bh > box || s * bw > box
  if (shrink) s = Math.min(box / bh, box / bw)
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-end justify-center overflow-hidden", className)}
      style={{ width: box, height: box }}
    >
      <span className="relative overflow-hidden" style={{ width: bw * s, height: bh * s }}>
        <DwSprite
          id={id}
          w={Math.round(w * s)}
          h={Math.round(h * s)}
          className={cn("absolute max-w-none", shrink && "[image-rendering:auto]")}
          style={{ left: -x0 * s, top: -y0 * s }}
        />
      </span>
    </span>
  )
}

/** The sun of Dawn and the moon of Dusk, drawn for the site */
export function VersionGlyph({ version, className }: { version: DwVersion; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={cn("size-3.5 shrink-0", version === "dawn" ? "text-dawn" : "text-dusk", className)}
    >
      {version === "dawn" ? (
        <>
          <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
          <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </>
      ) : (
        <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" stroke="none" />
      )}
    </svg>
  )
}

/** The version mark of a version exclusive, with its name for the mouse and screen readers */
export function VersionIcon({
  version,
  t,
  className,
}: {
  version: DwVersion | null
  t: Dictionary
  className?: string
}) {
  if (!version) return null
  const label = fmt(t.dw.version.icon, { version: t.dw.version[version] })
  return (
    <span role="img" aria-label={label} title={label} className={cn("flex shrink-0", className)}>
      <VersionGlyph version={version} />
    </span>
  )
}

/** One Lucide icon per species (the game only has colours and three-letter tags). Dark and Holy
 * keep clear of the sun and moon, which mark the version exclusives */
const SPECIES_ICON: Record<string, LucideIcon> = {
  dragon: FlameIcon,
  beast: PawPrintIcon,
  aquan: FishIcon,
  bird: BirdIcon,
  insectPlant: BugIcon,
  machine: CogIcon,
  dark: SkullIcon,
  holy: SparklesIcon,
}

/** A Digimon's species: its icon, in the species colour */
export function SpeciesIcon({ species, className }: { species: string; className?: string }) {
  const Icon = SPECIES_ICON[species] ?? CircleIcon
  return (
    <Icon
      aria-hidden
      strokeWidth={2.25}
      className={cn("size-[18px] shrink-0", className)}
      style={{ color: DW_SPECIES_COLOR[species] ?? DW_SPECIES_COLOR.unknown }}
    />
  )
}

const EXP = /^(.*)Exp$/

/** An evolution or fusion condition as text: "Nv 37", "EXP Trevas 6.500", "Amizade 90%" */
export function requirementText(
  r: DwRequirement,
  t: Dictionary,
  locale: Locale,
  nameOf: (id: number) => string
) {
  const n = new Intl.NumberFormat(htmlLang[locale]).format(r.value)
  const w = t.dw
  if (r.kind === "level") return fmt(w.req.level, { n })
  if (r.kind === "friendship") return fmt(w.req.friendship, { n })
  if (r.kind === "speciesExp") return fmt(w.req.speciesExp, { n })
  if (r.kind === "partyDigimon") return fmt(w.req.partyDigimon, { name: nameOf(r.value) })
  const exp = EXP.exec(r.kind)
  if (exp) {
    const species = w.speciesNames[exp[1] as keyof typeof w.speciesNames] ?? exp[1]
    return fmt(w.req.exp, { species, n })
  }
  const stat = w.stats[r.kind as keyof typeof w.stats]
  return stat ? fmt(w.req.stat, { stat, n }) : `${r.kind} ${n}`
}

/** "befriended" is not understood yet (it points at odd Digimon), so it is left out */
export const shownRequirements = (rq: DwRequirement[]) => rq.filter((r) => r.kind !== "befriended")

/** The conditions as small badges, or "No requirements" */
export function Requirements({
  rq,
  egg,
  t,
  locale,
  nameOf,
  className,
}: {
  rq: DwRequirement[]
  egg?: string
  t: Dictionary
  locale: Locale
  nameOf: (id: number) => string
  className?: string
}) {
  const list = shownRequirements(rq)
  if (!list.length && !egg)
    return <span className={cn("text-xs text-muted-foreground", className)}>{t.dw.req.none}</span>
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {egg && <Badge variant="outline">{fmt(t.dw.req.egg, { item: egg })}</Badge>}
      {list.map((r, i) => (
        <Badge key={i} variant="secondary" className="tabular-nums">
          {requirementText(r, t, locale, nameOf)}
        </Badge>
      ))}
    </span>
  )
}
