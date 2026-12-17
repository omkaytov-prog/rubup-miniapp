import type { ReactNode } from "react";
import { CookieBar, Snow, Tabbar } from "./Chrome";
import { DepositSheet } from "./DepositSheet";
import { Footer } from "./Footer";
import { Topbar } from "./Topbar";

/** Shared frame. The landing screen keeps only its header and promo content. */
export function Shell({ children, page, html }: { children?: ReactNode; page: string; html?: string }) {
  const promoOnly = page === "home";
  return (
    <>
      <a className="skip-link" href="#main">Перейти к содержимому</a>
      <div className={promoOnly ? "app app--promo-only" : "app"}>
        <Topbar />
        <div className="shell">
          <main className="shell__main" id="main">
            {html !== undefined ? (
              <div className="page" id="page" data-page={page} dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <div className="page" id="page" data-page={page}>{children}</div>
            )}
            {!promoOnly && <Footer />}
          </main>
        </div>
        {!promoOnly && <Tabbar />}
      </div>
      <Snow />
      <CookieBar />
      <DepositSheet />
    </>
  );
}
