"use client"

import { CircleDotIcon, CircleIcon, MinusIcon, TriangleIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AttributeIcon, DotSprite, dotUrl, ElementIcon, portraitUrl } from "@/components/game/bits"
import { AddToTeamButton } from "@/components/game/digimon-client"
import { EvolutionMap } from "@/components/game/evolution-map"
import { hitsText, kindName } from "@/components/game/skill-item"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, type Locale } from "@/lib/i18n"
import type { SkillCardView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The Digimon screen of the Digivice, rebuilt for the web (Digimon page v2): the info panel on
// the left, the Digimon on its stage on the right.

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
  anim: { width: number; height: number; centre: number; version: string; share: number } | null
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
  profile: string
}

interface Neighbor {
  slug: string
  name: string
  fg: number
}

/** A Digimon near this one in the Field Guide list, for the strip above the stage */
export interface ListNeighbor extends Neighbor {
  hasDot: boolean
  current: boolean
}

/** Learned skills shown before "show all" */
const LEARNED_PREVIEW = 5
/** …and on a short window (up to 840px tall) */
const LEARNED_PREVIEW_SHORT = 3
const SHORT_HIDDEN = "[@media(max-height:840px)]:hidden"
const SHORT_ONLY = "hidden [@media(max-height:840px)]:inline-flex"

