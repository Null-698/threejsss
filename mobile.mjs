import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto(process.env.GAME_URL || "http://localhost:3000");
  const tap = (a) => page.tap("[data-action=" + a + "]");
  await tap("Map");
  await tap("map1");
  await tap("Settings");
  await page.selectOption("[data-key=quality]", "1");
  await tap("Close");
  await tap("Start");
  await page.waitForSelector(".tools");
  const session = await page.context().newCDPSession(page);
  for (let [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const touchPoints = await page.evaluate(() =>
      ["KeyA", "KeyW", "Space"].map((k, id) => {
        const { left, top, width, height } = document
          .querySelector("[data-code=" + k + "]")
          .getBoundingClientRect();
        return { id, x: left + width / 2, y: top + height / 2 };
      }),
    );
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints,
    });
    await page.waitForTimeout(700);
    assert.equal(await page.locator(".held").count(), 3);
    await page.screenshot({ path: "/tmp/city" + width + ".jpg" });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForTimeout(300);
    assert.equal(await page.locator(".held").count(), 0);
    console.log("Multi-touch passed", width);
  }
  await tap("Pause");
  await tap("Exit");
  await page.reload();
  await page.waitForSelector("footer");
  assert.match(
    await page.locator("footer").innerText(),
    /Midnight Metropolitan/i,
  );
  console.log("Settings persisted");
} finally {
  await b.close();
}
