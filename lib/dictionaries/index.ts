import { lang } from "next/root-params"
import { notFound } from "next/navigation"

import { isLocale, type Locale } from "@/lib/i18n"
import { en } from "./en"
import { pt, type Dictionary } from "./pt"

const dictionaries: Record<Locale, Dictionary> = { pt, en }

/**
 * Current language, read from the [lang] root segment (Server Components only).
 * Unknown languages render the not-found page.
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang()
  if (!isLocale(value)) notFound()
  return value
}

export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()]
}

export const dictionaryFor = (locale: Locale) => dictionaries[locale]

export type { Dictionary }
