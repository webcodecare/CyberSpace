// Run with: npm test   (Node >= 22.18 reads the .ts sources directly)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { clientHeaders, seg } from "../src/lib/backend-request.ts";

describe("seg: dynamic values in backend URLs", () => {
  const backend = "http://backend.internal/api";
  const hostile = [
    "..", ".", "", "../users", "../../api-keys", "1/../../user/2", "%2e%2e", "%2E%2E%2F", "..%2f..",
    "a/b", "a\\b", "..\\..", "1?admin=true", "1#frag", "1;x", "@evil.test", "//evil.test", "a b", "a\nb", "a\0b", "\ud800",
  ];
  for (const value of hostile) {
    it(`${JSON.stringify(value)} stays one segment under the intended path`, () => {
      const url = new URL(`${backend}/inquiries/${seg(value)}/status`);
      assert.equal(url.origin, "http://backend.internal");
      assert.match(url.pathname, /^\/api\/inquiries\/[^/]+\/status$/);
      assert.equal(url.search, "");
      assert.equal(url.hash, "");
    });
  }

  for (const value of ["42", "11111111-1111-4111-8111-111111111111", "laptops", "my-news-post", "showPrices"]) {
    it(`${value} is passed through unchanged`, () => assert.equal(seg(value), value));
  }
  it("non-ASCII slugs round-trip", () => assert.equal(decodeURIComponent(seg("noutbuklar-ə")), "noutbuklar-ə"));
  for (const value of [undefined, null, {}, []]) {
    it(`${JSON.stringify(value)} is rejected`, () => assert.equal(seg(value), "__invalid__"));
  }
});

describe("clientHeaders: visitor address for the backend", () => {
  const h = (xff) => new Headers(xff === undefined ? {} : { "x-forwarded-for": xff });
  const env = (hops) => ({ INTERNAL_PROXY_SECRET: "s3", TRUSTED_PROXY_HOPS: hops });

  it("sends nothing without a secret", () => {
    assert.deepEqual(clientHeaders(h("203.0.113.5"), { TRUSTED_PROXY_HOPS: "1" }), {});
  });
  for (const hops of [undefined, "", "0", "true", "-1"]) {
    it(`sends no address when TRUSTED_PROXY_HOPS=${JSON.stringify(hops)}`, () => {
      assert.deepEqual(clientHeaders(h("203.0.113.5"), env(hops)), { "X-Internal-Proxy-Secret": "s3" });
    });
  }
  for (const [xff, hops, expected] of [
    ["203.0.113.5", "1", "203.0.113.5"],
    ["1.1.1.1, 203.0.113.5", "1", "203.0.113.5"],
    ["6.6.6.6, 7.7.7.7, 203.0.113.5", "1", "203.0.113.5"],
    ["6.6.6.6, 203.0.113.5, 10.0.0.2", "2", "203.0.113.5"],
    ["2001:db8::1", "1", "2001:db8::1"],
  ]) {
    it(`"${xff}" with ${hops} hop(s) gives ${expected}`, () => {
      assert.equal(clientHeaders(h(xff), env(hops))["X-Client-IP"], expected);
    });
  }
  for (const [xff, hops] of [[undefined, "1"], ["not-an-ip", "1"], ["203.0.113.5", "2"], ["999.1.1.1", "1"]]) {
    it(`no address for ${JSON.stringify(xff)} with ${hops} hop(s)`, () => {
      assert.equal(clientHeaders(h(xff), env(hops))["X-Client-IP"], undefined);
    });
  }
  it("never copies client-supplied internal headers", () => {
    const incoming = new Headers({ "x-client-ip": "6.6.6.6", "x-internal-proxy-secret": "guess" });
    assert.deepEqual(clientHeaders(incoming, env("1")), { "X-Internal-Proxy-Secret": "s3" });
  });
});

describe("proxy routes", () => {
  const root = new URL("../src/", import.meta.url);
  const sources = async () => {
    const names = (await readdir(root, { recursive: true })).filter((n) => /\.tsx?$/.test(n));
    return Promise.all(names.map(async (n) => [n.replaceAll("\\", "/"), await readFile(new URL(n.replaceAll("\\", "/"), root), "utf8")]));
  };

  it("every value interpolated into a backend URL path goes through seg()", async () => {
    const offenders = [];
    for (const [name, src] of await sources()) {
      for (const [template] of src.matchAll(/`\$\{(?:BACKEND_URL|backend)\}[^`]*`/g)) {
        const rest = template
          .replace(/^`\$\{(?:BACKEND_URL|backend)\}/, "")
          .replace("${req.nextUrl.search}", "")
          .replace("${path}", name === "lib/proxy.ts" || name === "lib/server-api.ts" ? "" : "${path}");
        for (const [expr] of rest.matchAll(/\$\{[^}]*/g)) if (!expr.startsWith("${seg(")) offenders.push(`${name}: ${template}`);
      }
    }
    assert.deepEqual(offenders, []);
  });

  it("no backend-facing file uses bare encodeURIComponent for a path", async () => {
    const offenders = (await sources())
      .filter(([name, src]) => name !== "lib/backend-request.ts" && /BACKEND_URL|proxy\(|serverGet/.test(src))
      .filter(([, src]) => src.includes("encodeURIComponent("))
      .map(([name]) => name);
    assert.deepEqual(offenders, []);
  });

  it("the browser's X-Forwarded-For is not relayed to the backend", async () => {
    for (const [name, src] of await sources()) {
      if (name === "lib/backend-request.ts") continue;
      assert.doesNotMatch(src, /x-forwarded-for/i, name);
    }
  });

  for (const route of ["auth/login", "auth/register", "inquiries"]) {
    it(`/api/${route} identifies the visitor to the backend`, async () => {
      assert.match(await readFile(new URL(`app/api/${route}/route.ts`, root), "utf8"), /clientHeaders\(req\.headers\)/);
    });
  }
});
