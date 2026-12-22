# PLAYNEX — how to earn from GameMonetize

Short answer: PLAYNEX already shows GameMonetize games. To get paid, you must join
GameMonetize as a **publisher**, add your **own domain** to their dashboard, and put an
`ads.txt` file at that domain's root. Their ads play inside the games. You get **45%** of
that ad money for games played on your site. A game maker who also owns the site gets 45% + 45%.

## The one blocker on the free link

The current link ends in `freebuff.site`. That is a free subdomain. GameMonetize does **not**
accept subdomains that you do not own — they name Blogspot and WordPress.com free sites as
examples. So you need a **root domain** such as `playnex.gg`.

A root domain costs about 10–15 dollars a year. Any registrar sells one (Namecheap, Cloudflare,
Porkbun). A `.com` or `.gg` is fine.

## Steps, in order

1. **Make a GameMonetize account** at <https://gamemonetize.com/joinus>.
   Use the email you check most. This is free.
2. **Get your domain.** Buy one, for example `playnex.gg`.
3. **Point the site at the domain.** Publish this site to the new domain. In Freebuff, connect
   the domain in the site settings and follow the DNS steps shown there.
4. **Add the site in the GameMonetize dashboard.** Log in, open the website/publisher area, and
   add the new domain. Their system then counts games played on that domain as *your* traffic.
5. **Add `ads.txt`.** The dashboard gives you a few lines of text for `ads.txt`. Put those lines
   in a file named `ads.txt` in the site root, so it opens at `https://yourdomain.com/ads.txt`.
   The file `files/playnex/ads.txt` in this project is the place for it. Keep only the lines the
   dashboard gives you. No other text.
6. **Wait for approval.** GameMonetize reviews the site. Keep the games playing and the covers
   working while you wait.
7. **Test.** Open a game on your new domain. Ads inside the game should load. The dashboard shows
   impressions after some hours. Zero impressions usually means the domain is not approved yet,
   `ads.txt` is missing, or the site is a subdomain.
8. **Get paid.** Payment is by **PayPal** (or USDT ERC20). The minimum is **30 dollars**. GameMonetize
   pays once a month, about 25 days after the month ends. Money under 30 dollars carries over.

## What is already done in this build

- 5,001 GameMonetize games play inside the site, in a sandboxed frame, on their official host
  `html5.gamemonetize.co`. Their in-game ads load with them. That is the traffic that pays you.
- Every game page and every play page works on a phone and in fullscreen.
- The site has labeled ad spots. They are ready for a paid ad network: set `AD.client` in
  `assets/app.js`. The GameMonetize program does **not** need this. It pays from the ads inside
  the games.

## What GameMonetize does not give you

- No website banner code. There is no script to paste on the page. All their ads run inside the
  game frame.
- No earnings on a free subdomain.
- No fixed rate you can promise. Payment depends on ad fill and your traffic.

## If you do not want to buy a domain

Then earning from GameMonetize is not possible. The games still work, the site still looks the
same, and nobody gets paid. Do not add a fake "earnings" or "balance" screen — the site must show
the true state.

## Check the setup later

- Is `https://yourdomain.com/ads.txt` a plain text page? If yes, step 5 is done.
- Does the GameMonetize dashboard list the domain as approved? If yes, step 6 is done.
- Does the dashboard show more than zero impressions after a day of play? If yes, you are earning.
