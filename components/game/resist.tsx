"use client"

import {
  CircleDotIcon,
  CircleIcon,
  MinusIcon,
  TriangleIcon,
  XIcon,
} from "lucide-react"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * The resistance seals both games share. mult reads like Time Stranger's own table: above 1 it
 * resists (sky ◎, ○), 1 is normal (–), below 1 it is weak (rose △), 0 is × (Time Stranger only).
 */
export function ResistRow({
  title,
  wide,
  children,
}: {
  title: string
  /** Spread the seals over the whole width, bigger (a page with one row of them) */
  wide?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "grid min-w-0 content-start gap-1.5",
        wide && "w-full gap-2"
      )}
    >
      <span className="justify-self-start rounded bg-[#1f2430] px-2 py-0.5 text-[13px] text-[#dfe4ee]">
        {title}
      </span>
      <div
        className={cn(
          "flex flex-wrap gap-0.5",
          wide && "grid auto-cols-fr grid-flow-col gap-1.5"
        )}
      >
        {children}
      </div>
    </div>
  )
}

/** The game's multiplier marks, drawn as icons so they stay legible: ◎ 2x, ○ 1.5x, – 1x, △ 0.5x, × 0x */
function MultiplierMark({ mult }: { mult: number }) {
  const Icon =
    mult >= 2
      ? CircleDotIcon
      : mult > 1
        ? CircleIcon
        : mult === 0
          ? XIcon
          : mult < 1
            ? TriangleIcon
            : MinusIcon
  return <Icon aria-hidden className="size-3" strokeWidth={3} />
}

export function ResistIcon({
  label,
  mult,
  tip,
  wide,
  children,
}: {
  label: string
  /** Bigger, for a row that spans the whole width */
  wide?: boolean
  mult: number
  /** What the tooltip says; "Fire: 2x" when left out */
  tip?: string
  children: React.ReactNode
}) {
  const text = tip ?? `${label}: ${mult}x`
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "grid w-6 justify-items-center gap-[3px]",
              wide && "w-full gap-1.5 rounded-md bg-[#1f2430] px-1.5 py-2"
            )}
          />
        }
        aria-label={text}
      >
        <span
          className={cn(
            "grid size-[18px] place-items-center",
            wide && "size-6 *:size-6!"
          )}
        >
          {children}
        </span>
        {/* The multiplier as a small coloured seal: sky for resist, rose for weak */}
        <span
          className={cn(
            "grid h-3.5 w-full place-items-center rounded-[3px]",
            wide && "h-[18px] [&>svg]:size-3.5",
            mult > 1
              ? "bg-sky-400/18 text-sky-300"
              : mult < 1
                ? "bg-rose-500/18 text-rose-300"
                : "text-muted-foreground/50"
          )}
        >
          <MultiplierMark mult={mult} />
        </span>
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  )
}
