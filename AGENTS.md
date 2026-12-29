# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static personal portfolio site for Gery Gerena (ggerena.cl), hosted on GitHub Pages. Pixel-art character sheet / game menu — no frameworks, no build step, no package manager.

For the full redesign rationale and decisions, see [PLAN.md](./PLAN.md).

## Development

**No build commands.** Edit HTML/CSS/JS directly and push to `master` to deploy via GitHub Pages.

To preview locally, open `index.html` in a browser or use any static file server (e.g., `python -m http.server`).

## Architecture

- **index.html** — Game library (redesigned 29-12-2026): two released games side by side, three prototypes, YouTube trailers and social links, and a collapsed «How I made it» with the tech specs. Each cartridge is one plain link that opens the game in a single tap. Portal links are siblings, never nested. The profile lives in `about/index.html`. Text switches between English, Spanish, Brazilian Portuguese and Japanese via `data-i18n` keys (`language.js`, saved in `localStorage` as `siteLang`).
- **assets/javascripts/stack.js** — Canvas 2D console and cartridge art, generated in code. Scenes are matched to cartridges by `data-game`, never by position. The console previews the hovered or focused cartridge, and sits in the header from 768 px or inside «How I made it» below that. With `prefers-reduced-motion` nothing moves.
- **assets/javascripts/trailers.js** — Click-to-load facade: the thumbnail is a normal YouTube link that is replaced by a `youtube-nocookie.com` iframe on click. No YouTube request before that.
- When changing `styles.css` or a script, bump its `?v=` in every page that loads it, and `SITE_VERSION` in `feedback.js`. HTML and assets have different cache times.
- **assets/fonts/** — `jersey10.ttf` (headings, menu, buttons) and `dotgothic16-ja.ttf` (body text in all four languages, plus Japanese headings), both OFL with their license files. The second is a subset with Latin-1, common punctuation and every Japanese character present in `index.html`, `about/index.html` and the scripts: if Japanese text changes, regenerate it with `fontTools.subset`, or the new characters fall back to the system font.
- **index.md** — Pure Markdown version of the site content for AI/crawler consumption. Linked from the HTML via `<link rel="alternate" type="text/markdown">`.
- **llms.txt** — Profile summary for AI assistants (GEO). Keep its content consistent with `index.html` and `index.md`.
- **404.html** — Custom error page.
- **CNAME** — Custom domain `ggerena.cl`.
- **assets/images/avatar/gery-gerena.jpg** — Official profile photo (400×400, no EXIF/GPS), used in JSON-LD `image`, `llms.txt` and as a Markdown link line on the page. The rest of `assets/` are legacy files from the previous Jekyll theme.

## Key Details

- Asset URLs in HTML use root-relative paths (`/assets/...`), so local preview works with any static file server.
- No external CDN dependencies. Only JavaScript: the inline i18n script, `language.js`, `feedback.js`, `stack.js` and `trailers.js`. YouTube loads only after a click on a trailer.
- Layout scales with the screen (two columns from 768 px, single column below), dark and light themes via `prefers-color-scheme`.

## Decisiones de Gery (21-11-2026)

- Mostrar poca información personal: sin teléfono, correo, segundo apellido ni colegio; contacto solo por LinkedIn. Instagram y Facebook se listan, pero no van en `sameAs` ni llevan `rel="me"`.
- Rediseño pixel-art / menú de videojuego con Sprite Stacking aprobado y publicado el 17-12-2026 manteniendo la paleta original (oscuro/claro). La foto personal sigue sin mostrarse: solo hay un enlace.
- Cada imagen nueva se publica sin metadatos EXIF (la foto original `yo.jpg` exponía coordenadas GPS; se borró del sitio, pero sigue en el historial del repo).
- Antes de cambiar el diseño, cargar la skill `frontend-ui-engineering` y verificar accesibilidad (contraste 4,5:1, foco visible, lector de pantalla, sin desborde de 320 a 1440 px).
- Las páginas se regeneraron con un script temporal que no quedó en el repo; editar el HTML a mano manteniendo las claves `data-i18n` iguales en `en`, `es`, `pt` y `ja`.

## Publicación del sitio personal desde Codex

Gery confirmó el 2026-09-07 que las reglas personales de respaldo obligatorio mediante PR y autorización adicional de merge no aplican a este sitio personal; corresponden al trabajo con Gear3 o Remora. Un pedido de publicar aquí autoriza subir el cambio verificado directamente a master para GitHub Pages. Comprobar el diff y excluir datos privados antes de publicar. Esta excepción se limita a este repositorio.
