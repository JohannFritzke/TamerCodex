"use client"

import { CheckIcon, PlusIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Dictionary } from "@/lib/dictionaries"
import { addToTeam, useTeam } from "@/lib/team-store"

export function AddToTeamButton({ id, t }: { id: number; t: Dictionary }) {
  const { team, isExample, setTeam } = useTeam()
  const inTeam = !isExample && team.includes(id)
  return (
    <Button
      variant={inTeam ? "secondary" : "default"}
      size="lg"
      disabled={inTeam}
      onClick={() => setTeam(addToTeam(team, isExample, id))}
    >
      {inTeam ? <CheckIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
      {inTeam ? t.digimon.inTeam : t.digimon.addToTeam}
    </Button>
  )
}
