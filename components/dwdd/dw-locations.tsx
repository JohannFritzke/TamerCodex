"use client"

import * as React from "react"
import { SearchIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import Link from "next/link"

import { DwFace, VersionGlyph } from "@/components/dwdd/bits"
import type { Dictionary } from "@/lib/dictionaries"
import {
  DW_STAGES,
  DW_VERSIONS,
  type DwArea,
  type DwMini,
} from "@/lib/dwdd-types"
import { fmt, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// Dawn/Dusk Locations: the Digimon on the left, the game's world map on the right. Picking a Digimon
// lights its area; picking an area shows who is found there. Each wild Digimon lives in one area.
// The map runs to the page's edges, as part of the page; its pins sit where the game draws them.

const MAP_W = 512
const MAP_H = 192
/** Empty sky cut off the top of the map (px), to leave the area's Digimon more room */
const SKY_CUT = 14
const SHOWN_H = MAP_H - SKY_CUT
/** How tall the area's list can be dragged (px); it is never shorter than the room under the map */
const MAX_LIST = 520

/** A filter chip (DESIGN.md): outlined, gold tint when on */
const CHIP =
  "h-8 w-full justify-start rounded-lg border border-[#333a48] px-2.5 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"
const ROW_ON = "bg-primary/10 shadow-[inset_0_0_0_1px] shadow-primary/45"

export function DwLocations({
  locale,
  t,
  digimon,
  areas,
}: {
  locale: Locale
  t: Dictionary
  /** In Field Guide order */
  digimon: DwMini[]
  areas: DwArea[]
}) {
  const w = t.dw
  const l = w.loc
  const areaOf = React.useMemo(() => {
    const m = new Map<number, DwArea>()
    for (const a of areas) for (const id of a.digimon) m.set(id, a)
    return m
  }, [areas])
  const byId = React.useMemo(
    () => new Map(digimon.map((d) => [d.id, d])),
    [digimon]
  )
  const rank = React.useMemo(
    () => new Map(digimon.map((d, i) => [d.id, i])),
    [digimon]
  )

  const [q, setQ] = React.useState("")
  const [stages, setStages] = React.useState<string[]>([])
  const [wildOnly, setWildOnly] = React.useState(false)
  const [area, setArea] = React.useState(areas[0]?.key ?? "")
  const [picked, setPicked] = React.useState<number | null>(null)

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    return digimon.filter(
      (d) =>
        (!query ||
          d.name.toLowerCase().includes(query) ||
          areaOf.get(d.id)?.name.toLowerCase().includes(query)) &&
        (!stages.length || stages.includes(d.stage)) &&
        (!wildOnly || areaOf.has(d.id))
    )
  }, [digimon, areaOf, q, stages, wildOnly])

  const sel = areas.find((a) => a.key === area) ?? areas[0]
  // How much taller than its usual room the area's list is (px): dragging its handle up lays it over
  // the map, down brings it back, never below the end of the map. Every visit starts at 0.
  const [extra, setExtra] = React.useState(0)
  const mapRef = React.useRef<HTMLDivElement>(null)
  const slotRef = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<{ y: number; extra: number } | null>(null)
  const clamp = (v: number) => {
    const slot = slotRef.current?.offsetHeight ?? 0
    const map = mapRef.current?.offsetHeight ?? 0
    const max = Math.min(MAX_LIST, slot + map - 24)
    return Math.round(Math.max(0, Math.min(max - slot, v)))
  }

  // With the list laid over the map, the map slides up to show what the list covers: dragged, with
  // the mouse wheel, or by itself to the area picked from the list. Never more than the list covers.
  const [pan, setPan] = React.useState(0)
  const shift = Math.min(pan, extra)
  const [panning, setPanning] = React.useState(false)
  const panDrag = React.useRef<{ y: number; pan: number } | null>(null)
  const covered = React.useRef(0)
  React.useEffect(() => {
    covered.current = extra
  }, [extra])
  const fitPan = (v: number, cover = extra) =>
    Math.round(Math.max(0, Math.min(cover, v)))
  const resetList = () => {
    setExtra(0)
    setPan(0)
  }
  React.useEffect(() => {
    const el = mapRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      const cover = covered.current
      if (cover <= 0) return
      e.preventDefault()
      setPan((p) =>
        Math.round(Math.max(0, Math.min(cover, Math.min(p, cover) + e.deltaY)))
      )
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [])
  /** Slides the map so an area's pin shows above the list */
  const focus = (a: DwArea) => {
    const h = mapRef.current?.offsetHeight ?? 0
    if (!h || extra <= 0) return
    const y = ((a.pin[1] - SKY_CUT) / SHOWN_H) * h - shift
    const seen = h - extra
    if (y < 40 || y > seen - 40) setPan(fitPan(shift + y - seen / 2))
  }

  const pick = (d: DwMini) => {
    setPicked(d.id)
    const a = areaOf.get(d.id)
    if (a) {
      setArea(a.key)
      focus(a)
    }
  }

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start">
        <h1 className="text-[30px] leading-[1.05] font-bold tracking-[-0.025em] lg:text-[40px]">
          {l.title}
        </h1>
        <InputGroup className="h-10">
          <InputGroupInput
            aria-label={l.search}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={l.search}
            autoComplete="off"
            type="search"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
        <div className="grid grid-cols-2 gap-1.5">
          <ToggleGroup
            multiple
            value={stages}
            onValueChange={setStages}
            spacing={1.5}
            className="contents"
          >
            {DW_STAGES.map((s) => (
              <ToggleGroupItem key={s} value={s} className={CHIP}>
                {w.stages[s]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Toggle
            pressed={wildOnly}
            onPressedChange={setWildOnly}
            className={CHIP}
          >
            {l.wildOnly}
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
              {areaOf.size}
            </span>
          </Toggle>
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          {fmt(l.shown, { n: list.length, total: digimon.length })}
        </p>
        {list.length ? (
          <div className="-mx-1 grid content-start gap-0.5 px-1 max-lg:max-h-[60svh] max-lg:overflow-y-auto lg:scroll-thin lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {list.map((d) => {
              const a = areaOf.get(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={d.id === picked}
                  onClick={() => pick(d)}
                  className={cn(
                    "grid h-12 shrink-0 grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg px-2.5 text-left transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
                    d.id === picked && ROW_ON
                  )}
                >
                  <DwFace id={d.id} />
                  <span className="grid min-w-0 gap-px">
                    <span className="truncate text-sm font-semibold">
                      {d.name}
                    </span>
                    <span
                      className={cn(
                        "truncate text-xs",
                        a ? "text-muted-foreground" : "text-[#7d8699]"
                      )}
                    >
                      {a ? a.name : l.notWild}
                    </span>
                  </span>
                  {a?.version && <VersionGlyph version={a.version} />}
                </button>
              )
            })}
          </div>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>{l.emptyTitle}</EmptyTitle>
              <EmptyDescription>{l.emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </aside>

      {/* On a large screen the map column fits the window: only the Digimon lists scroll */}
      <div className="flex min-w-0 flex-col gap-3 max-lg:-order-1 max-lg:row-start-1 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:h-[calc(100svh-var(--header-h)-3rem)] lg:gap-0 lg:self-start">
        <div
          ref={mapRef}
          className="relative -mx-4 shrink-0 overflow-hidden bg-[#1f5fd6] max-lg:-mt-4 lg:-mt-6 lg:-mr-8 lg:ml-0"
          style={{ aspectRatio: `${MAP_W} / ${SHOWN_H}` }}
          onPointerDown={(e) => {
            if (extra <= 0 || (e.target as Element).closest("button")) return
            e.currentTarget.setPointerCapture(e.pointerId)
            panDrag.current = { y: e.clientY, pan: shift }
            setPanning(true)
          }}
          onPointerMove={(e) => {
            if (panDrag.current)
              setPan(
                fitPan(panDrag.current.pan + panDrag.current.y - e.clientY)
              )
          }}
          onPointerUp={() => {
            panDrag.current = null
            setPanning(false)
          }}
          onPointerCancel={() => {
            panDrag.current = null
            setPanning(false)
          }}
        >
          <div
            className={cn(
              "absolute inset-0",
              extra > 0 && (panning ? "cursor-grabbing" : "cursor-grab"),
              !panning && "transition-transform duration-300 ease-out"
            )}
            style={shift ? { transform: `translateY(${-shift}px)` } : undefined}
          >
            {/* The map smoothed 3x the way the sprites are (pixelscale), so it stays pixel art when it fills the screen */}
            {/* eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, nothing to optimize */}
            <img
              src="/dwdd/map/world@3x.png"
              alt={l.mapAlt}
              width={MAP_W}
              height={MAP_H}
              draggable={false}
              className="absolute inset-x-0 bottom-0 h-auto w-full max-w-none select-none [image-rendering:pixelated]"
            />
            {areas.map((a) => {
              const on = a.key === sel?.key
              return (
                <button
                  key={a.key}
                  type="button"
                  aria-pressed={on}
                  aria-label={fmt(l.areaLabel, {
                    area: a.name,
                    n: a.digimon.length,
                  })}
                  onClick={() => setArea(a.key)}
                  className={cn(
                    "group absolute grid -translate-x-1/2 -translate-y-[9px] justify-items-center gap-1 outline-none",
                    on ? "z-20" : "z-10 hover:z-20"
                  )}
                  style={{
                    left: `${(a.pin[0] / MAP_W) * 100}%`,
                    top: `${((a.pin[1] - SKY_CUT) / SHOWN_H) * 100}%`,
                  }}
                >
                  <span
                    className={cn(
                      "rounded-full border-[3px] shadow-[0_2px_6px_rgba(0,0,0,.5)] transition-transform group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-ring",
                      on
                        ? "size-4 border-white bg-primary ring-6 ring-primary/35"
                        : "size-3 border-[#15181f] bg-white"
                    )}
                  />
                  <span
                    className={cn(
                      "flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
                      on
                        ? "bg-white text-[#15181f] shadow-[0_2px_8px_rgba(0,0,0,.45)]" // white, not gold: the Dawn sun stays visible
                        : "bg-[#15181f]/86 text-[#eef1f6] max-sm:hidden"
                    )}
                  >
                    {a.name}
                    <span className="font-medium tabular-nums opacity-75">
                      {a.digimon.length}
                    </span>
                    {a.version && (
                      <VersionGlyph version={a.version} className="size-3" />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          {/* The legend sits on the map, so the area's Digimon get the room */}
          <div className="absolute bottom-2 left-2 z-30 flex flex-wrap gap-x-3 gap-y-1 rounded-md bg-[#15181f]/86 px-2 py-1 text-[11px] text-[#c6cdda] max-sm:hidden">
            {DW_VERSIONS.map((v) => (
              <span key={v} className="flex items-center gap-1.5">
                <VersionGlyph version={v} />
                {fmt(l.onlyIn, { version: w.version[v] })}
              </span>
            ))}
            <span>{l.legend}</span>
          </div>
        </div>

        {sel && (
          <div
            ref={slotRef}
            className="relative lg:-mr-8 lg:-mb-6 lg:min-h-0 lg:flex-1"
          >
            <section
              className="flex flex-col gap-2.5 rounded-2xl border border-border bg-[#181c24] p-3.5 lg:absolute lg:inset-x-0 lg:bottom-0 lg:z-40 lg:h-full lg:rounded-none lg:border-0 lg:border-t lg:px-8 lg:pt-2 lg:pb-5"
              style={extra ? { height: `calc(100% + ${extra}px)` } : undefined}
            >
              <div
                role="separator"
                aria-orientation="horizontal"
                aria-label={l.resize}
                title={l.resize}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  drag.current = { y: e.clientY, extra }
                }}
                onPointerMove={(e) => {
                  if (drag.current) {
                    const next = clamp(
                      drag.current.extra + drag.current.y - e.clientY
                    )
                    setExtra(next)
                    // The map never stays slid further than the list covers
                    setPan((p) => Math.min(p, next))
                  }
                }}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
                onDoubleClick={resetList}
                onKeyDown={(e) => {
                  const by = (
                    { ArrowUp: 32, ArrowDown: -32 } as Record<string, number>
                  )[e.key]
                  if (by) {
                    e.preventDefault()
                    setExtra((v) => clamp(v + by))
                  } else if (e.key === "Home") resetList()
                }}
                className="group -mx-2 -mb-1 hidden h-4 cursor-ns-resize touch-none justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex"
              >
                <span className="mt-1 h-1 w-10 rounded-full bg-[#3b4356] transition-colors group-hover:bg-primary/70" />
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  {sel.name}
                  {sel.version && (
                    <VersionGlyph version={sel.version} className="size-4" />
                  )}
                </h2>
                <span className="text-[13px] text-muted-foreground">
                  {fmt(l.wild, { n: sel.digimon.length })} · {l.areaNote}
                </span>
              </div>
              <div className="-mx-1 grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] content-start gap-2 px-1 lg:scroll-thin lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                {[...sel.digimon]
                  .sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0))
                  .map((id) => {
                    const d = byId.get(id)
                    return (
                      d && (
                        <Link
                          key={id}
                          href={`/${locale}/dawn-dusk/${d.slug}`}
                          className={cn(
                            "grid h-14 grid-cols-[48px_minmax(0,1fr)] items-center gap-2.5 rounded-xl border border-border bg-[#1a1e27] pr-2.5 pl-1.5 transition-colors outline-none hover:border-primary/60 hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
                            id === picked && "border-primary/55 bg-primary/10"
                          )}
                        >
                          <DwFace id={id} size={48} />
                          <span className="grid min-w-0 gap-0.5">
                            <span className="truncate text-sm font-semibold">
                              {d.name}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              {w.stages[d.stage]}
                            </span>
                          </span>
                        </Link>
                      )
                    )
                  })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
