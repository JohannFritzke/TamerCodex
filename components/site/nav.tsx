"use client"

import Link from "next/link"
import { BookOpenIcon, MapIcon, SproutIcon, TrophyIcon, UsersIcon, ZapIcon } from "lucide-react"
import { usePathname } from "next/navigation"

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { gameOfPath, type GameId } from "@/lib/games"
import { locales, type Locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const ICONS = {
  digimon: BookOpenIcon,
  skills: ZapIcon,
  team: UsersIcon,
  ranking: TrophyIcon,
  locations: MapIcon,
  farm: SproutIcon,
}
export type NavIcon = keyof typeof ICONS

export interface NavItem {
  href: string
  label: string
  icon: NavIcon
}

/**
 * Main navigation of the game being shown (read from the address), each tab with its icon;
 * highlights the section of the current page.
 * "bar": inline in the header; "row": its own row under the header, the tabs sharing the width.
 */
export function NavLinks({
  locale,
  items,
  variant = "bar",
  label,
  className,
}: {
  locale: Locale
  items: Record<GameId, NavItem[]>
  variant?: "bar" | "row"
  label: string
  className?: string
}) {
  const pathname = usePathname()
  const row = variant === "row"
  const tabs = items[gameOfPath(pathname)]
  // The tab whose address is the longest start of this one: /dawn-dusk/moves is Moves, not Digimon
  const activeHref = tabs
    .map((item) => `/${locale}${item.href}`)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0]
  return (
    <NavigationMenu
      aria-label={label}
      className={cn(row && "max-w-none", className)}
    >
      <NavigationMenuList
        className={cn("gap-0.5", row && "grid")}
        style={row ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` } : undefined}
      >
        {tabs.map((item) => {
          const href = `/${locale}${item.href}`
          const active = href === activeHref
          const Icon = ICONS[item.icon]
          return (
            <NavigationMenuItem key={item.href}>
              <NavigationMenuLink
                active={active}
                render={<Link href={href} />}
                className={cn(
                  "group/tab h-9 gap-2 px-3 text-sm font-medium text-muted-foreground hover:text-foreground data-active:bg-[#232834] data-active:text-white data-active:hover:bg-[#232834]",
                  row && "h-10 justify-center px-0"
                )}
              >
                <Icon className="size-[15px] group-data-active/tab:text-primary" />
                {item.label}
              </NavigationMenuLink>
            </NavigationMenuItem>
          )
        })}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

/** PT/EN switch: same page in the other language */
export function LangSwitch({
  locale,
  label,
}: {
  locale: Locale
  label: string
}) {
  const pathname = usePathname()
  const hrefFor = (l: Locale) =>
    `/${l}${pathname.replace(/^\/(pt|en)(?=\/|$)/, "")}`
  return (
    <ToggleGroup
      value={[locale]}
      aria-label={label}
      variant="outline"
      size="sm"
      spacing={0}
    >
      {locales.map((l) => (
        <ToggleGroupItem
          key={l}
          value={l}
          render={<Link href={hrefFor(l)} hrefLang={l} />}
          nativeButton={false}
          className="px-2 font-semibold"
        >
          {l.toUpperCase()}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
