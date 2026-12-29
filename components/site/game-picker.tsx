"use client"

import { ChevronDownIcon } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { GAME_PATH, GAMES, gameOfPath, type GameId } from "@/lib/games"
import type { Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export interface GamePickerLabels {
  choose: string
  label: string
  others: string
  othersNote: string
  soon: string
  games: Record<GameId, { short: string; full: string; counts: string }>
}

/** The dot of each game, here and in the menu */
const DOT: Record<GameId, string> = { dsts: "bg-primary", dwdd: "bg-[#9b6bd6]" }

/** The game the site shows, read from the address; picking another opens its home */
export function GamePicker({ locale, labels }: { locale: Locale; labels: GamePickerLabels }) {
  const pathname = usePathname()
  const router = useRouter()
  const game = gameOfPath(pathname)
  const home = (g: GameId) => `/${locale}${GAME_PATH[g]}`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            aria-label={labels.choose}
            className="h-9 shrink-0 gap-2 rounded-lg border-[#333a48] bg-[#1c2029] px-2.5 text-[13px] font-medium aria-expanded:border-primary/50 aria-expanded:bg-primary/10 max-xl:h-10 sm:px-3 sm:text-sm"
          />
        }
      >
        <span aria-hidden className={cn("size-2 rounded-full", DOT[game])} />
        {labels.games[game].short}
        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-3 pt-1.5 pb-1">{labels.label}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={game}
            onValueChange={(g) => g !== game && router.push(home(g as GameId))}
          >
            {GAMES.map((g) => (
              <DropdownMenuRadioItem
                key={g}
                value={g}
                closeOnClick
                className="gap-3 rounded-lg py-2.5 pr-9 pl-3 data-checked:bg-primary/10 **:data-[slot=dropdown-menu-radio-item-indicator]:text-primary"
              >
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", DOT[g])} />
                <span className="grid gap-0.5">
                  <span className="text-sm font-semibold">{labels.games[g].full}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{labels.games[g].counts}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuItem disabled className="gap-3 rounded-lg py-2.5 pl-3">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#4a5263]" />
            <span className="grid flex-1 gap-0.5">
              <span className="text-sm font-semibold">{labels.others}</span>
              <span className="text-xs text-muted-foreground">{labels.othersNote}</span>
            </span>
            <Badge variant="outline" className="border-dashed">
              {labels.soon}
            </Badge>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
