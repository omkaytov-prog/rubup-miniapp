import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { TelegramWebApp } from "@/components/sites/rubup/TelegramWebApp";
import "./globals.css";
import "@/components/sites/rubup/styles/base.css";
import "@/components/sites/rubup/styles/shell.css";
import "@/components/sites/rubup/styles/home.css";
import "@/components/sites/rubup/styles/live-cases.css";
import "@/components/sites/rubup/styles/pages.css";
import "@/components/sites/rubup/styles/deposit.css";
import "@/components/sites/rubup/styles/auth.css";
import "@/components/sites/rubup/styles/promo.css";

export const metadata: Metadata = {
  title: "RubUP",
  description:
    "Апгрейд и кейсы на подарки Telegram и скины CS2: шанс и состав видны до ставки, у каждого раунда есть хеш и сид. Играйте в @rubup в Telegram. Только 18+.",
  icons: { icon: "/sites/rubup/assets/img/favicon-rubup0927r2.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#191d2e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // telegram-web-app.js sets --tg-viewport-* styles on <html> before React hydrates.
    <html lang="ru" className="rb rb-app rb-site" suppressHydrationWarning>
      <body>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <TelegramWebApp />
        {children}
      </body>
    </html>
  );
}
