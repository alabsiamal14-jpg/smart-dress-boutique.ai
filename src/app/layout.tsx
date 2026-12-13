import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans_Arabic, Inter, Noto_Kufi_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

const kufi = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-kufi",
  display: "swap",
});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "منصة المتاجر | متاجر مستقلة لكل تاجر",
    template: "%s",
  },
  description:
    "منصة متعددة التجار: كل متجر بهويته وأسعاره وطلباته وبياناته المنفصلة. A multi-tenant storefront platform.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${plex.variable} ${kufi.variable} ${inter.variable} ${fraunces.variable}`}
    >
      <body className="min-h-screen bg-sand-50 text-ink antialiased">{children}</body>
    </html>
  );
}
