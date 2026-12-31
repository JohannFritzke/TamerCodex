"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { InfoIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import { ElementIcon } from "@/components/game/bits"
import { ResistIcon, ResistRow } from "@/components/game/resist"
import { StageScene } from "@/components/game/stage"
import { DwFace, SpeciesIcon, VersionGlyph } from "@/components/dwdd/bits"
import { DwEvolutionMap } from "@/components/dwdd/dw-evo-map"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_ELEMENT_ICON,
  DW_ELEMENTS,
  STAT_COLUMNS,
  dwHdFactor,
  dwIdleUrl,
  dwScale,
  DW_STAGE_HEIGHT,
  type Body,
  type DwDigimonData,
  type DwMove,
  type DwSpecial,
} from "@/lib/dwdd-types"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The Dawn/Dusk Digimon page, in the same look as Time Stranger's: the data column on the left, the
// battle sprite on its stage on the right (first on the phone).

export interface DwScreenData {
  d: DwDigimonData
  slug: string
  /** step: manual size step (data/manual/dwdd-sizes.json) */
  sprite: { w: number; h: number; body: Body; step: number; anims: string[]; air: number }
  traits: string[]
  support: string | null
  signature: DwMove | null
  moves: DwMove[]
  /** How to get it when the game data doesn't show it (data/manual/dwdd-obtain.json) */
  special: DwSpecial | null
  /** The highest value of each STAT_COLUMNS stat in the game, to scale the bars */
  statMax: number[]
  prev: string | null
  next: string | null
  /** The Digimon before and after this one in the Field Guide, this one included */
  around: DwNeighbor[]
}

/** A Digimon near this one in the Field Guide, for the strip above the stage */
export interface DwNeighbor {
  slug: string
  name: string
  id: number
  current: boolean
}

