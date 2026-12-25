import type { EvoGraphNode } from "@/lib/view-types"

let graphPromise: Promise<Map<number, EvoGraphNode>> | null = null

/** The evolution graph (/api/evo-graph), fetched once and shared by everything that needs it */
export const loadEvoGraph = () =>
  (graphPromise ??= fetch("/api/evo-graph")
    .then((r) => r.json() as Promise<EvoGraphNode[]>)
    .then((nodes) => new Map(nodes.map((n) => [n.id, n]))))
