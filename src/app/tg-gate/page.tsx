import type { Metadata } from "next";
import { TgGate } from "./TgGate";

export const metadata: Metadata = { title: "Вход" };

export default function TgGatePage() {
  return <TgGate />;
}