export function GameScreen({
  d,
  prev,
  next,
  around,
  locale,
  t,
  statNames,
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
  /** Short stat names by key (hp, atk…), for the evolution requirements */
  statRecord: Record<string, string>
  generationNames: Record<string, string>
  elementNames: Record<string, string>
}) {
  const s = t.screen
  const router = useRouter()
  const [allLearned, setAllLearned] = useState(false)
  const stats = d.stats
  // "[Physical]", "[Magic ×2–4]": the kind, and the hits when there are several
  const skillKind = (x: SkillCardView) =>
    `[${kindName(t, x.kind)}${x.hits && x.hits[1] > 1 ? ` ×${hitsText(x.hits)}` : ""}]`
  const learned = allLearned ? d.learned : d.learned.slice(0, LEARNED_PREVIEW)
  const href = (slug: string) => `/${locale}/digimon/${slug}`

  // Keyboard like the game: arrows browse the Field Guide, X goes back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, [role=dialog], [contenteditable=true]")) return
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

  const [first, ...restTitle] = s.title

  return (
    <div className="game-screen relative isolate flex min-h-[calc(100svh-3.5rem-1px)] flex-col overflow-hidden bg-background text-foreground lg:[@media(min-height:800px)]:h-[calc(100svh-3.5rem-1px)]">
      {/* Scene: dark room, drifting data particles, floor rings under the Digimon */}
      <div aria-hidden className="game-particles pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(ellipse 60% 55% at 68% 45%, ${d.color}30, transparent 70%), radial-gradient(ellipse at 70% 100%, color-mix(in oklab, var(--brand) 18%, transparent) 0%, transparent 60%)`,
        }}
      />

      {/* On a large screen everything fits the window, without scrolling; the profile gives up room first.
          Below 800px of height that can't fit, so the screen grows and the page scrolls instead of the panel */}
      <div className="grid flex-1 gap-6 p-4 sm:p-6 lg:min-h-0 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-6 lg:p-6">
        {/* ── Left: the info panel ───────────────────────────── */}
        <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">
          <h1 className="flex items-center gap-3 font-heading text-4xl font-semibold tracking-tight">
            <span aria-hidden className="h-9 w-1 bg-brand" />
            <span>
              <span className="text-highlight">{first}</span>
              {restTitle.join("")}
            </span>
          </h1>

          <section
            className={cn(
              "relative flex flex-1 flex-col gap-2 bg-card p-4 pt-3 text-card-foreground shadow-xl ring-1 ring-border [clip-path:polygon(0_0,calc(100%-18px)_0,100%_18px,100%_100%,0_100%)] lg:min-h-0",
              // Never scrolls; only the whole list of learned skills, once opened, may need to
              allLearned ? "lg:overflow-y-auto" : "lg:overflow-hidden"
            )}
          >
            {/* Header: portrait, name, level */}
            <div className="flex items-center gap-3">
              <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand/30 to-brand/5 ring-2 ring-brand ring-offset-4 ring-offset-card">
                {/* The in-game profile portrait; the pixel sprite for the few without one */}
                {d.hasIcon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={portraitUrl(d.slug, 512)}
                    alt=""
                    width={80}
                    height={80}
                    draggable={false}
                    className="size-full object-cover select-none"
                  />
                ) : (
                  d.hasDot && <DotSprite slug={d.slug} size={60} />
                )}
              </div>
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-heading text-3xl font-medium">{d.name}</span>
                  {d.pack && <DlcBadge label={s.dlc} text={fmt(s.dlcFrom, { pack: d.pack })} />}
                </span>
                <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                  <AttributeIcon attr={d.attribute.id} className="size-4" />
                  {[`Digimon ${d.attribute.name}`, d.traits[0], d.generation].filter(Boolean).join(" / ")}
                </span>
              </div>
              <div className="grid shrink-0 justify-items-end leading-none">
                <span className="text-sm font-medium text-muted-foreground">{s.level}</span>
                <span className="font-heading text-4xl font-semibold text-highlight tabular-nums">1</span>
                <span className="text-xs text-muted-foreground">/99</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-5 text-sm tabular-nums">
              <div className="grid content-start gap-1.5">
                <Bar label={statNames[0]} value={stats[0]} tone="hp" />
                <Bar label={statNames[1]} value={stats[1]} tone="sp" />
              </div>
              <div className="grid content-start gap-0.5 border-l border-border pl-4">
                {statNames.slice(2).map((n, i) => (
                  <div key={n} className="flex items-baseline justify-between">
                    <span className="text-muted-foreground">{n}</span>
                    <span>{stats[i + 2].toLocaleString(locale)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
              <ResistRow title={s.attrResist}>
                {d.attrResist.map((a) => (
                  <ResistIcon key={a.name} label={a.name} mult={a.mult}>
                    <AttributeIcon attr={a.id} className="size-5" />
                  </ResistIcon>
                ))}
              </ResistRow>
              <ResistRow title={s.elemResist}>
                {d.elemResist.map((e) => (
                  <ResistIcon key={e.key} label={e.name} mult={e.mult}>
                    <ElementIcon element={e.key} className="size-5" />
                  </ResistIcon>
                ))}
              </ResistRow>
            </div>

            <SkillList title={s.special} sp={statNames[1]}>
              {d.signature.map((x) => (
                <SkillRow key={x.id} skill={x} kind={skillKind(x)} elementNames={elementNames} />
              ))}
            </SkillList>

            {d.learned.length > 0 && (
              <SkillList title={s.learned} sp={statNames[1]}>
                {learned.map((x, i) => (
                  <SkillRow
                    key={`${x.id}-${x.level}`}
                    skill={x}
                    level={fmt(t.digimon.level, { n: x.level })}
                    kind={skillKind(x)}
                    elementNames={elementNames}
                    // On a short window fewer rows show before "show all", so the panel still fits
                    className={!allLearned && i >= LEARNED_PREVIEW_SHORT ? SHORT_HIDDEN : undefined}
                  />
                ))}
                {d.learned.length > LEARNED_PREVIEW_SHORT && (
                  <Button
                    variant="link"
                    size="sm"
                    className={cn(
                      "justify-start px-2 text-highlight",
                      !allLearned && d.learned.length <= LEARNED_PREVIEW && SHORT_ONLY
                    )}
                    onClick={() => setAllLearned((v) => !v)}
                  >
                    {allLearned ? s.showLess : fmt(s.showAll, { n: d.learned.length })}
                  </Button>
                )}
              </SkillList>
            )}

            {d.profile && (
              // Takes the room left at the bottom: it shrinks (and scrolls inside) so the panel never scrolls
              <div className="mt-auto flex min-h-16 flex-col">
                <SkillList title={s.profile} className="min-h-0 grid-rows-[auto_minmax(0,1fr)]">
                  <p className="min-h-0 scroll-thin overflow-y-auto px-2 py-1 pr-3 text-xs/relaxed whitespace-pre-line text-muted-foreground">
                    {d.profile}
                  </p>
                </SkillList>
              </div>
            )}
          </section>
        </div>

        {/* ── Right: the Digimon on its stage ─ */}
        <div className="flex min-w-0 flex-col gap-4 lg:min-h-0">
          <div className="relative flex min-h-[360px] flex-1 flex-col lg:min-h-0">
            {/* The Digimon before and after this one in the Field Guide list */}
            <nav aria-label={s.browse} className="absolute top-2 left-0 z-10 flex flex-wrap items-center gap-1">
              {around.map((n, i) => (
                <span key={n.slug} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-muted-foreground/60">-</span>}
                  <Link
                    href={href(n.slug)}
                    title={`${String(n.fg).padStart(3, "0")} ${n.name}`}
                    aria-label={n.name}
                    aria-current={n.current ? "page" : undefined}
                    className={cn(
                      "grid size-11 place-items-center rounded-sm transition-colors hover:bg-muted",
                      n.current && "bg-muted outline-1 outline-brand outline-dashed"
                    )}
                  >
                    {n.hasDot ? (
                      <span
                        aria-hidden
                        className="size-9"
                        style={{
                          backgroundImage: `url(${dotUrl(n.slug)})`,
                          backgroundSize: "200% 200%",
                          imageRendering: "pixelated",
                        }}
                      />
                    ) : (
                      <span className="text-[10px] text-muted-foreground">{n.fg}</span>
                    )}
                  </Link>
                </span>
              ))}
            </nav>

            {/* Field Guide number, the big outlined digits of the in-game guide, and the Japanese name under it */}
            <div className="absolute top-0 right-0 grid justify-items-end gap-1 font-heading select-none">
              <span
                aria-hidden
                className="text-7xl leading-none font-black tracking-tighter text-transparent tabular-nums [-webkit-text-stroke:2px_color-mix(in_oklab,var(--muted-foreground)_45%,transparent)]"
              >
                {String(d.fg).padStart(3, "0")}
              </span>
              {d.ja && (
                <span lang="ja" className="text-xl font-semibold tracking-wide text-muted-foreground/70">
                  {d.ja}
                </span>
              )}
            </div>

            {/* Stage: just to look at, the Digimon can't be dragged, selected or saved */}
            <div className="pointer-events-none relative flex-1 select-none">
              <div aria-hidden className="absolute bottom-2 left-1/2 h-20 w-[min(460px,90%)] -translate-x-1/2">
                <div className="absolute inset-0 rounded-[50%] border-2 border-brand/80 shadow-[0_0_30px_color-mix(in_oklab,var(--brand)_35%,transparent)]" />
                <div className="absolute inset-[18%] rounded-[50%] border border-primary/60" />
                <div className="absolute -inset-[12%] rounded-[50%] border border-dashed border-muted-foreground/25" />
                <div className="absolute inset-[30%] rounded-[50%] bg-black/35 blur-lg dark:bg-black/60" />
              </div>
              <div className="absolute inset-x-0 top-6 bottom-10 flex items-end justify-center">
                {d.anim ? (
                  <AnimStage key={d.slug} slug={d.slug} size={d.anim} label={d.name} />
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
            </div>

            <div className="absolute right-0 bottom-0 z-10 flex flex-wrap justify-end gap-2">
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

        </div>
      </div>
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
        if (!next && pinned && (details.reason === "trigger-hover" || details.reason === "focus-out")) return
        if (!next) setPinned(false)
        setOpen(next)
      }}
    >
      <PopoverTrigger
        openOnHover
        delay={100}
        render={<Badge variant="outline" className="shrink-0 cursor-pointer border-highlight/60 text-highlight" />}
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

function Bar({ label, value, tone }: { label: string; value: number; tone: "hp" | "sp" }) {
  return (
    <div className="grid gap-0.5">
      <div className="flex items-baseline justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span>
          {value.toLocaleString()} / {value.toLocaleString()} <span className="text-muted-foreground">( 0)</span>
        </span>
      </div>
      <Progress
        value={100}
        aria-label={label}
        className={cn(
          "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-muted",
          tone === "hp"
            ? "**:data-[slot=progress-indicator]:bg-primary"
            : "**:data-[slot=progress-indicator]:bg-brand"
        )}
      />
    </div>
  )
}

function ResistRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <span className="bg-muted px-2 py-0.5 text-sm text-foreground">{title}</span>
      <div className="flex flex-wrap gap-0.5">{children}</div>
    </div>
  )
}

/** The game's multiplier marks, drawn as icons so they stay legible: ◎ 2x, ○ 1.5x, – 1x, △ 0.5x, × 0x */
function MultiplierMark({ mult }: { mult: number }) {
  const Icon = mult >= 2 ? CircleDotIcon : mult > 1 ? CircleIcon : mult === 0 ? XIcon : mult < 1 ? TriangleIcon : MinusIcon
  return <Icon aria-hidden className="size-3" strokeWidth={3} />
}

function ResistIcon({ label, mult, children }: { label: string; mult: number; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="grid w-6 justify-items-center gap-0.5" />}
        aria-label={`${label}: ${mult}x`}
      >
        <span className="grid size-5 place-items-center">{children}</span>
        {/* The multiplier as a small colored seal, so weak and strong points read at a glance */}
        <span
          className={cn(
            "grid h-3.5 w-full place-items-center rounded-sm",
            mult > 1
              ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
              : mult < 1
                ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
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

function SkillList({
  title,
  sp,
  className,
  children,
}: {
  title: string
  sp?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("grid gap-0.5", className)}>
      <div className="flex items-center justify-between bg-brand px-2 py-0.5 text-sm font-medium text-brand-foreground">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-2 rotate-45 border border-current" />
          {title}
        </span>
        {sp && <span>{sp}</span>}
      </div>
      {children}
    </div>
  )
}

/** A skill of the list; its description shows on hover or focus */
function SkillRow({
  skill,
  level,
  kind,
  elementNames,
  className,
}: {
  skill: SkillCardView
  className?: string
  level?: string
  /** "[Physical ×2–4]" */
  kind: string
  elementNames: Record<string, string>
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" className={cn("h-7 justify-between rounded-none px-2 font-normal hover:bg-muted", className)} />}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ElementIcon element={skill.element} />
          <span className="truncate">{skill.name}</span>
          {level && <span className="text-xs text-muted-foreground">{level}</span>}
          <span className="shrink-0 text-xs text-muted-foreground">{kind}</span>
        </span>
        <span className="tabular-nums">{skill.sp}</span>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-sm flex-col items-start gap-1">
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

/**
 * The animated idle (WebP recorded in the DSTS Model Viewer), as tall as its share of the stage
 * (by generation: a Mega stands taller than a Rookie). A spinner holds its place until it loads.
 */
function AnimStage({
  slug,
  size,
  label,
}: {
  slug: string
  size: { width: number; height: number; centre: number; version: string; share: number }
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
