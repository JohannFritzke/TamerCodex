import { dwSlug, getDw, spriteOf } from "@/lib/dwdd"
import type { DwGraph } from "@/lib/dwdd-types"

// Dawn/Dusk evolution graph for the map. Built at build time and served as a static file, so the
// Digimon pages share one download instead of each carrying the whole graph.
export const dynamic = "force-static"

export function GET() {
  const { digimon, armor, dna } = getDw()
  const graph: DwGraph = {
    nodes: digimon.map((d) => ({
      id: d.id,
      slug: dwSlug(d.name),
      name: d.name,
      stage: d.stage,
      species: d.species,
      version: d.version,
      ...(({ w, h, body, boost }) => ({ w, h, body, boost }))(spriteOf(d)),
      to: [
        ...d.evolvesTo.map((e) => ({ id: e.id, rq: e.requires })),
        ...armor.filter((a) => a.from === d.id).map((a) => ({ id: a.to, rq: a.requires, egg: a.item })),
      ],
    })),
    dna,
  }
  return Response.json(graph)
}
