import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Enhance } from "@/components/sites/rubup/Enhance";
import { Shell } from "@/components/sites/rubup/Shell";
import { gameById } from "@/components/sites/rubup/data/games";
import * as arena from "@/components/sites/rubup/snapshots/game_arena";
import * as blackjack from "@/components/sites/rubup/snapshots/game_blackjack";
import * as cow from "@/components/sites/rubup/snapshots/game_cow";
import * as giftstorm from "@/components/sites/rubup/snapshots/game_giftstorm";
import * as manor from "@/components/sites/rubup/snapshots/game_manor";
import * as merge from "@/components/sites/rubup/snapshots/game_merge";
import * as mines from "@/components/sites/rubup/snapshots/game_mines";
import * as plinko from "@/components/sites/rubup/snapshots/game_plinko";
import * as reys from "@/components/sites/rubup/snapshots/game_reys";
import * as rocket from "@/components/sites/rubup/snapshots/game_rocket";
import * as upgrade from "@/components/sites/rubup/snapshots/game_upgrade";

type Snapshot = { default: string; mobile: string | null };

const PAGES: Record<string, Snapshot> = { arena, blackjack, cow, giftstorm, manor, merge, mines, plinko, reys, rocket, upgrade };

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return Object.keys(PAGES).map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `${gameById(id)?.title ?? "Игра"} — RubUP` };
}

/** Game page frame. The games themselves are not part of this copy: the frame shows the demo placeholder. */
export default async function GamePage({ params }: Props) {
  const { id } = await params;
  const snap = PAGES[id];
  if (!snap) notFound();
  return (
    <>
      <Shell page="game" html={snap.default} />
      <Enhance mobile={snap.mobile} />
    </>
  );
}
