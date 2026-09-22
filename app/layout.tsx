import type { Metadata } from "next";
import { region } from "@/lib/region";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "PartsBench — Pick parts. Check fit. Compare prices.",
  description: "A PC part picker for planning builds, compatibility, and sample shop prices.",
};

const noFlashTheme = `(function(){try{var t=localStorage.getItem('pb-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashTheme }} />
      </head>
      <body className="min-h-screen antialiased">
        <Header regionName={region.name} />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 pt-4 text-sm text-muted">
          <div className="flex flex-col gap-1 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span>{region.sampleNotice}</span>
            <span className="text-xs">PartsBench · demo build planner</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
