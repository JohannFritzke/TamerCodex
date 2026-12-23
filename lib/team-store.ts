"use client"

import * as React from "react"

// The team lives in localStorage: 6 slots, the first 3 in battle and the last 3 in reserve.
// Ids are Digimon ids; null is an empty slot.
export type Team = (number | null)[]
export const TEAM_SIZE = 6
export const ACTIVE_SIZE = 3

const KEY = "tamer-codex:team"
/** WarGreymon, MetalGarurumon, Omnimon: shown until the user changes the team */
export const EXAMPLE_TEAM: Team = [27, 135, 88, null, null, null]

interface Stored {
  team: Team
  example: boolean
}
const EMPTY: Stored = { team: EXAMPLE_TEAM, example: true }

const listeners = new Set<() => void>()
let snapshot: Stored | null = null

function read(): Stored {
  if (snapshot) return snapshot
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (raw && Array.isArray(raw.team) && raw.team.length === TEAM_SIZE) {
      snapshot = { team: raw.team, example: Boolean(raw.example) }
      return snapshot
    }
  } catch {
    // Storage blocked or corrupted: start over
  }
  snapshot = EMPTY
  return snapshot
}

function write(next: Stored) {
  snapshot = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage blocked: keep the team in memory only
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      snapshot = null
      listener()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function useTeam() {
  const state = React.useSyncExternalStore(subscribe, read, () => EMPTY)
  const setTeam = React.useCallback((team: Team) => write({ team, example: false }), [])
  return { team: state.team, isExample: state.example, setTeam }
}

/** Puts a Digimon in the first empty slot (battle first). The example team is replaced. */
export function addToTeam(team: Team, isExample: boolean, id: number): Team {
  const base = isExample ? Array<number | null>(TEAM_SIZE).fill(null) : [...team]
  if (base.includes(id)) return base
  const free = base.indexOf(null)
  if (free >= 0) base[free] = id
  else base[TEAM_SIZE - 1] = id
  return base
}
