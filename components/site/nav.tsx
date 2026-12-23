"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

import { buttonVariants } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { locales, type Locale } from "@/lib/i18n"

/** Main navigation; highlights the section of the current page */
export function NavLinks({ locale, items }: { locale: Locale; items: { href: string; label: string }[] }) {
  const pathname = usePathname()
  return (
    <nav className="flex items-center gap-0.5 overflow-x-auto">
      {items.map((item) => {
        const href = `/${locale}${item.href}`
        const active = item.href === "" ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={item.href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" }))}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

/** PT/EN switch: same page in the other language */
export function LangSwitch({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname()
  const hrefFor = (l: Locale) => `/${l}${pathname.replace(/^\/(pt|en)(?=\/|$)/, "")}`
  return (
    <ToggleGroup value={[locale]} aria-label={label} variant="outline" size="sm" spacing={0}>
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
