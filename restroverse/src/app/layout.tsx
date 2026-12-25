import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});

const fontCrest = Cinzel({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-crest",
});

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "RESTROVERSE — Authentic Chettinad Heritage Restaurant",
  description:
    "Discover the timeless flavours and warm hospitality of Chettinad at The Grand Restroverse Mansion.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#140d09",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontDisplay.variable} ${fontCrest.variable} ${fontSans.variable}`}
    >
      <body className="min-h-screen bg-[#140d09] text-[#faf5ec] antialiased selection:bg-[#d8b162]/30 selection:text-[#fff6e8]">
        {children}
      </body>
    </html>
  );
}
