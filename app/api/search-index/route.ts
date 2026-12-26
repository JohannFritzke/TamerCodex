import { getGame, slugOf } from "@/lib/game"

// Index for the global search (Ctrl+K). Built once at build time and served as a static file;
// the search dialog downloads it the first time it opens.
export const dynamic = "force-static"

export function GET() {
  const { digimon, skills, lookups, learners, images } = getGame()
  const two = (v: { pt?: string; en?: string } | null | undefined) => ({
    pt: v?.pt ?? v?.en ?? "",
    en: v?.en ?? v?.pt ?? "",
  })
  return Response.json({
    digimon: digimon.map((d) => ({
      slug: slugOf(d.key),
      fg: d.fieldGuide,
      color: d.color ?? "#555555",
      art: images.art.has(d.id),
      icon: images.icon.has(d.id),
      n: two(d.name),
      gen: two(lookups.generations[String(d.generation)]),
    })),
    // Only skills that some playable Digimon learns
    skills: skills
      .filter((s) => learners.has(s.id) && s.name)
      .map((s) => ({ id: s.id, n: two(s.name), e: s.element })),
  })
}
