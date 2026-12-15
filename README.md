# Site starter

A minimal, design-agnostic starter for customer websites. Each customer gets their own design, built from their own inspiration images, on top of this neutral base.

It is a plain static site: HTML and CSS, with a small Node build script that fills the page template from a content file. There is no framework and there are no npm dependencies.

## Requirements

- Node.js 20 or newer (nothing to `npm install`)

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Builds the site, serves it at http://localhost:5500 and rebuilds when `src/` or `public/` change (refresh the browser to see changes). Set `PORT` to use another port. |
| `npm run build` | Builds the production site into `dist/`. |

- **Build command:** `npm run build`
- **Output folder:** `dist/` (generated, git-ignored, never edit it by hand)

## Folder structure

```
src/
  index.html        Page template (semantic skeleton, SEO and meta tags)
  content.json      All text content: business, SEO, sections, contact
  styles/
    theme.css       Design tokens: colours, fonts, spacing, radius, motion
    base.css        Reset and accessibility defaults (focus, skip link, reduced motion)
public/             Copied as-is into dist/ (robots.txt, images, favicons, fonts)
  images/           Empty: add license-checked photos per customer
scripts/
  build.mjs         The build (Node built-ins only)
  dev.mjs           Local dev server with rebuild on change
wrangler.jsonc      Cloudflare Workers config (only needed for Workers deploys)
```

## Starting a new customer

1. **Create the customer's repo from this starter.** Either mark this repo as a template on GitHub and click "Use this template", or copy it:
   ```powershell
   git clone https://github.com/<you>/<starter-repo>.git customer-name
   cd customer-name
   git remote set-url origin https://github.com/<you>/customer-name.git
   ```
2. **Fill in `src/content.json`:** business name and tagline, SEO title and description, site URL, contact details, and the page sections.
3. **Design the site from the customer's inspiration images.** Set the customer's colours, fonts, spacing and motion in `src/styles/theme.css`. Then build the layout in `src/index.html` and add the customer's own CSS files under `src/styles/` (link them in `index.html`). Do not copy components, layouts or images from another customer's site.
4. **Add assets:** fresh, license-checked stock photos in `public/images/`, plus favicons and self-hosted fonts in `public/` if the design needs them. Keep a note of each photo's source and licence.
5. **Set the Cloudflare project name:** change `"name"` in `wrangler.jsonc` (Workers), or pick the project name in the Pages dashboard.
6. Run `npm run build`, check `dist/`, commit, and push to the `master` branch.

## Content file

`src/content.json` keeps all text out of the markup. The schema:

```jsonc
{
  "lang": "en",                         // <html lang>, e.g. "hu"
  "seo": {
    "title": "",                        // <title>; falls back to business.name
    "description": "",                  // meta description; falls back to business.tagline
    "siteUrl": "",                      // e.g. "https://example.com"; adds canonical + og:url
    "ogImage": ""                       // absolute URL of a share image (optional)
  },
  "business": {
    "name": "Business Name",            // required
    "tagline": ""
  },
  "sections": [                         // rendered in order as <section> elements
    { "id": "about", "heading": "About us", "body": "First paragraph.\n\nSecond paragraph." }
  ],
  "contact": { "phone": "", "email": "", "address": "" }   // empty fields are left out
}
```

In `src/index.html`, `{{path.to.value}}` inserts escaped text from the content file (plus `{{year}}`). `{{{meta}}}`, `{{{sections}}}` and `{{{contact}}}` insert generated markup. The build stops with an error if `business.name` is missing or a placeholder doesn't exist.

## Accessibility and SEO defaults

- Semantic landmarks (`header`, `main`, `footer`), a skip link, and visible `:focus-visible` outlines
- `prefers-reduced-motion: reduce` turns off animations and transitions globally
- Responsive viewport meta tag, `lang` attribute, title and description
- Open Graph and Twitter card tags, canonical URL when `seo.siteUrl` is set, and `robots.txt`

Keep these in place when designing for a customer.

## Deploying to Cloudflare

### Cloudflare Pages

Workers & Pages → Create → Pages → Connect to Git → choose the customer's repo:

| Setting | Value |
|---|---|
| Production branch | `master` |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (leave empty) |
| Environment variable | `NODE_VERSION` = `20` (or newer) |

`wrangler.jsonc` isn't used by Pages; you can delete it in Pages-only projects. This is a multi-page static site, not a single-page app, so it needs no `_redirects` file. If a customer site ever becomes a single-page app, add `public/_redirects` containing `/* /index.html 200`.

### Cloudflare Workers (static assets)

Workers & Pages → Create → Import a repository → choose the customer's repo:

| Setting | Value |
|---|---|
| Project name | same as `"name"` in `wrangler.jsonc` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Production branch | `master` |

Wrangler uploads `dist/` as static assets, as set in `wrangler.jsonc`.

## Branch

Production deploys come from `master`. Use other branches for work in progress; both Pages and Workers can build preview deployments for them.
