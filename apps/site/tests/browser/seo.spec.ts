import { descriptions, siteUrl } from "../../src/site/metadata";
import { calculators } from "../../src/tools/catalog";
import { test, expect } from "@playwright/test";
test("search metadata is unique and structured entities match the public content", async ({
  request,
}) => {
  const titles = new Set<string>(),
    descriptions = new Set<string>();
  for (const path of [
    "",
    "services",
    "about",
    "approach",
    "tools",
    "contact",
    "brand",
    "privacy",
  ]) {
    const response = await request.get(`/${path ? `${path}/` : ""}`);
    const html = await response.text();
    expect(response.ok()).toBe(true);
    titles.add(html.match(/<title>(.*?)<\/title>/)![1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)![1]);
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).not.toContain('content="noindex"');
    const graph = JSON.parse(
      html.match(/application\/ld\+json">(.*?)<\/script>/s)![1],
    )["@graph"];
    const person = graph.find(
      (item: Record<string, unknown>) => item["@type"] === "Person",
    );
    expect(person.name).toBe("Matt Adamou");
    if (path === "about")
      expect(
        graph.find(
          (item: Record<string, unknown>) => item["@type"] === "AboutPage",
        ).mainEntity["@id"],
      ).toBe(person["@id"]);
    if (path === "tools")
      expect(
        graph.find(
          (item: Record<string, unknown>) => item["@type"] === "CollectionPage",
        ).mainEntity.itemListElement,
      ).toHaveLength(calculators.length);
    const raw = await request.get(`/pages/${path || "home"}.html`, {
      maxRedirects: 0,
    });
    expect(raw.status()).toBe(308);
    expect(raw.headers().location).toBe(`/${path ? `${path}/` : ""}`);
    const markdown = await request.get(`/content/${path || "home"}.md`);
    expect(markdown.headers().link).toContain(
      `/${path ? `${path}/` : ""}>; rel="canonical"`,
    );
  }
  expect(titles.size).toBe(8);
  expect(descriptions.size).toBe(8);
});

test("page titles name the business once", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    "Financial Coaching | Adamou Financial Consulting",
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Financial Coaching | Adamou Financial Consulting",
  );
  await page.goto("/about/");
  await expect(page).toHaveTitle("Meet Matt Adamou | Afin");
});

test("descriptions fit in a search result", () => {
  for (const [path, description] of Object.entries(descriptions))
    expect(description.length, path || "home").toBeLessThanOrEqual(155);
});

test("the home and services openings say what Afin does", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero .lead")).toContainText(
    "Personal financial coaching",
  );
  await page.goto("/services/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Financial coaching",
  );
});

test("footer service links open the matching service", async ({ page }) => {
  for (const [name, heading] of [
    ["Budgeting", "A budget you can come back to."],
    ["Debt payoff planning", "Turn a list of balances into a direction."],
    ["Financial goals", "Give your goals a place in the plan."],
  ]) {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Footer services" })
      .getByRole("link", { name })
      .click();
    await expect(page).toHaveURL(/\/services\/#/);
    await expect(
      page.locator(":target").getByRole("heading", { level: 2 }),
    ).toHaveText(heading);
    await expect(
      page.locator(":target").getByRole("heading", { level: 2 }),
    ).toBeInViewport();
  }
});

test("calculator pages describe their place under the tools page", async ({
  request,
}) => {
  const html = await (await request.get("/tools/debt-payoff/")).text();
  const graph = JSON.parse(
    html.match(/application\/ld\+json">(.*?)<\/script>/s)![1],
  )["@graph"];
  const breadcrumb = graph.find(
    (item: Record<string, unknown>) => item["@type"] === "BreadcrumbList",
  );
  expect(breadcrumb.itemListElement).toMatchObject([
    { position: 1, name: "Financial tools", item: `${siteUrl}/tools/` },
    {
      position: 2,
      name: "Debt payoff calculator",
      item: `${siteUrl}/tools/debt-payoff/`,
    },
  ]);
});

test("the homepage photograph loads in a compact format", async ({ page }) => {
  await page.goto("/");
  const photograph = page.locator(".hero-photo img");
  await expect(photograph).toHaveJSProperty("complete", true);
  const source = await photograph.evaluate(
    (image: HTMLImageElement) => image.currentSrc,
  );
  const response = await page.request.get(source);
  expect(response.headers()["content-type"]).toBe("image/avif");
  expect((await response.body()).length).toBeLessThan(200_000);
});
