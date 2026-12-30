"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRightIcon, CrosshairIcon, NetworkIcon, PlusIcon, Undo2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DwSpriteBox, Requirements, SpeciesIcon, VersionIcon } from "@/components/dwdd/bits"
import type { Dictionary } from "@/lib/dictionaries"
import type { DwFusion, DwGraph, DwGraphNode, DwRequirement } from "@/lib/dwdd-types"
import { fmt, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The Dawn/Dusk evolution map: the same dialog as Time Stranger's. The tree (two steps each way)
// and the focus look show evolutions (and Armor ones); DNA fusions have their own tab, so the
// tree doesn't turn into a tangle.

const DEPTH = 2
const NODE_W = 184
const NODE_H = 48
const ROW = 56
const COL_GAP = 56

type View = "tree" | "focus" | "dna"
interface Edge {
  from: number
  to: number
  rq: DwRequirement[]
  egg?: string
}
interface Graph {
  node: Map<number, DwGraphNode>
  out: Map<number, Edge[]>
  in: Map<number, Edge[]>
  dna: DwFusion[]
}

let graphPromise: Promise<Graph> | null = null
const loadGraph = () =>
  (graphPromise ??= fetch("/api/dwdd-graph")
    .then((r) => r.json() as Promise<DwGraph>)
    .then(({ nodes, dna }) => {
      const g: Graph = { node: new Map(), out: new Map(), in: new Map(), dna }
      for (const n of nodes) g.node.set(n.id, n)
      for (const n of nodes)
        for (const e of n.to) {
          if (!g.node.has(e.id)) continue
          const edge = { from: n.id, to: e.id, rq: e.rq, egg: e.egg }
          g.out.set(n.id, [...(g.out.get(n.id) ?? []), edge])
          g.in.set(e.id, [...(g.in.get(e.id) ?? []), edge])
        }
      return g
    }))

const uniq = (xs: number[]) => [...new Set(xs)]
const forward = (g: Graph, id: number) => uniq((g.out.get(id) ?? []).map((e) => e.to))
const backward = (g: Graph, id: number) => uniq((g.in.get(id) ?? []).map((e) => e.from))

export function DwEvolutionMap({ rootId, locale, t }: { rootId: number; locale: Locale; t: Dictionary }) {
  const [open, setOpen] = React.useState(false)
  const [graph, setGraph] = React.useState<Graph | null>(null)
  const [centre, setCentre] = React.useState(rootId)
  const [view, setView] = React.useState<View>("tree")

  // Fetched on first open only: most visits never open the map
  React.useEffect(() => {
    if (!open || graph) return
    let alive = true
    loadGraph().then((g) => alive && setGraph(g))
    return () => {
      alive = false
    }
  }, [open, graph])

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) setCentre(rootId)
  }

  const root = graph?.node.get(centre)
  const fusions = graph ? graph.dna.filter((x) => x.a === centre || x.b === centre || x.to === centre).length : 0
  const hint = view === "dna" ? fmt(t.dw.map.hintDna, { name: root?.name ?? "" }) : view === "focus" ? t.evoMap.hintFocus : t.evoMap.hint
  const shared = {
    graph: graph!,
    root: root!,
    pageId: rootId,
    locale,
    t,
    onCentre: setCentre,
    onNavigate: () => setOpen(false),
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        <NetworkIcon data-icon="inline-start" />
        {t.evoMap.open}
      </DialogTrigger>
      <DialogContent className="h-[min(760px,calc(100svh-2rem))] grid-rows-[auto_minmax(0,1fr)_auto] gap-3 p-5 text-sm sm:max-w-[min(1240px,calc(100%-2rem))]">
        <div className="flex flex-wrap items-start gap-3 pr-8">
          <DialogHeader className="min-w-0 flex-1">
            <DialogTitle className="flex items-center gap-3 font-heading text-xl">
              <span aria-hidden className="h-5 w-1 bg-brand" />
              {fmt(t.evoMap.title, { name: root?.name ?? "" })}
            </DialogTitle>
            <DialogDescription>{hint}</DialogDescription>
          </DialogHeader>
          <Tabs value={view} onValueChange={(v) => setView(v as View)}>
            <TabsList>
              <TabsTrigger value="tree">{t.evoMap.tree}</TabsTrigger>
              <TabsTrigger value="focus">{t.evoMap.focus}</TabsTrigger>
              <TabsTrigger value="dna">
                {t.dw.map.dna}
                {graph && <span className="text-muted-foreground tabular-nums">{fusions}</span>}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {graph && root ? (
          view === "dna" ? (
            <DnaBody key={centre} {...shared} onMap={(id) => (setCentre(id), setView("tree"))} />
          ) : view === "focus" ? (
            <FocusBody key={centre} {...shared} />
          ) : (
            <TreeBody key={centre} {...shared} />
          )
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

interface BodyProps {
  graph: Graph
  root: DwGraphNode
  pageId: number
  locale: Locale
  t: Dictionary
  onCentre: (id: number) => void
  onNavigate: () => void
}

const href = (locale: Locale, n: DwGraphNode) => `/${locale}/dawn-dusk/${n.slug}`
const LABEL = "text-[11px] font-medium tracking-wide text-muted-foreground uppercase"

function Sprite({ n, size }: { n: DwGraphNode; size: number }) {
  return <DwSpriteBox id={n.id} w={n.w} h={n.h} body={n.body} box={size} />
}

/** The bottom bar: a Digimon, what it needs, and where to go from there */
function Panel({
  n,
  label,
  children,
  actions,
  t,
}: {
  n: DwGraphNode
  label: string
  children: React.ReactNode
  actions: React.ReactNode
  t: Dictionary
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg bg-muted px-4 py-3">
      <Sprite n={n} size={44} />
      <div className="grid min-w-40 gap-0.5">
        <span className="flex items-center gap-2 font-heading text-lg leading-tight font-semibold">
          {n.name}
          <VersionIcon version={n.version} t={t} />
        </span>
        <span className="text-xs text-muted-foreground">
          {t.dw.stages[n.stage]} · {t.dw.speciesNames[n.species]}
        </span>
      </div>
      <div className="grid min-w-0 flex-1 gap-1">
        <span className={LABEL}>{label}</span>
        {children}
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  )
}

function BackButton({ graph, root, pageId, t, onCentre }: BodyProps) {
  if (root.id === pageId) return null
  return (
    <Button variant="ghost" onClick={() => onCentre(pageId)}>
      <Undo2Icon data-icon="inline-start" />
      {fmt(t.evoMap.backTo, { name: graph.node.get(pageId)?.name ?? "" })}
    </Button>
  )
}

// ---- Tree ----

interface Column {
  depth: number
  ids: number[]
}
const key = (depth: number, id: number) => `${depth}:${id}`

function buildColumns(g: Graph, rootId: number): Column[] {
  const side = (step: (id: number) => number[]) => {
    const cols: number[][] = []
    const seen = new Set([rootId])
    let prev = [rootId]
    for (let d = 0; d < DEPTH; d++) {
      const ids: number[] = []
      for (const id of prev)
        for (const x of step(id))
          if (!seen.has(x)) {
            seen.add(x)
            ids.push(x)
          }
      if (!ids.length) break
      cols.push(ids)
      prev = ids
    }
    return cols
  }
  const back = side((id) => backward(g, id))
  const fwd = side((id) => forward(g, id))
  return [
    ...back.map((ids, i) => ({ depth: -(i + 1), ids })).reverse(),
    { depth: 0, ids: [rootId] },
    ...fwd.map((ids, i) => ({ depth: i + 1, ids })),
  ]
}

function TreeBody(props: BodyProps) {
  const { graph, root, pageId, locale, t, onCentre, onNavigate } = props
  const [picked, setPicked] = React.useState<string | null>(null)
  const columns = React.useMemo(() => buildColumns(graph, root.id), [graph, root.id])
  const tallest = Math.max(...columns.map((c) => c.ids.length))
  const height = tallest * ROW - (ROW - NODE_H)
  const width = columns.length * NODE_W + (columns.length - 1) * COL_GAP
  const name = (id: number) => graph.node.get(id)?.name ?? ""

  const pos = new Map<string, { x: number; y: number }>()
  columns.forEach((c, ci) => {
    const top = (height - (c.ids.length * ROW - (ROW - NODE_H))) / 2
    c.ids.forEach((id, i) => pos.set(key(c.depth, id), { x: ci * (NODE_W + COL_GAP), y: top + i * ROW }))
  })

  // Links between neighbouring columns, from the column nearer the middle outwards
  const links: { from: string; to: string }[] = []
  for (const c of columns) {
    if (c.depth === 0) continue
    const inner = columns.find((x) => x.depth === c.depth - Math.sign(c.depth))!
    for (const p of inner.ids) {
      const opts = c.depth > 0 ? forward(graph, p) : backward(graph, p)
      for (const id of c.ids) if (opts.includes(id)) links.push({ from: key(inner.depth, p), to: key(c.depth, id) })
    }
  }

  const lit = new Set<string>()
  const onPath = new Set<string>()
  if (picked) {
    let front = new Set([picked])
    onPath.add(picked)
    let depth = Number(picked.split(":")[0])
    while (depth !== 0) {
      const innerDepth = depth - Math.sign(depth)
      const next = new Set<string>()
      for (const l of links)
        if (front.has(l.to) && Number(l.from.split(":")[0]) === innerDepth) {
          lit.add(`${l.from}>${l.to}`)
          next.add(l.from)
          onPath.add(l.from)
        }
      front = next
      depth = innerDepth
    }
  }

  const line = (l: { from: string; to: string }) => {
    const a = pos.get(l.from)!
    const b = pos.get(l.to)!
    const [left, right] = a.x < b.x ? [a, b] : [b, a]
    const x1 = left.x + NODE_W
    const y1 = left.y + NODE_H / 2
    const x2 = right.x
    const y2 = right.y + NODE_H / 2
    const mid = (x1 + x2) / 2
    return `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`
  }

  // What the panel explains: the step into the picked Digimon (from the one before it on the path);
  // behind the middle, the step out of it towards the middle; with nothing picked, how the middle
  // one is reached
  const pickedDepth = picked ? Number(picked.split(":")[0]) : 0
  const pickedId = picked ? Number(picked.split(":")[1]) : root.id
  const sel = graph.node.get(pickedId)!
  let edges: Edge[]
  let label = t.evoMap.requirements
  if (pickedDepth > 0) {
    const from = new Set([...onPath].filter((k) => Number(k.split(":")[0]) === pickedDepth - 1).map((k) => Number(k.split(":")[1])))
    edges = (graph.in.get(pickedId) ?? []).filter((e) => from.has(e.from))
  } else if (pickedDepth < 0) {
    const to = new Set([...onPath].filter((k) => Number(k.split(":")[0]) === pickedDepth + 1).map((k) => Number(k.split(":")[1])))
    edges = (graph.out.get(pickedId) ?? []).filter((e) => to.has(e.to))
    label = `${t.digimon.evolvesTo} ${[...to].map(name).join(" / ")}`
  } else {
    edges = graph.in.get(root.id) ?? []
  }

  if (columns.length === 1) return <p className="py-10 text-center text-muted-foreground">{t.evoMap.empty}</p>

  return (
    <>
      <div className="scroll-thin flex min-h-0 overflow-auto rounded-lg bg-background/60 p-4">
        <div className="m-auto grid shrink-0 gap-3" style={{ width }}>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${columns.length}, ${NODE_W}px)`, columnGap: COL_GAP }}>
            {columns.map((c) => (
              <span key={c.depth} className={cn("truncate", LABEL, c.depth === 0 && "text-highlight")}>
                {uniq(c.ids.map((id) => DW_STAGE_INDEX[graph.node.get(id)!.stage]))
                  .sort()
                  .slice(0, 2)
                  .map((i) => t.dw.stages[STAGE_KEYS[i]])
                  .join(" / ")}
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
                const n = graph.node.get(id)!
                const k = key(c.depth, id)
                const p = pos.get(k)!
                const isRoot = c.depth === 0
                const isPicked = k === picked
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={isPicked}
                    onClick={() => setPicked(isPicked || isRoot ? null : k)}
                    onDoubleClick={() => !isRoot && onCentre(id)}
                    className={cn(
                      "absolute flex items-center gap-2 rounded-md bg-card px-2 text-left ring-1 ring-border transition-[box-shadow,background-color] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                      isRoot && "bg-muted font-semibold ring-2 ring-primary",
                      isPicked && "font-semibold ring-2 ring-brand",
                      picked && !onPath.has(k) && !isRoot && "opacity-55"
                    )}
                    style={{ left: p.x, top: p.y, width: NODE_W, height: NODE_H }}
                  >
                    <Sprite n={n} size={36} />
                    <span className="min-w-0 flex-1 truncate">{n.name}</span>
                    <VersionIcon version={n.version} t={t} />
                    <SpeciesIcon species={n.species} />
                  </button>
                )
              })
            )}
          </div>
        </div>
      </div>

      <Panel
        n={sel}
        label={label}
        t={t}
        actions={
          <>
            <BackButton {...props} />
            {picked && (
              <Button variant="outline" onClick={() => onCentre(sel.id)}>
                <CrosshairIcon data-icon="inline-start" />
                {t.evoMap.centre}
              </Button>
            )}
            {sel.id !== pageId && (
              <Button render={<Link href={href(locale, sel)} onClick={onNavigate} />} nativeButton={false}>
                {t.evoMap.openPage}
              </Button>
            )}
          </>
        }
      >
        <EdgeList edges={edges} graph={graph} showFrom={pickedDepth === 0 && edges.length > 1} t={t} locale={locale} />
      </Panel>
    </>
  )
}

const STAGE_KEYS = ["inTraining", "rookie", "champion", "ultimate", "mega"] as const
const DW_STAGE_INDEX: Record<string, number> = Object.fromEntries(STAGE_KEYS.map((s, i) => [s, i]))

/** The conditions of one or more evolution steps; "From X:" in front when there are several sources */
function EdgeList({
  edges,
  graph,
  showFrom,
  t,
  locale,
}: {
  edges: Edge[]
  graph: Graph
  showFrom: boolean
  t: Dictionary
  locale: Locale
}) {
  const nameOf = (id: number) => graph.node.get(id)?.name ?? ""
  if (!edges.length) return <span className="text-xs text-muted-foreground">{t.dw.req.none}</span>
  return (
    <div className="grid gap-1">
      {edges.map((e) => (
        <span key={`${e.from}>${e.to}`} className="flex flex-wrap items-center gap-1.5">
          {showFrom && <span className="text-xs text-muted-foreground">{nameOf(e.from)}:</span>}
          <Requirements rq={e.rq} egg={e.egg} t={t} locale={locale} nameOf={nameOf} />
        </span>
      ))}
    </div>
  )
}

// ---- Focus: the Digimon big in the middle, one step each way ----

function FocusBody(props: BodyProps) {
  const { graph, root, pageId, locale, t, onCentre, onNavigate } = props
  const nameOf = (id: number) => graph.node.get(id)?.name ?? ""
  const prev = graph.in.get(root.id) ?? []
  const next = graph.out.get(root.id) ?? []
  return (
    <>
      <div className="scroll-thin flex min-h-0 overflow-auto rounded-lg bg-background/60 p-4">
        <div className="m-auto grid w-full max-w-[1100px] grid-cols-[260px_minmax(0,1fr)_340px] items-center gap-8 max-lg:grid-cols-1">
          <div className="grid content-center gap-2">
            {prev.length > 0 && <span className={LABEL}>{t.digimon.evolvesFrom}</span>}
            {prev.map((e) => {
              const n = graph.node.get(e.from)!
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onCentre(n.id)}
                  className="flex h-16 items-center gap-2.5 rounded-lg bg-card px-3 text-left ring-1 ring-border transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Sprite n={n} size={40} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-semibold">{n.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{t.dw.stages[n.stage]}</span>
                  </span>
                  <VersionIcon version={n.version} t={t} />
                  <SpeciesIcon species={n.species} />
                </button>
              )
            })}
          </div>

          <div className="grid justify-items-center gap-2 text-center">
            <div className="grid size-[220px] place-items-center rounded-full bg-card ring-2 ring-primary">
              <DwSpriteBox id={root.id} w={root.w} h={root.h} body={root.body} stage={root.stage} boost={root.boost} box={176} />
            </div>
            <span className="mt-2 flex items-center gap-2 font-heading text-xl font-semibold">
              {root.name}
              <VersionIcon version={root.version} t={t} />
              <SpeciesIcon species={root.species} className="size-5" />
            </span>
            <span className="text-xs text-muted-foreground">
              {t.dw.stages[root.stage]} · {t.dw.speciesNames[root.species]}
              {root.id === pageId && ` · ${t.evoMap.current}`}
            </span>
          </div>

          <div className="grid content-center gap-2">
            {next.length > 0 ? <span className={LABEL}>{t.digimon.evolvesTo}</span> : <span className="text-muted-foreground">{t.evoMap.lineEnd}</span>}
            {next.map((e) => {
              const n = graph.node.get(e.to)!
              return (
                <button
                  key={`${n.id}-${e.egg ?? ""}`}
                  type="button"
                  onClick={() => onCentre(n.id)}
                  className="grid gap-2 rounded-lg bg-card p-3 text-left ring-1 ring-border transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-2.5">
                    <Sprite n={n} size={36} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{n.name}</span>
                    <VersionIcon version={n.version} t={t} />
                    <SpeciesIcon species={n.species} />
                  </span>
                  <Requirements rq={e.rq} egg={e.egg} t={t} locale={locale} nameOf={nameOf} />
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <BackButton {...props} />
        {root.id !== pageId && (
          <Button render={<Link href={href(locale, root)} onClick={onNavigate} />} nativeButton={false}>
            {fmt(t.evoMap.openPageOf, { name: root.name })}
          </Button>
        )}
      </div>
    </>
  )
}

// ---- DNA fusions ----

function DnaBody(props: BodyProps & { onMap: (id: number) => void }) {
  const { graph, root, pageId, locale, t, onMap, onNavigate } = props
  const nameOf = (id: number) => graph.node.get(id)?.name ?? ""
  const into = graph.dna.filter((x) => x.a === root.id || x.b === root.id)
  const from = graph.dna.filter((x) => x.to === root.id)
  const [picked, setPicked] = React.useState<DwFusion | null>(into[0] ?? from[0] ?? null)

  if (!into.length && !from.length)
    return <p className="py-10 text-center text-muted-foreground">{fmt(t.dw.map.noDna, { name: root.name })}</p>

  const card = (id: number) => {
    const n = graph.node.get(id)!
    return (
      <span className="flex min-w-0 items-center gap-2">
        <Sprite n={n} size={40} />
        <span className="grid min-w-0">
          <span className="flex min-w-0 items-center gap-1.5 font-semibold">
            <span className="truncate">{n.name}</span>
            <VersionIcon version={n.version} t={t} />
          </span>
          <span className="truncate text-xs text-muted-foreground">{t.dw.stages[n.stage]}</span>
        </span>
      </span>
    )
  }
  const row = (x: DwFusion) => {
    // The Digimon of this page first
    const [a, b] = x.b === root.id ? [x.b, x.a] : [x.a, x.b]
    const on = picked === x
    return (
      <button
        key={`${x.a}+${x.b}>${x.to}`}
        type="button"
        aria-pressed={on}
        onClick={() => setPicked(x)}
        onDoubleClick={() => onMap(x.to)}
        className={cn(
          "grid w-full grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)_16px_minmax(0,1fr)] items-center gap-3 rounded-lg bg-card px-3.5 py-2.5 text-left ring-1 ring-border transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:grid-cols-[200px_16px_200px_16px_220px_minmax(0,1fr)]",
          on && "bg-brand/6 ring-2 ring-brand"
        )}
      >
        {card(a)}
        <PlusIcon className="size-4 text-muted-foreground" />
        {card(b)}
        <ArrowRightIcon className="size-4 text-muted-foreground" />
        {card(x.to)}
        <Requirements rq={x.requires} t={t} locale={locale} nameOf={nameOf} className="justify-end max-lg:hidden" />
      </button>
    )
  }
  const result = picked ? graph.node.get(picked.to)! : root

  return (
    <>
      <div className="scroll-thin min-h-0 overflow-auto rounded-lg bg-background/60 p-4">
        <div className="grid content-start gap-5">
          {into.length > 0 && (
            <section className="grid gap-2">
              <h3 className={LABEL}>
                {fmt(t.dw.map.dnaIn, { name: root.name })} · {into.length}
              </h3>
              {into.map(row)}
            </section>
          )}
          {from.length > 0 && (
            <section className="grid gap-2">
              <h3 className={LABEL}>
                {fmt(t.dw.map.dnaOut, { name: root.name })} · {from.length}
              </h3>
              {from.map(row)}
            </section>
          )}
        </div>
      </div>
      {picked && (
        <Panel
          n={result}
          label={t.dw.map.fuse}
          t={t}
          actions={
            <>
              <BackButton {...props} />
              <Button variant="outline" onClick={() => onMap(result.id)}>
                <NetworkIcon data-icon="inline-start" />
                {fmt(t.dw.map.mapOf, { name: result.name })}
              </Button>
              {result.id !== pageId && (
                <Button render={<Link href={href(locale, result)} onClick={onNavigate} />} nativeButton={false}>
                  {t.evoMap.openPage}
                </Button>
              )}
            </>
          }
        >
          <span className="flex flex-wrap items-center gap-1.5">
            <span>
              {nameOf(picked.a)} + {nameOf(picked.b)}
            </span>
            <Requirements rq={picked.requires} t={t} locale={locale} nameOf={nameOf} />
          </span>
        </Panel>
      )}
    </>
  )
}
