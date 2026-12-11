import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// cyrillic-ext лозим аст барои ҳарфҳои тоҷикӣ: ӣ ӯ қ ғ ҳ ҷ
const inter = Inter({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Daftarcha", template: "%s · Daftarcha" },
  description: "Назорати даромад, хароҷот ва қарзҳо барои мағозаҳо ва дорухонаҳо.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // барои env(safe-area-inset-*) дар iPhone
  themeColor: "#0e1a3a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tg" className={inter.variable}>
      <body className="font-sans">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
