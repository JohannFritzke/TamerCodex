import Link from "next/link"

import { LangSwitch, NavLinks } from "@/components/site/nav"
import { SearchCommand } from "@/components/site/search-command"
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
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-2 font-heading font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            TC
          </span>
          <span className="hidden text-sm sm:inline">Tamer Codex</span>
        </Link>
        <NavLinks locale={locale} items={items} />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SearchCommand locale={locale} labels={t.search} />
          <LangSwitch locale={locale} label={t.language} />
        </div>
      </div>
    </header>
  )
}

export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="mt-12 border-t lg:[main:has(>.game-screen)+&]:hidden [main:has(>.game-screen)+&]:mt-0">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-10 text-xs text-muted-foreground">{t.footer}</div>
    </footer>
  )
}
