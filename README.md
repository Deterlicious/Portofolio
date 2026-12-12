# Portfolio — Aziz Nur Ashidiq (Ajis)

One-page portfolio for a mobile developer (Kotlin & Flutter). Built with plain
HTML, CSS, and JavaScript. Projects use native scrolling, with optional GSAP
effects loaded from a CDN.

**Live:** https://ajismobile.tech

## Structure

| File | Purpose |
| --- | --- |
| `index.html` | Markup and content |
| `style.css` | All styling (light/dark themes, responsive) |
| `script.js` | Theme, project gallery, phone demo, and Sign Master |
| `language.js` | English and Indonesian language switch |
| `motion.js` | Section backgrounds and optional animation |
| `assets/` | Images |

## Run locally

Any static server works, e.g.:

```bash
python -m http.server 8000
```

Then open http://localhost:8000

## Browser tests

The tests launch a local server automatically. Install Playwright and use
`PORTFOLIO_BROWSER` to select `chromium` (default), `firefox`, or `webkit`.

```bash
python -m pip install playwright
python -m playwright install chromium firefox webkit
python tests/portfolio_e2e.py
```
