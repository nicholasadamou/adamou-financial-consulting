import { calculators } from "../tools/catalog";
import { email, linkedin, instagram } from "./identity";
export const siteUrl = "https://afin-consulting.com";
export const descriptions: Record<string, string> = {
  ...Object.fromEntries(
    calculators.map((tool) => [
      `tools/${tool.slug}`,
      `${tool.question} Free ${tool.title.toLowerCase()} calculator with a worked example. No account needed.`,
    ]),
  ),
  "": "Personal financial coaching with Matt Adamou. Build a budget, make a debt payoff plan, and move toward your goals.",
  services:
    "Explore Afin’s personalized budgeting, debt payoff planning, and financial goal coaching for individuals, couples, and small businesses.",
  about:
    "Meet Matt Adamou, the financial coach behind Afin. He helps individuals, couples, and small businesses with budgeting, debt payoff, and financial goals.",
  approach:
    "Learn how Afin coaching starts: share your goals, connect with Matt, and agree on the next steps.",
  contact:
    "Introduce yourself to Matt Adamou. Share your financial goals, priorities, and preferred way to connect.",
  tools:
    "Explore sixteen free financial calculators for budgets, debt payoff, savings, loans, compound growth, inflation, and more. Private, no account needed.",
  brand:
    "Download the Afin logo and favicon. Explore Adamou Financial Consulting’s brand colors, typography, imagery, and writing style.",
  privacy: "How Afin handles inquiry information and Vercel Web Analytics.",
};
/** The homepage title already carries the full business name. */
export function pageTitle(title: string, path: string) {
  return path === "" ? title : `${title} | Afin`;
}

export function metadata(title: string, path: string) {
  if (path === "404") return '<meta name="robots" content="noindex">';
  const url = `${siteUrl}/${path ? `${path}/` : ""}`;
  const description = descriptions[path] || descriptions[""];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Adamou Financial Consulting",
        alternateName: "Afin",
        description: descriptions[""],
        contactPoint: {
          "@type": "ContactPoint",
          email,
          telephone: "+1-203-770-6522",
          contactType: "client inquiries",
        },
        url: siteUrl,
        logo: `${siteUrl}/assets/afin-mark.svg`,
        email,
        telephone: "+1-203-770-6522",
        sameAs: [instagram],
        founder: { "@id": `${siteUrl}/#matt` },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Financial coaching",
          itemListElement: [
            "Personalized budgeting",
            "Debt payoff planning",
            "Financial goal coaching",
          ].map((name) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name },
          })),
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "Adamou Financial Consulting",
        alternateName: ["Afin", "Afin Consulting"],
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/#matt`,
        name: "Matt Adamou",
        jobTitle: "Financial Coach",
        url: `${siteUrl}/about/`,
        image: `${siteUrl}/assets/matt-adamou.jpg`,
        sameAs: [linkedin],
        worksFor: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type":
          path === "contact"
            ? "ContactPage"
            : path === "about"
              ? "AboutPage"
              : path === "tools"
                ? "CollectionPage"
                : "WebPage",
        url,
        name: title,
        description,
        inLanguage: "en",
        ...(path === "about"
          ? { mainEntity: { "@id": `${siteUrl}/#matt` } }
          : {}),
        ...(path === "tools"
          ? {
              mainEntity: {
                "@type": "ItemList",
                itemListElement: calculators.map((tool, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: tool.title,
                  url: `${siteUrl}/tools/${tool.slug}/`,
                })),
              },
            }
          : {}),
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
      ...(path.startsWith("tools/")
        ? [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Financial tools",
                  item: `${siteUrl}/tools/`,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: title,
                  item: url,
                },
              ],
            },
          ]
        : []),
    ],
  };
  return /* HTML */ `
    <meta name="description" content="${description}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />
    <meta name="is-agentic-site-type" content="business" />
    <link rel="canonical" href="${url}" />
    <link
      rel="alternate"
      type="text/markdown"
      href="${siteUrl}/content/${path || "home"}.md"
      title="Read as Markdown"
    />
    <meta property="og:type" content="website" />
    <meta
      property="og:site_name"
      content="Afin — Adamou Financial Consulting"
    />
    <meta property="og:title" content="${pageTitle(title, path)}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${siteUrl}/assets/afin-social.png" />
    <meta
      property="og:image:alt"
      content="Afin — Adamou Financial Consulting. Less money stress. More possibility."
    />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:type" content="image/png" />
    <meta name="twitter:image" content="${siteUrl}/assets/afin-social.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">
      ${JSON.stringify(schema).replace(/</g, "\\u003c")}
    </script>
  `;
}
