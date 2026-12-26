# luciano.live

Personal blog, built with [Zola](https://www.getzola.org/) (`zola 0.23+`).

## Writing

Posts are written in the Obsidian vault (`~/notes/blog/`) as plain Obsidian markdown and synced
here with one command (run from this repo):

```bash
python scripts/stage.py "Post title"            # vault -> content/blog/<slug>.md
python scripts/stage.py "Post title" --publish  # also draft: false + tick the vault tracker
python scripts/stage.py --all                   # re-sync every published post
```

Vault front matter is ordinary Obsidian YAML:

```yaml
---
title: Post title
date: 2026-01-31
draft: true                 # hidden from production builds
description: One line for the post list, <meta description> and social cards.
tags: [Python, AI]
cover: /assets/img/<slug>/hero.webp   # optional hero + list thumbnail + og card photo
cover_alt: Alt text for the hero
updated: 2026-02-10         # optional, shows "updated" in post-meta
slug: custom-slug           # optional, default is the slugified title
---
```

`stage.py` translates Obsidian syntax on the way in: `{reviewer notes}` and `%% comments %%` are
removed, inline `#tags` become tag links (and are added to the post's tags), `[[#Heading]]` /
`[[Other post]]` become links, `![[image.png]]` is copied to `static/assets/img/<slug>/`
(png/jpg → webp) and rendered with the `img` component, `> [!note]` callouts become blockquotes,
`==text==` becomes `<mark>`. Content is Tera-templated (Zola 0.23), so literal `{{`/`{%` are escaped.

Notes:

- Slug = filename in `content/blog/`, derived from the title.
- SVGs stay plain markdown (`get_image_metadata` can't read them).
- Footnotes (`[^1]`) are collected at the bottom of the post and get a hover preview.
- A table of contents is generated automatically when a post has more than one heading.

## Social cards

`scripts/gen-og-cards.py` renders a 1200×630 `static/og/<slug>.png` for every non-draft
post (needs ImageMagick `magick`). Re-run after adding, retitling or un-drafting a post.

## Commands

```bash
zola serve --drafts   # local preview with drafts, http://127.0.0.1:1111
zola build            # production build to public/
zola check            # validate internal/external links
python scripts/gen-og-cards.py
```

## Layout

The theme is "Stack": every post is an isometric plate, numbered oldest = 01. It is flat 2D SVG
drawn when the site builds (no WebGL, no images), with paper/ink colours, a single red accent and
a light and a dark mode.

- `config.toml` — site settings; `[markdown]` has highlighting, footnotes, anchors.
- `templates/` — Tera 2 templates (`base.html` handles all `<head>` metadata, the header with
  the theme toggle, and the footer).
- `templates/components.html` — Tera components (Tera 2 has no macros):
  - `img`: the figure used by `stage.py`.
  - `stack`: the isometric plate stack. Used on the home page (latest 12 posts), the post
    header (up to 9 neighbouring posts) and the 404 page.
  - `progress`: the 10-plate progress bar on the reading list.
  - `feed`: the post list grouped by year (archive and tag pages).
- `static/style.css` — all styling. Colour tokens are CSS variables in `:root`. Dark mode follows
  `prefers-color-scheme` unless `html[data-theme]` is set by the toggle (saved in
  `localStorage`, applied before first paint by a small inline script in `base.html`). The plates
  animate with CSS transforms driven by custom properties (`--k`, `--gap`, `--lift`, `--pull`).
  Breakpoints: 1200px (post side rail), 960px (one column), 640px (phone).
- `static/site.js` — theme toggle, and on the home page the interactive stack: hover/focus a row
  to preview a post, click a plate to pin it (click again to open), tag chips filter, Explode
  spreads the plates apart. Pinning a plate (or hovering the pulled-out one) prerenders that post,
  since the speculation rules in `base.html` don't see SVG links. Without JS everything is still a
  plain link.
- `static/post.js` — post pages only: copy buttons, footnote popovers, table of contents,
  reading progress, section bar, `j`/`k`/`c` keys.
- `static/fonts/` — self-hosted Geist (UI and prose) and Geist Mono (labels and code). Latin-only
  woff2 subsets, generated from `scripts/fonts/*.ttf` with `fonttools varLib.instancer`
  (Geist wght 300–600) + `pyftsubset --flavor=woff2`.
- `static/og/` — generated social cards (see above).

## Deployment

`public/` is the built site; publish it to the hosting branch / Pages workflow.
