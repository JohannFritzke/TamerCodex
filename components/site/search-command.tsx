"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { DigimonAvatar, ElementIcon } from "@/components/game/bits"
import type { Locale } from "@/lib/i18n"

interface SearchIndex {
  digimon: {
    slug: string
    fg: number
    color: string
    art: boolean
    icon: boolean
    n: Record<Locale, string>
    gen: Record<Locale, string>
  }[]
  skills: { id: number; n: Record<Locale, string>; e: string | null }[]
}

let indexPromise: Promise<SearchIndex> | null = null
const loadIndex = () =>
  (indexPromise ??= fetch("/api/search-index").then((r) => r.json()))

/** Global search (Ctrl+K): Digimon and skills, in both languages */
export function SearchCommand({
  locale,
  labels,
}: {
  locale: Locale
  labels: {
    placeholder: string
    short: string
    empty: string
    digimon: string
    skills: string
    loading: string
  }
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [index, setIndex] = React.useState<SearchIndex | null>(null)

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  React.useEffect(() => {
    if (open && !index) loadIndex().then(setIndex)
  }, [open, index])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }
  const other: Locale = locale === "pt" ? "en" : "pt"

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={labels.short}
        className="justify-start text-muted-foreground max-md:size-11 max-md:justify-center max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:text-foreground md:w-64 xl:w-80 2xl:w-140 max-md:[&_svg]:size-5"
        onClick={() => setOpen(true)}
      >
        <SearchIcon data-icon="inline-start" />
        <span className="hidden md:inline">{labels.placeholder}</span>
        <Kbd className="ml-auto hidden md:inline-flex">Ctrl K</Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={labels.short}
        description={labels.placeholder}
      >
        <Command>
          <CommandInput placeholder={labels.placeholder} />
          <CommandList>
            <CommandEmpty>{index ? labels.empty : labels.loading}</CommandEmpty>
            {index && (
              <>
                <CommandGroup heading={labels.digimon}>
                  {index.digimon.map((d) => (
                    <CommandItem
                      key={d.slug}
                      value={`${d.n[locale]} ${d.n[other]} #${d.fg}`}
                      onSelect={() => go(`/${locale}/digimon/${d.slug}`)}
                    >
                      <DigimonAvatar
                        digimon={{
                          name: d.n[locale],
                          color: d.color,
                          slug: d.slug,
                          art: d.art,
                          icon: d.icon,
                        }}
                        size={20}
                      />
                      <span className="flex-1">{d.n[locale]}</span>
                      <span className="text-muted-foreground">
                        {d.gen[locale]} · #{d.fg}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandGroup heading={labels.skills}>
                  {index.skills.map((s) => (
                    <CommandItem
                      key={s.id}
                      value={`skill ${s.n[locale]} ${s.n[other]} ${s.id}`}
                      onSelect={() =>
                        go(
                          `/${locale}/skills?q=${encodeURIComponent(s.n[locale])}`
                        )
                      }
                    >
                      <ElementIcon element={s.e} />
                      <span className="flex-1">{s.n[locale]}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
