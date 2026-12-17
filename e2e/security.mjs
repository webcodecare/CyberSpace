/**
 * Browser end-to-end tests for login limits, session revocation, submission limits, visibility of
 * inactive records and proxy path handling. See README.md in this folder.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const url = process.env.TEST_DATABASE_URL;
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  console.error("TEST_DATABASE_URL must be set to a disposable database on localhost: this test wipes it.");
  process.exit(2);
}

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = process.env.E2E_BACKEND_DIR ?? path.resolve(webDir, "../cyberspace-backend");
const fromBackend = createRequire(path.join(backendDir, "package.json"));
const { PrismaClient } = fromBackend("@prisma/client");
const bcrypt = fromBackend("bcrypt");
const prisma = new PrismaClient({ datasourceUrl: url });

const API_PORT = 5123, WEB_PORT = 3123;
const W = `http://localhost:${WEB_PORT}`;
const PASSWORD = "Test12345!", NEW_PASSWORD = "Changed12345!";
const SECRET = "e2e-internal-secret";

const children = [];
function start(args, cwd, env) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: "ignore" });
  children.push(child);
}
async function waitFor(address) {
  for (let i = 0; i < 90; i++) {
    try {
      await fetch(address);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error(`${address} did not come up`);
}
async function assertFree(port) {
  const busy = await fetch(`http://127.0.0.1:${port}`).then(() => true, () => false);
  if (busy) throw new Error(`Port ${port} is already in use. Stop that process first.`);
}

let failed = 0, n = 0;
const check = (ok, name, detail = "") => {
  n++;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== "" ? "\n      " + String(detail).slice(0, 500) : ""}`);
};

let browser;
/** A browser whose requests look as if the front proxy appended `ip` to X-Forwarded-For. */
const visitor = (ip) => browser.newContext({ extraHTTPHeaders: { "X-Forwarded-For": ip } });
const apiLogin = (ctx, email, password, headers = {}) =>
  ctx.request.post(`${W}/api/auth/login`, { data: { email, password }, headers });
const resetLimits = () => prisma.rateLimit.deleteMany();

async function uiLogin(page, email, password) {
  await page.goto(`${W}/en/login`);
  await page.waitForSelector("#email");
  await page.waitForTimeout(800); // hydration
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
}
async function uiLoginError(page, email, password) {
  await uiLogin(page, email, password);
  const alert = page.locator(".auth-error");
  await alert.waitFor();
  return (await alert.innerText()).trim();
}

