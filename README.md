# CredShields landing

Astro site for the CredShields marketing pages, plus the static HTML tree that Netlify still publishes.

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
- `scripts/netlify-build.js` — staging publish step. See below.

## Run

```bash
npm run dev      # astro dev, port 4321
npm run build    # astro build
npm run preview  # serve the Astro build
```

`astro.config.mjs` sets `base` to `/credshields-landing`, so the dev server is at `localhost:4321/credshields-landing`.

## Staging (Netlify)

`netlify.toml` publishes `dist` at the site root. The build command is `node scripts/netlify-build.js`. `dist/` is gitignored and is created on deploy. Push source only.

That script wipes `dist`, then copies root `.html` files and the `css/`, `js/`, `images/`, and `CredShields_Logos/` directories. It rewrites cache-busting query strings. It does not run `astro build`.

## Production (GitHub Pages)

The production site is the GitHub Pages project site at `credshields.github.io/credshields-landing`. `astro.config.mjs` sets `base` to `/credshields-landing` so asset paths match that subdirectory. Removing `base` breaks those production paths. Local `astro dev` still runs if you drop it.

## Fonts

Installed packages, imported from page frontmatter (see `src/pages/index.astro`):

- `@fontsource-variable/figtree` — face name `Figtree Variable`
- `@fontsource-variable/bricolage-grotesque` — face name `Bricolage Grotesque Variable`
- `@fontsource-variable/jetbrains-mono` — face name `JetBrains Mono Variable`

Load them with those CSS imports from `node_modules`. Leave `fontProviders.fontsource` out of `astro.config.mjs`. The company proxy blocks `api.fontsource.org`, so the remote provider cannot resolve families. IBM Plex Mono and IBM Plex Sans stay on the Google Fonts import in `src/styles/global.css`.
