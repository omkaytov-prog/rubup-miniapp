import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html from "@/components/sites/rubup/snapshots/wallet";

export const metadata: Metadata = { title: "Кошелёк — RubUP" };

export default function WalletPage() {
  return (
    <>
      <Shell page="profile" html={html} />
      <Enhance />
    </>
  );
}
