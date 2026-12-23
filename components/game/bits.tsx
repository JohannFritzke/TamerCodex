import Link from "next/link"
import { cn } from "@/lib/utils"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ATTRIBUTE_COLOR, ELEMENT_COLOR, contrastText, type ElementKey } from "@/lib/constants"
import type { DigimonMini } from "@/lib/view-types"

// Small building blocks used across the screens. They work in Server and Client Components.

const initials = (name: string) => name.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 2).toUpperCase()

/** Digimon avatar: initials on the Digimon's own color, until we have images */
export function DigimonAvatar({
  digimon,
  size = 32,
  className,
}: {
  digimon: Pick<DigimonMini, "name" | "color">
  size?: number
  className?: string
}) {
  return (
    <Avatar className={cn("shrink-0", className)} style={{ width: size, height: size }} aria-hidden>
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

export function Dot({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ background: color }}
    />
  )
}

export const ElementDot = ({ element, className }: { element: string | null; className?: string }) => (
  <Dot color={element ? ELEMENT_COLOR[element as ElementKey] : "#52525b"} className={className} />
)

export function AttributeBadge({ attr, name }: { attr: number; name: string }) {
  return (
    <Badge variant="outline">
      <Dot color={ATTRIBUTE_COLOR[attr] ?? "#888"} />
      {name}
    </Badge>
  )
}

export function ElementBadge({ element, name }: { element: string; name: string }) {
  return (
    <Badge variant="outline">
      <ElementDot element={element} />
      {name}
    </Badge>
  )
}

/** Damage multiplier symbol: ◎ 2x · ○ 1.5x · – 1x · △ 0.5x · × immune */
const MULT: Record<string, { sym: string; className: string }> = {
  "2": { sym: "◎", className: "bg-destructive/20 text-destructive" },
  "1.5": { sym: "○", className: "bg-destructive/10 text-destructive" },
  "1": { sym: "–", className: "text-muted-foreground" },
  "0.5": { sym: "△", className: "bg-primary/15 text-primary" },
  "0": { sym: "×", className: "bg-primary text-primary-foreground" },
}
export const multiplierSymbol = (value: number) => (MULT[String(value)] ?? MULT["1"]).sym

export function Multiplier({ value, className }: { value: number; className?: string }) {
  const m = MULT[String(value)] ?? MULT["1"]
  return (
    <span
      title={`${value}x`}
      className={cn(
        "inline-flex h-6 min-w-8 items-center justify-center rounded-md border px-1.5 text-xs font-semibold",
        m.className,
        className
      )}
    >
      {m.sym}
    </span>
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
