"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DotSprite, ElementDot, dotUrl, multiplierSymbol } from "@/components/game/bits"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, type Locale } from "@/lib/i18n"
import type { SkillCardView } from "@/lib/view-types"
import { cn } from "@/lib/utils"

// The Digimon screen of the Digivice, rebuilt for the web (Digimon page v2).
// Values the site doesn't have (EXP, Talent, Bond, attachments) are shown as the
// game shows them on a freshly obtained Digimon and marked as examples.

export interface GameScreenDigimon {
  slug: string
  name: string
  ja: string | null
  fg: number
  color: string
  hasDot: boolean
  /** Animated idle (WebP from the DSTS Model Viewer) in /digimon/anim/, with its size in px */
  anim: { width: number; height: number; share: number } | null
  attribute: { name: string; color: string }
  generation: string
  traits: string[]
  personality: string | null
  /** hp sp atk def int spi spd */
  stats: { lv99: number[] | null; base: number[] }
  attrResist: { name: string; color: string; mult: number }[]
  elemResist: { key: string; name: string; mult: number }[]
  signature: SkillCardView[]
  learned: (SkillCardView & { level: number })[]
  profile: string
  history: { slug: string; name: string; hasDot: boolean }[]
}

interface Neighbor {
  slug: string
  name: string
  fg: number
}

const PAGES = ["status", "skills", "profile"] as const
type Page = (typeof PAGES)[number]

