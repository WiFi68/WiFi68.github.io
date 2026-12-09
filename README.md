# CATTE — personal website

A bilingual personal website in Portuguese and English, published with GitHub Pages.

## Project structure

- `index.html` and the Portuguese page files live in the repository root.
- `en/` contains the English version of each page.
- `style.css` is the shared stylesheet for both languages.
- `script.js` contains the slideshow, scroll reveals, navigation helpers, and small interactive effects.
- `spectre-sky.png` is used as the texture for the Forsaken text effect.

## Publish with GitHub Pages

1. Keep the repository named `YOUR-USERNAME.github.io`.
2. Upload the contents of this folder to the repository root (not the enclosing folder).
3. Make sure the `en/` folder is uploaded alongside `index.html`.
4. In **Settings → Pages**, choose **Deploy from a branch**, `main`, and `/(root)`.
5. Visit `https://YOUR-USERNAME.github.io/` after the Pages deployment finishes.

The English homepage is `https://YOUR-USERNAME.github.io/en/index.html`.

## Notes

- The site is static HTML, CSS, and JavaScript; it does not require a build step.
- The visual system uses the existing dark teal / crystal-facility identity, with Space Grotesk and IBM Plex Mono loaded from Google Fonts (system fallbacks remain in place).
- Scroll and hover effects respect the visitor's reduced-motion preference.
- The homepage slideshow images are hosted by their original third-party sources; see `LOCATION-BACKGROUNDS.txt` for credits and details.
