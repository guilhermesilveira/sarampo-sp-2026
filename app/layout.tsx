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
    title: "Imunidade em números — Sarampo em São Paulo",
    description: "Dados oficiais e cálculos transparentes sobre cobertura vacinal e circulação do sarampo em São Paulo.",
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: base,
      title: "Imunidade em números",
      description: "Sarampo em São Paulo: dados oficiais e cálculos transparentes.",
      images: [{ url: new URL("/og.png", base), width: 1792, height: 935, alt: "Imunidade em números — Sarampo em São Paulo" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Imunidade em números",
      description: "Sarampo em São Paulo: dados oficiais e cálculos transparentes.",
      images: [new URL("/og.png", base)],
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
