import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    return new URL(raw || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "Purity Homes | Luxury Living",
    template: "%s | Purity Homes",
  },
  description:
    "Curated luxury residences, high-yield real estate investments, and private video walkthroughs by Purity Homes.",
  openGraph: {
    type: "website",
    siteName: "Purity Homes",
    title: "Purity Homes | Luxury Living",
    description:
      "Curated luxury residences, high-yield real estate investments, and private video walkthroughs.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Purity Homes | Luxury Living",
    description:
      "Curated luxury residences, high-yield real estate investments, and private video walkthroughs.",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcf9" },
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${cormorant.variable} ${jakarta.variable}`}
    >
      <body className="min-h-dvh bg-background text-foreground">
        <a className="ph-skip" href="#main">
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}