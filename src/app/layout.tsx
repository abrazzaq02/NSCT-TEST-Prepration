import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { StorageNotice } from "@/components/StorageNotice";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "NSCT Prep", template: "%s | NSCT Prep" },
  description:
    "Free, independent practice for Pakistani computing students preparing for the NSCT 2027. No login needed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <StorageNotice />
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-10">
          {children}
        </main>
        <footer className="border-t border-sage/60 px-4 py-6 text-center text-sm text-ink">
          <p>Independent practice platform. Not affiliated with or endorsed by HEC.</p>
          <p className="mt-2 font-semibold text-olive-dark">Developed By Raza</p>
        </footer>
      </body>
    </html>
  );
}
