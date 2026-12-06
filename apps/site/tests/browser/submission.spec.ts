import { test, expect, type Page } from "@playwright/test";

let configuredApp: string;
test.beforeAll(async () => {
  const build = await Bun.build({
    entrypoints: ["src/client/app.ts"],
    target: "browser",
    minify: true,
    define: {
      FORMSPREE_ENDPOINT: JSON.stringify("https://formspree.io/f/testonly"),
    },
  });
  if (!build.success)
    throw new AggregateError(build.logs, "Test app build failed");
  configuredApp = await build.outputs[0].text();
});
async function completeForm(page: Page, status: number, held?: Promise<void>) {
  await page.addInitScript(() => localStorage.setItem("afin:welcomed", "1"));
  await page.route("**/_astro/SiteLayout.*.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: configuredApp }),
  );
  await page.route("https://formspree.io/f/testonly", async (route) => {
    await held;
    await route.fulfill({
      status,
      contentType: "application/json",
      body: "{}",
    });
  });
  await page.goto("/contact/");
  await page.getByLabel("Full name").fill("Example Client");
  await page.getByLabel("Email address").fill("example@example.com");
  await page.getByLabel("Preferred way to connect").selectOption("Email");
  await page.getByLabel("Who is this for?").selectOption("Myself");
  await page
    .getByLabel("What would you most like to change?")
    .fill("A clearer budget.");
  await page.getByLabel("I agree").check();
  await page.getByRole("button", { name: "Send my introduction" }).click();
}
test("confirmed delivery celebrates and clears the form", async ({ page }) => {
  await completeForm(page, 200);
  await expect(page.getByRole("status")).toContainText("Your inquiry was sent");
  await expect(page.getByLabel("Full name")).toHaveValue("");
  await expect(page.locator("#submit")).toBeEnabled();
  await expect(page.locator("[aria-invalid]")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(1);
});
test("rejected delivery preserves answers without confetti", async ({
  page,
}) => {
  await completeForm(page, 422);
  await expect(page.getByRole("status")).toContainText(
    "couldn’t confirm delivery",
  );
  await expect(page.getByLabel("Full name")).toHaveValue("Example Client");
  await expect(page.locator("#submit")).toBeEnabled();
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("reduced motion confirms success without animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await completeForm(page, 200);
  await expect(page.getByRole("status")).toContainText("Your inquiry was sent");
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("submit locks only while the inquiry is sending", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith("https://formspree.io/"))
      posts.push(request.method());
  });
  await completeForm(page, 200, held);
  const submit = page.locator("#submit");
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute("aria-busy", "true");
  await expect(submit).toHaveText("Sending…");
  // A second submission while sending is ignored, not sent twice.
  await page
    .locator("#intake")
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  release();
  await expect(page.getByRole("status")).toContainText("Your inquiry was sent");
  expect(posts).toEqual(["POST"]);
  await expect(submit).toBeEnabled();
  await expect(submit).toHaveAttribute("aria-busy", "false");
});
test("an edit while sending never hides the delivery outcome", async ({
  page,
}) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await completeForm(page, 422, held);
  await expect(page.locator("#submit")).toBeDisabled();
  const fullName = page.getByLabel("Full name");
  await fullName.fill("");
  await expect(fullName).toHaveAttribute("aria-invalid", "true");
  release();
  await expect(page.getByRole("status")).toContainText(
    "couldn’t confirm delivery",
  );
  await expect(fullName).toHaveAttribute("aria-invalid", "true");
  await fullName.fill("Example Client");
  await expect(page.getByRole("status")).toContainText(
    "couldn’t confirm delivery",
  );
});
