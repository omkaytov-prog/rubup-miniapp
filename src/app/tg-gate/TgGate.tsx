"use client";

import { useCallback, useEffect, useState } from "react";
import { signInWithTelegram } from "@/components/sites/rubup/auth";

type GateState =
  | { kind: "checking" }
  | { kind: "no-telegram" }
  | { kind: "denied"; id?: string }
  | { kind: "error" };

/** How long the gate stays blank before it shows a message, so it never hangs on an empty screen. */
const TIMEOUT_MS = 6000;

/** Real sign-in through the shared helper; it also stores the verified user for the site. */
async function signIn(): Promise<GateState | "ok"> {
  const timeout = new Promise<GateState>((resolve) => setTimeout(() => resolve({ kind: "error" }), TIMEOUT_MS));
  const result = await Promise.race([signInWithTelegram(), timeout]);
  if (result.kind === "ok") return "ok";
  return result;
}

/** The account id Telegram reports to the page; shown only so the owner can add it to the list. */
function telegramId(): string | undefined {
  const id = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
  return id === undefined ? undefined : String(id);
}

export function TgGate() {
  const [state, setState] = useState<GateState>({ kind: "checking" });
  const [shownId, setShownId] = useState<string>();

  // Sets state only after the check settles, so the effect below never sets state synchronously.
  const attempt = useCallback((isAlive: () => boolean) => {
    void signIn().then((result) => {
      if (!isAlive()) return;
      // Signed in: load the page that was asked for, now with the session cookie.
      if (result === "ok") return window.location.reload();
      setState(result);
      setShownId((result.kind === "denied" && result.id) || telegramId());
    });
  }, []);

  useEffect(() => {
    let alive = true;
    attempt(() => alive);
    return () => {
      alive = false;
    };
  }, [attempt]);

  const retry = () => {
    setState({ kind: "checking" });
    attempt(() => true);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center text-white">
      {/* While checking, show nothing: the app background only, then the site opens. */}
      {state.kind === "no-telegram" && (
        <>
          <h1 className="text-xl font-semibold">Только через Telegram</h1>
          <p className="opacity-70">Откройте приложение кнопкой «Открыть» в боте.</p>
        </>
      )}
      {state.kind === "denied" && <h1 className="text-xl font-semibold">Доступ закрыт</h1>}
      {state.kind === "error" && (
        <>
          <h1 className="text-xl font-semibold">Не удалось проверить доступ</h1>
          <p className="opacity-70">Проверьте интернет и попробуйте ещё раз.</p>
        </>
      )}
      {state.kind !== "checking" && shownId && (
        <p className="opacity-70">
          Ваш Telegram ID: <span className="font-mono select-all">{shownId}</span>
        </p>
      )}
      {state.kind !== "checking" && (
        <button
          type="button"
          onClick={retry}
          className="mt-2 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white"
        >
          Повторить
        </button>
      )}
    </main>
  );
}
