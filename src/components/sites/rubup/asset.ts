/** Path of a file mirrored from rubup.pro/rub/ into public/sites/rubup/ */
export const asset = (path: string) => `/sites/rubup/${path.replace(/^\/+/, "")}`;

export const LOGO = asset("assets/img/rubup-logo-sm-87119fd1c8c7.webp");

/** Real outbound destinations (out of scope for the clone) */
export const TG_BOT = "https://t.me/rubup?startapp=a_siteseo";
export const TG_SUPPORT = "https://t.me/rubupsupport_bot";
