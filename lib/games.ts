// The games on the site. Time Stranger lives at the root of each language (/pt/...), the others
// under their own segment (/pt/dawn-dusk/...).
export const GAMES = ["dsts", "dwdd"] as const
export type GameId = (typeof GAMES)[number]

export const GAME_PATH: Record<GameId, string> = { dsts: "", dwdd: "/dawn-dusk" }

/** The game a path belongs to: "/pt/dawn-dusk/agumon" -> "dwdd" */
export function gameOfPath(pathname: string): GameId {
  const rest = pathname.replace(/^\/(pt|en)(?=\/|$)/, "")
  return rest === GAME_PATH.dwdd || rest.startsWith(`${GAME_PATH.dwdd}/`) ? "dwdd" : "dsts"
}
