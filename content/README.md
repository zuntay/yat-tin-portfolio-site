# Edit the portfolio content

- `site.json`: name, home introduction, bio, experience, recognition and contact details.
- `categories.json`: category labels, explanations and badge colours.
- `projects/<project>.md`: one complete case study per file. The filename becomes its URL slug.

Normal text edits do not require changing an Astro component. Change the quoted values above the `---` divider for card text and project facts. Change the paragraphs and `##` headings below it for the article. Save, preview, then deploy the new build.

Keep `primaryCategory` to one registry ID and `secondaryCategories` to a list of other relevant IDs. Keep `order` unique. Use `draft: true` to hide work while editing. Do not invent a year, client, role or result: leave optional fields absent until confirmed.

Images live in `public/images/projects/<project>/`. In Markdown, use `/images/projects/<project>/<filename>` without `public`. Existing images link to their original full-size version so detailed boards remain readable.

`email` uses the current CV contact. `cv` and `siteUrl` remain `null` until a public CV and deployment domain are chosen. Use a public email string for `email`, a site-relative PDF path for `cv`, and the final HTTPS domain for `siteUrl`.

See `docs/CATEGORY_SYSTEM.md` for filtering rules and `docs/CONTENT_REVIEW.md` for factual gaps. These are internal documentation and are not displayed on the website.
