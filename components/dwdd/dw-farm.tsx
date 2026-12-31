"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { ArrowDownIcon, ArrowUpIcon, SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Dictionary } from "@/lib/dictionaries"
import type { DwFarm, DwGood } from "@/lib/dwdd-types"
import { fmt, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// Dawn/Dusk farm builder, a visual preview. As in the game, the player only picks goods: each one
// takes a fixed spot of the island by its order (the 1st good spot 1, and so on). The only rules are
// the farm's memory (each good takes 4-16 G) and how many spots the island has.

const RANKS = ["S", "A", "B", "C", "D"] as const
const RANK_COLOR: Record<string, string> = {
  S: "#f2c94c",
  A: "#e8743b",
  B: "#7cc4e8",
  C: "#9fd47a",
  D: "#a7b0c0",
}
/** The size of the large islands: the map box is drawn to it, so the Basic island shows half as big */
const BIG_W = 512

const goodUrl = (id: number) => `/dwdd/goods/${id}.png`
const terrainUrl = (id: number) => `/dwdd/farm/${id}.png`

interface Props {
  locale: Locale
  t: Dictionary
  farm: DwFarm
}

/** Reads ?t= (terrain) and ?g= (goods in order) from the URL, so a farm can be shared */
export function DwFarmBuilderFromUrl(props: Props) {
  const params = useSearchParams()
  const terrain = Number(params.get("t") ?? NaN)
  const goods = (params.get("g") ?? "")
    .split(",")
    .filter(Boolean)
    .map(Number)
    .filter((id) => props.farm.goods[id])
  return (
    <DwFarmBuilder
      {...props}
      initialTerrain={props.farm.terrains[terrain] ? terrain : undefined}
      initialOrder={goods}
    />
  )
}

function Rank({ rank }: { rank: string }) {
  return (
    <span
      title={`Rank ${rank}`}
      className="grid size-[22px] shrink-0 place-items-center rounded-md text-xs font-bold text-[#15181f]"
      style={{ background: RANK_COLOR[rank] }}
    >
      {rank}
    </span>
  )
}

/** A good's sprite, standing at the bottom of a square box */
function GoodIcon({ good, box }: { good: DwGood; box: number }) {
  const s = box / 64
  return (
    <span aria-hidden className="flex shrink-0 items-end justify-center overflow-hidden" style={{ width: box, height: box }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art, nothing to optimize */}
      <img
        src={goodUrl(good.id)}
        alt=""
        width={good.w * s}
        height={good.h * s}
        draggable={false}
        loading="lazy"
        className="max-w-none [image-rendering:pixelated] select-none"
      />
    </span>
  )
}

export function DwFarmBuilder({
  t,
  farm,
  initialTerrain,
  initialOrder = [],
}: Props & { initialTerrain?: number; initialOrder?: number[] }) {
  const f = t.dw.farm
  const { goods, terrains, memory } = farm
  // Grassland by default: a large island with all 8 spots
  const [terrainId, setTerrainId] = React.useState(initialTerrain ?? 4)
  const terrain = terrains[terrainId]
  const [order, setOrder] = React.useState<number[]>(() => fitting(initialOrder, goods, memory, terrain.spots.length))
  const [q, setQ] = React.useState("")
  const [ranks, setRanks] = React.useState<string[]>([])
  const [picked, setPicked] = React.useState<number | null>(null)

  const used = order.reduce((n, id) => n + goods[id].size, 0)
  const free = memory - used
  const spotsLeft = terrain.spots.length - order.length

  // Keep the farm in the address, to share it
  React.useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set("t", String(terrainId))
    if (order.length) url.searchParams.set("g", order.join(","))
    else url.searchParams.delete("g")
    window.history.replaceState(null, "", url)
  }, [terrainId, order])

  const list = React.useMemo(() => {
    const query = q.trim().toLowerCase()
    return goods.filter(
      (g) => (!query || g.name.toLowerCase().includes(query)) && (!ranks.length || ranks.includes(g.rank))
    )
  }, [goods, q, ranks])

  const add = (g: DwGood) => {
    if (order.includes(g.id)) {
      setPicked(g.id)
      return
    }
    if (g.size > free || spotsLeft <= 0) return
    setOrder([...order, g.id])
    setPicked(g.id)
  }
  const move = (i: number, by: number) => {
    const next = [...order]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    setOrder(next)
  }
  const remove = (id: number) => {
    setOrder(order.filter((x) => x !== id))
    if (picked === id) setPicked(null)
  }
  const pickTerrain = (id: number) => {
    setTerrainId(id)
    // A smaller island keeps the first goods, as many as it has spots
    setOrder((o) => o.slice(0, terrains[id].spots.length))
  }

  const CHIP =
    "h-8 rounded-lg border border-[#333a48] px-2 text-[13px] font-medium text-[#c6cdda] hover:bg-[#1f2430] aria-pressed:border-primary/50 aria-pressed:bg-primary/14 aria-pressed:text-white max-lg:h-10"

  return (
    <div className="game-screen grid w-full gap-6 px-4 pt-4 pb-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pt-6 lg:pb-6">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:h-[calc(100svh-var(--header-h)-3rem)] lg:self-start">
        <div className="grid gap-1.5">
          <h1 className="text-[30px] leading-[1.05] font-bold tracking-[-0.025em] lg:text-[40px]">{f.title}</h1>
          <p className="text-[13px] text-muted-foreground">{fmt(f.note, { memory })}</p>
        </div>

        <section className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">{f.order}</h2>
            {order.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setOrder([])}>
                {f.clear}
              </Button>
            )}
          </div>
          {order.length ? (
            <ol className="grid gap-1">
              {order.map((id, i) => {
                const g = goods[id]
                return (
                  <li
                    key={id}
                    className={cn(
                      "grid h-11 grid-cols-[22px_36px_minmax(0,1fr)_auto_auto] items-center gap-2 rounded-lg bg-[#1c2029] pr-1 pl-2",
                      picked === id && "shadow-[inset_0_0_0_1px] shadow-primary/45"
                    )}
                  >
                    <span className="grid size-[22px] place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <GoodIcon good={g} box={36} />
                    <button
                      type="button"
                      onClick={() => setPicked(id)}
                      className="truncate text-left text-sm font-semibold outline-none focus-visible:underline"
                    >
                      {g.name}
                    </button>
                    <span className="text-[13px] font-bold tabular-nums">{g.size} G</span>
                    <span className="flex">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={fmt(f.up, { name: g.name })}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUpIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={fmt(f.down, { name: g.name })}
                        disabled={i === order.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDownIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={fmt(f.remove, { name: g.name })}
                        onClick={() => remove(id)}
                      >
                        <XIcon />
                      </Button>
                    </span>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="rounded-lg border border-dashed border-border px-3 py-3 text-[13px] text-muted-foreground">
              {f.orderEmpty}
            </p>
          )}
          <p className="text-xs text-muted-foreground">{fmt(f.orderNote, { n: terrain.spots.length })}</p>
        </section>

        <InputGroup className="h-10 shrink-0">
          <InputGroupInput
            aria-label={f.search}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={f.search}
            autoComplete="off"
            type="search"
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
        <ToggleGroup
          multiple
          value={ranks}
          onValueChange={setRanks}
          spacing={1.5}
          aria-label={f.rank}
          className="grid w-full shrink-0 grid-cols-5"
        >
          {RANKS.map((r) => (
            <ToggleGroupItem key={r} value={r} aria-label={`Rank ${r}`} className={CHIP}>
              <Rank rank={r} />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <div className="-mx-1 grid content-start gap-0.5 px-1 max-lg:max-h-[60svh] max-lg:overflow-y-auto lg:min-h-0 lg:flex-1 lg:scroll-thin lg:overflow-y-auto">
          {list.map((g) => {
            const at = order.indexOf(g.id)
            const fits = at >= 0 || (g.size <= free && spotsLeft > 0)
            const state =
              at >= 0
                ? fmt(f.onFarm, { n: at + 1 })
                : spotsLeft <= 0
                  ? f.noSpot
                  : g.size > free
                    ? fmt(f.noMemory, { n: g.size - free })
                    : f.add
            return (
              <button
                key={g.id}
                type="button"
                aria-disabled={!fits}
                onClick={() => add(g)}
                className={cn(
                  "grid h-14 shrink-0 grid-cols-[48px_minmax(0,1fr)_auto_44px] items-center gap-2.5 rounded-lg px-2.5 text-left transition-colors outline-none hover:bg-[#1f2430] focus-visible:ring-2 focus-visible:ring-ring",
                  at >= 0 && "bg-[#9fd47a]/8 shadow-[inset_0_0_0_1px_rgba(159,212,122,.35)]",
                  !fits && "cursor-not-allowed opacity-55 hover:bg-transparent"
                )}
              >
                <GoodIcon good={g} box={48} />
                <span className="grid min-w-0 gap-px">
                  <span className="truncate text-sm font-semibold">{g.name}</span>
                  <span
                    className={cn(
                      "truncate text-xs",
                      at >= 0 ? "text-[#9fd47a]" : fits ? "text-muted-foreground" : "text-[#f08a8a]"
                    )}
                  >
                    {state}
                  </span>
                </span>
                <Rank rank={g.rank} />
                <span className="text-right text-sm font-bold tabular-nums">{g.size} G</span>
              </button>
            )
          })}
        </div>
      </aside>

      <div className="grid min-w-0 content-start gap-4 max-lg:row-start-1">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-[13px] font-semibold tracking-[.06em] text-muted-foreground uppercase">{f.memory}</h2>
            <span className="text-[22px] font-bold tabular-nums">
              {used} / {memory} G
            </span>
            <span className={cn("text-[13px]", free === 0 ? "text-highlight" : "text-muted-foreground")}>
              {free === 0 ? f.full : fmt(f.free, { n: free })}
            </span>
          </div>
          <div
            role="meter"
            aria-label={f.used}
            aria-valuemin={0}
            aria-valuemax={memory}
            aria-valuenow={used}
            className="flex h-3 overflow-hidden rounded-md bg-[#262c3a]"
          >
            {order.map((id) => (
              <span
                key={id}
                title={`${goods[id].name}: ${goods[id].size} G`}
                className="border-r-2 border-[#15181f]"
                style={{ width: `${(goods[id].size / memory) * 100}%`, background: RANK_COLOR[goods[id].rank] }}
              />
            ))}
          </div>
        </div>

        {/* As wide as fits the window's height (the islands are 4:3), so the terrains stay in view */}
        <div className="mx-auto grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl border border-border bg-[#101828] lg:max-w-[calc((100svh-var(--header-h)-15.5rem)*4/3)]">
          <div
            className="relative"
            style={{ width: `${(terrain.w / BIG_W) * 100}%`, aspectRatio: `${terrain.w} / ${terrain.h}` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- pixel art, nothing to optimize */}
            <img
              src={terrainUrl(terrain.id)}
              alt={fmt(f.mapAlt, { name: terrain.name })}
              width={terrain.w}
              height={terrain.h}
              draggable={false}
              className="absolute inset-0 size-full [image-rendering:pixelated] select-none"
            />
            {terrain.spots.map(([x, y], i) => {
              const filled = i < order.length
              return (
                <span
                  key={i}
                  aria-label={fmt(f.spot, { n: i + 1 })}
                  className={cn(
                    "absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-bold",
                    filled
                      ? "bg-primary text-primary-foreground"
                      : "border border-dashed border-[#c6cdda] bg-[#15181f]/80 text-[#c6cdda]"
                  )}
                  style={{ left: `${(x / terrain.w) * 100}%`, top: `${((y + 11) / terrain.h) * 100}%`, zIndex: 1000 }}
                >
                  {i + 1}
                </span>
              )
            })}
            {order.map((id, i) => {
              const g = goods[id]
              const [x, y] = terrain.spots[i]
              return (
                <Tooltip key={id}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={`${g.name}, ${g.size} G`}
                        onClick={() => setPicked(id)}
                        className={cn(
                          "absolute rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          picked === id && "drop-shadow-[0_0_6px_rgba(242,201,76,.9)]"
                        )}
                        style={{
                          left: `${((x - g.pivot[0]) / terrain.w) * 100}%`,
                          top: `${((y - g.pivot[1]) / terrain.h) * 100}%`,
                          width: `${(g.w / terrain.w) * 100}%`,
                          zIndex: y,
                        }}
                      />
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- pixel art, nothing to optimize */}
                    <img
                      src={goodUrl(g.id)}
                      alt=""
                      width={g.w}
                      height={g.h}
                      draggable={false}
                      className="block h-auto w-full [image-rendering:pixelated] select-none"
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    {g.name} · {g.size} G
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </div>

        <section className="grid gap-2">
          <h2 className="text-[13px] font-semibold tracking-[.06em] text-muted-foreground uppercase">{f.terrain}</h2>
          <div className="flex scroll-thin gap-1.5 overflow-x-auto pb-1">
            {terrains.map((x) => {
              const on = x.id === terrainId
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickTerrain(x.id)}
                  className={cn(
                    "grid shrink-0 gap-1 rounded-xl border-2 p-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "border-primary bg-primary/10" : "border-transparent hover:bg-[#1f2430]"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- small preview of the island */}
                  <img
                    src={terrainUrl(x.id)}
                    alt=""
                    width={96}
                    height={72}
                    loading="lazy"
                    draggable={false}
                    className="h-[72px] w-24 rounded-md object-contain"
                  />
                  <span className={cn("text-xs", on ? "font-semibold text-white" : "text-muted-foreground")}>
                    {x.name}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}

/** The goods of a shared farm, in order, as long as they fit its memory and spots */
function fitting(ids: number[], goods: DwGood[], memory: number, spots: number) {
  const out: number[] = []
  let used = 0
  for (const id of ids) {
    if (out.includes(id) || out.length >= spots || used + goods[id].size > memory) continue
    out.push(id)
    used += goods[id].size
  }
  return out
}
