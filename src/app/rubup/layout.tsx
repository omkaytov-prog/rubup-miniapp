import type { Metadata } from "next";
import "./rubup-fonts.css";

export const metadata: Metadata = {
  title: "RubUP: игры на подарки Telegram",
  description: "RubUP — игры на подарки Telegram.",
};

export default function RubupLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <>{children}</>;
}
