import type { Metadata } from "next"
import { Figtree, Geist_Mono } from "next/font/google"

import "../globals.css"
import { SiteFooter, SiteHeader } from "@/components/site/site-header"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getDictionary, getLocale } from "@/lib/dictionaries"
import { htmlLang, locales } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" })
const fontMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" })

// Root layout for every page. It sits under app/[lang], so /pt and /en each get their own
// prerendered copy of the site; `lang` is read anywhere through next/root-params.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return {
    title: { default: t.meta.title, template: `%s · ${t.meta.title}` },
    description: t.meta.description,
    alternates: { languages: Object.fromEntries(locales.map((l) => [htmlLang[l], `/${l}`])) },
  }
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale()
  const t = await getDictionary()
  return (
    <html
      lang={htmlLang[locale]}
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", figtree.variable)}
    >
      <body className="flex min-h-svh flex-col">
        {/* Dark (Grafite suave) by default; the header switch picks light (Névoa azul) and remembers it */}
        <ThemeProvider defaultTheme="dark" enableSystem={false}>
          <TooltipProvider>
            <SiteHeader locale={locale} t={t} />
            {/* A page whose root is .game-screen fills the whole width and height under the header */}
            <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-10 md:py-8 has-[>.game-screen]:max-w-none has-[>.game-screen]:p-0">{children}</main>
            <SiteFooter t={t} />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
