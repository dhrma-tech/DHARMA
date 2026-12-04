import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Inter, Inter_Tight, Instrument_Serif } from "next/font/google";
import localFont from "next/font/local";
import "@/styles/globals.css";
import "@/styles/sakura-tokens.css";
import "@/styles/sakura.css";
import "@/styles/sakura-art.css";
import "@/styles/motion.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import ModeProvider from "@/components/mode/ModeProvider";
import Variant from "@/components/mode/Variant";
import SiteHeader from "@/components/nav/SiteHeader";
import PaletteRoot from "@/components/palette/PaletteRoot";
import Toaster from "@/components/ui/Toaster";
import TrackClicks from "@/components/analytics/TrackClicks";
import FooterInk from "@/components/footer/FooterInk";
import FooterSakura from "@/components/footer/FooterSakura";
import { getNow, getPosts, getProfile } from "@/lib/data";
import { HEAD_SCRIPT, MODES, parseMode } from "@/lib/mode";
import { SEASON_SCRIPT } from "@/lib/season";
import SakuraLayer from "@/components/sakura/SakuraLayer";
import { getNavItems } from "@/lib/nav";
import { buildPaletteItems } from "@/lib/palette";

// ---- Ink fonts (preloaded where above the fold) ----
const inter = Inter({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-inter" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["600", "800"], display: "swap", variable: "--font-inter-tight" });
// Header wordmark only.
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", variable: "--font-serif" });
// Self-hosted (SIL OFL, app/fonts/GeistMono-LICENSE.txt). Below the fold: no preload.
const geistMono = localFont({ src: "../fonts/GeistMono-Regular.woff2", weight: "400", display: "swap", preload: false, variable: "--font-mono" });

// ---- Sakura fonts (SIL OFL 1.1, self-hosted) ----
// Display: Shippori Mincho B1, Latin subset only, weight 500 (one 32 KB file; file and
// licence in app/fonts, from @fontsource/shippori-mincho-b1). Via next/font/google this
// CJK family ships as ~140 unicode-range slices that would all be preloaded, so the Latin
// files are hosted locally instead. Body/UI: Inter (shared with Ink). Labels: Geist Mono.
// Chosen over Instrument Serif and Fraunces after a 3-way render (docs/04-sakura-gap.md).
const sakuraDisplay = localFont({
  src: "../fonts/ShipporiMinchoB1-Latin-500.woff2",
  weight: "500",
  style: "normal",
  // optional: preloaded, so it is normally ready for first paint; if not, the fallback
  // stays for that view and nothing re-flows (CLS 0).
  display: "optional",
  variable: "--font-sakura-display",
  adjustFontFallback: "Times New Roman",
});

// Same Geist Mono file for Sakura's labels, but display "optional": Sakura shows mono
// labels above the fold, and a late swap there re-flowed the hero (CLS). Ink keeps "swap".
const sakuraMono = localFont({ src: "../fonts/GeistMono-Regular.woff2", weight: "400", display: "optional", preload: false, variable: "--font-sakura-mono" });

const fontVars = [inter, interTight, instrumentSerif, geistMono, sakuraDisplay, sakuraMono].map((f) => f.variable).join(" ");

export const dynamicParams = false;
export function generateStaticParams() {
  return MODES.map((mode) => ({ mode }));
}

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const title = `${profile.name} | ${profile.role}`;
  const description = `${profile.tagline}. ${profile.role} and Mechatronics Engineering student building AI-native products with Claude Code: projects, work and writing.`;
  return {
    metadataBase: new URL(profile.siteUrl),
    title: { default: title, template: `%s | ${profile.name}` },
    description,
    authors: [{ name: profile.name, url: profile.siteUrl }],
    creator: profile.name,
    openGraph: { type: "website", url: "/", title, description, siteName: profile.name },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAF9" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ mode: string }> }>) {
  const mode = parseMode((await params).mode);
  if (!mode) notFound();

  const posts = getPosts();
  const [now, paletteItems] = await Promise.all([getNow(), buildPaletteItems({ hasWriting: posts.length > 0 })]);
  const navItems = getNavItems({ hasWriting: posts.length > 0 });

  return (
    <html lang="en" data-mode={mode} suppressHydrationWarning>
      <head>
        {/* Theme class + stale-mode fix before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT + SEASON_SCRIPT }} />
      </head>
      <body className={fontVars}>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <ModeProvider initialMode={mode}>
          <div className="page-shell">
            <SiteHeader items={navItems} />
            {children}
            <Variant
              ink={<FooterInk updated={now.updated} items={navItems} />}
              sakura={<FooterSakura updated={now.updated} items={navItems} />}
            />
          </div>
          <PaletteRoot items={paletteItems} />
          <SakuraLayer />
          <Toaster />
        </ModeProvider>
        <TrackClicks />
        {/* Vercel serves these scripts; off elsewhere so local runs stay error-free. */}
        {process.env.VERCEL === "1" && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
