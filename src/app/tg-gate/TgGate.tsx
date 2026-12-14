"use client";

import { useEffect, useState } from "react";

type GateState =
  | { kind: "checking" }
  | { kind: "no-telegram" }
  | { kind: "denied"; id?: string }
  | { kind: "error" };

async function signIn(): Promise<GateState | "ok"> {
  const initData = window.Telegram?.WebApp?.initData;
  if (!initData) return { kind: "no-telegram" };
  try {
    const res = await fetch("/api/tg-auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    if (res.ok) return "ok";
    const body = (await res.json().catch(() => ({}))) as { id?: string };
    return { kind: "denied", id: body.id };
  } catch {
    return { kind: "error" };
  }
}

export function TgGate() {
  const [state, setState] = useState<GateState>({ kind: "checking" });

  useEffect(() => {
    let alive = true;
    signIn().then((result) => {
      if (!alive) return;
      // Signed in: load the page that was asked for, now with the session cookie.
      if (result === "ok") window.location.reload();
      else setState(result);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center text-white">
      {state.kind === "checking" && <p className="opacity-70">Проверяем доступ…</p>}
      {state.kind === "no-telegram" && (
        <>
          <h1 className="text-xl font-semibold">Только через Telegram</h1>
          <p className="opacity-70">Откройте приложение кнопкой в боте.</p>
        </>
      )}
      {state.kind === "denied" && (
        <>
          <h1 className="text-xl font-semibold">Доступ закрыт</h1>
          {state.id && (
            <p className="opacity-70">
              Ваш Telegram ID: <span className="font-mono select-all">{state.id}</span>
            </p>
          )}
        </>
      )}
      {state.kind === "error" && <p className="opacity-70">Не удалось проверить доступ. Попробуйте ещё раз.</p>}
    </main>
  );
}
