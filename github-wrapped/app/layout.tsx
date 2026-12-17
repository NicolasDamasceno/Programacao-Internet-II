import type { Metadata } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import "./globals.css";

// next/font baixa as fontes no build e serve do próprio domínio:
// sem requisição ao Google no navegador e sem "pulo" de layout.
const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: { default: "GitHub Wrapped", template: "%s · GitHub Wrapped" },
  description: "A retrospectiva do seu ano no GitHub, em stories.",
  openGraph: {
    title: "GitHub Wrapped",
    description: "A retrospectiva do seu ano no GitHub, em stories.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans">{children}</body>
    </html>
  );
}