try {
  await assertFree(API_PORT);
  await assertFree(WEB_PORT);

  await prisma.$executeRawUnsafe(
    `TRUNCATE "RateLimit","Product","ProductTranslation","FeaturedProduct","Inquiry","Category","Setting","User","ApiKey","ApiRequestLog","ApiIdempotencyKey","Banner","Partner" RESTART IDENTITY CASCADE`,
  );
  const password = await bcrypt.hash(PASSWORD, 4);
  await prisma.user.create({ data: { email: "admin@test.local", name: "Admin", password, role: "ADMIN" } });
  const customer = await prisma.user.create({ data: { email: "a@test.local", name: "Customer", password, role: "SALES" } });
  await prisma.product.create({ data: { id: "e2e-product", category: "e2e", syncedAt: new Date() } });
  await prisma.partner.create({ data: { name: "Visible Partner", isActive: true } });
  await prisma.partner.create({ data: { name: "Hidden Partner", isActive: false } });
  await prisma.category.create({ data: { slug: "visible-cat", nameEN: "Visible Category", nameAZ: "", nameRU: "" } });
  await prisma.category.create({ data: { slug: "hidden-cat", nameEN: "Hidden Category", nameAZ: "", nameRU: "", isActive: false } });

  start(["-r", "ts-node/register/transpile-only", "src/server.ts"], backendDir, {
    PORT: String(API_PORT),
    DATABASE_URL: url,
    DIRECT_URL: url,
    NODE_ENV: "production",
    APP_ENV: "staging",
    API_KEY_ENV: "test",
    STAGING_DATABASE: `${new URL(url).hostname}${new URL(url).pathname}`,
    TRUST_PROXY: "",
    INTERNAL_PROXY_SECRET: SECRET,
    BCRYPT_SALT_ROUNDS: "4",
    JWT_ACCESS_TOKEN_SECRET: "e2e-access",
    JWT_REFRESH_TOKEN_SECRET: "e2e-refresh",
    JWT_ACCESS_TOKEN_EXPIRES_IN: "1h",
    JWT_REFRESH_TOKEN_EXPIRES_IN: "7d",
  });
  start(["node_modules/next/dist/bin/next", "start", "-p", String(WEB_PORT)], webDir, {
    BACKEND_URL: `http://127.0.0.1:${API_PORT}/api`,
    INTERNAL_PROXY_SECRET: SECRET,
    TRUSTED_PROXY_HOPS: "1",
  });
  await waitFor(`http://127.0.0.1:${API_PORT}/api/settings`);
  await waitFor(`${W}/en/login`);

  browser = await chromium.launch({ channel: process.env.E2E_BROWSER_CHANNEL ?? "msedge" });

  // --- sign-in and session revocation
  const laptopCtx = await visitor("198.51.100.10"), phoneCtx = await visitor("198.51.100.11");
  const laptop = await laptopCtx.newPage(), phone = await phoneCtx.newPage();

  await uiLogin(laptop, "a@test.local", PASSWORD);
  await laptop.waitForURL(/\/dashboard\/sales/, { timeout: 20000 });
  check(true, "customer signs in through the login form");
  await uiLogin(phone, "a@test.local", PASSWORD);
  await phone.waitForURL(/\/dashboard\/sales/, { timeout: 20000 });
  check(true, "same customer signs in on a second device");

  const before = (await laptopCtx.cookies()).find((c) => c.name === "auth-token");
  check(before?.httpOnly && before?.secure && before?.sameSite === "Lax", "session cookie is HttpOnly, Secure, SameSite=Lax", JSON.stringify(before));

  await laptop.goto(`${W}/en/dashboard/sales/change-password`);
  await laptop.waitForSelector("#old-pw");
  await laptop.waitForTimeout(800);
  await laptop.fill("#old-pw", PASSWORD);
  await laptop.fill("#new-pw", NEW_PASSWORD);
  await laptop.fill("#confirm-pw", NEW_PASSWORD);
  const [changeResponse] = await Promise.all([
    laptop.waitForResponse((r) => r.url().includes("/api/user/change-password")),
    laptop.click('button[type="submit"]'),
  ]);
  check(changeResponse.status() === 200, "customer changes the password through the dashboard");
  check(!(await changeResponse.text()).includes("access_token"), "the new token is not readable by page scripts");
  await laptop.locator(".auth-success").waitFor();
  check(true, "the form shows the success message");

  const after = (await laptopCtx.cookies()).find((c) => c.name === "auth-token");
  check(!!after && after.value !== before?.value, "the session cookie was replaced");
  await laptop.goto(`${W}/en/dashboard/sales`);
  check(/\/dashboard\/sales/.test(laptop.url()), "the device that changed the password stays signed in", laptop.url());

  const stale = before.value;
  const direct = await fetch(`http://127.0.0.1:${API_PORT}/api/user/profile`, { headers: { Authorization: `Bearer ${stale}` } });
  check(direct.status === 401, "the old token is refused by the backend", direct.status);

  await phone.goto(`${W}/en/dashboard/sales`);
  check(/\/en\/login/.test(phone.url()), "the other device is sent to the login page", phone.url());
  check(!(await phoneCtx.cookies()).some((c) => c.name === "auth-token"), "its revoked cookie is removed");

  const tabletCtx = await visitor("198.51.100.12");
  await tabletCtx.addCookies([before]);
  const tablet = await tabletCtx.newPage();
  await tablet.goto(`${W}/en/login`);
  check(/\/en\/login/.test(tablet.url()), "opening /login with a revoked cookie does not loop to the dashboard", tablet.url());
  await tablet.locator("#email").waitFor();
  check(true, "and the login form is usable");

  await uiLogin(phone, "a@test.local", NEW_PASSWORD);
  await phone.waitForURL(/\/dashboard\/sales/, { timeout: 20000 });
  check(true, "the other device signs in again with the new password");

  // --- enumeration and brute force
  await resetLimits();
  const probeCtx = await visitor("198.51.100.20");
  const probe = await probeCtx.newPage();
  const wrong = await uiLoginError(probe, "a@test.local", "wrong-password");
  const unknown = await uiLoginError(probe, "nobody@test.local", "wrong-password");
  check(wrong === unknown, "the login form shows the same message for a wrong password and an unknown email", `${wrong} | ${unknown}`);

  await resetLimits();
  const attacker = await visitor("203.0.113.66");
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await apiLogin(attacker, "a@test.local", "guess")).status());
  check(statuses.join() === "401,401,401,401,401,429", "six wrong passwords from one address: five 401s, then 429", statuses.join());
  const spoofed = await apiLogin(attacker, "a@test.local", "guess", { "X-Forwarded-For": "6.6.6.6, 203.0.113.66" });
  check(spoofed.status() === 429, "prepending a fake address to X-Forwarded-For does not reset the limit", spoofed.status());
  const injected = await apiLogin(attacker, "a@test.local", "guess", { "X-Client-IP": "7.7.7.7", "X-Internal-Proxy-Secret": SECRET });
  check(injected.status() === 429, "internal headers sent by a browser are not relayed", injected.status());
  const owner = await visitor("198.51.100.30");
  check((await apiLogin(owner, "a@test.local", NEW_PASSWORD)).status() === 200, "the account owner can still sign in from their own address");

  // --- public submissions
  await resetLimits();
  const inquiry = (ctx) => ctx.request.post(`${W}/api/inquiries`, { data: { productId: "e2e-product", name: "E2E", phone: "1" } });
  const flooder = await visitor("203.0.113.77");
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await inquiry(flooder)).status());
  check(codes.slice(0, 10).every((c) => c === 201) && codes[10] === 429, "inquiries: ten accepted from one address, the eleventh is 429", codes.join());
  check((await inquiry(owner)).status() === 201, "inquiries: another visitor is unaffected");

  const applicant = await visitor("203.0.113.88");
  const apply = () => applicant.request.post(`${W}/api/job-applications`, { multipart: { firstName: "x" } });
  const applyCodes = [];
  for (let i = 0; i < 11; i++) applyCodes.push((await apply()).status());
  check(applyCodes.slice(0, 10).every((c) => c !== 429) && applyCodes[10] === 429, "job applications: the eleventh from one address is 429", applyCodes.join());

  // --- inactive records
  const guest = await visitor("198.51.100.40");
  const adminCtx = await visitor("198.51.100.50");
  check((await apiLogin(adminCtx, "admin@test.local", PASSWORD)).status() === 200, "administrator signs in");
  const read = async (ctx, p) => (await ctx.request.get(W + p)).text();

  let body = await read(guest, "/api/partners");
  check(body.includes("Visible Partner") && !body.includes("Hidden Partner"), "anonymous /api/partners has no inactive partner", body);
  body = await read(guest, "/api/categories");
  check(body.includes("Visible Category") && !body.includes("Hidden Category"), "anonymous /api/categories has no inactive category", body);
  body = await read(adminCtx, "/api/categories");
  check(body.includes("Hidden Category"), "administrator /api/categories still includes the inactive category", body);

  const adminPage = await adminCtx.newPage();
  await adminPage.goto(`${W}/en/dashboard/admin/partners`);
  await adminPage.getByText("Hidden Partner").first().waitFor({ timeout: 20000 }).catch(() => {});
  check((await adminPage.locator("body").innerText()).includes("Hidden Partner"), "the admin dashboard still lists the inactive partner");

  // --- proxy path handling
  const traverse = await adminCtx.request.patch(`${W}/api/admin/settings`, {
    data: { key: `../user/${customer.id}/toggle-active`, value: false },
  });
  const target = await prisma.user.findUnique({ where: { id: customer.id } });
  check(target.isActive === true, "a settings key containing ../ does not reach another backend endpoint", traverse.status());
  for (const id of ["%2e%2e", "..%2f..%2fuser", "1%3Fadmin%3Dtrue", "%00"]) {
    const r = await guest.request.get(`${W}/api/products/${id}`, { maxRedirects: 0 });
    check(r.status() >= 300 && r.status() < 500, `unusual product id ${id} is answered without a server error`, r.status());
  }
  const setting = await adminCtx.request.patch(`${W}/api/admin/settings`, { data: { key: "showPrices", value: true } });
  check(setting.status() === 200, "an ordinary settings update still works", setting.status());
} catch (e) {
  failed++;
  console.log("EXCEPTION", e.stack);
} finally {
  await browser?.close();
  for (const c of children) c.kill();
  await prisma.$disconnect();
}

console.log(`\n${n} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
