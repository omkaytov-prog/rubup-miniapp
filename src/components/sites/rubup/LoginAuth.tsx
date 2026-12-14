"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { setTgUser, setTon } from "./auth";

/** Raw, Telegram-signed launch data for the current Mini App session (empty outside Telegram). */
const initData = (): string => {
  if (typeof window === "undefined") return "";
  const wa = window.Telegram?.WebApp as { initData?: string } | undefined;
  return typeof wa?.initData === "string" ? wa.initData : "";
};

/** Public URL of the TON Connect manifest (served from /public). */
const MANIFEST = "https://rubup-miniapp.vercel.app/tonconnect-manifest.json";

const short = (addr: string) => (addr.length > 12 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr);

type TonWallet = { account?: { address?: string } } | null;
type TonUi = { openModal: () => void; onStatusChange: (cb: (w: TonWallet) => void) => () => void };

/**
 * Makes the login card's buttons work for the signed-in owner:
 * "Войти через Telegram" uses the current Telegram account, and an added "Войти через TON"
 * button connects a wallet through TON Connect (read-only — it shows the address, it does not
 * move funds). Payments and withdrawals stay as the static copy. Runs only on the login page.
 */
export function LoginAuth() {
  const router = useRouter();

  useEffect(() => {
    const root = document.getElementById("page");
    const ways = root?.querySelector<HTMLElement>(".sx-ways");
    if (!root || !ways) return;

    const consentOk = () =>
      [...root.querySelectorAll<HTMLInputElement>("input[data-site-consent]")].every((b) => b.checked);

    let note: HTMLElement | null = null;
    const showNote = (text: string) => {
      if (!note) {
        note = document.createElement("p");
        note.className = "clone-note";
        note.setAttribute("role", "status");
        ways.insertAdjacentElement("afterend", note);
      }
      note.textContent = text;
    };

    // Telegram: real sign-in. Send Telegram's signed launch data to the server, which checks the
    // signature and the access list and returns the verified user — the identity is never trusted
    // from the client. (The access gate has already verified this session; this confirms and shows it.)
    const tgBtn = ways.querySelector<HTMLButtonElement>(".sx-btn--tg");
    tgBtn?.removeAttribute("data-am"); // keep Enhance's generic login handler off this button
    let busy = false;
    const onTg = async (e: Event) => {
      e.preventDefault();
      if (tgBtn?.disabled || busy) return;
      const data = initData();
      if (!data) {
        showNote("Откройте приложение через Telegram, чтобы войти.");
        return;
      }
      busy = true;
      try {
        const res = await fetch("/api/tg-auth", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ initData: data }),
        });
        const result = (await res.json().catch(() => null)) as
          | { ok?: boolean; id?: string | number; user?: { id: number } }
          | null;
        if (res.ok && result?.user) {
          setTgUser(result.user);
          router.push("/");
        } else if (res.status === 403 && result?.id != null) {
          showNote(`Этот Telegram ID (${result.id}) не в списке доступа.`);
        } else {
          showNote("Не удалось войти. Откройте приложение через Telegram.");
        }
      } catch {
        showNote("Не удалось войти. Попробуйте ещё раз.");
      } finally {
        busy = false;
      }
    };
    tgBtn?.addEventListener("click", onTg);

    // Steam: a real Steam login here would only exist to move CS2 skins (deposits/withdrawals),
    // which this copy does not do — those stay as static mockups. Keep the button honest instead
    // of silently dead or opening the real bot.
    const steamBtn = ways.querySelector<HTMLButtonElement>(".sx-btn--steam");
    steamBtn?.removeAttribute("data-am");
    const onSteam = (e: Event) => {
      e.preventDefault();
      if (steamBtn?.disabled) return;
      showNote("Вход через Steam в этой копии не подключён.");
    };
    steamBtn?.addEventListener("click", onSteam);

    // Add a "Войти через TON" button alongside the others.
    const tonBtn = document.createElement("button");
    tonBtn.type = "button";
    tonBtn.className = "sx-btn sx-btn--ton";
    tonBtn.setAttribute("data-consent-locked", "");
    tonBtn.setAttribute("aria-label", "Войти через TON");
    tonBtn.innerHTML =
      '<span class="sx-btn__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="100%" height="100%" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.4 6.2h6.8c.49 0 .8.55.5.99L12.4 16.6a.48.48 0 0 1-.8 0L8.1 9.19c-.3-.44.01-.99.5-.99Zm.86 1.4 1.93 4.07V9.6H9.32Zm3.36 0v4.07l1.93-4.07h-1.93Z"></path></svg></span>' +
      '<span class="sx-btn__label">Войти через TON</span><span class="sx-btn__end" aria-hidden="true"></span>';
    tonBtn.disabled = !consentOk();
    ways.appendChild(tonBtn);

    const syncConsent = () => {
      tonBtn.disabled = !consentOk();
    };
    root.addEventListener("change", syncConsent);

    let ui: TonUi | null = null;
    let unsub: (() => void) | null = null;
    const label = () => tonBtn.querySelector<HTMLElement>(".sx-btn__label");
    const onTon = async (e: Event) => {
      e.preventDefault();
      if (tonBtn.disabled) return;
      try {
        if (!ui) {
          const mod = await import("@tonconnect/ui");
          ui = new mod.TonConnectUI({ manifestUrl: MANIFEST }) as unknown as TonUi;
          unsub = ui.onStatusChange((w) => {
            const addr = w?.account?.address ?? null;
            setTon(addr);
            tonBtn.classList.toggle("is-on", Boolean(addr));
            const l = label();
            if (l) l.textContent = addr ? `TON: ${short(addr)}` : "Войти через TON";
          });
        }
        ui.openModal();
      } catch {
        showNote("Не удалось открыть TON-кошелёк. Попробуйте ещё раз.");
      }
    };
    tonBtn.addEventListener("click", onTon);

    return () => {
      tgBtn?.removeEventListener("click", onTg);
      steamBtn?.removeEventListener("click", onSteam);
      tonBtn.removeEventListener("click", onTon);
      root.removeEventListener("change", syncConsent);
      unsub?.();
      tonBtn.remove();
      note?.remove();
    };
  }, [router]);

  return null;
}
