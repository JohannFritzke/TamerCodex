import Link from "next/link"
import { cn } from "@/lib/utils"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ATTRIBUTE_COLOR, contrastText } from "@/lib/constants"
import type { DigimonMini } from "@/lib/view-types"

// Small building blocks used across the screens. They work in Server and Client Components.

const initials = (name: string) => name.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 2).toUpperCase()

/** Paths of the images extracted by `npm run data:images` */
export const artUrl = (slug: string, size: 160 | 512 = 160) => `/digimon/art/${size}/${slug}.webp`
export const dotUrl = (slug: string) => `/digimon/dot/${slug}.png`
/** In-game profile portrait (npm run data:images): 512px, or 96px for small avatars */
export const portraitUrl = (slug: string, size: 96 | 512 = 96) => `/digimon/icon/${size}/${slug}.webp`
/** Attribute icons extracted by `npm run data:icons` (128px, white on transparent) */
export const attributeIconUrl = (attr: number) => `/digimon/icon/attribute/${attr}.png`
export const elementIconUrl = (element: string) => `/digimon/icon/element/${element}.png`

/**
 * Digimon avatar: the in-game profile portrait filling the circle; without one, the official art on
 * a tint of its color; initials while it loads or when there is neither
 */
export function DigimonAvatar({
  digimon,
  size = 32,
  className,
}: {
  digimon: Pick<DigimonMini, "name" | "color"> & Partial<Pick<DigimonMini, "slug" | "art" | "icon">>
  size?: number
  className?: string
}) {
  const hasIcon = Boolean(digimon.icon && digimon.slug)
  const hasArt = !hasIcon && Boolean(digimon.art && digimon.slug)
  return (
    <Avatar
      className={cn("shrink-0", className)}
      style={{ width: size, height: size, background: hasIcon || hasArt ? `${digimon.color}33` : undefined }}
      aria-hidden
    >
      {hasIcon && (
        <AvatarImage
          src={portraitUrl(digimon.slug!, size > 48 ? 512 : 96)}
          alt=""
          loading="lazy"
          draggable={false}
          className="object-cover"
        />
      )}
      {hasArt && (
        <AvatarImage src={artUrl(digimon.slug!)} alt="" loading="lazy" className="scale-110 object-contain p-[6%]" />
      )}
      <AvatarFallback
        className="font-semibold"
        style={{
          background: digimon.color,
          color: contrastText(digimon.color),
          fontSize: Math.round(size * 0.36),
        }}
      >
        {initials(digimon.name)}
      </AvatarFallback>
    </Avatar>
  )
}

/**
 * The in-game profile portrait in its frame (DESIGN.md): the game's art is cropped at the square's
 * edge, so it sits in a rounded tile instead of floating on the page.
 */
export function Portrait({
  slug,
  size,
  radius,
  className,
}: {
  slug: string
  size: number
  /** Corner radius in px; about a fifth of the size by default */
  radius?: number
  className?: string
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static file, already sized
    <img
      src={portraitUrl(slug, size > 96 ? 512 : 96)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      draggable={false}
      className={cn("portrait-frame shrink-0 object-cover select-none", className)}
      style={{ width: size, height: size, borderRadius: radius ?? Math.round(size / 4.5) }}
    />
  )
}

/**
 * The game's pixel sprite (2x2 frames of 16px), alternating the two idle frames
 * like a virtual pet. Scaled with pixelated rendering; still when the user prefers less motion.
 */
export function DotSprite({ slug, size = 64, className }: { slug: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block animate-[dot-idle_1s_steps(1)_infinite] motion-reduce:animate-none", className)}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${dotUrl(slug)})`,
        backgroundSize: "200% 200%",
        imageRendering: "pixelated",
      }}
    />
  )
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ background: color }}
    />
  )
}

/**
 * The game's attribute icon (Vaccine, Data, Virus…), painted in the attribute's color like in the game.
 * The 128px PNG is a mask, so it stays sharp at any size and on both themes.
 */
export function AttributeIcon({ attr, className }: { attr: number; className?: string }) {
  const url = `url(${attributeIconUrl(attr)})`
  return (
    <span
      aria-hidden
      className={cn("inline-block size-4 shrink-0 mask-contain mask-center mask-no-repeat", className)}
      style={{ background: ATTRIBUTE_COLOR[attr] ?? "#888", maskImage: url, WebkitMaskImage: url }}
    />
  )
}

/**
 * The game's element icon (full color, 128px), shown small; a gray dot when a skill has no element.
 * Default 14px; pass a size class to change it.
 */
export function ElementIcon({ element, className }: { element: string | null; className?: string }) {
  if (!element) return <Dot color="#52525b" className={className} />
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static icon, no optimization needed
    <img
      src={elementIconUrl(element)}
      alt=""
      aria-hidden
      draggable={false}
      loading="lazy"
      className={cn("inline-block size-3.5 shrink-0 object-contain", className)}
    />
  )
}

export function AttributeBadge({ attr, name }: { attr: number; name: string }) {
  return (
    <Badge variant="outline">
      <AttributeIcon attr={attr} />
      {name}
    </Badge>
  )
}

export function ElementBadge({ element, name }: { element: string; name: string }) {
  return (
    <Badge variant="outline">
      <ElementIcon element={element} />
      {name}
    </Badge>
  )
}

/** Damage multiplier symbol: ◎ 2x · ○ 1.5x · – 1x · △ 0.5x · × immune */
const MULT: Record<string, { sym: string; variant: "destructive" | "outline" | "ghost" | "secondary" | "default" }> = {
  "2": { sym: "◎", variant: "destructive" },
  "1.5": { sym: "○", variant: "outline" },
  "1": { sym: "–", variant: "ghost" },
  "0.5": { sym: "△", variant: "secondary" },
  "0": { sym: "×", variant: "default" },
}
export const multiplierSymbol = (value: number) => (MULT[String(value)] ?? MULT["1"]).sym

export function Multiplier({ value, className }: { value: number; className?: string }) {
  const m = MULT[String(value)] ?? MULT["1"]
  return (
    <Badge
      variant={m.variant}
      title={`${value}x`}
      className={cn("min-w-8 text-xs", value === 1.5 && "text-destructive", value === 1 && "text-muted-foreground", className)}
    >
      {m.sym}
    </Badge>
  )
}

/** Link to a Digimon page with its avatar */
export function DigimonLink({
  digimon,
  locale,
  size = 24,
  className,
}: {
  digimon: DigimonMini
  locale: string
  size?: number
  className?: string
}) {
  return (
    <Link
      href={`/${locale}/digimon/${digimon.slug}`}
      className={cn(
        "inline-flex items-center gap-2 rounded-md py-0.5 pr-2 pl-0.5 font-medium hover:bg-muted",
        className
      )}
    >
      <DigimonAvatar digimon={digimon} size={size} />
      <span className="truncate">{digimon.name}</span>
    </Link>
  )
}
