# Lic. Nombre Apellido — Psicología (prototype)

A fast, fluid, single-page website prototype for a psychology practice, built with **plain HTML, CSS, and a tiny vanilla JS file**. No framework, no build step, no dependencies, no external requests.

Design direction: warm cream canvas, charcoal-olive text, sage-green buttons, generous mobile spacing, rounded photo cards, and thin hairline dividers.

> All names, credentials, contact details, social links, and imagery are **placeholders** and must be replaced before publishing.

## Quick start

Open `index.html` directly in a browser, or serve the folder:

```bash
cd nacho
python3 -m http.server 8080
# visit http://localhost:8080
```

There is nothing to install or compile.

## What is in the project

```text
nacho/
├── index.html              # Complete static landing page (all content in the HTML)
├── css/
│   └── styles.css          # Design tokens + every component (one stylesheet)
├── js/
│   └── main.js             # Deferred: footer year + subtle scroll reveal (optional)
├── assets/
│   └── img/
│       ├── favicon.svg
│       ├── presencial.svg  # Placeholder illustration for the "Presencial" card
│       └── virtual.svg     # Placeholder illustration for the "Virtual" card
├── .gitignore
├── .nojekyll               # Keeps GitHub Pages from running Jekyll
└── README.md
```

## Measured size & performance

| Resource | Raw | Gzip |
|---|---:|---:|
| `index.html` | 9.1 KB | 2.6 KB |
| `css/styles.css` | 11.7 KB | 3.2 KB |
| `js/main.js` | 1.2 KB | 0.6 KB |
| Both SVG illustrations (lazy-loaded) | 8.7 KB | 3.1 KB |
| Web fonts | **0 B** | **0 B** |
| Third-party requests | **0** | — |

- **LCP element is text** (the `<h1>`), painted from HTML + one small CSS file.
- **System font stack only** — zero font files, zero `@font-face`, no layout shift from font swaps.
- Below-the-fold illustrations use `loading="lazy" decoding="async"` with explicit `width`/`height` and `aspect-ratio` reserved space.
- No-JS baseline: content is fully visible and readable with JavaScript disabled. JS only updates the footer year and adds a subtle reveal animation (skipped under `prefers-reduced-motion: reduce`).
- Verified in headless Chromium: no horizontal overflow at 320, 360, 390, 640, 768, 1024, 1440, and 1920 px; all images load; reduced-motion and no-JS paths show every section; no external-origin requests.

## Customising

### 1. Brand name and copy

All copy lives in `index.html`. Search for `PLACEHOLDER` comments and replace:

- **Name:** `Lic. Nombre Apellido` (header, `<title>`, Open Graph tags, aria-label, footer)
- **Credentials:** `Matrícula MN 00000`
- **Bio, practice text, availability note**
- **Meta description and Open Graph description**

### 2. Colours, type scale, spacing

Everything visual starts in `css/styles.css`, section **01. Design tokens**:

```css
:root {
  --cream: #EFE8DC;        /* page background */
  --surface: #F5EFE5;      /* cards, subtle panels */
  --ink: #33352F;          /* headings + body text */
  --muted: #5D5D52;        /* secondary text (5.47:1 on cream) */
  --green: #687656;        /* buttons (white text: 4.87:1 — AA) */
  --green-hover: #5B684C;
  --line: #D5CBBA;         /* hairline dividers */
  --radius-btn: 0.625rem;
  --radius-card: clamp(1rem, 0.85rem + 0.75vw, 1.5rem);
}
```

- Fluid type uses `clamp()` (`--step--1` through `--step-3`); spacing uses `--space-*`; the layout gutter and card radius are fluid too.
- Layout is CSS Grid + flex; the two modality cards stay side by side from 320 px up, the contact cards auto-fit via `repeat(auto-fit, minmax(min(100%, 14rem), 1fr))`.
- If you change `--green`, keep white text at 4.5:1 contrast or better.

### 3. Contact links

Replace the obvious placeholders in `#contacto` and the footer:

| Item | Current placeholder | Where |
|---|---|---|
| WhatsApp | `https://wa.me/5491100000000` / `+54 9 11 0000-0000` | `#contacto` first card |
| Email | `mailto:hola@ejemplo.com` / `hola@ejemplo.com` | `#contacto` second card |
| Location | `Morón, Buenos Aires` | `#contacto` third card |
| Instagram | `https://instagram.com/ejemplo` | footer |

