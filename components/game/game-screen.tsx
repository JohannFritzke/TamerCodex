"use client"

import {
  CircleDotIcon,
  CircleIcon,
  MinusIcon,
  TriangleIcon,
  XIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  AttributeIcon,
  DotSprite,
  ElementIcon,
  Portrait,
} from "@/components/game/bits"
import { AddToTeamButton } from "@/components/game/digimon-client"
import { AnimStage, StageScene } from "@/components/game/stage"
import { EvolutionMap } from "@/components/game/evolution-map"
import { hitsText, kindName } from "@/components/game/skill-item"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, type Locale } from "@/lib/i18n"
import type { AnimSize, SkillCardView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The Digimon page in the "Menu de jogo" look (DESIGN.md): the data column on the left, the
// Digimon on its stage on the right. On the phone the stage comes first.

export interface GameScreenDigimon {
  id: number
  slug: string
  name: string
  ja: string | null
  fg: number
  color: string
  hasDot: boolean
  /** Has the in-game profile portrait */
  hasIcon: boolean
  /** Animated idle (WebP from the DSTS Model Viewer) in /digimon/anim/, with its size in px */
  anim: AnimSize | null
  attribute: { id: number; name: string }
  generation: string
  traits: string[]
  /** hp sp atk def int spi spd */
  /** Level 1 stats, as the Field Guide shows them */
  stats: number[]
  /** Name of the DLC it comes from; null in the base game */
  pack: string | null
  attrResist: { id: number; name: string; mult: number }[]
  elemResist: { key: string; name: string; mult: number }[]
  signature: SkillCardView[]
  learned: (SkillCardView & { level: number })[]
}

interface Neighbor {
  slug: string
  name: string
  fg: number
}

/** A Digimon near this one in the Field Guide list, for the strip above the stage */
export interface ListNeighbor extends Neighbor {
  hasDot: boolean
  hasIcon: boolean
  current: boolean
}

export function GameScreen({
  d,
  prev,
  next,
  around,
  locale,
  t,
  statNames,
  statMax,
  statRecord,
  generationNames,
  elementNames,
}: {
  d: GameScreenDigimon
  prev: Neighbor | null
  next: Neighbor | null
  /** The Digimon before and after this one in the Field Guide, this one included */
  around: ListNeighbor[]
  locale: Locale
  t: Dictionary
  statNames: string[]
  /** The highest value of each stat in the game, to scale the bars */
  statMax: number[]
  /** Short stat names by key (hp, atk…), for the evolution requirements */
  statRecord: Record<string, string>
  generationNames: Record<string, string>
  elementNames: Record<string, string>
}) {
  const s = t.screen
  const router = useRouter()
  // The stat picked in the list (ATQ by default), only highlighted
  const [picked, setPicked] = useState(2)
  const stats = d.stats
  // "[Physical]", "[Magic ×2–4]": the kind, and the hits when there are several
  const skillKind = (x: SkillCardView) =>
    `[${kindName(t, x.kind)}${x.hits && x.hits[1] > 1 ? ` ×${hitsText(x.hits)}` : ""}]`
  const href = (slug: string) => `/${locale}/digimon/${slug}`
  const currentAt = around.findIndex((n) => n.current)

  // Keyboard like the game: arrows browse the Field Guide, X goes back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, [role=dialog], [contenteditable=true]"))
        return
      const key = e.key.toLowerCase()
      if (key === "arrowleft" && prev) router.push(href(prev.slug))
      else if (key === "arrowright" && next) router.push(href(next.slug))
      else if (key === "x") router.push(`/${locale}/digimon`)
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // href only depends on locale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prev, next, locale, router])

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:pb-6 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6">
      {/* The stage: first on the phone, on the right (and kept in view) on a large screen */}
      <div className="relative grid gap-3 lg:sticky lg:top-[calc(3.5rem+1.5rem)] lg:order-2 lg:h-[calc(100svh-3.5rem-1px-3rem)] lg:min-h-[560px] lg:self-start">
        <StageScene
          aria-label={d.name}
          className="h-[340px] sm:h-[420px] lg:h-full"
        >
          {/* The Digimon before and after this one in the Field Guide list */}
          <nav
            aria-label={s.browse}
            className="absolute top-3 left-3 z-10 flex items-center gap-1 lg:top-3.5 lg:left-3.5"
          >
            {around.map((n, i) => {
              // The phone shows two on each side
              const far = Math.abs(i - currentAt) > 2
              return (
                <span
                  key={n.slug}
                  className={cn(
                    "flex items-center gap-1",
                    far && "max-sm:hidden"
                  )}
                >
                  {i > 0 && (
                    <span
                      aria-hidden
                      className={cn(
                        "text-muted-foreground/50",
                        Math.abs(i - 1 - currentAt) > 2 && "max-sm:hidden"
                      )}
                    >
                      -
                    </span>
                  )}
                  <Link
                    href={href(n.slug)}
                    title={`${String(n.fg).padStart(3, "0")} ${n.name}`}
                    aria-label={n.name}
                    aria-current={n.current ? "page" : undefined}
                    className={cn(
                      "grid size-11 place-items-center rounded-lg transition-colors hover:bg-accent",
                      n.current &&
                        "bg-accent outline-1 -outline-offset-1 outline-primary outline-dashed"
                    )}
                  >
                    {n.hasIcon ? (
                      <Portrait
                        slug={n.slug}
                        size={36}
                        radius={8}
                        className={cn(!n.current && "opacity-80")}
                      />
                    ) : n.hasDot ? (
                      <DotSprite slug={n.slug} size={36} />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        {n.fg}
                      </span>
                    )}
                  </Link>
                </span>
              )
            })}
          </nav>

          {/* Just to look at: the Digimon can't be dragged, selected or saved */}
          <div className="pointer-events-none absolute inset-x-0 top-16 bottom-6 flex items-end justify-center select-none lg:bottom-12">
            {d.anim ? (
              <AnimStage
                key={d.slug}
                slug={d.slug}
                size={d.anim}
                label={d.name}
              />
            ) : (
              d.hasDot && (
                <DotSprite
                  slug={d.slug}
                  size={200}
                  className="relative z-10 animate-[dot-idle_1s_steps(1)_infinite,digi-float_4.5s_ease-in-out_infinite] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] motion-reduce:animate-none"
                />
              )
            )}
          </div>
        </StageScene>

        <div className="grid grid-cols-2 gap-2 *:h-11 lg:absolute lg:top-4 lg:right-4 lg:z-10 lg:flex lg:*:h-[38px]">
          <EvolutionMap
            rootId={d.id}
            locale={locale}
            t={t}
            statNames={statRecord}
            generationNames={generationNames}
          />
          <AddToTeamButton id={d.id} t={t} />
        </div>
      </div>

      {/* The data column */}
      <div className="flex min-w-0 flex-col gap-[22px] lg:order-1">
        <header className="grid gap-2">
          <h1 className="flex flex-wrap items-center gap-3 text-[34px] leading-[1.05] font-bold tracking-[-0.025em] sm:text-[46px]">
            {d.name}
            {d.pack && (
              <DlcBadge label={s.dlc} text={fmt(s.dlcFrom, { pack: d.pack })} />
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">
              {fmt(s.number, { n: String(d.fg).padStart(3, "0") })}
            </span>
            <Pill>
              <AttributeIcon attr={d.attribute.id} className="size-3.5" />
              {d.attribute.name}
            </Pill>
            <Pill>{d.generation}</Pill>
            {d.traits[0] && <Pill>{d.traits[0]}</Pill>}
            {d.ja && <span lang="ja">{d.ja}</span>}
          </div>
        </header>

        <section className="grid gap-2.5">
          <SectionTitle title={s.status} aside={fmt(s.levelN, { n: 1 })} />
          <div className="grid grid-cols-2 gap-x-[18px] text-sm tabular-nums">
            <div className="grid content-start gap-2.5">
              <PoolBar label={statNames[0]} value={stats[0]} tone="hp" />
              <PoolBar label={statNames[1]} value={stats[1]} tone="sp" />
            </div>
            <div className="grid content-start border-l border-track pl-2.5">
              {statNames.slice(2).map((n, i) => {
                const on = picked === i + 2
                return (
                  <Button
                    key={n}
                    variant="ghost"
                    aria-pressed={on}
                    onClick={() => setPicked(i + 2)}
                    className={cn(
                      "grid h-7 grid-cols-[12px_32px_minmax(0,1fr)_34px] items-center gap-2 rounded-md px-2 text-left text-sm font-normal max-sm:h-10",
                      on && "bg-primary/14 hover:bg-primary/18"
                    )}
                  >
                    <Caret on={on} />
                    <span
                      className={cn(
                        "font-medium",
                        on ? "text-white" : "text-muted-foreground"
                      )}
                    >
                      {n}
                    </span>
                    <StatTrack
                      value={(stats[i + 2] / statMax[i + 2]) * 100}
                      label={n}
                      on={on}
                    />
                    <span
                      className={cn(
                        "text-right font-semibold",
                        on && "text-primary"
                      )}
                    >
                      {stats[i + 2].toLocaleString(locale)}
                    </span>
                  </Button>
                )
              })}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-x-[18px] gap-y-3">
          <ResistRow title={s.attrResist}>
            {d.attrResist.map((a) => (
              <ResistIcon key={a.name} label={a.name} mult={a.mult}>
                <AttributeIcon attr={a.id} className="size-[18px]" />
              </ResistIcon>
            ))}
          </ResistRow>
          <ResistRow title={s.elemResist}>
            {d.elemResist.map((e) => (
              <ResistIcon key={e.key} label={e.name} mult={e.mult}>
                <ElementIcon element={e.key} className="size-[18px]" />
              </ResistIcon>
            ))}
          </ResistRow>
        </div>

        <section className="grid gap-1">
          {d.signature.length > 0 && (
            <>
              <SectionTitle title={s.special} aside={statNames[1]} />
              {d.signature.map((x) => (
                <SkillRow
                  key={x.id}
                  skill={x}
                  kind={skillKind(x)}
                  elementNames={elementNames}
                />
              ))}
            </>
          )}
          {d.learned.length > 0 && (
            <>
              <SectionTitle
                title={s.learned}
                aside={statNames[1]}
                className={cn(d.signature.length > 0 && "mt-2.5")}
              />
              {d.learned.map((x) => (
                <SkillRow
                  key={`${x.id}-${x.level}`}
                  skill={x}
                  level={fmt(t.digimon.level, { n: x.level })}
                  kind={skillKind(x)}
                  elementNames={elementNames}
                />
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

function SectionTitle({
  title,
  aside,
  className,
}: {
  title: string
  aside?: string
  className?: string
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-2", className)}>
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {aside && (
        <span className="text-[13px] text-muted-foreground">{aside}</span>
      )}
    </div>
  )
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <Badge
      variant="secondary"
      className="h-auto gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-sm font-normal text-[#dfe4ee]"
    >
      {children}
    </Badge>
  )
}

/** The small gold caret of the selected row */
function Caret({ on }: { on: boolean }) {
  return (
    <svg
      aria-hidden
      width="10"
      height="10"
      viewBox="0 0 12 12"
      className={cn(!on && "invisible")}
    >
      <path d="M3 1.5 9 6l-6 4.5z" className="fill-primary" />
    </svg>
  )
}

/** A smooth bar (DESIGN.md): 6px tall, rounded, on the track colour */
function StatTrack({
  value,
  label,
  on,
}: {
  value: number
  label: string
  /** Gold when its row is picked */
  on: boolean
}) {
  return (
    <Progress
      value={Math.min(100, value)}
      aria-label={label}
      className={cn(
        "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
        on
          ? "**:data-[slot=progress-indicator]:bg-primary"
          : "**:data-[slot=progress-indicator]:bg-foreground/75"
      )}
    />
  )
}

/** PV or PE: the full pool at level 1 */
function PoolBar({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: "hp" | "sp"
}) {
  return (
    <div className="grid gap-[5px]">
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">
          {value.toLocaleString()} / {value.toLocaleString()}
        </span>
      </div>
      <Progress
        value={100}
        aria-label={label}
        className={cn(
          "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
          tone === "hp"
            ? "**:data-[slot=progress-indicator]:bg-hp"
            : "**:data-[slot=progress-indicator]:bg-sp"
        )}
      />
    </div>
  )
}

/**
 * "DLC" next to the name; which DLC shows on hover, and a click pins it open until another click,
 * a click outside or Escape
 */
function DlcBadge({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={(next, details) => {
        if (details.reason === "trigger-press") {
          // Click: pin it (even if hovering opened it), or unpin and close
          const pin = !pinned
          setPinned(pin)
          setOpen(pin)
          return
        }
        // Hovering away doesn't close a pinned one
        if (
          !next &&
          pinned &&
          (details.reason === "trigger-hover" || details.reason === "focus-out")
        )
          return
        if (!next) setPinned(false)
        setOpen(next)
      }}
    >
      <PopoverTrigger
        openOnHover
        delay={100}
        render={
          <Badge
            variant="outline"
            className="shrink-0 cursor-pointer border-highlight/60 text-highlight"
          />
        }
        nativeButton={false}
      >
        {label}
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" className="w-auto text-sm">
        {text}
      </PopoverContent>
    </Popover>
  )
}

function ResistRow({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <span className="justify-self-start rounded bg-[#1f2430] px-2 py-0.5 text-[13px] text-[#dfe4ee]">
        {title}
      </span>
      <div className="flex flex-wrap gap-0.5">{children}</div>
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

function ResistIcon({
  label,
  mult,
  children,
}: {
  label: string
  mult: number
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="grid w-6 justify-items-center gap-[3px]" />}
        aria-label={`${label}: ${mult}x`}
      >
        <span className="grid size-[18px] place-items-center">{children}</span>
        {/* The multiplier as a small coloured seal: sky for resist, rose for weak */}
        <span
          className={cn(
            "grid h-3.5 w-full place-items-center rounded-[3px]",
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
      <TooltipContent>
        {label}: {mult}x
      </TooltipContent>
    </Tooltip>
  )
}

/** A skill of the list; its description shows on hover or focus */
function SkillRow({
  skill,
  level,
  kind,
  elementNames,
}: {
  skill: SkillCardView
  level?: string
  /** "[Physical ×2–4]" */
  kind: string
  elementNames: Record<string, string>
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            className="h-[30px] justify-between gap-2 rounded-md px-2 text-sm font-normal max-sm:h-11"
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          <ElementIcon
            element={skill.element}
            className={skill.element ? "size-4" : "mx-1 size-2"}
          />
          <span className="truncate">{skill.name}</span>
          {level && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {level}
            </span>
          )}
          <span className="shrink-0 text-xs text-muted-foreground">{kind}</span>
        </span>
        <span className="font-semibold tabular-nums">{skill.sp}</span>
      </TooltipTrigger>
      <TooltipContent
        side="right"
        className="max-w-sm flex-col items-start gap-1"
      >
        <p className="font-medium">
          {skill.name}
          {skill.element && ` · ${elementNames[skill.element]}`}
          {skill.power ? ` · ${skill.power}` : ""}
        </p>
        <p className="whitespace-pre-line">{skill.text}</p>
      </TooltipContent>
    </Tooltip>
  )
}