export function GameScreen({
  d,
  prev,
  next,
  locale,
  t,
  statNames,
  elementNames,
}: {
  d: GameScreenDigimon
  prev: Neighbor | null
  next: Neighbor | null
  locale: Locale
  t: Dictionary
  statNames: string[]
  elementNames: Record<string, string>
}) {
  const s = t.screen
  const router = useRouter()
  const [page, setPage] = useState<Page>("status")
  const [lv99, setLv99] = useState(Boolean(d.stats.lv99))
  const skills = [...d.signature, ...d.learned]
  const [selected, setSelected] = useState(skills[0]?.id ?? null)
  const skill = skills.find((x) => x.id === selected) ?? null
  const stats = (lv99 && d.stats.lv99) || d.stats.base
  const href = (slug: string) => `/${locale}/digimon/${slug}/v2`
  const nextPage = () => setPage((p) => PAGES[(PAGES.indexOf(p) + 1) % PAGES.length])

  // Keyboard like the game: C switches info, arrows browse the Field Guide, X goes back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, [role=dialog], [contenteditable=true]")) return
      const key = e.key.toLowerCase()
      if (key === "c") setPage((p) => PAGES[(PAGES.indexOf(p) + 1) % PAGES.length])
      else if (key === "v" && d.stats.lv99) setLv99((v) => !v)
      else if (key === "arrowleft" && prev) router.push(href(prev.slug))
      else if (key === "arrowright" && next) router.push(href(next.slug))
      else if (key === "x") router.push(`/${locale}/digimon`)
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // href only depends on locale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prev, next, locale, router, d.stats.lv99])

  const [first, ...restTitle] = s.title

  return (
    <div className="game-screen relative isolate overflow-hidden rounded-xl border border-cyan-400/10 bg-[#070b14] text-slate-100 lg:min-h-[calc(100svh-9rem)]">
      {/* Scene: dark room, drifting data particles, floor rings under the Digimon */}
      <div aria-hidden className="game-particles pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(ellipse 60% 55% at 68% 45%, ${d.color}30, transparent 70%), radial-gradient(ellipse at 70% 100%, #0e2a3d 0%, transparent 60%)`,
        }}
      />

      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:gap-4 lg:p-8">
        {/* ── Left: the info panel ───────────────────────────── */}
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="flex items-center gap-3 font-heading text-4xl font-semibold tracking-tight">
            <span aria-hidden className="h-9 w-1 bg-slate-400/60" />
            <span>
              <span className="text-amber-400">{first}</span>
              {restTitle.join("")}
            </span>
          </h1>

          <section className="relative flex flex-col gap-3 bg-gradient-to-b from-[#121b2e]/95 to-[#0b111e]/95 p-4 pt-3 shadow-2xl ring-1 ring-white/5 [clip-path:polygon(0_0,calc(100%-18px)_0,100%_18px,100%_100%,0_100%)]">
            {/* Header: portrait, name, level */}
            <div className="flex items-center gap-3">
              <div className="relative grid size-24 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-300/40 to-cyan-900/40 ring-2 ring-orange-500 ring-offset-4 ring-offset-[#121b2e]">
                {d.hasDot && <DotSprite slug={d.slug} size={72} />}
              </div>
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="truncate font-heading text-3xl font-medium">{d.name}</span>
                <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-amber-400">
                  <span className="size-2.5 rounded-full" style={{ background: d.attribute.color }} />
                  {[`Digimon ${d.attribute.name}`, d.traits[0], d.generation].filter(Boolean).join(" / ")}
                </span>
              </div>
              <button
                type="button"
                onClick={() => d.stats.lv99 && setLv99((v) => !v)}
                title={d.stats.lv99 ? (lv99 ? s.lv1 : s.lv99) : undefined}
                className="grid shrink-0 justify-items-end leading-none"
              >
                <span className="text-sm font-medium text-amber-400">{s.level}</span>
                <span className="font-heading text-4xl font-semibold text-amber-300 tabular-nums">
                  {lv99 ? 99 : 1}
                </span>
                <span className="text-xs text-slate-400">/99</span>
              </button>
            </div>

            {page === "status" && (
              <>
                <div className="grid grid-cols-2 gap-x-5 text-sm tabular-nums">
                  <div className="grid content-start gap-1.5">
                    <Bar label={statNames[0]} value={stats[0]} tone="hp" />
                    <Bar label={statNames[1]} value={stats[1]} tone="sp" />
                    <Row label={s.exp} value="0 / 8" mock={s.mock} />
                    <Row label={s.talent} value="100" mock={s.mock} />
                    <Row label={s.bond} value="0%" mock={s.mock} />
                  </div>
                  <div className="grid content-start gap-0.5 border-l border-white/10 pl-4">
                    {statNames.slice(2).map((n, i) => (
                      <div key={n} className="flex items-baseline justify-between">
                        <span className="text-slate-300">{n}</span>
                        <span>
                          {stats[i + 2].toLocaleString(locale)} <span className="text-slate-400">( 0)</span>
                        </span>
                      </div>
                    ))}
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="text-slate-300">{s.personality}</span>
                      <span className="truncate">{d.personality ?? "–"}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-slate-300">{s.personalitySkill}</span>
                      <span className="truncate text-slate-400" title={s.mock}>
                        –
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
                  <ResistRow title={s.attrResist}>
                    {d.attrResist.map((a) => (
                      <ResistIcon key={a.name} label={a.name} mult={a.mult}>
                        <span className="size-3.5 rounded-full ring-2 ring-white/70" style={{ background: a.color }} />
                      </ResistIcon>
                    ))}
                  </ResistRow>
                  <ResistRow title={s.elemResist}>
                    {d.elemResist.map((e) => (
                      <ResistIcon key={e.key} label={e.name} mult={e.mult}>
                        <ElementDot element={e.key} className="size-3.5" />
                      </ResistIcon>
                    ))}
                  </ResistRow>
                </div>

                <SkillList title={s.special} sp={statNames[1]}>
                  {d.signature.map((x) => (
                    <SkillRow key={x.id} skill={x} active={x.id === selected} onSelect={setSelected} />
                  ))}
                </SkillList>

                <SkillList title={s.accessory} sp={statNames[1]}>
                  {[0, 1, 2].map((i) => (
                    <EmptyRow key={i} label={s.empty} />
                  ))}
                </SkillList>
                <SkillList title={s.equipment}>
                  {[0, 1].map((i) => (
                    <EmptyRow key={i} label={s.empty} />
                  ))}
                </SkillList>
              </>
            )}

            {page === "skills" && (
              <SkillList title={s.learned} sp={statNames[1]}>
                {d.learned.map((x) => (
                  <SkillRow
                    key={`${x.id}-${x.level}`}
                    skill={x}
                    level={fmt(t.digimon.level, { n: x.level })}
                    active={x.id === selected}
                    onSelect={setSelected}
                  />
                ))}
              </SkillList>
            )}

            {page === "profile" && (
              <SkillList title={s.profile}>
                <p className="px-2 py-1 text-sm/relaxed text-slate-300">{d.profile || t.common.none}</p>
                {d.ja && <p className="px-2 text-xs text-slate-500">{d.ja}</p>}
              </SkillList>
            )}
          </section>
        </div>

        {/* ── Right: evolution history, the Digimon, skill text ─ */}
        <div className="relative flex min-h-[420px] min-w-0 flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-2">
              <span className="text-sm text-slate-300">· {s.history}</span>
              <div className="flex flex-wrap items-center gap-1">
                {d.history.map((h, i) => (
                  <span key={h.slug} className="flex items-center gap-1">
                    {i > 0 && <span className="text-slate-500">-</span>}
                    <Link
                      href={href(h.slug)}
                      title={h.name}
                      className={cn(
                        "grid size-10 place-items-center rounded-sm transition-colors hover:bg-white/10",
                        i === d.history.length - 1 && "outline-1 outline-white/70 outline-dashed"
                      )}
                    >
                      {h.hasDot && (
                        <span
                          aria-hidden
                          className="size-8"
                          style={{
                            backgroundImage: `url(${dotUrl(h.slug)})`,
                            backgroundSize: "200% 200%",
                            imageRendering: "pixelated",
                          }}
                        />
                      )}
                    </Link>
                  </span>
                ))}
              </div>
            </div>
            {/* Field Guide number, the big outlined digits of the in-game guide */}
            <span
              aria-hidden
              className="font-heading text-7xl font-black tracking-tighter text-transparent tabular-nums [-webkit-text-stroke:2px_rgb(148_163_184/0.35)] select-none"
            >
              {String(d.fg).padStart(3, "0")}
            </span>
          </div>

          {/* Stage */}
          <div className="relative min-h-[360px] flex-1 lg:min-h-[480px]">
            <div aria-hidden className="absolute bottom-10 left-1/2 h-24 w-[min(520px,90%)] -translate-x-1/2 lg:bottom-28">
              <div className="absolute inset-0 rounded-[50%] border-2 border-amber-400/70 shadow-[0_0_30px_#f59e0b55]" />
              <div className="absolute inset-[18%] rounded-[50%] border border-amber-300/40" />
              <div className="absolute -inset-[12%] rounded-[50%] border border-dashed border-slate-400/20" />
              <div className="absolute inset-[30%] rounded-[50%] bg-black/60 blur-lg" />
            </div>
            <div className="absolute inset-x-0 top-0 bottom-[80px] flex items-end justify-center lg:bottom-[150px]">
              {d.anim ? (
                <AnimStage key={d.slug} slug={d.slug} size={d.anim} label={t.search.loading} />
              ) : (
                d.hasDot && (
                  <DotSprite
                    slug={d.slug}
                    size={224}
                    className="relative z-10 animate-[dot-idle_1s_steps(1)_infinite,digi-float_4.5s_ease-in-out_infinite] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] motion-reduce:animate-none"
                  />
                )
              )}
            </div>
            {!d.anim && (
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-center text-[11px] text-slate-500 lg:bottom-20">
                {s.modelSoon}
              </span>
            )}
          </div>

          {/* Selected skill, like the text box at the lower right of the game screen */}
          {skill && (
            <div className="relative z-10 max-w-xl self-end text-sm/relaxed text-slate-100 lg:absolute lg:bottom-0 lg:left-[12%] lg:max-w-xl">
              <p className="mb-1 flex items-center gap-2 font-medium">
                <ElementDot element={skill.element} />
                {skill.name}
                <span className="text-slate-400">
                  · {skill.element ? elementNames[skill.element] : ""} {skill.power ? `· ${skill.power}` : ""}
                </span>
              </p>
              <p className="whitespace-pre-line text-slate-300">{skill.text}</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer: help line and controls ───────────────────── */}
      <div className="flex flex-col gap-3 border-t border-white/5 px-4 py-4 sm:px-8">
        <p className="text-sm text-slate-300">{s.help}</p>
        <div className="flex flex-wrap items-center justify-end gap-1">
          <Hint k="←" label={prev ? `${s.prev} · ${prev.name}` : s.prev} href={prev ? href(prev.slug) : undefined} />
          <Hint k="→" label={next ? `${s.next} · ${next.name}` : s.next} href={next ? href(next.slug) : undefined} />
          {d.stats.lv99 && <Hint k="V" label={lv99 ? s.lv1 : s.lv99} onClick={() => setLv99((v) => !v)} />}
          <Hint k="C" label={s.toggle} onClick={nextPage} />
          <Hint k="X" label={s.back} href={`/${locale}/digimon`} />
          <Link href={`/${locale}/digimon/${d.slug}`} className={cn(buttonVariants({ variant: "link", size: "sm" }), "text-slate-400")}>
            {s.oldVersion}
          </Link>
        </div>
      </div>
    </div>
  )
}

