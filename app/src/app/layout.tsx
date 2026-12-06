import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Al Dhafra",
  description: "From visitors to opportunity",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#3f6e4f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f7efe3] text-zinc-900">
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
