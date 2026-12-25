import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { getGame, slugOf } from "@/lib/game"
import type { EvoGraphNode } from "@/lib/view-types"

// Evolution graph for the planner. Built at build time and served as a static file, so the
// 466 Digimon pages share one download instead of each carrying the whole graph.
export const dynamic = "force-static"

export function GET() {
  const { digimon, images } = getGame()
  // Animated idles (npm run data:anims): slug -> [width, height, centre, version]
  const animFile = join(process.cwd(), "data", "dist", "anims.json")
  const anims: Record<string, unknown[]> = existsSync(animFile) ? JSON.parse(readFileSync(animFile, "utf8")) : {}
  const nodes: EvoGraphNode[] = digimon.map((d) => ({
    id: d.id,
    slug: slugOf(d.key),
    n: { pt: d.name.pt ?? d.name.en ?? "", en: d.name.en ?? d.name.pt ?? "" },
    c: d.color ?? "#555555",
    art: images.art.has(d.id),
    dot: images.dot.has(d.id),
    // Version of its animation's poster (first frame), or null if it has none
    av: anims[slugOf(d.key)] ? String(anims[slugOf(d.key)][3] ?? "") : null,
    a: d.attribute,
    g: d.generation,
    to: d.evolvesTo,
    fr: d.evolvesFrom,
    rq: d.evolutionRequirements
      ? {
          rank: d.evolutionRequirements.agentRank,
          min: d.evolutionRequirements.minStats as Record<string, number>,
          j: d.evolutionRequirements.jogress,
        }
      : null,
  }))
  return Response.json(nodes)
}
