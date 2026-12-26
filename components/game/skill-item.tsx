import type { Dictionary } from "@/lib/dictionaries"

export const hitsText = (hits: [number, number] | null) =>
  hits ? (hits[0] === hits[1] ? String(hits[0]) : `${hits[0]}–${hits[1]}`) : "–"

export const kindName = (t: Dictionary, kind: string) => t.kinds[kind as keyof Dictionary["kinds"]] ?? kind
