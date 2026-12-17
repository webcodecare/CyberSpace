/**
 * Helpers for requests from the Next.js server to the backend. Server-side only, no framework imports
 * (so they can be unit tested with plain Node).
 */

/**
 * Encodes one dynamic value for use as a single path segment of a backend URL.
 *
 * `encodeURIComponent` alone is not enough: it leaves "." and ".." unchanged, and URL parsing resolves
 * those as path traversal. Such values are replaced by a segment that no backend record matches.
 */
export function seg(value: unknown): string {
  const s = typeof value === "string" || typeof value === "number" ? String(value) : "";
  if (s === "" || s === "." || s === "..") return "__invalid__";
  try {
    return encodeURIComponent(s);
  } catch {
    return "__invalid__"; // lone surrogates make encodeURIComponent throw
  }
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^[0-9a-f]*:[0-9a-f:]*(:(\d{1,3}\.){3}\d{1,3})?$/i;

/**
 * Headers that tell the backend which visitor a request is made for.
 *
 * - INTERNAL_PROXY_SECRET: shared with the backend. Without it nothing is sent.
 * - TRUSTED_PROXY_HOPS: how many reverse proxies in front of Next.js append to X-Forwarded-For.
 *   The visitor's address is read that many entries from the right; entries further left are
 *   client-supplied and never used. Unset means the address is unknown and none is sent.
 *
 * The browser's own X-Forwarded-For is never relayed.
 */
export function clientHeaders(
  incoming: Headers,
  env: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const secret = env.INTERNAL_PROXY_SECRET?.trim();
  if (!secret) return {};
  const out: Record<string, string> = { "X-Internal-Proxy-Secret": secret };
  const raw = env.TRUSTED_PROXY_HOPS?.trim() ?? "";
  const hops = /^\d+$/.test(raw) ? Number(raw) : 0;
  if (hops < 1) return out;
  const chain = (incoming.get("x-forwarded-for") ?? "").split(",").map((p) => p.trim());
  const ip = chain[chain.length - hops] ?? "";
  if (IPV4.test(ip) || IPV6.test(ip)) out["X-Client-IP"] = ip;
  return out;
}
