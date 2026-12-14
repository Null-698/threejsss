import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 720, height: 420 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(process.env.GAME_URL || "http://localhost:3000");
  const click = (a) => page.click("[data-action=" + a + "]");
  await click("Weather");
  await page.selectOption("[data-key=weather]", "7");
  await click("Close");
  await click("mode1");
  await click("Start");
  await page.waitForSelector(".speed");
  await page.keyboard.press("c");
  await page.waitForTimeout(800);
  await page.screenshot({ path: "/tmp/snow.jpg" });
  await page.keyboard.press("Escape");
  await click("Restart");
  await page.waitForSelector(".speed");
  await page.keyboard.press("Escape");
  await click("Exit");
  await page.waitForSelector("footer");
  console.log("Restart complete", errors);
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
