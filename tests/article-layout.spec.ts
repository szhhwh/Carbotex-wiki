import { expect, test } from "@playwright/test";

const articleRoutes = [
  "/description",
  "/engineering",
  "/contribution",
  "/design",
  "/parts",
  "/experiments",
  "/protocols",
  "/notebook",
  "/results",
  "/safety-and-security",
  "/model",
  "/model/gem",
  "/model/software",
  "/model/md",
  "/hardware",
  "/human-practices",
  "/attributions",
] as const;

test("the outline holds its selection across small scroll reversals", async ({
  page,
}) => {
  await page.goto("/ouc-haide/description");
  const currentEntry = page.locator(
    "#article-outline [aria-current='location']",
  );
  await expect(currentEntry).toHaveAttribute("data-section", "overview");
  await expect(page.locator("#root")).not.toHaveAttribute("inert", "");

  const samples = await page
    .locator("#description-wet")
    .evaluate(async (section) => {
      const first = document.getElementById("overview")!;
      const activationLine =
        Number.parseFloat(getComputedStyle(first).scrollMarginTop) + 96;
      const entries: (string | undefined)[] = [];

      // Cross the activation line repeatedly on both sides of a full switch.
      for (const offset of [24, 4, -4, 4, -10, -14, -4, 4, -4, 10, 14]) {
        window.scrollBy({
          top: section.getBoundingClientRect().top - activationLine - offset,
          behavior: "instant",
        });
        for (let frame = 0; frame < 3; frame += 1) {
          await new Promise(requestAnimationFrame);
        }
        const current = document.querySelector<HTMLElement>(
          "#article-outline [aria-current='location']",
        );
        entries.push(current?.dataset.section);
      }
      return entries;
    });

  expect(samples).toEqual([
    "overview",
    "overview",
    "overview",
    "overview",
    "overview",
    "description-wet",
    "description-wet",
    "description-wet",
    "description-wet",
    "description-wet",
    "overview",
  ]);

  await page.evaluate(() => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    });
  });
  await expect(currentEntry).toHaveAttribute("data-section", "references");
});

test("every article page uses the shared reading shell", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "The viewport matrix covers both project sizes.",
  );

  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 768, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);

    for (const route of articleRoutes) {
      await page.goto(`/ouc-haide${route}`);
      await expect(page.locator("#article-body")).toBeVisible();

      const layout = await page.evaluate(() => {
        const hero = document.querySelector("main > header");
        const reading = document.querySelector("#article-body");
        const article = reading?.querySelector("article");
        const main = document.querySelector("main[data-article-theme]");
        if (!hero || !reading || !article || !main) {
          throw new Error("Article shell is incomplete");
        }

        const rect = (element: Element) => {
          const bounds = element.getBoundingClientRect();
          return { left: bounds.left, width: bounds.width };
        };
        const clientWidth = (main as HTMLElement).clientWidth;
        const mainRect = main.getBoundingClientRect();
        const readingRect = reading.getBoundingClientRect();
        // Resolve the site-wide frame token in the same containing block
        // instead of duplicating its formula here.
        const probe = document.createElement("div");
        probe.style.width = "var(--site-shell-width)";
        main.append(probe);
        const expectedWidth = probe.getBoundingClientRect().width;
        probe.remove();

        return {
          hero: rect(hero),
          reading: rect(reading),
          article: rect(article),
          expectedWidth,
          articleMaxWidth: getComputedStyle(article).maxWidth,
          insetDelta:
            readingRect.left -
            mainRect.left -
            (mainRect.right - readingRect.right),
          sectionSpace: getComputedStyle(main)
            .getPropertyValue("--article-space-section")
            .trim(),
          overflow: document.documentElement.scrollWidth - clientWidth,
        };
      });

      expect(layout.hero.left, `${route} hero alignment`).toBeCloseTo(
        layout.reading.left,
        1,
      );
      expect(layout.hero.width, `${route} hero width`).toBeCloseTo(
        layout.reading.width,
        1,
      );
      expect(layout.reading.width, `${route} reading width`).toBeCloseTo(
        layout.expectedWidth,
        1,
      );
      expect(layout.insetDelta, `${route} reading centering`).toBeCloseTo(0, 1);
      expect(
        layout.article.width,
        `${route} article width`,
      ).toBeLessThanOrEqual(
        layout.articleMaxWidth === "none"
          ? Number.POSITIVE_INFINITY
          : Number.parseFloat(layout.articleMaxWidth),
      );
      expect(
        layout.article.left + layout.article.width,
        `${route} article stays within the reading area`,
      ).toBeLessThanOrEqual(layout.reading.left + layout.reading.width + 1);
      expect(
        layout.article.left,
        `${route} article inset`,
      ).toBeGreaterThanOrEqual(layout.reading.left);
      expect(layout.sectionSpace).not.toBe("");
      expect(
        layout.overflow,
        `${route} horizontal overflow`,
      ).toBeLessThanOrEqual(1);
    }
  }
});
