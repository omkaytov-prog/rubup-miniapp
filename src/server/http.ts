/** Small helpers shared by API route handlers. */
import { timingSafeEqual } from "node:crypto";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Wraps a handler: HttpError → its status, anything else → 500 without leaking details. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error("[api]", e instanceof Error ? e.message : e);
      return json({ error: "internal_error" }, 500);
    }
  };
}

/**
 * Blocks cross-site form/fetch posts (CSRF): a state-changing request must
 * come from our own origin. Requests without Origin (curl, server-to-server)
 * pass; they cannot carry the victim's browser cookies anyway.
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new HttpError(403, "bad_origin");
}

export async function readJson<T>(req: Request): Promise<T> {
  const text = await req.text();
  if (text.length > 20_000) throw new HttpError(413, "body_too_large");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}

/* ---------- rate limiting (in memory, per IP + bucket) ---------- */

const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(req: Request, bucket: string, limit: number, windowMs: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const key = `${bucket}:${ip}`;
  const t = Date.now();
  const cur = hits.get(key);
  if (!cur || cur.reset < t) {
    hits.set(key, { count: 1, reset: t + windowMs });
    if (hits.size > 50_000) for (const [k, v] of hits) if (v.reset < t) hits.delete(k);
    return;
  }
  if (++cur.count > limit) throw new HttpError(429, "too_many_requests");
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function assertAdmin(req: Request, adminToken: string) {
  const got = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!got || !safeEqual(got, adminToken)) throw new HttpError(401, "unauthorized");
}
