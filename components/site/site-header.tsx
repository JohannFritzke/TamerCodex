import Image from "next/image"
import Link from "next/link"

import { GamePicker } from "@/components/site/game-picker"
import { LangSwitch, NavLinks, type NavItem } from "@/components/site/nav"
import { SearchCommand } from "@/components/site/search-command"
import type { Dictionary } from "@/lib/dictionaries"
import { getDw } from "@/lib/dwdd"
import { getGame } from "@/lib/game"
import type { GameId } from "@/lib/games"
import { fmt, type Locale } from "@/lib/i18n"

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  // The tabs of each game; the header shows the ones of the game in the address
  const items: Record<GameId, NavItem[]> = {
    dsts: [
      { href: "/digimon", label: t.nav.digimon, icon: "digimon" },
      { href: "/skills", label: t.nav.skills, icon: "skills" },
      { href: "/team", label: t.nav.team, icon: "team" },
      { href: "/ranking", label: t.nav.ranking, icon: "ranking" },
    ],
    dwdd: [
      { href: "/dawn-dusk", label: t.dw.nav.digimon, icon: "digimon" },
      { href: "/dawn-dusk/moves", label: t.dw.nav.moves, icon: "skills" },
      { href: "/dawn-dusk/locations", label: t.dw.nav.locations, icon: "locations" },
      { href: "/dawn-dusk/farm", label: t.dw.nav.farm, icon: "farm" },
    ],
  }
  const game = getGame()
  const dw = getDw()
  const games = {
    dsts: {
      short: t.game.short,
      full: t.game.full,
      counts: fmt(t.home.counts, {
        digimon: game.digimon.length,
        skills: game.skills.filter((s) => s.name).length,
      }),
    },
    dwdd: {
      short: t.dw.short,
      full: t.dw.full,
      counts: fmt(t.dw.counts, { digimon: dw.digimon.length, moves: dw.moves.filter((m) => m.name).length }),
    },
  }
  // Its height is --header-h (globals.css): two rows below xl, one row from xl
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="flex h-14 items-center gap-2 pr-2 pl-3.5 sm:gap-3 sm:px-4 xl:gap-5 xl:px-6">
        <Link
          href={`/${locale}`}
          aria-label={t.nav.homeLabel}
          className="flex shrink-0 items-center"
        >
          {/* The book alone on phones, the book and the name from sm */}
          <Image
            src="/brand/logo-mark.png"
            alt="Tamer Codex"
            width={235}
            height={163}
            priority
            className="h-6 w-auto sm:hidden"
          />
          <Image
            src="/brand/logo.png"
            alt="Tamer Codex"
            width={973}
            height={163}
            priority
            className="hidden h-6 w-auto sm:block"
          />
        </Link>
        <GamePicker
          locale={locale}
          labels={{
            choose: t.game.choose,
            label: t.game.label,
            others: t.game.others,
            othersNote: t.game.othersNote,
            soon: t.home.pending,
            games,
          }}
        />
        <NavLinks
          locale={locale}
          items={items}
          label={t.nav.label}
          className="hidden xl:flex"
        />
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
          <SearchCommand locale={locale} labels={t.search} />
          <LangSwitch locale={locale} label={t.language} />
        </div>
      </div>
      <div className="border-t px-2 py-1.5 xl:hidden">
        <NavLinks
          locale={locale}
          items={items}
          variant="row"
          label={t.nav.label}
        />
      </div>
    </header>
  )
}

export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="mt-12 border-t [main:has(>.game-screen)+&]:mt-0 lg:[main:has(>.game-screen)+&]:hidden">
      <div className="mx-auto max-w-[1600px] px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-10">
        {t.footer}
      </div>
    </footer>
  )
}
