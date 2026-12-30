# ignaciopollicino.com.ar — static site (GitHub Pages)

Single-page site for Lic. Ignacio Nahuel Pollicino (Psicólogo UBA, MN 91075 · MP 87631) plus
`privacidad.html`. No build step: open `index.html` or serve the folder with any static server.

## Files

- `index.html` — home (hero, Sobre mí tabs, FAQ, Cal.com booking, contact, footer) + JSON-LD.
- `privacidad.html` — privacy policy + cookie preferences.
- `css/styles.css` — single stylesheet with design tokens at the top.
- `js/main.js` — progressive enhancements (tabs, swipe, Cal.com inline loader, booking signal).
- `js/consent.js` — cookie banner, Google Consent Mode v2, GTM loader, CTA click events.
- `robots.txt`, `sitemap.xml` — crawling (Googlebot + OAI-SearchBot allowed).
- `assets/` — self-hosted Source Sans 3, images, illustrations, favicon.

## Pending configuration

- **Google Tag Manager**: put the container ID in `<meta name="google-tag-manager" content="">`
  in both HTML files (empty = no measurement script loads). Configure GA4 + Ads conversion on
  `solicitar_turno_click` / `cal_turno_solicitado` without PII, remarketing or personalized ads.
  Extra click events: `preguntas_click` (FAQ buttons) and `contacto_click` (contact links, with
  `contact_channel`) — see `notes/2026-12-29-gtm-ga4-pasos.md`.
- **JSON-LD `sameAs`**: add Google Business Profile and Doctoralia URLs once provided.
- Never push or deploy without the owner's explicit approval.