function Bar({ label, value, tone }: { label: string; value: number; tone: "hp" | "sp" }) {
  return (
    <div className="grid gap-0.5">
      <div className="flex items-baseline justify-between">
        <span className="text-slate-300">{label}</span>
        <span>
          {value.toLocaleString()} / {value.toLocaleString()} <span className="text-slate-400">( 0)</span>
        </span>
      </div>
      <Progress
        value={100}
        aria-label={label}
        className={cn(
          "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-none **:data-[slot=progress-track]:bg-white/10",
          tone === "hp"
            ? "**:data-[slot=progress-indicator]:bg-amber-400"
            : "**:data-[slot=progress-indicator]:bg-slate-100"
        )}
      />
    </div>
  )
}

function Row({ label, value, mock }: { label: string; value: string; mock?: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-white/5 pb-0.5" title={mock}>
      <span className="text-slate-300">{label}</span>
      <span className={cn(mock && "text-slate-400")}>{value}</span>
    </div>
  )
}

function ResistRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-2">
      <span className="bg-white/10 px-2 py-0.5 text-sm text-slate-200">{title}</span>
      <div className="flex flex-wrap gap-x-1.5 gap-y-1 px-1">{children}</div>
    </div>
  )
}

function ResistIcon({ label, mult, children }: { label: string; mult: number; children: React.ReactNode }) {
  const sym = multiplierSymbol(mult)
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="grid w-5 justify-items-center gap-0.5" />}
        aria-label={`${label}: ${mult}x`}
      >
        {children}
        <span
          className={cn(
            "text-[11px] leading-none",
            mult > 1 ? "text-sky-400" : mult < 1 ? "text-rose-400" : "text-slate-600"
          )}
        >
          {sym === "–" ? "·" : sym}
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
      <div className="flex items-center justify-between bg-white/10 px-2 py-0.5 text-sm">
        <span className="flex items-center gap-2 text-amber-300">
          <span aria-hidden className="size-2 rotate-45 border border-amber-300" />
          {title}
        </span>
        {sp && <span className="text-amber-300">{sp}</span>}
      </div>
      {children}
    </div>
  )
}

