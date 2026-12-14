# Onion's Img Editor

A local-first image editor for preparing artwork for TheTVDB. Pick a format preset, crop and position the image, check source requirements, optionally add a season label, then export PNG or JPEG.

## Run with Docker Compose

Requires Docker Engine with the Docker Compose plugin.

~~~sh
docker compose up -d --build
~~~

Open localhost on port 8080. To use a different host port, set PORT before starting Compose:

~~~sh
PORT=8090 docker compose up -d --build
~~~

For a VPS, put a reverse proxy with HTTPS in front of the container. The default port is 8080; change it with PORT if needed.

Stop the app with:

~~~sh
docker compose down
~~~

### Updating an editor in a shared VPS Compose project

Use the complete existing project configuration and explicitly disable orphan removal. An environment setting such as `COMPOSE_REMOVE_ORPHANS=true` can otherwise remove sibling containers when Compose is run with only the editor's standalone file. Target only the editor service and use `--no-deps` to avoid restarting its neighbors. For this VPS installation:

~~~sh
sudo env COMPOSE_REMOVE_ORPHANS=false docker compose \
  --env-file /opt/docker/.env -f /opt/docker/compose.yaml \
  --profile all up -d --build --no-deps onionsimgeditor
~~~

## Run locally without Docker

Requires Node.js 20 or newer. No packages need to be installed.

~~~sh
npm run dev
~~~

Open localhost on port 4173. To create a static build in the dist folder:

~~~sh
npm run build
~~~

## Features

- English by default, with a language selector for Dutch.
- TheTVDB presets for posters, season posters, backgrounds, ClearLogos, banners, icons, ClearArt, and HD or SD episode images.
- A large preview with crop nudges, keyboard controls, zoom and center-alignment feedback. Presets and checks open only when needed.
- Season label with six visual position buttons, automatic placement and sampled colors for contrast. Drag it or use the arrow keys to place it freely. Customize the colors, type and transparent background.
- Transparent PNG is required for ClearLogo and ClearArt presets; JPEG is disabled for those types.
- All image types, including custom sizes, export at the highest resolution supported by the source and current crop, preserving the exact aspect ratio without upscaling (up to 12,000 px per side and 40 megapixels). A 2560 × 1440 background stays 1440p instead of dropping to 1080p. Intermediate sizes such as 2048 × 1152 or 3200 × 1800 are also kept; logos and posters use the same policy. Export resolution defaults to Automatic; choose 1× for the base size. The current dimensions appear beside the control and in Checks.
- ClearLogo analysis retains exact alpha bounds, while fitting and centering ignore near-invisible pixels below 2% of the source's peak opacity. This prevents faint stray pixels from shifting the visible logo. Disconnected visible accents and uniformly faint artwork still participate in alignment. Fit & center fills the 780 × 290 px base safe area proportionally when the source is large enough. Zooming and dragging keep the visible logo and optional outline inside the proportional gutter.
- Optional 1–4 px contour outlines for transparent artwork: automatic light/dark, black, white, or a double white-and-black outline. The double option adds the chosen width for each ring. Preview and export use the same renderer; letter holes retain transparency unless the selected outline fills a narrow gap.
- Checkerboard, white, and black test backgrounds affect the preview only. PNG exports stay transparent. Use the double outline to help contrast on both light and dark backgrounds and inspect the result at the intended display size.
- Source-resolution checks, an explicit local resize option for undersized artwork, TheTVDB's 10 MB upload-size guidance, and links to the official artwork rules.
- Image processing happens in the browser. Images are not sent to this app or stored by it.
- Import PNG, JPG, WebP, AVIF and JPEG XL (`.jxl`), including JXL downloads with an empty or generic MIME type. JXL is decoded locally in a worker using a bundled decoder; no external service or CDN is needed. Export remains PNG or JPEG. The JXL import produces an 8-bit still image; animation, HDR and original color-profile/metadata preservation are not supported.

## Image quality

Every preset and custom size uses base dimensions, rather than fixed export sizes. For example, posters use 680 × 1000, ClearLogo uses 800 × 310, and Episode HD uses 640 × 360. Automatic resolution uses the visible logo's pixels (ignoring transparent padding) or the artwork crop to choose the largest integer pixel dimensions with exactly the base aspect ratio. It uses the smallest integer ratio units (for example, 16 × 9 for backgrounds), so it also supports fractional multiples of the base size. Zooming in can reduce the available resolution. Logo gutters and outlines scale proportionally; exports render directly from the original image, independently of the smaller workspace preview. TheTVDB's linked rules allow initial uploads at least as large as the listed dimensions, and TheTVDB may resize or compress files after upload.

