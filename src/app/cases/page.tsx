import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import cs from "@/components/sites/rubup/snapshots/cases_cs";
import gifts from "@/components/sites/rubup/snapshots/cases_gifts";

export const metadata: Metadata = { title: "Кейсы — RubUP" };

const alt = { cs, gifts };

export default function CasesPage() {
  return (
    <>
      <Shell page="cases" html={gifts} />
      <Enhance alt={alt} />
    </>
  );
}
