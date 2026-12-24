"use client"

import * as React from "react"
import { ArrowLeftIcon, ArrowRightIcon, RefreshCwIcon } from "lucide-react"
import { cn } from "@/lib/utils"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DigimonAvatar } from "@/components/game/bits"
import { evoOptions, formPartners } from "@/lib/analysis"
import type { Dictionary } from "@/lib/dictionaries"
import { fmt, htmlLang, type Locale } from "@/lib/i18n"
import type { EvoGraphNode } from "@/lib/view-types"

type Dir = "to" | "fr"
const MAX_COLUMNS = 10

let graphPromise: Promise<Map<number, EvoGraphNode>> | null = null
const loadGraph = () =>
  (graphPromise ??= fetch("/api/evo-graph")
    .then((r) => r.json() as Promise<EvoGraphNode[]>)
    .then((nodes) => new Map(nodes.map((n) => [n.id, n]))))

/**
 * Evolution planner. The start Digimon sits alone in the first column; clicking a card opens a
 * new column with where it can go (evolve) or come from (de-evolve). Clicking it again undoes.
 * Form changes (Digimon that turn into each other) appear next to the card, after a reroll icon.
 */
export function EvolutionPlanner({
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
  const [graph, setGraph] = React.useState<Map<number, EvoGraphNode> | null>(null)
  const [dir, setDir] = React.useState<Dir>("to")
  const [path, setPath] = React.useState<number[]>([])

  React.useEffect(() => {
    let alive = true
    loadGraph().then((g) => alive && setGraph(g))
    return () => {
      alive = false
    }
  }, [])

  const root = graph?.get(rootId)
  if (!graph || !root) {
    return (
      <div className="flex gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-36 w-40" />
        ))}
      </div>
    )
  }

  const chain = [rootId, ...path]
  const columns: { options: EvoGraphNode[]; selected: number | undefined }[] = []
  for (let i = 0; i < MAX_COLUMNS; i++) {
    const node = graph.get(chain[i])
    if (!node) break
    const options = evoOptions(node, dir, graph).map((id) => graph.get(id)!)
    if (!options.length) break
    columns.push({ options, selected: chain[i + 1] })
    if (chain[i + 1] == null) break
  }

  const pick = (column: number, id: number) =>
    setPath((p) => (p[column] === id ? p.slice(0, column) : [...p.slice(0, column), id]))

  const card = (
    node: EvoGraphNode,
    opts: { column?: number; start?: boolean; partner?: boolean; selected?: boolean; inRoute?: boolean; stacked?: boolean }
  ) => (
    <EvoCard
      key={node.id}
      node={node}
      graph={graph}
      dir={dir}
      locale={locale}
      t={t}
      statNames={statNames}
      generationName={generationNames[node.g]}
      {...opts}
      onPick={opts.column != null ? () => pick(opts.column!, node.id) : undefined}
    />
  )

  // De-evolving, the other form goes below the card, in the same column: the previous
  // Digimon can turn into either one. Evolving, it goes beside the card.
  const below = dir === "fr"
  const partners = (node: EvoGraphNode | undefined) => {
    if (!node) return null
    const others = formPartners(node, graph).map((id) => graph.get(id)!).filter(Boolean)
    if (!others.length) return null
    if (below) {
      return (
        <div className="grid w-52 justify-items-center gap-2">
          <span className="text-primary" title={t.planner.formChange}>
            <RefreshCwIcon className="size-5" aria-hidden />
            <span className="sr-only">{t.planner.formChange}</span>
          </span>
          {others.map((p) => card(p, { partner: true }))}
        </div>
      )
    }
    return (
      <>
        <span className="mt-[42px] self-start text-primary" title={t.planner.formChange}>
          <RefreshCwIcon className="size-5" aria-hidden />
          <span className="sr-only">{t.planner.formChange}</span>
        </span>
        <div className="grid content-start gap-2">
          <span className="text-xs font-medium text-muted-foreground">{t.planner.formChange}</span>
          {others.map((p) => card(p, { partner: true }))}
        </div>
      </>
    )
  }
  const Arrow = dir === "to" ? ArrowRightIcon : ArrowLeftIcon

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={dir}
          onValueChange={(v) => {
            setDir(v as Dir)
            setPath([])
          }}
        >
          <TabsList>
            <TabsTrigger value="to">{t.planner.evolve}</TabsTrigger>
            <TabsTrigger value="fr">{t.planner.devolve}</TabsTrigger>
          </TabsList>
        </Tabs>
        {path.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => setPath([])}>
            {t.planner.clear}
          </Button>
        )}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-3">
        <div className="flex w-max items-start gap-3">
          <div className="grid content-start gap-2">
            <span className="text-xs font-medium text-muted-foreground">{t.planner.start}</span>
            {card(root, { start: true })}
            {below && partners(root)}
          </div>
          {!below && partners(root)}
          {columns.map((c, i) => (
            <React.Fragment key={i}>
              <Arrow className="mt-[44px] size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="grid content-start gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.planner.step} {i + 1} · {c.options.length}
                </span>
                {/* Stack: each card shows only its header; the hovered one comes up whole */}
                <div className="flex flex-col">
                  {c.options.map((x, k) => {
                    const last = k === c.options.length - 1
                    return (
                      <div
                        key={x.id}
                        className={cn(
                          "group/stack relative w-52 hover:z-30 has-focus-visible:z-30",
                          !last && "h-14"
                        )}
                      >
                        <div className={cn(!last && "absolute inset-x-0 top-0")}>
                          {card(x, {
                            column: i,
                            selected: x.id === c.selected,
                            inRoute: x.id !== c.selected && chain.slice(0, i + 1).includes(x.id),
                            stacked: true,
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {below && c.selected != null && partners(graph.get(c.selected))}
              </div>
              {!below && c.selected != null && partners(graph.get(c.selected))}
            </React.Fragment>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{dir === "to" ? t.planner.hintForward : t.planner.hintBack}</p>
    </div>
  )
}

function EvoCard({
  node,
  graph,
  dir,
  locale,
  t,
  statNames,
  generationName,
  start,
  partner,
  selected,
  inRoute,
  stacked,
  onPick,
}: {
  node: EvoGraphNode
  graph: Map<number, EvoGraphNode>
  dir: Dir
  locale: Locale
  t: Dictionary
  statNames: Record<string, string>
  generationName: string
  start?: boolean
  partner?: boolean
  selected?: boolean
  inRoute?: boolean
  /** Inside a stacked column: lifts and highlights on hover */
  stacked?: boolean
  onPick?: () => void
}) {
  const next = evoOptions(node, dir, graph).length
  // End of the line: plain card, no click, but it doesn't look disabled
  const still = start || partner || !next || !onPick
  const nf = new Intl.NumberFormat(htmlLang[locale])
  const name = node.n[locale]
  const showReq = dir === "to" && !start && !partner && node.rq

  const body = (
    <>
      <div
        className="flex h-14 shrink-0 items-center gap-2 px-2"
        style={{ background: `linear-gradient(135deg, ${node.c}, transparent 85%)` }}
      >
        <DigimonAvatar digimon={{ name, color: node.c, slug: node.slug, art: node.art }} size={36} className="ring-2 ring-card" />
        <span className="truncate text-sm font-medium">{name}</span>
      </div>
      <CardContent className="flex min-h-0 flex-col gap-1.5 py-2">
        <span className="shrink-0 truncate text-[11px] text-muted-foreground">
          {inRoute
            ? t.planner.alreadyInRoute
            : `${generationName}${next > 0 ? ` · ${next === 1 ? t.planner.option : fmt(t.planner.options, { n: next })}` : ""}`}
        </span>
        {showReq && node.rq && (
          <div className="flex flex-wrap gap-1">
            {node.rq.rank > 0 && (
              <Badge variant="secondary">
                {t.planner.rank} {node.rq.rank}
              </Badge>
            )}
            {Object.entries(node.rq.min).map(([k, v]) => (
              <Badge key={k} variant="outline">
                {statNames[k]} ≥ {nf.format(v)}
              </Badge>
            ))}
            {node.rq.j.map((id) => graph.get(id)).filter(Boolean).map((p) => (
              <Badge key={p!.id} variant="outline" className="max-w-full">
                <span className="truncate">+ {p!.n[locale]}</span>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </>
  )
  const card = (
    <Card
      size="sm"
      className={cn(
        "h-[184px] w-52 shrink-0 gap-0 py-0 text-left transition-all duration-150",
        start && "ring-ring/60",
        selected && "ring-2 ring-ring",
        !still && !inRoute && "group-hover/evo:ring-ring/60",
        inRoute && "*:opacity-45",
        stacked && "shadow-md group-hover/stack:-translate-y-1 group-hover/stack:shadow-xl group-hover/stack:ring-ring"
      )}
    >
      {body}
    </Card>
  )

  // Start, form-change and end-of-line cards: no click, but they don't look disabled
  if (still) return card
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={inRoute}
      onClick={onPick}
      className="group/evo rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
    >
      {card}
    </button>
  )
}
