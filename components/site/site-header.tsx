import Link from "next/link"

import { LangSwitch, NavLinks } from "@/components/site/nav"
import { SearchCommand } from "@/components/site/search-command"
import { PaletteMenu } from "@/components/site/palette-menu"
import type { Dictionary } from "@/lib/dictionaries"
import type { Locale } from "@/lib/i18n"

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const items = [
    { href: "/digimon", label: t.nav.digimon },
    { href: "/skills", label: t.nav.skills },
    { href: "/team", label: t.nav.team },
    { href: "/ranking", label: t.nav.ranking },
  ]
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      {/* Three columns: logo and menu at the left edge, search in the middle, switches at the right edge */}
      <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/${locale}`}
            className="flex shrink-0 items-center gap-2 font-heading font-semibold"
          >
            <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
              TC
            </span>
            <span className="hidden text-sm sm:inline">Tamer Codex</span>
          </Link>
          <NavLinks locale={locale} items={items} />
        </div>
        <SearchCommand locale={locale} labels={t.search} />
        <div className="flex shrink-0 items-center gap-2 justify-self-end">
          <PaletteMenu labels={t.theme} />
          <LangSwitch locale={locale} label={t.language} />
        </div>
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
