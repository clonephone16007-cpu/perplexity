import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/space-grotesk";
import "./globals.css";
import { Header, Footer } from "@/components/header";

export const metadata: Metadata = {
  title: { default: "Perplexity Lab — TokenLab", template: "%s — TokenLab" },
  description:
    "An interactive language-model studio. Explore real token probabilities, measure perplexity, compare sentences, and train your own n-gram model.",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to workspace
        </a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
