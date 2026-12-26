import "server-only"

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { AnimSize } from "@/lib/view-types"

/**
 * The animated idles (npm run data:anims): slug -> [width, height, centre, version].
 * Read once in production; in development on every request, so a new recording shows at once.
 */
let anims: Record<string, [number, number, number?, string?]> | null = null
/**
 * Per-Digimon size fixes (data/manual/anim-scale.json): slug -> factor on its share of the stage,
 * for a pose that makes it look smaller or bigger than others of its level. Still never upscaled.
 */
let animScale: Record<string, number> | null = null
/**
 * How tall the Digimon stands, as a share of the stage, by generation: the recordings don't keep
 * the real proportions, so a higher level simply stands taller.
 */
const STAGE_SHARE: Record<number, number> = {
  1: 0.28,
  2: 0.36,
  3: 0.5,
  4: 0.64,
  5: 0.78,
  6: 0.9,
  7: 0.95,
  8: 0.64,
  9: 0.64,
  10: 0.78,
  11: 0.78,
  12: 0.78,
  13: 0.78,
}

function load() {
  if (anims && process.env.NODE_ENV !== "development") return
  const file = join(process.cwd(), "data", "dist", "anims.json")
  anims = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}
  const scale = join(process.cwd(), "data", "manual", "anim-scale.json")
  animScale = existsSync(scale) ? JSON.parse(readFileSync(scale, "utf8")) : {}
}

/** The animated idle of a Digimon and how tall it stands on the stage; null when there is none */
export function animOf(slug: string, generation: number): AnimSize | null {
  load()
  const size = anims![slug]
  return size
    ? {
        width: size[0],
        height: size[1],
        centre: size[2] ?? 0.5,
        version: size[3] ?? "",
        share: Math.min(
          1,
          (STAGE_SHARE[generation] ?? 0.64) * (animScale![slug] ?? 1)
        ),
      }
    : null
}
