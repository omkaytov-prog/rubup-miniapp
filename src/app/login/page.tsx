import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { LoginAuth } from "@/components/sites/rubup/LoginAuth";
import { Shell } from "@/components/sites/rubup/Shell";
import html from "@/components/sites/rubup/snapshots/login";

export const metadata: Metadata = { title: "Вход — RubUP" };

export default function LoginPage() {
  return (
    <>
      <Shell page="login" html={html} />
      <Enhance />
      <LoginAuth />
    </>
  );
}
