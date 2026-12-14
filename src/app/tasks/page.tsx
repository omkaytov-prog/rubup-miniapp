import type { Metadata } from "next";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import html from "@/components/sites/rubup/snapshots/tasks";

export const metadata: Metadata = { title: "Задания — RubUP" };

export default function TasksPage() {
  return (
    <>
      <Shell page="tasks" html={html} />
      <Enhance />
    </>
  );
}
