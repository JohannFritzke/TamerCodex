"use client"

import { PaletteIcon } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

/**
 * The site palettes, all after Millenniummon (60·30·10). Each lists its 60, 30 and 10 colors for the
 * swatch; the full tokens are in app/globals.css under [data-theme="<id>"]. The first is the default.
 */
export const PALETTES = [
  { id: "grafite", colors: ["#1f222b", "#6f80d8", "#f2c94c"] },
  { id: "nevoa", colors: ["#eceff5", "#4b5cb8", "#f0b92b"] },
  { id: "aco", colors: ["#3d424e", "#22242c", "#f5cf3c"] },
  { id: "pergaminho", colors: ["#f4f1ea", "#5b4ea6", "#cf2f3f"] },
  { id: "violeta", colors: ["#2c2a3c", "#f2c94c", "#e0344a"] },
] as const
export type PaletteId = (typeof PALETTES)[number]["id"]
export const PALETTE_IDS = PALETTES.map((p) => p.id)

/** 60 · 30 · 10 in one small swatch, sized like the share each color takes */
function Swatch({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex h-4 w-10 shrink-0 overflow-hidden rounded-sm ring-1 ring-foreground/15">
      <span className="w-[60%]" style={{ background: colors[0] }} />
      <span className="w-[30%]" style={{ background: colors[1] }} />
      <span className="w-[10%]" style={{ background: colors[2] }} />
    </span>
  )
}

export function PaletteMenu({ labels }: { labels: { title: string; names: Record<PaletteId, string> } }) {
  const { theme, setTheme } = useTheme()
  // The list renders only when the menu opens, in the browser, so the stored palette is known by then
  const current = theme && PALETTE_IDS.includes(theme as PaletteId) ? theme : PALETTES[0].id

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={labels.title} title={labels.title} />}>
        <PaletteIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{labels.title}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={current} onValueChange={(v) => setTheme(String(v))}>
            {PALETTES.map((p) => (
              <DropdownMenuRadioItem key={p.id} value={p.id} className="gap-3">
                <Swatch colors={p.colors} />
                {labels.names[p.id]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
