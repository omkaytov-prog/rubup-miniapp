import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/vip";

export const metadata: Metadata = { title: "VIP-клуб — RubUP" };

export default function VipPage() {
  return (
    <>
      <Shell page="vip" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
