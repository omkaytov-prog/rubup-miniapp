import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/tournaments";

export const metadata: Metadata = { title: "Розыгрыш — RubUP" };

export default function TournamentsPage() {
  return (
    <>
      <Shell page="tournaments" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
