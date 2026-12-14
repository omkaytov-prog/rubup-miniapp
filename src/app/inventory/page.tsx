import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/inventory";

export const metadata: Metadata = { title: "Инвентарь — RubUP" };

export default function InventoryPage() {
  return (
    <>
      <Shell page="profile" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
