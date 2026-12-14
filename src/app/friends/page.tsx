import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html, { mobile } from "@/components/sites/rubup/snapshots/friends";

export const metadata: Metadata = { title: "Друзья — RubUP" };

export default function FriendsPage() {
  return (
    <>
      <Shell page="friends" html={html} />
      <Enhance mobile={mobile} />
    </>
  );
}