export function DwScreen({ data, locale, t }: { data: DwScreenData; locale: Locale; t: Dictionary }) {
  const { d, sprite } = data
  const w = t.dw
  const router = useRouter()
  const nf = new Intl.NumberFormat(htmlLang[locale])
  const href = (slug: string) => `/${locale}/dawn-dusk/${slug}`
  // Each move and trait opens on the Moves & Traits page
  const movesHref = (name: string) => `/${locale}/dawn-dusk/moves?q=${encodeURIComponent(name)}`
  const traitHref = (name: string) => `/${locale}/dawn-dusk/moves?tab=traits&q=${encodeURIComponent(name)}`
  const currentAt = data.around.findIndex((n) => n.current)

  // Keyboard like the game: arrows browse the Field Guide, X goes back to it
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as HTMLElement).closest("input, textarea, [role=dialog], [contenteditable=true]")) return
      const key = e.key.toLowerCase()
      if (key === "arrowleft" && data.prev) router.push(href(data.prev))
      else if (key === "arrowright" && data.next) router.push(href(data.next))
      else if (key === "x") router.push(`/${locale}/dawn-dusk`)
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // href only depends on locale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.prev, data.next, locale, router])

  // Sized by its idle body (the file's box also holds the reach of the attack), to the height of its
  // stage: a baby small, a Mega big. Whole-number scales only, so the pixels stay square. The file is
  // the loop upscaled 2× or 3× with gently rounded stair steps, shown in whole steps from there
  const [x0, y0, x1, y1] = sprite.body
  const tall = DW_STAGE_HEIGHT[d.stage]
  const lg = dwScale(sprite.body, tall.lg, 8, 500, 720, sprite.step)
  const sm = dwScale(sprite.body, tall.sm, 6, 290, 340, sprite.step)

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      <div className="relative grid gap-3 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:order-2 lg:h-[calc(100svh-var(--header-h)-3rem)] lg:min-h-[560px] lg:self-start">
        <StageScene aria-label={d.name} className="h-[340px] sm:h-[420px] lg:h-full">
          {/* The Digimon before and after this one in the Field Guide */}
          <nav
            aria-label={t.screen.browse}
            className="absolute top-3 left-3 z-10 flex items-center gap-1 lg:top-3.5 lg:left-3.5"
          >
            {data.around.map((n, i) => {
              // The phone shows two on each side
              const far = (j: number) => Math.abs(j - currentAt) > 2
              return (
                <span key={n.slug} className={cn("flex items-center gap-1", far(i) && "max-sm:hidden")}>
                  {i > 0 && (
                    <span aria-hidden className={cn("text-muted-foreground/50", far(i - 1) && "max-sm:hidden")}>
                      -
                    </span>
                  )}
                  <Link
                    href={href(n.slug)}
                    title={`${String(n.id - 64).padStart(3, "0")} ${n.name}`}
                    aria-label={n.name}
                    aria-current={n.current ? "page" : undefined}
                    className={cn(
                      "grid size-11 place-items-center rounded-lg transition-colors hover:bg-accent",
                      n.current && "bg-accent outline-1 -outline-offset-1 outline-primary outline-dashed"
                    )}
                  >
                    <DwFace id={n.id} className={cn(!n.current && "opacity-80")} />
                  </Link>
                </span>
              )
            })}
          </nav>

          <div
            className="pointer-events-none absolute inset-x-0 top-16 bottom-8 flex items-end justify-center select-none [--s:var(--s-sm)] lg:bottom-16 lg:[--s:var(--s-lg)]"
            style={
              {
                "--bw": x1 - x0,
                "--bh": y1 - y0,
                "--x0": x0,
                "--y0": y0,
                "--w": sprite.w,
                "--h": sprite.h,
                "--air": sprite.air,
                "--s-sm": sm,
                "--s-lg": lg,
              } as React.CSSProperties
            }
          >
            {/* One that flies hangs as high above the floor as in the game, over its shadow */}
            {sprite.air > 0 && (
              <span
                className="absolute bottom-0 left-1/2 h-[max(10px,calc(var(--bw)*var(--s)*0.07px))] w-[calc(var(--bw)*var(--s)*0.55px)] -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(0,0,0,0.55),transparent)]"
                style={{ opacity: Math.max(0.35, 1 - (sprite.air * lg) / 260) }}
              />
            )}
            {/* The idle body stands on the floor (or over it), in the middle */}
            <span className="relative mb-[calc(var(--air)*var(--s)*1px)] block h-[calc(var(--bh)*var(--s)*1px)] w-[calc(var(--bw)*var(--s)*1px)]">
              <picture>
                <source media="(min-width: 64rem)" srcSet={dwIdleUrl(d.id, dwHdFactor(lg))} />
                {/* An animated WebP shown pixel for pixel: nothing for next/image to do */}
                <img
                  src={dwIdleUrl(d.id, dwHdFactor(sm))}
                  alt={d.name}
                  draggable={false}
                  fetchPriority="high"
                  width={sprite.w * lg}
                  height={sprite.h * lg}
                  className="absolute top-[calc(var(--y0)*var(--s)*-1px)] left-[calc(var(--x0)*var(--s)*-1px)] h-[calc(var(--h)*var(--s)*1px)] w-[calc(var(--w)*var(--s)*1px)] max-w-none drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)] [image-rendering:pixelated]"
                />
              </picture>
            </span>
          </div>
        </StageScene>
        <div className="grid *:h-11 lg:absolute lg:top-4 lg:right-4 lg:z-10 lg:flex lg:*:h-[38px]">
          <DwEvolutionMap rootId={d.id} locale={locale} t={t} />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-[22px] lg:order-1">
        <header className="grid gap-2">
          <h1 className="text-[34px] leading-[1.05] font-bold tracking-[-0.025em] sm:text-[46px]">{d.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {/* The game's own Digimon index, counted from its first entry (Chicchimon, 65) */}
            <span className="font-semibold text-foreground tabular-nums">
              {fmt(t.screen.number, { n: String(d.id - 64).padStart(3, "0") })}
            </span>
            <Pill>
              <SpeciesIcon species={d.species} />
              {w.speciesNames[d.species]}
            </Pill>
            <Pill>{w.stages[d.stage]}</Pill>
            <Pill>{w.roles[d.role]}</Pill>
            {d.version && (
              <Badge
                variant="outline"
                className={cn(
                  "h-auto gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold [&>svg]:size-4!",
                  d.version === "dawn" ? "border-dawn/35 bg-dawn/8 text-dawn" : "border-dusk/35 bg-dusk/8 text-dusk"
                )}
              >
                <VersionGlyph version={d.version} />
                {w.version[d.version]}
              </Badge>
            )}
            {data.special && <HowToGet special={data.special} t={t} />}
          </div>
          {d.version && (
            <p className="max-w-[46ch] text-sm leading-normal text-muted-foreground">
              {fmt(w.version.note, {
                version: w.version[d.version],
                other: w.version[d.version === "dawn" ? "dusk" : "dawn"],
              })}
            </p>
          )}
        </header>

        <section className="grid gap-2.5">
          <SectionTitle title={w.status} />
          <div className="grid grid-cols-2 gap-x-[18px] text-sm tabular-nums">
            <div className="grid content-start gap-2.5">
              {(["hp", "mp"] as const).map((k) => (
                <div key={k} className="grid gap-[5px]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-muted-foreground">{w.stats[k]}</span>
                    <span className="font-semibold">
                      {nf.format(d.stats[k])} / {nf.format(d.stats[k])}
                    </span>
                  </div>
                  <Progress
                    value={100}
                    aria-label={w.stats[k]}
                    className={cn(
                      "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track",
                      k === "hp" ? "**:data-[slot=progress-indicator]:bg-hp" : "**:data-[slot=progress-indicator]:bg-sp"
                    )}
                  />
                </div>
              ))}
            </div>
            <div className="grid content-start border-l border-track pl-2.5">
              {(["atk", "def", "spi", "spd", "apt"] as const).map((k) => (
                <div key={k} className="grid h-7 grid-cols-[32px_minmax(0,1fr)_34px] items-center gap-2 px-2">
                  <span className="font-medium text-muted-foreground">{w.stats[k]}</span>
                  <Progress
                    value={Math.min(100, (d.stats[k] / data.statMax[STAT_COLUMNS.indexOf(k)]) * 100)}
                    aria-label={w.stats[k]}
                    className="**:data-[slot=progress-indicator]:bg-foreground/75 **:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-track]:rounded-[3px] **:data-[slot=progress-track]:bg-track"
                  />
                  <span className="text-right font-semibold">{nf.format(d.stats[k])}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* The same seals as Time Stranger: the game's 0–1100 per element, read as resists, normal or weak */}
        <ResistRow title={w.resist} wide>
          {DW_ELEMENTS.map((e) => {
            const v = d.resist[e]
            const level = v >= 800 ? "strong" : v <= 300 ? "weak" : "neutral"
            return (
              <ResistIcon
                key={e}
                label={w.elements[e]}
                mult={level === "strong" ? 2 : level === "weak" ? 0.5 : 1}
                tip={`${w.elements[e]}: ${w.resistLevel[level]} (${Math.round(v / 10)})`}
                wide
              >
                <ElementIcon element={DW_ELEMENT_ICON[e]} className="size-[18px]" />
              </ResistIcon>
            )
          })}
        </ResistRow>

        <section className="grid gap-2">
          <SectionTitle title={w.traits} />
          <div className="flex flex-wrap gap-1.5">
            {data.traits.map((x, i) => (
              <Badge
                key={i}
                variant="secondary"
                className="h-6 text-[13px] font-normal hover:bg-accent"
                render={<Link href={traitHref(x)} />}
              >
                {x}
              </Badge>
            ))}
            {data.support && (
              <Badge
                variant="outline"
                className="h-6 gap-1.5 text-[13px] font-normal hover:bg-accent"
                render={<Link href={traitHref(data.support)} />}
              >
                <span className="text-highlight">{w.support}</span>
                {data.support}
              </Badge>
            )}
          </div>
        </section>

        <section className="grid gap-1">
          <SectionTitle title={w.moves} aside={w.stats.mp} />
          {data.signature && <MoveRow move={data.signature} tag={w.signature} t={t} href={movesHref(data.signature.name)} />}
          {data.moves.map((m) => (
            <MoveRow key={m.id} move={m} tag={fmt(w.level, { n: m.level })} t={t} href={movesHref(m.name)} />
          ))}
        </section>

        <nav className="flex justify-between text-sm text-muted-foreground lg:hidden">
          {data.prev ? <Link href={href(data.prev)}>←</Link> : <span />}
          {data.next && <Link href={href(data.next)}>→</Link>}
        </nav>
      </div>
    </div>
  )
}

/**
 * A badge ("Pós-jogo") with an info icon; hovering or clicking it opens how to get the Digimon, for
 * the ones the game data doesn't explain (data/manual/dwdd-obtain.json)
 */
function HowToGet({ special, t }: { special: DwSpecial; t: Dictionary }) {
  const w = t.dw.obtain
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={100}
        className="inline-flex h-auto items-center gap-1.5 rounded-full border border-highlight/40 bg-highlight/8 px-2.5 py-0.5 text-sm font-semibold text-highlight transition-colors outline-none hover:bg-highlight/14 focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-highlight/14"
      >
        {special.postgame ? w.postgame : w.title}
        <InfoIcon className="size-3.5" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-2.5 p-4 text-sm">
        <PopoverTitle className="text-[15px] font-semibold">{w.title}</PopoverTitle>
        <ol className="grid gap-2 leading-normal text-[#c9d0dc]">
          {special.steps.map((s, i) => (
            <li key={i} className="grid grid-cols-[22px_minmax(0,1fr)] items-baseline gap-2.5">
              <span className="grid size-[22px] place-items-center rounded-full bg-accent text-xs font-semibold text-foreground">
                {i + 1}
              </span>
              <span>
                {s.split("**").map((part, k) =>
                  k % 2 ? (
                    <b key={k} className="font-semibold text-foreground">
                      {part}
                    </b>
                  ) : (
                    part
                  )
                )}
              </span>
            </li>
          ))}
        </ol>
      </PopoverContent>
    </Popover>
  )
}

function SectionTitle({ title, aside }: { title: string; aside?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {aside && <span className="text-[13px] text-muted-foreground">{aside}</span>}
    </div>
  )
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <Badge
      variant="secondary"
      className="h-auto gap-1.5 rounded-full border border-[#3b4356] bg-[#262c3a] px-2.5 py-0.5 text-sm font-normal text-[#e8ecf4] shadow-sm shadow-black/40 [&>svg]:size-4.5!"
    >
      {children}
    </Badge>
  )
}

function MoveRow({ move, tag, t, href }: { move: DwMove; tag: string; t: Dictionary; href: string }) {
  const w = t.dw
  return (
    <Link
      href={href}
      className="grid h-[30px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-md px-2 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring max-sm:h-11"
    >
      <span className="flex min-w-0 items-center gap-2">
        <ElementIcon element={move.element ? DW_ELEMENT_ICON[move.element] : null} className={move.element ? "size-4" : "mx-1 size-2"} />
        <span className="truncate">{move.name}</span>
        {move.hits > 1 && <span className="shrink-0 text-xs text-muted-foreground">{fmt(w.hits, { n: move.hits })}</span>}
        <span className={cn("shrink-0 text-xs", tag === w.signature ? "text-highlight" : "text-muted-foreground")}>{tag}</span>
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        {move.power > 0 && `${w.power} ${move.power}`}
      </span>
      <span className="w-8 text-right font-semibold tabular-nums">{move.mp}</span>
    </Link>
  )
}
