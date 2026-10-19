# Brands

A brand is a per-instance identity stamped onto the app at image-build time.
Source strings and icons stay generic (`FamilyOS`); a brand packet only
overrides them inside that instance's image. Nothing is renamed in source.

## Layout

```
brands/<slug>/brand.json
```

```json
{
	"name": "Ongles Spa QC",
	"letter": "O",
	"icon": { "tile": "#7a2d4e", "ink": "#f7eef2", "radius": 0.24 }
}
```

- `name` — replaces every literal `FamilyOS` in message catalogs
  (`apps/web/src/messages`, `languages/`, extension `src/messages`), generated
  `openapi.json` files, server and package TypeScript strings,
  `manifest.webmanifest`, and the `app.html` `<title>`.
- `letter` — one character drawn as a pixel-glyph letter tile. Supported:
  `A-Z`. Used for `favicon.svg`, `icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png`, and `apple-touch-icon.png`.
- `icon` — optional; `tile` (background) and `ink` (letter) hex colors, and
  `radius` (corner radius as a tile-size fraction, default `0.24`).

## Building

```bash
docker compose build --build-arg BRAND=spa-qc   # or: docker build --build-arg BRAND=spa-qc .
```

With no `BRAND` the image is the unbranded `FamilyOS` build.

The stamp runs `scripts/brand-stamp.mjs` in the Docker build stage right after
the sources are copied, before the web app is built. It writes into the copied
tree only; it never edits your checkout.

## Adding a brand

Create `brands/<slug>/brand.json` — one letter per brand is enough (Maily `M`,
Charlesbourg `C`, Rivieres `R`, Sans Souci `S`, …). No other changes needed.
