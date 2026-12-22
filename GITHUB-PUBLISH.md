# Publish PLAYNEX on GitHub Pages

GitHub Pages is a free web host from GitHub. Your site gets an address like
`https://yourname.github.io/playnex/`. It costs nothing and needs no server.

You need a GitHub account (free) and a computer to upload the files. You cannot do this from a
phone easily.

## What you get

- A free public address for PLAYNEX.
- The same site: 5,182 games, search, player, fullscreen, favorites, profile.
- An easy way to update later: upload the changed files again.

## Steps

1. **Download the site.** Get the file `playnex-github.zip` from the chat, then unzip it.
   You now see `index.html`, `README.md`, and the folders `assets` and `data`.
2. **Sign in to GitHub** at <https://github.com>. Make an account if you do not have one.
3. **Make a new repository.** Click the **+** at the top right, then **New repository**.
   - Name: `playnex`
   - Visibility: **Public**
   - Do not add a README.
   - Click **Create repository**.
4. **Upload the site.** On the new page, click the link **uploading an existing file**.
   Open your unzipped folder, select everything inside it (`index.html`, the folders, all
   files), and drag it into the upload box. Then click **Commit changes**.
   - Drag the files, not the folder itself. `index.html` must sit at the top of the repository.
5. **Turn on Pages.** Open **Settings** (top of the repository), then **Pages** in the left menu.
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**.
   - Branch: **main**, folder: **/ (root)**.
   - Click **Save**.
6. **Wait one minute.** Reload the Pages page. It shows your address:
   `https://yourname.github.io/playnex/`. Open it. The games load from that address.
7. **Update the site later.** Go to the repository, click **Add file > Upload files**, drag the
   changed files in, and commit. Pages updates by itself in about a minute.

## Good to know

- The first page load takes a moment: `data/games.json` is about 3 MB. After that the browser
  keeps it.
- Most covers come from the GameMonetize image server. 181 covers are inside `assets/`, so they
  always show.
- The address has a folder name (`/playnex/`). Everything works there. Do not rename folders.
- Keep the folder names `assets` and `data` exactly as they are.
- This does not touch the current Freebuff link. Both addresses work at the same time.
- To earn from GameMonetize you still need your own domain, not a `github.io` address.
  See `EARNING-SETUP.md`.

## If a page shows 404

- Check that `index.html` is at the top of the repository, not inside a folder.
- Check that Pages is set to branch `main`, folder `/ (root)`.
- Wait 2 minutes, then reload with a hard refresh (Ctrl + Shift + R).
