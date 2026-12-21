# CredShields landing

Astro site for the CredShields marketing pages, plus legacy HTML pages that are still served on Netlify.

## Astro structure

There are 40 `.astro` files under `src`. The home page is `src/pages/index.astro`. `src/layouts/BaseLayout.astro` wraps every page: it loads the shared styles, then renders `Header`, the page slot, and `Footer`.

- `src/pages` — one route per file. `index.astro` is the home page.
- `src/layouts/BaseLayout.astro` — document shell for every page.
- `src/components/Header.astro` — site navigation.
- `src/components/Footer.astro` — site footer.
- `src/components/GetStarted.astro` — contact section used at the bottom of pages.
- `src/styles` — page stylesheets. `global.css` holds shared tokens, resets, and layout.
- `src/images` — images imported by Astro pages.
- `public` — files copied as-is into the Astro build (favicon, logos, page scripts).
- `scripts/netlify-build.js` — copies legacy pages and assets after the Netlify Astro build.

## Run

```bash
npm run dev      # astro dev, port 4321
npm run build    # astro build
npm run preview  # serve the Astro build
```

`astro.config.mjs` sets `base` to `/credshields-landing`, so the dev server is at `localhost:4321/credshields-landing`.

## Netlify

`netlify.toml` runs `npm run build:netlify` and publishes `dist` at the site root. Use the same command to build the Netlify output locally.

The command builds Astro for `https://credshields.com/` and then copies the remaining legacy pages and their assets into `dist`. When Astro already serves a route, the build redirects the old `.html` URL to the Astro page. The existing Netlify redirects and headers are defined in `netlify.toml`.

## GitHub Pages preview

The `stage` workflow builds the GitHub Pages preview at `credshields.github.io/credshields-landing`. It uses the default `/credshields-landing` base from `astro.config.mjs`.

## Fonts

Installed packages, imported from page frontmatter (see `src/pages/index.astro`):

- `@fontsource-variable/figtree` — face name `Figtree Variable`
- `@fontsource-variable/bricolage-grotesque` — face name `Bricolage Grotesque Variable`
- `@fontsource-variable/jetbrains-mono` — face name `JetBrains Mono Variable`

Load them with those CSS imports from `node_modules`. Leave `fontProviders.fontsource` out of `astro.config.mjs`. The company proxy blocks `api.fontsource.org`, so the remote provider cannot resolve families. IBM Plex Mono and IBM Plex Sans stay on the Google Fonts import in `src/styles/global.css`.
