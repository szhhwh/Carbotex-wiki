import { test, expect } from "@playwright/test";

test("every ESG event exposes effect chips in every locale", async ({
  page,
}) => {
  await page.goto("/ouc-haide/activities/esg-game/index.html", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("#event-effects")).toBeVisible();
  await expect(page.locator('[data-locale="zh"]')).toBeVisible();

  const collect = () =>
    page.evaluate(async () => {
      const { events } =
        await import("/ouc-haide/activities/esg-game/js/data/events.js");
      const { describeEffects } =
        await import("/ouc-haide/activities/esg-game/js/ui/event-effects.js");
      return events.map((event) => ({
        id: event.id,
        chips: describeEffects(event).map((chip) => chip.text),
      }));
    });

  for (const locale of ["en", "zh", "ja"]) {
    if (locale !== "en") {
      await page.evaluate((value) => {
        document.querySelector(`[data-locale="${value}"]`)?.click();
      }, locale);
      await page.waitForTimeout(100);
    }

    const rows = await collect();
    expect(rows).toHaveLength(17);
    for (const row of rows) {
      expect(row.chips.length, row.id).toBeGreaterThan(0);
      expect(row.chips.join(" ")).not.toContain("esg.effect.");
    }
    await expect(page.locator("#event-effects")).not.toBeEmpty();
  }
});
