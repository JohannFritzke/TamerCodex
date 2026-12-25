"use client"

import * as React from "react"
import Link from "next/link"
import { CrosshairIcon, NetworkIcon, Undo2Icon } from "lucide-react"
import { cn } from "@/lib/utils"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { AttributeIcon, DigimonAvatar, dotUrl } from "@/components/game/bits"
import { evoOptions } from "@/lib/analysis"
import type { Dictionary } from "@/lib/dictionaries"
import { loadEvoGraph } from "@/lib/evo-graph-client"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { EvoGraphNode } from "@/lib/view-types"

/** How many steps the map shows each way from the Digimon in the middle */
const DEPTH = 2
const NODE_W = 184
const NODE_H = 48
const ROW = 56
const COL_GAP = 56

type Graph = Map<number, EvoGraphNode>
interface Column {
  depth: number
  ids: number[]
}

/**
 * The evolution map of the v2 Digimon screen: a button that opens a dialog with the Digimon in the
 * middle, where it comes from on the left and what it evolves into on the right, two steps each way.
 * Clicking a Digimon lights the path to it and shows its requirements; it can be put in the middle
 * to keep exploring, or opened as a page.
 */
export function EvolutionMap({
  rootId,
  locale,
  t,
  statNames,
  generationNames,
}: {
  rootId: number
  locale: Locale
  t: Dictionary
  statNames: Record<string, string>
  generationNames: Record<string, string>
}) {
  const [open, setOpen] = React.useState(false)
  const [graph, setGraph] = React.useState<Graph | null>(null)
  const [centre, setCentre] = React.useState(rootId)
  const [picked, setPicked] = React.useState<string | null>(null)

  // Fetched on first open only: most visits never open the map
  React.useEffect(() => {
    if (!open || graph) return
    let alive = true
    loadEvoGraph().then((g) => alive && setGraph(g))
    return () => {
      alive = false
    }
  }, [open, graph])

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    // Each opening starts from this page's Digimon
    if (next) {
      setCentre(rootId)
      setPicked(null)
    }
  }

  const root = graph?.get(centre)
  const name = (id: number) => graph?.get(id)?.n[locale] ?? ""

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        <NetworkIcon data-icon="inline-start" />
        {t.evoMap.open}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-3 p-5 text-sm sm:max-w-[min(1240px,calc(100%-2rem))]">
        <DialogHeader className="pr-8">
          <DialogTitle className="flex items-center gap-3 font-heading text-xl">
            <span aria-hidden className="h-5 w-1 bg-brand" />
            {fmt(t.evoMap.title, { name: root ? name(centre) : "" })}
          </DialogTitle>
          <DialogDescription>{t.evoMap.hint}</DialogDescription>
        </DialogHeader>
        {graph && root ? (
          <MapBody
            key={centre}
            graph={graph}
            root={root}
            pageId={rootId}
            picked={picked}
            onPick={setPicked}
            onCentre={(id) => {
              setCentre(id)
              setPicked(null)
            }}
            onNavigate={() => setOpen(false)}
            locale={locale}
            t={t}
            statNames={statNames}
            generationNames={generationNames}
          />
        ) : (
          <div className="flex gap-14 py-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="grid gap-2">
                {[0, 1, 2].map((k) => (
                  <Skeleton key={k} className="h-12 w-46" />
                ))}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Columns from DEPTH steps back to DEPTH steps forward, each without repeats */
function buildColumns(graph: Graph, root: EvoGraphNode): Column[] {
  const side = (dir: "to" | "fr") => {
    const cols: number[][] = []
    const seen = new Set([root.id])
    let prev = [root.id]
    for (let d = 0; d < DEPTH; d++) {
      const ids: number[] = []
      for (const id of prev) {
        for (const x of evoOptions(graph.get(id)!, dir, graph)) {
          if (seen.has(x)) continue
          seen.add(x)
          ids.push(x)
        }
      }
      if (!ids.length) break
      // Order by where their links come from, so the lines cross as little as possible
      const at = new Map(prev.map((id, i) => [id, i]))
      const weight = (x: number) => {
        const from = prev.filter((p) => evoOptions(graph.get(p)!, dir, graph).includes(x))
        return from.reduce((a, p) => a + at.get(p)!, 0) / Math.max(1, from.length)
      }
      ids.sort((a, b) => weight(a) - weight(b))
      cols.push(ids)
      prev = ids
    }
    return cols
  }
  const back = side("fr")
  const fwd = side("to")
  return [
    ...back.map((ids, i) => ({ depth: -(i + 1), ids })).reverse(),
    { depth: 0, ids: [root.id] },
    ...fwd.map((ids, i) => ({ depth: i + 1, ids })),
  ]
}

const key = (depth: number, id: number) => `${depth}:${id}`

function MapBody({
  graph,
  root,
  pageId,
  picked,
  onPick,
  onCentre,
  onNavigate,
  locale,
  t,
  statNames,
  generationNames,
}: {
  graph: Graph
  root: EvoGraphNode
  pageId: number
  picked: string | null
  onPick: (k: string | null) => void
  onCentre: (id: number) => void
  onNavigate: () => void
  locale: Locale
  t: Dictionary
  statNames: Record<string, string>
  generationNames: Record<string, string>
}) {
  const columns = React.useMemo(() => buildColumns(graph, root), [graph, root])
  const tallest = Math.max(...columns.map((c) => c.ids.length))
  const height = tallest * ROW - (ROW - NODE_H)
  const width = columns.length * NODE_W + (columns.length - 1) * COL_GAP

  // Where each card sits; each column is centred on the tallest one
  const pos = new Map<string, { x: number; y: number }>()
  columns.forEach((c, ci) => {
    const top = (height - (c.ids.length * ROW - (ROW - NODE_H))) / 2
    c.ids.forEach((id, i) => pos.set(key(c.depth, id), { x: ci * (NODE_W + COL_GAP), y: top + i * ROW }))
  })

  // Links between neighbouring columns, drawn from the column nearer the middle outwards
  const links: { from: string; to: string }[] = []
  for (const c of columns) {
    if (c.depth === 0) continue
    const inner = columns.find((x) => x.depth === c.depth - Math.sign(c.depth))!
    const dir = c.depth > 0 ? "to" : "fr"
    for (const p of inner.ids) {
      const opts = evoOptions(graph.get(p)!, dir, graph)
      for (const id of c.ids) if (opts.includes(id)) links.push({ from: key(inner.depth, p), to: key(c.depth, id) })
    }
  }

  // The path from the middle to the picked Digimon: every route between them lights up
  const lit = new Set<string>()
  const onPath = new Set<string>()
  if (picked) {
    let front = new Set([picked])
    onPath.add(picked)
    let depth = Number(picked.split(":")[0])
    while (depth !== 0) {
      const innerDepth = depth - Math.sign(depth)
      const next = new Set<string>()
      for (const l of links) {
        if (front.has(l.to) && Number(l.from.split(":")[0]) === innerDepth) {
          lit.add(`${l.from}>${l.to}`)
          next.add(l.from)
          onPath.add(l.from)
        }
      }
      front = next
      depth = innerDepth
    }
  }

  const line = (l: { from: string; to: string }) => {
    const a = pos.get(l.from)!
    const b = pos.get(l.to)!
    // Always left to right on screen
    const [left, right] = a.x < b.x ? [a, b] : [b, a]
    const x1 = left.x + NODE_W
    const y1 = left.y + NODE_H / 2
    const x2 = right.x
    const y2 = right.y + NODE_H / 2
    const mid = (x1 + x2) / 2
    return `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`
  }

  const selected = picked ? graph.get(Number(picked.split(":")[1]))! : root
  const nf = new Intl.NumberFormat(htmlLang[locale])
  const href = (n: EvoGraphNode) => `/${locale}/digimon/${n.slug}/v2`

  if (columns.length === 1) {
    return <p className="py-10 text-center text-muted-foreground">{t.evoMap.empty}</p>
  }

  return (
    <>
      <div className="min-h-0 overflow-auto rounded-lg bg-background/60 p-4">
        <div className="mx-auto grid gap-3" style={{ width }}>
          {/* Level of each column */}
          <div className="grid" style={{ gridTemplateColumns: `repeat(${columns.length}, ${NODE_W}px)`, columnGap: COL_GAP }}>
            {columns.map((c) => (
              <span
                key={c.depth}
                className={cn(
                  "truncate text-[11px] font-medium tracking-wide text-muted-foreground uppercase",
                  c.depth === 0 && "text-highlight"
                )}
              >
                {[...new Set(c.ids.map((id) => generationNames[graph.get(id)!.g]))].slice(0, 2).join(" / ")}
              </span>
            ))}
          </div>
          <div className="relative" style={{ height }}>
            <svg aria-hidden width={width} height={height} className="absolute inset-0 overflow-visible">
              {links.map((l) => {
                const on = lit.has(`${l.from}>${l.to}`)
                return (
                  <path
                    key={`${l.from}>${l.to}`}
                    d={line(l)}
                    fill="none"
                    className={on ? "stroke-brand" : "stroke-border"}
                    strokeWidth={on ? 2.5 : 1.5}
                  />
                )
              })}
            </svg>
            {columns.flatMap((c) =>
              c.ids.map((id) => {
                const n = graph.get(id)!
                const k = key(c.depth, id)
                const p = pos.get(k)!
                const isRoot = c.depth === 0
                const isPicked = k === picked
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={isPicked}
                    onClick={() => onPick(isPicked || isRoot ? null : k)}
                    // Double click: same as "Centre here"
                    onDoubleClick={() => !isRoot && onCentre(id)}
                    className={cn(
                      "absolute flex items-center gap-2 rounded-md bg-card px-2 text-left ring-1 ring-border transition-[box-shadow,background-color] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                      isRoot && "bg-muted font-semibold ring-2 ring-primary",
                      isPicked && "font-semibold ring-2 ring-brand",
                      picked && !onPath.has(k) && !isRoot && "opacity-55"
                    )}
                    style={{ left: p.x, top: p.y, width: NODE_W, height: NODE_H }}
                  >
                    <Sprite node={n} locale={locale} size={36} />
                    <span className="min-w-0 flex-1 truncate">{n.n[locale]}</span>
                    <AttributeIcon attr={n.a} className="size-4 shrink-0" />
                  </button>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* The picked Digimon (or the one in the middle): requirements and where to go */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg bg-muted px-4 py-3">
        <Sprite node={selected} locale={locale} size={44} />
        <div className="grid min-w-40 gap-0.5">
          <span className="font-heading text-lg leading-tight font-semibold">{selected.n[locale]}</span>
          <span className="text-xs text-muted-foreground">
            {generationNames[selected.g]}
            {selected.id === pageId && ` · ${t.evoMap.current}`}
          </span>
        </div>
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {t.evoMap.requirements}
          </span>
          <div className="flex flex-wrap gap-1">
            {selected.rq && (selected.rq.rank > 0 || Object.keys(selected.rq.min).length || selected.rq.j.length) ? (
              <>
                {selected.rq.rank > 0 && (
                  <Badge variant="secondary">
                    {t.planner.rank} {selected.rq.rank}
                  </Badge>
                )}
                {Object.entries(selected.rq.min).map(([k, v]) => (
                  <Badge key={k} variant="outline">
                    {statNames[k]} ≥ {nf.format(v)}
                  </Badge>
                ))}
                {selected.rq.j
                  .map((id) => graph.get(id))
                  .filter((p): p is EvoGraphNode => Boolean(p))
                  .map((p) => (
                    <Badge key={p.id} variant="outline">
                      {t.planner.jogress} {p.n[locale]}
                    </Badge>
                  ))}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">{t.evoMap.noRequirements}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {root.id !== pageId && (
            <Button variant="ghost" onClick={() => onCentre(pageId)}>
              <Undo2Icon data-icon="inline-start" />
              {fmt(t.evoMap.backTo, { name: graph.get(pageId)?.n[locale] ?? "" })}
            </Button>
          )}
          {picked && (
            <Button variant="outline" onClick={() => onCentre(selected.id)}>
              <CrosshairIcon data-icon="inline-start" />
              {t.evoMap.centre}
            </Button>
          )}
          {selected.id !== pageId && (
            <Button render={<Link href={href(selected)} onClick={onNavigate} />} nativeButton={false}>
              {t.evoMap.openPage}
            </Button>
          )}
        </div>
      </div>
    </>
  )
}

/** The in-game pixel sprite when there is one, else the round avatar */
function Sprite({ node, locale, size }: { node: EvoGraphNode; locale: Locale; size: number }) {
  if (node.dot) {
    return (
      <span
        aria-hidden
        className="shrink-0"
        style={{
          width: size,
          height: size,
          backgroundImage: `url(${dotUrl(node.slug)})`,
          backgroundSize: "200% 200%",
          imageRendering: "pixelated",
        }}
      />
    )
  }
  return <DigimonAvatar digimon={{ name: node.n[locale], color: node.c, slug: node.slug, art: node.art }} size={size} />
}
