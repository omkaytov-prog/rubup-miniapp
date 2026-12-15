import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/profile";

export const metadata: Metadata = { title: "Профиль — RubUP" };

export default function ProfilePage() {
  return (
    <>
      <Shell page="profile" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
