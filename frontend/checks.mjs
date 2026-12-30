import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  mkdtempSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
  mkdirSync,
} from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
const api = "http://127.0.0.1:8000",
  site = "http://localhost:5174";
const staff = randomUUID(),
  admin = randomUUID();
const cwd = mkdtempSync(resolve(tmpdir(), "checkout-"));
writeFileSync(resolve(cwd, ".env"), "");
let server, browser;
async function start() {
  if (await fetch(api + "/docs").catch(() => null))
    throw Error("Port 8000 already in use");
  server = spawn(
    "python",
    [
      "-B",
      "-m",
      "uvicorn",
      "app.main:app",
      "--env-file",
      ".env",
      "--no-access-log",
    ],
    {
      cwd,
      windowsHide: true,
      stdio: "inherit",
      env: {
        ...process.env,
        PYTHONPATH: [resolve(".pydeps"), resolve("../backend")].join(
          process.platform === "win32" ? ";" : ":",
        ),
        STAFF_PASSWORD: staff,
        ADMIN_PASSWORD: admin,
      },
    },
  );
  for (let i = 0; i < 60; i++) {
    if (await fetch(api + "/docs").catch(() => null)) return;
    await sleep(250);
  }
  throw Error("API unavailable");
}
async function stop() {
  if (server?.exitCode === null && !server.killed) {
    const done = once(server, "exit");
    server.kill();
    await done;
  }
}
try {
  await start();
  browser = await chromium.launch({ channel: "chrome" });
  const errors = [],
    payloads = [];
  async function page() {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    return p;
  }
  const d = await page(),
    a = await page(),
    s = await page();
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const go = (p, path) => p.goto(site + path);
  const see = (p, t) => p.getByText(t, { exact: true }).first().waitFor();
  const docs = await page();
  await docs.goto(api + "/docs");
  console.log(
    Object.keys((await (await fetch(api + "/openapi.json")).json()).paths),
  );
  console.log(await docs.locator(".opblock-summary-path").allTextContents());
  d.on("response", async (r) => {
    if (r.url().startsWith(site + "/api/") && r.ok() && r.request().method() !== "OPTIONS")
      payloads.push([
        r.url(),
        r.request().headers().authorization,
        Object.keys(await r.json())
          .sort()
          .join(),
      ]);
  });
  await go(d, "/display");
  await see(d, "Please wait here");
  await go(s, "/staff/analytics");
  await s.waitForURL("**/login");
  await go(a, "/staff");
  await a.waitForURL("**/login");
  async function shots(p, name) {
    if (process.argv.includes("--quick") && ["login", "display"].includes(name))
      return;
    mkdirSync("screenshots", { recursive: true });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      await p.evaluate(
        (dark) => document.documentElement.classList.toggle("dark", dark),
        colorScheme === "dark",
      );
      for (const width of [390, 768, 1440, 1920]) {
        await p.setViewportSize({
          width,
          height: width === 390 ? 844 : width === 1440 ? 900 : 1080,
        });
        await p.evaluate(() => document.fonts.ready);
        await sleep(260);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + width,
        );
        await p.screenshot({
          path:
            "screenshots/" + name + "-" + colorScheme + "-" + width + ".png",
          fullPage: true,
        });
        if (width === 1440) {
          const { violations } = await new AxeBuilder({ page: p })
            .withRules(["color-contrast"])
            .analyze();
          assert.deepEqual(
            violations.map((v) => v.nodes.map((n) => n.target)),
            [],
          );
        }
      }
    }
    console.log(name, "captured");
  }
  await shots(a, "login");
  await s.locator("input").fill("invalid");
  await click(s, "Sign in");
  await see(s, "Wrong username or password");
  await s.reload();
  await s.locator("#pw").waitFor();
  for (
    let i = 0;
    i < 7 && !(await s.evaluate(() => document.activeElement.id));
    i++
  )
    await s.keyboard.press("Tab");
  assert.equal(await s.evaluate(() => document.activeElement.id), "pw");
  await s.keyboard.type(staff);
  await s.keyboard.press("Enter");
  await see(s, "01");
  assert.equal(await s.getByRole("button", { name: "Close" }).count(), 0);
  await click(a, "Admin");
  await a.locator("input").fill(admin);
  await click(a, "Sign in");
  async function change(i, label) {
    await click(a.locator("section").nth(i), label);
    await click(a, "Confirm");
    await a
      .locator("section")
      .nth(i)
      .getByRole("button", { name: label === "Close" ? "Open" : "Close" })
      .waitFor();
  }
  await change(2, "Close");
  async function arrive(items) {
    const r = await fetch(api + "/api/v1/events/arrivals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: randomUUID(),
        tracking_id: randomUUID(),
        estimated_quantity: items,
        confidence: 0.9,
      }),
    });
    return r.json();
  }
  await arrive(114);
  await see(s, "Start billing");
  await see(d, "01");
  await arrive(30);
  for (let i = 0; i < 14; i++) {
    await s.keyboard.press("Tab");
    if (
      await s.evaluate(
        () => document.activeElement.textContent === "Start billing",
      )
    )
      break;
  }
  await s.keyboard.press("Enter");
  await see(s, "Finish billing");
  await click(s, "Start billing");
  await s.getByText("Finish billing").nth(1).waitFor();
  assert.equal((await arrive(10)).counter_id, "counter-2");
  await see(d, "02");
  assert.equal(
    (await (await fetch(site + "/api/v1/display")).json()).version,
    3,
  );
  console.log("demo 02");
  await shots(d, "display");
  await click(a, "Finish billing");
  await a.getByRole("status").filter({ hasText: "finished in" }).waitFor();
  for (const n of [50, 20, 40, 15]) await arrive(n);
  await a.locator("li").filter({ hasText: "visit-007" }).waitFor();
  await shots(a, "staff");
  await a.keyboard.press("Control+Home");
  for (let i = 0; i < 18; i++) {
    await a.keyboard.press("Tab");
    if (
      await a.evaluate(() => document.activeElement.textContent === "Analytics")
    )
      break;
  }
  await a.keyboard.press("Enter");
  await see(a, "Analytics");
  await a.locator("figure").first().waitFor();
  await shots(a, "analytics");
  await go(a, "/staff");
  await a.getByRole("searchbox").fill("visit-003");
  await a.locator(".match").waitFor();
  await click(a.locator("section").nth(1), "Close");
  await see(a, "Waiting customers will not be reassigned.");
  await a.keyboard.press("Escape");
  await a.locator("dialog").waitFor({ state: "hidden" });
  let release;
  const hold = new Promise((r) => (release = r));
  await s.route("**/billing/*/complete", async (route) => {
    await hold;
    await route.continue();
  });
  const sent = s.waitForRequest("**/billing/*/complete");
  await click(s, "Finish billing");
  await sent;
  await click(a, "Finish billing");
  await a.getByRole("status").filter({ hasText: "finished in" }).waitFor();
  release();
  await see(s, "This visit is not being billed");
  await change(0, "Close");
  await change(1, "Close");
  assert.equal((await arrive(1)).status, "no_capacity");
  await see(d, "All counters closed. Please ask a staff member.");
  await change(2, "Open");
  await arrive(5);
  await see(d, "03");
  await stop();
  await see(d, "Disconnected. Please ask a staff member.");
  assert.equal(await d.locator("strong").count(), 0);
  const offline = await page();
  await go(offline, "/login");
  await offline.locator("input").fill(staff);
  await click(offline, "Sign in");
  await see(offline, "Server unreachable. Check your connection.");
  await start();
  await see(d, "Please wait here");
  await s.waitForURL("**/login");
  assert(payloads.length > 2);
  for (const payload of payloads)
    assert.deepEqual(payload, [
      api + "/api/v1/display",
      undefined,
      "counter,state,version",
    ]);
  console.log("display payloads", payloads.length, "console", [
    ...new Set(errors),
  ]);
  assert(!errors.some((e) => !e.startsWith("Failed to load resource:")));
} finally {
  await browser?.close();
  await stop();
  unlinkSync(resolve(cwd, ".env"));
  rmdirSync(cwd);
}
