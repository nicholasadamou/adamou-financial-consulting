import { expect, test } from "bun:test";
import config from "../../../vercel.json";
import { siteUrl } from "../src/site/metadata";

test("canonical URLs use the production domain", () => {
  expect(siteUrl).toBe("https://afin-consulting.com");
});

test("hosted Markdown copies point to pages on the canonical domain", () => {
  const links = config.routes.flatMap((route) =>
    route.headers && "Link" in route.headers ? [route.headers.Link] : [],
  );
  expect(links).toHaveLength(3);
  for (const link of links) expect(link).toStartWith(`<${siteUrl}/`);
});

test("only the former production host redirects permanently, keeping its path", () => {
  const [redirect] = config.routes;
  expect(redirect).toMatchObject({
    src: "/(.*)",
    headers: { Location: `${siteUrl}/$1` },
    status: 308,
  });
  const [condition] = redirect.has!;
  expect(condition.type).toBe("host");
  const host = new RegExp(`^${condition.value}$`);
  expect(host.test("adamou-financial-consulting.vercel.app")).toBe(true);
  for (const other of [
    "afin-consulting.com",
    "adamou-financial-consulting-git-main-team.vercel.app",
  ])
    expect(host.test(other)).toBe(false);
});
