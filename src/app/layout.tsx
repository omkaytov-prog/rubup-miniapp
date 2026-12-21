import type { Metadata } from "next";
import { Inter, Onest, Unbounded } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic"],
  weight: ["700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "RubUP",
  description: "RubUP — игры на подарки Telegram.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${onest.variable} ${unbounded.variable} h-full antialiased`}
      style={{ background: "#191d2e", colorScheme: "dark" }}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
