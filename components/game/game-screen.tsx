"use client"

import { CircleDotIcon, CircleIcon, MinusIcon, TriangleIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AttributeIcon, DotSprite, dotUrl, ElementIcon } from "@/components/game/bits"
import { AddToTeamButton } from "@/components/game/digimon-client"
import { EvolutionMap } from "@/components/game/evolution-map"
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
  /** Animated idle (WebP from the DSTS Model Viewer) in /digimon/anim/, with its size in px */
  anim: { width: number; height: number; centre: number; version: string; share: number } | null
  attribute: { id: number; name: string }
  generation: string
  traits: string[]
  /** hp sp atk def int spi spd */
  /** Level 1 stats, as the Field Guide shows them */
  stats: number[]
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
  const learned = allLearned ? d.learned : d.learned.slice(0, LEARNED_PREVIEW)
  const href = (slug: string) => `/${locale}/digimon/${slug}/v2`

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
    <div className="game-screen relative isolate flex min-h-[calc(100svh-3.5rem-1px)] flex-col overflow-hidden bg-background text-foreground lg:h-[calc(100svh-3.5rem-1px)]">
      {/* Scene: dark room, drifting data particles, floor rings under the Digimon */}
      <div aria-hidden className="game-particles pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(ellipse 60% 55% at 68% 45%, ${d.color}30, transparent 70%), radial-gradient(ellipse at 70% 100%, color-mix(in oklab, var(--brand) 18%, transparent) 0%, transparent 60%)`,
        }}
      />

      {/* On a large screen everything fits the window: no page scroll, the panel scrolls inside if it must */}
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

          <section className="relative flex flex-1 flex-col gap-2 lg:min-h-0 lg:overflow-y-auto bg-card p-4 pt-3 text-card-foreground shadow-xl ring-1 ring-border [clip-path:polygon(0_0,calc(100%-18px)_0,100%_18px,100%_100%,0_100%)]">
            {/* Header: portrait, name, level */}
            <div className="flex items-center gap-3">
              <div className="relative grid size-20 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand/30 to-brand/5 ring-2 ring-brand ring-offset-4 ring-offset-card">
                {d.hasDot && <DotSprite slug={d.slug} size={60} />}
              </div>
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="truncate font-heading text-3xl font-medium">{d.name}</span>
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
                <SkillRow key={x.id} skill={x} elementNames={elementNames} />
              ))}
            </SkillList>

            {d.learned.length > 0 && (
              <SkillList title={s.learned} sp={statNames[1]}>
                {learned.map((x) => (
                  <SkillRow
                    key={`${x.id}-${x.level}`}
                    skill={x}
                    level={fmt(t.digimon.level, { n: x.level })}
                    elementNames={elementNames}
                  />
                ))}
                {d.learned.length > LEARNED_PREVIEW && (
                  <Button
                    variant="link"
                    size="sm"
                    className="justify-start px-2 text-highlight"
                    onClick={() => setAllLearned((v) => !v)}
                  >
                    {allLearned ? s.showLess : fmt(s.showAll, { n: d.learned.length })}
                  </Button>
                )}
              </SkillList>
            )}

            {d.profile && (
              <div className="mt-auto">
                <SkillList title={s.profile}>
                  <p className="max-h-44 overflow-y-auto [scrollbar-color:rgb(148_163_184/0.3)_transparent] [scrollbar-width:thin] px-2 py-1 pr-3 text-xs/relaxed whitespace-pre-line text-muted-foreground">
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

            {/* Field Guide number, the big outlined digits of the in-game guide */}
            <span
              aria-hidden
              className="absolute top-0 right-0 font-heading text-7xl font-black tracking-tighter text-transparent tabular-nums [-webkit-text-stroke:2px_color-mix(in_oklab,var(--muted-foreground)_45%,transparent)] select-none"
            >
              {String(d.fg).padStart(3, "0")}
            </span>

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

function SkillList({ title, sp, children }: { title: string; sp?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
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
  elementNames,
}: {
  skill: SkillCardView
  level?: string
  elementNames: Record<string, string>
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" className="h-7 justify-between rounded-none px-2 font-normal hover:bg-muted" />}
      >
        <span className="flex min-w-0 items-center gap-2">
          <ElementIcon element={skill.element} />
          <span className="truncate">{skill.name}</span>
          {level && <span className="text-xs text-muted-foreground">{level}</span>}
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
