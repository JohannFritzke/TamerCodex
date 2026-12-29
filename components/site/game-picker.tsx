"use client"

import { ChevronDownIcon } from "lucide-react"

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

export interface GamePickerLabels {
  choose: string
  label: string
  short: string
  full: string
  counts: string
  others: string
  othersNote: string
  soon: string
}

/** The game the site shows: one for now; the next ones are listed as coming soon */
export function GamePicker({ labels }: { labels: GamePickerLabels }) {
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
        <span aria-hidden className="size-2 rounded-full bg-primary" />
        {labels.short}
        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-3 pt-1.5 pb-1">
            {labels.label}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value="dsts">
            <DropdownMenuRadioItem
              value="dsts"
              className="gap-3 rounded-lg bg-primary/10 py-2.5 pr-9 pl-3 **:data-[slot=dropdown-menu-radio-item-indicator]:text-primary"
            >
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full bg-primary"
              />
              <span className="grid gap-0.5">
                <span className="text-sm font-semibold">{labels.full}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {labels.counts}
                </span>
              </span>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuItem disabled className="gap-3 rounded-lg py-2.5 pl-3">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full bg-[#4a5263]"
            />
            <span className="grid flex-1 gap-0.5">
              <span className="text-sm font-semibold">{labels.others}</span>
              <span className="text-xs text-muted-foreground">
                {labels.othersNote}
              </span>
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
