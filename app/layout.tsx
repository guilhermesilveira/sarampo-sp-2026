import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);

  return {
    metadataBase: base,
    title: "Imunidade em números — Sarampo em três municípios de SP",
    description: "Dados oficiais e cálculos transparentes sobre a campanha em São Paulo, Guarulhos e São Bernardo do Campo.",
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: base,
      title: "Imunidade em números",
      description: "Campanha contra o sarampo em três municípios de SP: dados oficiais e cálculos transparentes.",
      images: [{ url: new URL("/og-share.png", base), width: 1734, height: 907, alt: "Imunidade em números — quatro GIFs para compartilhar" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Imunidade em números",
      description: "Campanha contra o sarampo em três municípios de SP: dados oficiais e cálculos transparentes.",
      images: [new URL("/og-share.png", base)],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body>
    </html>
  );
}
