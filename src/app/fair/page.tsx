import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/fair";

export const metadata: Metadata = { title: "Честная игра — RubUP" };

export default function FairPage() {
  return (
    <>
      <Shell page="fair" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