function SkillRow({
  skill,
  level,
  active,
  onSelect,
}: {
  skill: SkillCardView
  level?: string
  active: boolean
  onSelect: (id: number) => void
}) {
  return (
    <Button
      variant="ghost"
      onClick={() => onSelect(skill.id)}
      aria-pressed={active}
      className={cn(
        "h-7 justify-between rounded-none px-2 font-normal hover:bg-white/10",
        active && "bg-white/15 ring-2 ring-slate-100 ring-inset"
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <ElementDot element={skill.element} />
        <span className="truncate">{skill.name}</span>
        {level && <span className="text-xs text-slate-400">{level}</span>}
      </span>
      <span className="tabular-nums">{skill.sp}</span>
    </Button>
  )
}

function EmptyRow({ label }: { label: string }) {
  return <span className="h-6 px-8 text-sm leading-6 text-slate-500">{label}</span>
}

function Hint({ k, label, href, onClick }: { k: string; label: string; href?: string; onClick?: () => void }) {
  const content = (
    <>
      <Kbd className="bg-slate-100 text-slate-900">{k}</Kbd>
      <span className="max-w-48 truncate">{label}</span>
    </>
  )
  if (href)
    return (
      <Link href={href} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-slate-100")}>
        {content}
      </Link>
    )
  return (
    <Button variant="ghost" size="sm" onClick={onClick} disabled={!onClick && !href} className="text-slate-100">
      {content}
    </Button>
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
  size: { width: number; height: number; share: number }
  label: string
}) {
  const [loaded, setLoaded] = useState(false)
  // Already in the cache: it can finish before React attaches onLoad
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) setLoaded(true)
  }, [])
  return (
    <>
      {!loaded && (
        <Spinner aria-label={label} className="absolute bottom-[20%] left-1/2 size-8 -translate-x-1/2 text-amber-300" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={`/digimon/anim/${slug}.webp`}
        alt=""
        width={size.width}
        height={size.height}
        fetchPriority="high"
        onLoad={() => setLoaded(true)}
        style={{ height: `${size.share * 100}%` }}
        className={cn(
          "relative z-10 w-auto max-w-full translate-y-[6%] object-contain object-bottom transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0"
        )}
      />
    </>
  )
}
