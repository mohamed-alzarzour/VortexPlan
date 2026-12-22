import type { Metadata, Viewport } from "next";
import { Outfit, IBM_Plex_Sans_Arabic, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { LaunchSplash } from "@/components/pwa/LaunchSplash";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const arabicFont = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0E0E10" },
    { media: "(prefers-color-scheme: light)", color: "#F6F5F2" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://vortexplan.moha5o.me"
  ),
  applicationName: "VortexPlan",
  title: "VortexPlan — Spatial 2D & 3D Vortex Time Management",
  description:
    "See your future flow inside a living 2D/3D spatial vortex, continuous 30-minute block ribbons, orbital calendar, and interactive Gemini Voice AI.",
  authors: [{ name: "Eng. Mohamed Alzarzour", url: "https://www.moha5o.me" }],
  appleWebApp: {
    capable: true,
    title: "VortexPlan",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: "VortexPlan — Spatial 2D & 3D Time Management & Voice AI",
    description:
      "Map upcoming days onto a living 2D cyclone, volumetric 3D helix, or 30-minute block ribbon with smart conflict detection and interactive Gemini Voice AI.",
    url: "https://vortexplan.moha5o.me",
    siteName: "VortexPlan",
    type: "website",
    images: [
      {
        url: "/og-preview.png",
        width: 1200,
        height: 630,
        alt: "VortexPlan — Spatial 2D & 3D Time Management & Voice AI",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VortexPlan — Spatial 2D & 3D Time Management & Voice AI",
    description:
      "Living 2D/3D spatial vortex timeline, continuous 30-minute blocks, smart multitasking lanes, and interactive Voice AI.",
    images: ["/og-preview.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-palette="swiss"
      suppressHydrationWarning
      className={`${outfit.variable} ${arabicFont.variable} ${monoFont.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-hidden">
        <LaunchSplash />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
