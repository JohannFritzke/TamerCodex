// Shared by server and client code.

export const ELEMENTS = [
  "null",
  "fire",
  "water",
  "ice",
  "plant",
  "wind",
  "electric",
  "earth",
  "steel",
  "light",
  "dark",
] as const
export type ElementKey = (typeof ELEMENTS)[number]

export const STATS = ["hp", "sp", "atk", "def", "int", "spi", "spd"] as const
export type StatKey = (typeof STATS)[number]

/** Generations shown in filters (In-Training I .. Mega +) */
export const MAIN_GENERATIONS = [1, 2, 3, 4, 5, 6, 7]
/** Attributes 0 Vaccine, 1 Data, 2 Virus, 3 Free, 4 Variable, 5 Unknown, 6 No Data */
export const ATTRIBUTES = [0, 1, 2, 3, 4, 5, 6]

// Identity colors from the game's own vocabulary (data, not theme): used as small dots.
export const ATTRIBUTE_COLOR: Record<number, string> = {
  0: "#4f8cff",
  1: "#2fbf8a",
  2: "#e5484d",
  3: "#e2a336",
  4: "#a78bfa",
  5: "#94a3b8",
  6: "#64748b",
}
export const ELEMENT_COLOR: Record<ElementKey, string> = {
  null: "#a1a1aa",
  fire: "#f97316",
  water: "#3b82f6",
  ice: "#67e8f9",
  plant: "#22c55e",
  wind: "#5eead4",
  electric: "#facc15",
  earth: "#c08a4a",
  steel: "#94a3b8",
  light: "#fde68a",
  dark: "#8b5cf6",
}

/** Text color that reads on a given background color */
export function contrastText(hex: string | null | undefined) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex ?? "")
  if (!m) return "#fff"
  const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16))
  return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? "#111" : "#fff"
}
