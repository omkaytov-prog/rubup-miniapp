import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/bonuses";

export const metadata: Metadata = { title: "Бонусы — RubUP" };

export default function BonusesPage() {
  return (
    <>
      <Shell page="bonuses" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
