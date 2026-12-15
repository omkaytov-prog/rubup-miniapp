import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html from "@/components/sites/rubup/snapshots/cases_podarok_dnya";

export const metadata: Metadata = { title: "Кейс — RubUP" };

/** Every case page shows the same "sign in to open" gate to a logged-out visitor */
export default function CasePage() {
  return (
    <>
      <Shell page="cases" html={html} />
      <Enhance />
    </>
  );
}
