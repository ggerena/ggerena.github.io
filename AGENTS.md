# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Static personal portfolio site for Gery Gerena (ggerena.cl), hosted on GitHub Pages. Pixel-art character sheet / game menu — no frameworks, no build step, no package manager.

For the full redesign rationale and decisions, see [PLAN.md](./PLAN.md).

## Development

**No build commands.** Edit HTML/CSS/JS directly and push to `master` to deploy via GitHub Pages.

To preview locally, open `index.html` in a browser or use any static file server (e.g., `python -m http.server`).

## Architecture

- **index.html** — Single-page landing styled as a retro game menu (profile for recruiters: summary, skills, experience, education, games, languages, contact). No external dependencies. Styles live in `styles.css` (shared with `404.html`). Includes JSON-LD (`WebSite`, `ProfilePage`, `Person` with `image` and `sameAs`) and a small inline script that switches visible text between English, Spanish, Brazilian Portuguese and Japanese via `data-i18n` keys (custom dropdown selector, saved in `localStorage` as `siteLang`). Icons are 12×12 inline SVG symbols (`#i-*`) whose paths only use `M x y h n v1 h-n z` runs, because `stack.js` also reads them to draw the computer screen.
- **assets/javascripts/stack.js** — Canvas 2D sprite stacking: the computer is generated in code; the game cards reuse the strips in `games/*/assets`. Each sprite turns once and stops; with `prefers-reduced-motion` nothing moves on its own.
- **assets/javascripts/trailers.js** — Click-to-load facade for the two 16:9 trailers: the thumbnail is a normal YouTube link replaced by a `youtube-nocookie.com` iframe on click. No YouTube request before that.
- When changing `styles.css`, a font or a script, bump its `?v=` in every page that loads it, and `SITE_VERSION` in `feedback.js`.
- **assets/fonts/** — `jersey10.ttf` (headings, menu, buttons) and `dotgothic16-ja.ttf` (body text in all four languages, plus Japanese headings), both OFL with their license files. The second is a subset with Latin-1, common punctuation and every Japanese character present in `index.html`: if Japanese text changes, regenerate it with `fontTools.subset`, or the new characters fall back to the system font.
- **index.md** — Pure Markdown version of the site content for AI/crawler consumption. Linked from the HTML via `<link rel="alternate" type="text/markdown">`.
- **llms.txt** — Profile summary for AI assistants (GEO). Keep its content consistent with `index.html` and `index.md`.
- **404.html** — Custom error page.
- **CNAME** — Custom domain `ggerena.cl`.
- **assets/images/avatar/gery-gerena.jpg** — Official profile photo (400×400, no EXIF/GPS), used in JSON-LD `image`, `llms.txt` and as a Markdown link line on the page. The rest of `assets/` are legacy files from the previous Jekyll theme.

## Key Details

- Asset URLs in HTML use root-relative paths (`/assets/...`), so local preview works with any static file server.
- No external CDN dependencies. Only JavaScript: the inline i18n script, `language.js`, `feedback.js`, `stack.js` and `trailers.js`.
- Layout scales with the screen (menu beside the content from 1000 px, single column below), dark and light themes via `prefers-color-scheme`.

## Decisiones de Gery (21-11-2026)

- Mostrar poca información personal: sin teléfono, correo, segundo apellido ni colegio; contacto solo por LinkedIn. Instagram y Facebook se listan, pero no van en `sameAs` ni llevan `rel="me"`.
- Rediseño pixel-art / menú de videojuego con Sprite Stacking aprobado y publicado el 17-12-2026 manteniendo la paleta original (oscuro/claro). La foto personal sigue sin mostrarse: solo hay un enlace.
- El 29-12-2026 Gery prefirió este diseño (v3.04) al rediseño v3.05: se restauró conservando solo los 2 tráilers. No volver a rediseñar la portada sin pedido.
- Cada imagen nueva se publica sin metadatos EXIF (la foto original `yo.jpg` exponía coordenadas GPS; se borró del sitio, pero sigue en el historial del repo).
- Antes de cambiar el diseño, cargar la skill `frontend-ui-engineering` y verificar accesibilidad (contraste 4,5:1, foco visible, lector de pantalla, sin desborde de 320 a 1440 px).
- Las páginas se regeneraron con un script temporal que no quedó en el repo; editar el HTML a mano manteniendo las claves `data-i18n` iguales en `en`, `es`, `pt` y `ja`.
- **Estilo por página y verificación visual (01-01-2027):** respetar siempre los componentes nativos de cada página (en `/about/` usar `.links` + `.btn` pixel-art, nunca `.wish` de la portada) y revisar una captura real de las secciones tocadas antes de hacer `push`.

## Publicación del sitio personal desde Codex

Gery confirmó el 2026-09-07 que las reglas personales de respaldo obligatorio mediante PR y autorización adicional de merge no aplican a este sitio personal; corresponden al trabajo con Gear3 o Remora. Un pedido de publicar aquí autoriza subir el cambio verificado directamente a master para GitHub Pages. Comprobar el diff y excluir datos privados antes de publicar. Esta excepción se limita a este repositorio.
