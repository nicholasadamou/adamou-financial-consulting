# Search visibility

Afin serves complete HTML with unique titles and descriptions, canonical URLs,
a sitemap, crawlable navigation, and Organization, Person, WebSite, page, and
calculator breadcrumb structured data. Descriptions stay within 155 characters. The tools collection lists all sixteen calculators. Homepage
links lead directly to individual tools. Markdown copies declare their HTML
canonical using HTTP headers; raw `/pages/*.html` URLs redirect to public pages.
These signals help discovery and interpretation; they do not guarantee rankings.

## Production domain

The site is served at `afin-consulting.com`; `www` redirects to it. `vercel.json`
permanently redirects the former production host, `adamou-financial-consulting.vercel.app`,
to the same path on the custom domain. Preview deployments use other hostnames
and are not redirected.

To change the domain, update `siteUrl` in `apps/site/src/site/metadata.ts` together
with the redirect and canonical Link headers in `vercel.json`. Unit tests fail if
they disagree. Preserve mail-related MX and TXT records when editing DNS.

The earlier Squarespace site’s URLs have not been inventoried. Check Search Console
for old addresses returning 404 and add redirects for any that matter.

## Launch checklist

1. After deploying, confirm the former Vercel address redirects and that page
   source shows `afin-consulting.com` as the canonical URL.
2. Verify ownership in [Google Search Console](https://search.google.com/search-console/).
   Submit `/sitemap.xml` and inspect the homepage, services, About Matt, and tools.
   Review indexing, search queries, impressions, and clicks as data becomes available.
3. Put the verified website URL on Matt’s LinkedIn and Afin’s Instagram profiles.
4. Have Matt review service descriptions, calculator assumptions, and his profile.
   Add qualifications, service area, and delivery options only after confirmation.
5. Build useful, original guides around real client questions. Include practical
   examples, Matt’s review, relevant sources, and links to the matching calculator
   and coaching service. Avoid pages made only to repeat search keywords.

## Next content opportunity

Sixteen dedicated calculator pages now include worked examples, assumptions, input
checklists, and common questions. Extend these guides using actual Search Console
queries and client questions, with Matt reviewing any new financial guidance.

## Verification

CI checks unique metadata, structured-data relationships, calculator discovery,
canonical redirects, Markdown canonical headers, mobile accessibility, and 404s.
Use Google’s [Rich Results Test](https://search.google.com/test/rich-results)
and Search Console URL Inspection after production changes. Search Console
verification, sitemap submission, and profile edits require the owner’s accounts;
these steps have not been performed by this repository’s build.

References: [Google’s SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide),
[canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls),
and [organization data](https://developers.google.com/search/docs/appearance/structured-data/organization).
