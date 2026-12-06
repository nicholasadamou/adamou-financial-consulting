import { test, expect, type Page } from "@playwright/test";

const targets: Record<string, string[]> = {
  "/": [
    ".services a",
    ".tool-preview li a",
    ".tool-spotlight .text-link",
    ".inline-links a",
    ".direct",
    ".social-links a",
    ".footer-grid nav > a",
    ".footer-contact > a",
    ".footer-bottom a",
    ".footer-bottom button",
  ],
  "/services/": [
    ".chapter-split .text-link",
    ".chapter-panel .text-link",
    ".chapter-reverse .text-link",
  ],
  "/brand/": [".favicon-section .text-link"],
  "/contact/": [".intake-layout aside .icon-link", ".choices label"],
  "/tools/monthly-budget/": [".tool-method summary", ".reset-tool"],
};

type Target = {
  selector: string;
  missing: boolean;
  label: string;
  height: number;
  width: number;
  box: { left: number; top: number; right: number; bottom: number };
  ownsCentre: boolean;
};

// Each target must meet the minimum height and width and own the point at its centre,
// so enlarged neighbours never cover one another.
async function measureTargets(page: Page, selectors: string[]) {
  return page.evaluate((selectors) => {
    return selectors.flatMap((selector): Target[] => {
      const elements = [...document.querySelectorAll<HTMLElement>(selector)];
      if (elements.length === 0)
        return [
          {
            selector,
            missing: true,
            label: "",
            height: 0,
            width: 0,
            box: { left: 0, top: 0, right: 0, bottom: 0 },
            ownsCentre: false,
          },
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
          // Unrounded, so a 43.6px target cannot pass as 44px.
          height: box.height,
          width: box.width,
          // Page coordinates, so boxes measured at different scroll
          // positions can be compared.
          box: {
            left: box.left + scrollX,
            top: box.top + scrollY,
            right: box.right + scrollX,
            bottom: box.bottom + scrollY,
          },
          ownsCentre: hit !== null && element.contains(hit),
        };
      });
    });
  }, selectors);
}

// Targets may touch, but an enlarged target must not reach into a neighbour.
function overlap(a: Target["box"], b: Target["box"]) {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0.5 && height > 0.5;
}

for (const [width, minimum] of [
  [390, 44],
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
      const measured = await measureTargets(page, selectors);
      for (const target of measured) {
        expect(target.missing, `${path} ${target.selector}`).toBe(false);
        expect(target.height, `${path} ${target.label}`).toBeGreaterThanOrEqual(
          minimum,
        );
        // A text link is as wide as its words, so width is held to the
        // WCAG 2.5.8 floor at every size.
        expect(target.width, `${path} ${target.label}`).toBeGreaterThanOrEqual(
          24,
        );
        expect(target.ownsCentre, `${path} ${target.label}`).toBe(true);
      }
      for (const [index, target] of measured.entries())
        for (const other of measured.slice(index + 1))
          expect(
            overlap(target.box, other.box),
            `${path} "${target.label}" overlaps "${other.label}"`,
          ).toBe(false);
    }
  });
}
