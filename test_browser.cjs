const { chromium } = require("playwright"),
  path = require("path"),
  fs = require("fs"),
  assert = require("assert");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1350, height: 950 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      require("url").pathToFileURL(path.resolve("index.html")).href,
    );
    const data = fs
      .readFileSync("hasil/prediksi.csv", "utf8")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((r) => r.split(","));
    let dif = await page.evaluate(
      (rows) =>
        Math.max(
          ...rows.map(([date, ...row]) => {
            const i = DATA.dates.indexOf(date);
            return Math.abs(
              ridge(DATA.prices.slice(i - 20, i + 1)) - Number(row[5]),
            );
          }),
        ),
      data,
    );
    console.log("Selisih maksimum", dif);
    assert(dif < 0.00001);
    await page.click(".breakdown summary");
    assert((await page.innerText("#cost-formula")).includes("554.942"));
    assert((await page.innerText("#purchase-total")).includes("122.550"));
    assert.equal(await page.locator("#purchase-rows tr").count(), 5);
    assert((await page.innerText("#budget-formula")).includes("612.748"));
    assert((await page.locator("#purchase-rows tr").first().innerText()).includes("122.550"));
    await page.uncheck("#buffer");
    assert((await page.innerText("#reserve-formula")).includes("Rp0"));
    assert((await page.locator("#purchase-rows tr").first().innerText()).includes("110.988"));
    await page.check("#buffer");
    await page.click("#reveal");
    console.log(await page.innerText("#actual"));
    assert((await page.innerText("#actual")).includes("52.810"));
    await page.click("#buffer");
    await page.fill("#kg", "0");
    assert.equal(await page.innerText("#total"), "—");
    assert((await page.innerText("#purchase-rows")).includes("belum valid"));
    await page.fill("#kg", "5");
    await page.click("#panel-evaluation");
    assert(await page.locator("#evaluation-title").isVisible());
    await page.click("#fail");
    console.log(await page.innerText("#actual"));
    await page.click("#home");
    await page.click("#own summary");
    await page.fill("#values", "oops");
    await page.click("#use");
    assert((await page.innerText("#error")).length > 5);
    await page.fill("#values", Array(21).fill(40000).join(" "));
    await page.click("#use");
    assert(await page.isHidden("#detail"));
    assert((await page.innerText("#explain")).includes("belum diuji"));
    await page.check("#buffer");
    assert((await page.innerText("#explain")).includes("belum diuji"));
    await page.uncheck("#buffer");
    assert((await page.innerText("#explain")).includes("tanpa cadangan"));
    await page.click("#reset");
    await page.click("#next");
    await page.click("#prev");
    await page.click("#own summary");
    await page.setViewportSize({ width: 375, height: 812 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("OK");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
