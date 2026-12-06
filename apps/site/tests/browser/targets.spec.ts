import { test, expect, type Page } from "@playwright/test";

const targets: Record<string, string[]> = {
  "/": [
    ".services a",
    ".tool-preview li a",
    ".inline-links a",
    ".direct",
    ".footer-grid nav > a",
    ".footer-contact > a",
    ".footer-bottom a",
    ".footer-bottom button",
  ],
  "/contact/": [".intake-layout aside .icon-link"],
};

// Each target must meet the minimum height and own the point at its centre,
// so enlarged neighbours never cover one another.
async function measureTargets(page: Page, selectors: string[]) {
  return page.evaluate((selectors) => {
    return selectors.flatMap((selector) => {
      const elements = [...document.querySelectorAll<HTMLElement>(selector)];
      if (elements.length === 0)
        return [
          { selector, missing: true, label: "", height: 0, ownsCentre: false },
        ];
      return elements.map((element) => {
        element.scrollIntoView({ block: "center" });
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );
        return {
          selector,
          missing: false,
          label: element.textContent?.trim() || element.ariaLabel || "",
          height: Math.round(box.height),
          ownsCentre: hit !== null && element.contains(hit),
        };
      });
    });
  }, selectors);
}

for (const [width, minimum] of [
  [900, 44],
  [901, 24],
] as const) {
  test(`links and controls are at least ${minimum}px tall at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    // Instant scrolling, so each target is measured where it comes to rest.
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [path, selectors] of Object.entries(targets)) {
      await page.goto(path);
      for (const target of await measureTargets(page, selectors)) {
        expect(target.missing, `${path} ${target.selector}`).toBe(false);
        expect(target.height, `${path} ${target.label}`).toBeGreaterThanOrEqual(
          minimum,
        );
        expect(target.ownsCentre, `${path} ${target.label}`).toBe(true);
      }
    }
  });
}