All CTAs (`Solicitar una entrevista`, `Solicitar entrevista`, `Consultar disponibilidad`) scroll to `#contacto`.

### 4. Swapping the placeholder illustrations for real photos

The two cards currently use hand-drawn SVG illustrations in the reference palette, so the prototype ships without external assets. To use real photos (ideally square, 1:1, with the same warm mood), export each at 480 / 800 / 1200 px in AVIF, WebP, and JPEG, put them in `assets/img/`, and replace the `<img>` inside `.modality-media` with a `<picture>`:

```html
<figure class="modality-media">
  <picture>
    <source type="image/avif"
      srcset="assets/img/presencial-480.avif 480w, assets/img/presencial-800.avif 800w, assets/img/presencial-1200.avif 1200w"
      sizes="(max-width: 680px) 46vw, 28rem">
    <source type="image/webp"
      srcset="assets/img/presencial-480.webp 480w, assets/img/presencial-800.webp 800w, assets/img/presencial-1200.webp 1200w"
      sizes="(max-width: 680px) 46vw, 28rem">
    <img src="assets/img/presencial-800.jpg" width="800" height="800"
      loading="lazy" decoding="async"
      alt="Consultorio con dos sillones, plantas y luz natural junto a una ventana.">
  </picture>
</figure>
```

The CSS already handles the square crop (`aspect-ratio: 1 / 1; object-fit: cover`) and rounded corners. Keep `loading="lazy"` since the cards are below the fold, and update the `alt` text for each photo. Once replaced, delete the unused SVGs.

Example conversion with ImageMagick / ffmpeg (AVIF via ffmpeg, WebP/JPEG via ImageMagick):

```bash
# WebP + JPEG at three widths from a 1200×1200 source
for w in 480 800 1200; do
  magick presencial-source.png -resize ${w}x${w} -quality 72 assets/img/presencial-${w}.webp
  magick presencial-source.png -resize ${w}x${w} -quality 78 assets/img/presencial-${w}.jpg
done
# AVIF (if your ImageMagick has AVIF support, use `magick ... out.avif`; otherwise ffmpeg)
ffmpeg -i presencial-source.png -vf scale=800:800 -c:v libaom-av1 -crf 32 -still_picture assets/img/presencial-800.avif
```

Because the cards are lazy-loaded and below the fold, the current initial payload is just **~6 KB gzipped** of HTML + CSS + JS.

## Deploying / pushing to your new online repo

A local git repository is already initialised on branch `main` with the initial commit. Once you create the empty repository online, connect and push:

```bash
cd /home/alan/repos/nacho
git remote add origin <your-repo-url>
git push -u origin main
```

- **GitHub Pages:** Settings → Pages → Source: *Deploy from a branch* → `main` / root. The `.nojekyll` file is already included.
- **Cloudflare Pages / Netlify / Vercel:** connect the repo and use an empty build command with the repository root as the output directory — there is no build step.

## Accessibility notes

- Semantic landmarks (`header`, `main`, `footer`, labelled sections), one `<h1>`, skip link, visible 3 px focus rings.
- Native anchors and an inline SVG icon sprite; no icon fonts.
- Touch targets: header CTA 44 px, contact rows ≥ 72 px, scroll cue 48 px.
- Colour contrast: body ink on cream 10.2:1, muted text 5.47:1, white on sage button 4.87:1.
- `prefers-reduced-motion` disables smooth scrolling, reveal animation, and transitions; `forced-colors` adds borders/keeps surfaces.
- Decorative SVGs are `aria-hidden`; meaningful card illustrations have descriptive `alt` text. External links include visually hidden “(se abre en una pestaña nueva)” text.

## Browser support

Modern evergreen browsers (Chrome, Edge, Firefox, Safari). Uses widely available features: CSS custom properties, Grid, `clamp()`, `aspect-ratio`, `:focus-visible`, `color-mix()` with a solid fallback, native `IntersectionObserver` with graceful degradation. Everything works without JavaScript except the reveal animation and dynamic year.
