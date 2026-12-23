// Site languages. Each route lives under app/[lang]: /pt/... and /en/...
export const locales = ["pt", "en"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "pt"

export const isLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value)

/** Fills {name} placeholders: fmt("{n} Digimon", { n: 3 }) -> "3 Digimon" */
export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ""))
}

/** BCP 47 tag for <html lang> and number formatting */
export const htmlLang: Record<Locale, string> = { pt: "pt-BR", en: "en" }