PNG encoding preserves the exported pixels without additional compression loss. JPEG encoding is lossy and defaults to its maximum quality (100%). Cropping discards pixels outside the frame, and resizing resamples pixels; neither can guarantee that no image detail changes. An undersized source blocks export by default. You can explicitly allow browser-based resizing to the chosen canvas size; this is standard interpolation, not AI restoration. It cannot recover missing detail. TheTVDB's general artwork guidelines prohibit upscaling, so use a resized export for other destinations or drafts rather than uploading it there. Images still remain in the browser.

The season-label placement is a visual heuristic that samples quieter corners and chooses a contrasting badge color. Review the result manually. A season label by itself does not make a poster season-specific.

## Releases

Every update to `main` runs the browser checks and creates a GitHub Release after they pass. The release includes the static site as a ZIP and its SHA-256 checksum. Release notes come from `CHANGELOG.md`.

Before pushing, bump `package.json` and `package-lock.json`, update the asset versions in `src/index.html`, and add a changelog entry. Use the next patch for fixes, the next minor for new features, or the next major for breaking changes. The workflow rejects skipped version steps, mismatched versions and tags that already belong to another commit. An existing release is left unchanged when a workflow is run again.

Deploy the published release to the VPS using the shared Compose command above. After updating, check the container health and the public editor page.

## Browser verification

Install the test dependency with `npm ci`. Tests use Playwright and Microsoft Edge; on Linux, run `npx playwright install --with-deps msedge` first.

With the local server running, run `npm run test:browser` with Playwright available (installed locally or supplied through `NODE_PATH`) and Microsoft Edge installed. The checks exercise exact alpha bounds, asymmetric padding, thin isolated pixels, proportional fitting, zoom/drag constraints, outline colors and widths, exported PNG transparency and safe margins, source-size checks, Dutch controls, and mobile layout.

Run `npm run test:layout` for 64 responsive layouts from 320 to 5120 pixels wide, in English and Dutch and both themes. It checks matching top/bottom edges of the canvas and inspector, aligned format/export controls, canvas uploading and all presets with a loaded image. Set `EDITOR_SCREENSHOTS` to an output directory to save visual previews. The editor has one large canvas and a unified inspector with a persistent export action. Below 960 pixels, controls move beneath the canvas without nested scrolling, and the download button stays visible. Its width is capped at 2200 pixels to keep controls within reach on ultrawide displays.

Run `npm run test:resolution` to verify native HD/4K pixels in actual downloads, 1440p and intermediate resolutions with exact aspect ratios, cropping and zoom, the base-size override, high-resolution PNG/JPEG exports, logo transparency and proportional gutters/outlines, padded or undersized sources, and automatic export limits.

Run `npm run test:alignment` to check visible centering in actual high-resolution logo exports with near-invisible padding noise, detached accents, outlines, and faint artwork. Optionally set `EDITOR_ALIGNMENT_FIXTURE` to a local PNG path to check a real logo, and `EDITOR_ALIGNMENT_SCREENSHOT` to save its workspace preview.

Run `npm run test:jxl` to verify real JPEG XL imports, transparent pixels, original dimensions, PNG/JPEG downloads, drag-and-drop, missing/generic MIME types, corrupt-file recovery and cancelled/replaced imports under the production Content Security Policy.

## TheTVDB references

Preset sizes and guidance are based on TheTVDB Support Center:

- [General artwork guidelines](https://support.thetvdb.com/kb/faq.php?cid=1)
- [Posters](https://support.thetvdb.com/kb/faq.php?id=8)
- [Season artwork](https://support.thetvdb.com/kb/faq.php?id=58)
- [Backgrounds](https://support.thetvdb.com/kb/faq.php?id=10)
- [Banners](https://support.thetvdb.com/kb/faq.php?id=11)
- [Icons](https://support.thetvdb.com/kb/faq.php?id=12)
- [ClearArt](https://support.thetvdb.com/kb/faq.php?id=95)
- [ClearLogos](https://support.thetvdb.com/kb/faq.php?id=96)
- [Episode images](https://support.thetvdb.com/kb/faq.php?id=6)
- [Image upload limits](https://support.thetvdb.com/kb/faq.php?id=106)

TheTVDB can update its policies. Check the linked rules before uploading; matching dimensions alone does not guarantee acceptance.
