import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Inter, Inter_Tight, Instrument_Serif, Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import "@/styles/globals.css";
import "@/styles/pixel-tokens.css";
import "@/styles/pixel.css";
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
import FooterPixel from "@/components/footer/FooterPixel";
import { getNow, getPosts, getProfile } from "@/lib/data";
import { HEAD_SCRIPT, MODES, parseMode } from "@/lib/mode";
import { getNavItems } from "@/lib/nav";
import { buildPaletteItems } from "@/lib/palette";

// ---- Ink fonts (preloaded where above the fold) ----
const inter = Inter({ subsets: ["latin"], weight: ["400", "500"], display: "swap", variable: "--font-inter" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["600", "800"], display: "swap", variable: "--font-inter-tight" });
// Header wordmark only.
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap", variable: "--font-serif" });
// Self-hosted (SIL OFL, app/fonts/GeistMono-LICENSE.txt). Below the fold: no preload.
const geistMono = localFont({ src: "../fonts/GeistMono-Regular.woff2", weight: "400", display: "swap", preload: false, variable: "--font-mono" });

// ---- Pixel fonts: never preloaded. Their families are only referenced under
// [data-mode="pixel"], so Ink visitors never download them. Both SIL OFL 1.1.
// display "optional": a font that arrives late never re-flows the page (no CLS);
// it is cached and used from the next view on. ----
const pixelify = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "600"], display: "optional", preload: false, variable: "--font-pixelify" });
const geistPixel = localFont({
  src: "../fonts/GeistPixel-Square.woff2",
  weight: "500",
  display: "optional",
  preload: false,
  variable: "--font-geist-pixel",
  adjustFontFallback: "Arial",
});

const fontVars = [inter, interTight, instrumentSerif, geistMono, pixelify, geistPixel].map((f) => f.variable).join(" ");

export const dynamicParams = false;
export function generateStaticParams() {
  return MODES.map((mode) => ({ mode }));
}

const profile = getProfile();
const title = `${profile.name} | ${profile.role}`;
const description = `${profile.tagline}. ${profile.role} and Mechatronics Engineering student building AI-native products with Claude Code: projects, work and writing.`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: { default: title, template: `%s | ${profile.name}` },
  description,
  authors: [{ name: profile.name, url: profile.siteUrl }],
  creator: profile.name,
  openGraph: { type: "website", url: "/", title, description, siteName: profile.name },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
};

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

  const [now, posts] = [await getNow(), getPosts()];
  const navItems = getNavItems({ hasWriting: posts.length > 0 });
  const paletteItems = buildPaletteItems({ hasWriting: posts.length > 0 });

  return (
    <html lang="en" data-mode={mode} suppressHydrationWarning>
      <head>
        {/* Theme class + stale-mode fix before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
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
              pixel={<FooterPixel updated={now.updated} items={navItems} />}
            />
          </div>
          <PaletteRoot items={paletteItems} />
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
