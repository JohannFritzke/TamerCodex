import Link from "next/link"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { AttributeBadge, DigimonAvatar } from "@/components/game/bits"
import { MAIN_GENERATIONS } from "@/lib/constants"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { getGame, loc } from "@/lib/game"
import { fmt } from "@/lib/i18n"
import { lookupNames, miniOf } from "@/lib/views"
import { cn } from "@/lib/utils"

// The featured Digimon changes every day: the page is static and regenerated at most once an hour.
export const revalidate = 3600

/** Days since 1970 (UTC): changes once a day */
function dayNumber() {
  return Math.floor(new Date().getTime() / 864e5)
}

export default async function HomePage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const { digimon, packs } = getGame()
  const names = lookupNames(locale)
  const featured = digimon[dayNumber() % digimon.length]
  const tools = [
    { href: "/digimon", label: t.nav.digimon },
    { href: "/skills", label: t.nav.skills },
    { href: "/team", label: t.nav.team },
    { href: "/ranking", label: t.nav.ranking },
  ]

  return (
    <div className="flex flex-col gap-8">
      <section className="mx-auto grid w-full max-w-2xl gap-4 py-6 text-center md:py-12">
        <h1 className="font-heading text-4xl font-semibold tracking-tight md:text-5xl">Tamer Codex</h1>
        <p className="text-lg text-muted-foreground">{t.tagline}</p>
        {/* Plain form: goes to the list with ?q=, works without JavaScript */}
        <form action={`/${locale}/digimon`} role="search" className="flex gap-2">
          <InputGroup className="h-11">
            <InputGroupInput name="q" placeholder={t.search.placeholder.replace(/ ou skill…| or skills…/, "…")} autoComplete="off" aria-label={t.search.short} />
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
          </InputGroup>
          <Button type="submit" size="lg" className="h-11">
            {t.search.short}
          </Button>
        </form>
        <div className="flex flex-wrap justify-center gap-2">
          {tools.map((tool) => (
            <Link key={tool.href} href={`/${locale}${tool.href}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {tool.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="font-heading text-xl font-semibold">{t.home.browseByGen}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {MAIN_GENERATIONS.map((g) => (
            <Link key={g} href={`/${locale}/digimon?gen=${g}`} className="group/link rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card size="sm" className="h-full transition-shadow group-hover/link:ring-ring/60">
                <CardHeader>
                  <CardTitle>{names.generations[g]}</CardTitle>
                  <CardDescription className="tabular-nums">
                    {fmt(t.common.countDigimon, { n: digimon.filter((d) => d.generation === g).length })}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.home.featured}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <DigimonAvatar digimon={miniOf(featured, locale)} size={64} />
              <div className="grid gap-1.5">
                <Link href={`/${locale}/digimon/${miniOf(featured, locale).slug}`} className="font-heading text-xl font-semibold hover:underline">
                  {loc(featured.name, locale)}
                </Link>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{names.generations[featured.generation]}</Badge>
                  <AttributeBadge attr={featured.attribute} name={names.attributes[featured.attribute]} />
                </div>
              </div>
            </div>
            {featured.profile && <p className="line-clamp-3 text-sm/relaxed text-muted-foreground">{loc(featured.profile, locale)}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t.home.content}</CardTitle>
            <CardDescription>{t.home.contentNote}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {Object.entries(packs)
              .filter(([, p]) => p.digimonCount > 0 || p.source === "pending")
              .map(([id, p]) => (
                <Badge key={id} variant={p.source === "pending" ? "outline" : "secondary"} className={cn("h-7 px-3")}>
                  {loc(p.name, locale)}
                  {p.digimonCount > 0 && ` · ${p.digimonCount}`}
                  <span className="text-muted-foreground">· {p.source === "pending" ? t.home.pending : t.home.extracted}</span>
                </Badge>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
