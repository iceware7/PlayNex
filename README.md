# PLAYNEX

**Gaming Without Limits.** A browser gaming platform: 5,182 free games, a page for each one,
and a fullscreen player for the ones PLAYNEX hosts. No download, no install.

Two kinds of game are in the catalog:

- **Hosted games** (5,001) are licensed HTML5 builds. They play inside the site.
- **Official-site games** (181) come from your game list. They play inside the PLAYNEX player page.
  The maker's own server runs them, and PLAYNEX does not copy or host them. 29 of them block play
  inside other sites (a maker setting), so those open in a new tab and their card says "New tab".

This build is a static website. It runs from any web server, and it needs no backend.

## What works today

| Area | State |
| --- | --- |
| Home page with featured carousel | Works |
| Explore: search, category filter, sort, load more | Works |
| Categories page | Works |
| Game detail pages (5,182 games) | Works |
| Play in browser, fullscreen (button or the F key) | Works for all games |
| Official-site games (Krunker, Agar.io, Chess.com and more) | 152 play in the page, 29 open in a new tab |
| Favorites, recently played, "Continue playing" row | Works, saved in the browser |
| Profile with 20 default avatars | Works, saved in the browser |
| Premium page | Removed. The site has no paid plan |
| Support page | Page only. No payment provider |
| Labeled ad spots (home, player, every page) | House banner today. Add an ad account id to show real ads |
| Earning from GameMonetize games | Ready on their side. Needs your own domain and an approved publisher account: see `EARNING-SETUP.md` |
| Google / Discord / Apple sign-in | Not built. Needs a server |
| Two-step code (2FA), phone number check | Not built. Needs a server |
| Cross-device progress sync, database, admin | Not built. Needs a server |

## Run it locally

```bash
cd playnex
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

Any static host works: Cloudflare Pages, Netlify, GitHub Pages, Nginx.

To publish on GitHub Pages, follow `GITHUB-PUBLISH.md`. The site uses only relative paths, so it
works at `https://name.github.io/playnex/` without a single code change.

## Folder layout

```
playnex/
├── index.html          App shell: sidebar, top bar, view container
├── assets/style.css    Theme: #080A0A, #111515, accent #A3FF52
├── assets/app.js       Router, views, local storage, player
└── data/games.json     Catalog: 5,001 games (about 3 MB)
```

## Covers and banners

Every card and every game page uses a cover image. Hosted games use the maker's own thumbnail.
Official-site games use a screenshot of the game's own front page, stored in `assets/thumbs/`.
When a site blocks screenshots, the cover is a dark tile with the game name.

## Game data

`data/games.json` is one array. Each game has short keys:

| Key | Meaning |
| --- | --- |
| `i` | unique game id |
| `n` | name |
| `c` | category |
| `g` | tags |
| `d` | short description |
| `k` | controls text |
| `u` | play URL (the licensed game build) |
| `t` | thumbnail URL |
| `p` | 1 if the game is portrait, else 0 |
| `o` | catalog order |
| `e` | `1` if the game opens on its own official site (not hosted here) |

The catalog comes from the public GameMonetize feed. All games belong to their makers. PLAYNEX
only links to them and shows them in a sandboxed frame.

## Routes

`#/` home · `#/explore` · `#/categories` · `#/game/<id>` · `#/play/<id>` · `#/library` ·
`#/recent` · `#/favorites` · `#/profile` · `#/support` · `#/about` ·
`#/contact` · `#/privacy` · `#/terms`

## Add or change a game

Add one object to `data/games.json`, or edit an existing entry. No code change is needed.
To remove a game, delete its object.

## Not in this build

These parts of the PLAYNEX plan need a server, a database and a secret key. They are not faked here:

- User accounts, password reset, server-side sessions.
- PostgreSQL schema and admin dashboard.
- Ads through a paid network (an approved ad account is needed). The ad spots and the code hook
  are ready: set `AD.client` in `assets/app.js`.
- GTA V play. No authorized browser build exists.

## License

MIT for the site code. Game images and games stay the property of their makers.
