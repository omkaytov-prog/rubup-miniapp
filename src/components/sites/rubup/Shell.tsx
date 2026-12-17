import type { ReactNode } from "react";
import { CookieBar, Snow, Tabbar } from "./Chrome";
import { DepositSheet } from "./DepositSheet";
import { Footer } from "./Footer";
import { Topbar } from "./Topbar";

/**
 * RubUP app frame shared by every SPA route.
 * The home page uses the promo-only frame: keep the original header and promo UI,
 * but hide game navigation so users stay on the promo landing screen.
 */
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
            <Footer />
          </main>
        </div>
        <Tabbar />
      </div>
      <Snow />
      <CookieBar />
      <DepositSheet />
    </>
  );
}
