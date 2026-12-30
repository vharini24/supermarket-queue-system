import { chromium } from "playwright";
import { readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(pathToFileURL("screenshots").href + "/");
for (const theme of ["light", "dark"]) {
  const imgs = readdirSync("screenshots")
    .filter((x) => x.includes(theme))
    .sort(
      (a, b) =>
        a.split("-")[0].localeCompare(b.split("-")[0]) ||
        parseInt(a.split("-")[2]) - parseInt(b.split("-")[2]),
    );
  await page.setContent(
    '<body style="display:grid;margin:0;background:#888;gap:4px;grid-template-columns:170px 280px 460px 510px">' +
      imgs.map((src) => '<img style="width:100%" src="' + src + '">').join(""),
  );
  await page.screenshot({ path: theme + ".png", fullPage: true });
}
await browser.close();
