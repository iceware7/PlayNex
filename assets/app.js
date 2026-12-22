/* PLAYNEX — browser gaming platform (static build)
   Data: data/games.json (catalog of free, licensed HTML5 games from GameMonetize)
   Local state: favorites, recently played, profile -> localStorage
*/
(() => {
  "use strict";

  const CDN = "https://img.gamemonetize.com";
  const KEY = { fav: "pnx_fav_v1", recent: "pnx_recent_v1", profile: "pnx_profile_v1" };
  const PAGE = 48;

  const S = {
    games: [],
    byId: new Map(),
    featured: [],
    q: "",
    cat: "All",
    sort: "new",
    shown: 0,
    filtered: [],
    fav: new Set(read(KEY.fav, [])),
    recent: read(KEY.recent, []),
    profile: Object.assign({ name: "Player", color: "#A3FF52", avatar: "" }, read(KEY.profile, {})),
    timers: [],
  };

  /* ---------- tiny helpers ---------- */
  function read(k, def) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; }
    catch { return def; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fmt(n) { return n.toLocaleString("en-US"); }
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const view = $("#view");

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    library: '<path d="M4 5v14M8 5v14"/><rect x="11.5" y="4" width="4" height="16" rx="1"/><path d="m17.5 5.5 3 14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-9.6A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 3C19.5 15.4 12 20 12 20Z"/>',
    user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M4.5 20c1.4-3.6 4-5.2 7.5-5.2s6.1 1.6 7.5 5.2"/>',
    star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="12" rx="2"/><path d="M3.5 12.5h17M12 8.5V20"/><path d="M12 8.5c-1-3-4.5-4.5-5.5-2.5S9 8.5 12 8.5Zm0 0c1-3 4.5-4.5 5.5-2.5S15 8.5 12 8.5Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.2"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    max: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.5 7 9 4.1-1.5 7-4.8 7-9V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
    bolt: '<path d="M13 3 5 13.5h5.5L10 21l8-10.5h-5.5z"/>',
  };
  function icon(name, size = 18, sw = 1.7) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("on"), 2200);
  }
  function clearTimers() { S.timers.forEach(t => clearInterval(t)); S.timers = []; }

  /* ---------- storage actions ---------- */
  function saveFav() { write(KEY.fav, [...S.fav]); }
  function toggleFav(id) {
    if (S.fav.has(id)) { S.fav.delete(id); toast("Removed from favorites"); }
    else { S.fav.add(id); toast("Added to favorites"); }
    saveFav();
    syncFavButtons();
    if (location.hash.startsWith("#/favorites")) render();
  }
  function syncFavButtons() {
    $$("[data-fav]").forEach(b => {
      b.classList.toggle("on", S.fav.has(b.dataset.fav));
      b.setAttribute("aria-label", S.fav.has(b.dataset.fav) ? "Remove from favorites" : "Add to favorites");
    });
  }
  function markPlayed(id) {
    S.recent = [{ id, at: Date.now() }, ...S.recent.filter(r => r.id !== id)].slice(0, 60);
    write(KEY.recent, S.recent);
  }
  function saveProfile() { write(KEY.profile, S.profile); }

  /* ---------- catalog ---------- */
  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "its own site"; }
  }

  function featuredList() {
    const picks = [];
    const wanted = ["Shooting", "Racing", "Survival", "Arcade", "Casual"];
    for (const c of wanted) {
      const g = S.games.find(x => x.c === c && !x.p && x.d.length > 120 && x.n.length <= 26 && !picks.includes(x));
      if (g) picks.push(g);
    }
    return picks.slice(0, 5);
  }

  function searchGames(q) {
    const t = q.trim().toLowerCase();
    if (!t) return S.games;
    const words = t.split(/\s+/);
    return S.games.filter(g => {
      const hay = (g.n + " " + g.c + " " + g.g.join(" ")).toLowerCase();
      return words.every(w => hay.includes(w));
    });
  }

  function applyFilter() {
    let list = searchGames(S.q);
    if (S.cat !== "All") list = list.filter(g => g.c === S.cat);
    if (S.sort === "az") list = [...list].sort((a, b) => a.n.localeCompare(b.n));
    else if (S.sort === "za") list = [...list].sort((a, b) => b.n.localeCompare(a.n));
    S.filtered = list;
    S.shown = 0;
  }

  /* ---------- view partials ---------- */
  function card(g, opts = {}) {
    const fav = S.fav.has(g.i);
    const badge = opts.badge || (g.e && !g.em ? "New tab" : "");
    const playBtn = `<button class="card-play" data-play="${esc(g.i)}" aria-label="Play ${esc(g.n)}">${icon("play", 16)}</button>`;
    return `
    <article class="card" data-open="${esc(g.i)}" tabindex="0" role="link" aria-label="${esc(g.n)}">
      <div class="thumb-wrap">
        <img src="${esc(g.t)}" alt="${esc(g.n)}" loading="lazy" decoding="async" width="512" height="384">
        ${badge ? `<span class="card-badge">${esc(badge)}</span>` : ""}
        <button class="card-fav${fav ? " on" : ""}" data-fav="${esc(g.i)}" aria-label="${fav ? "Remove from favorites" : "Add to favorites"}">${icon("heart", 15)}</button>
        ${playBtn}
      </div>
      <div class="card-body">
        <h3>${esc(g.n)}</h3>
        <span>${esc(g.c)}</span>
      </div>
    </article>`;
  }

  function gridHTML(list) { return `<div class="grid">${list.map(g => card(g)).join("")}</div>`; }

  /* ---------- ADS ----------
     GameMonetize has no website banner code: its ads run inside the games (the
     game frames show them). So a site ad spot promotes a real game from the
     GameMonetize catalog here. Put an ad-network publisher id in AD.client to
     show paid ads in the same spots instead. */
  const AD = {
    client: "",            // e.g. "ca-pub-0000000000000000"
    slots: { footer: "", home: "", play: "" },
  };

  // Stable pick: same spot on the same day shows the same promoted game.
  function adGame(place) {
    const pool = S.games.filter(g => !g.e && g.t);
    if (!pool.length) return null;
    let h = 0;
    for (let i = 0; i < place.length; i++) h = (h * 33 + place.charCodeAt(i)) >>> 0;
    h += new Date().getDate() * 7;
    return pool[h % pool.length];
  }

  function adSlot(place, format = "leader") {
    const g = adGame(place);
    if (!g) return "";
    return `<aside class="ad-slot ad-${format}" data-ad="${place}" aria-label="Advertisement">
      <span class="ad-label">Advertisement</span>
      <div class="ad-body">
        <a class="ad-promo" href="#/game/${esc(g.i)}">
          <img src="${esc(g.t)}" alt="${esc(g.n)}" width="128" height="96" loading="lazy" decoding="async">
          <div class="ad-copy">
            <strong>${esc(g.n)}</strong>
            <p>${esc(g.c)} · Free in your browser, no install.</p>
            <span class="ad-note">Promoted game from GameMonetize</span>
          </div>
          <span class="btn btn-sm btn-accent">Play free</span>
        </a>
      </div>
    </aside>`;
  }

  function hydrateAds() {
    if (!AD.client || !window.document) return;
    $$(".ad-slot[data-ad]").forEach(el => {
      if (el.dataset.filled) return;
      el.dataset.filled = "1";
      const ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.dataset.adClient = AD.client;
      ins.dataset.adSlot = AD.slots[el.dataset.ad] || AD.slots.footer;
      ins.dataset.adFormat = "auto";
      ins.dataset.fullWidthResponsive = "true";
      const body = el.querySelector(".ad-body");
      if (body) body.replaceChildren(ins);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
    if (!$("script[data-adsense]")) {
      const s = document.createElement("script");
      s.async = true;
      s.dataset.adsense = "1";
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(AD.client);
      s.crossOrigin = "anonymous";
      document.head.appendChild(s);
    }
  }

  /* ---------- FULLSCREEN ---------- */
  function fsOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  function toggleFs(el) {
    if (!el) return;
    if (fsOn()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
      return;
    }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { toast("This browser does not offer fullscreen"); return; }
    const p = req.call(el);
    if (p && p.catch) p.catch(() => toast("Fullscreen was blocked by the browser"));
  }

  function syncFsLabels() {
    const on = fsOn();
    const b = $("#fsBtn span");
    if (b) b.textContent = on ? "Exit fullscreen" : "Fullscreen";
    const stage = $("#stage");
    if (stage) stage.classList.toggle("is-fs", on);
  }

  function footer() {
    const quiet = S.page === "home" || S.page === "play";
    return `${quiet ? "" : adSlot("footer")}<footer class="site">
      <span>© ${new Date().getFullYear()} PLAYNEX — Gaming Without Limits.</span>
      <nav>
        <a href="#/about">About</a>
        <a href="#/contact">Contact</a>
        <a href="#/privacy">Privacy</a>
        <a href="#/terms">Terms</a>
        <a href="#/support">Support</a>
      </nav>
      <span>Game catalog by GameMonetize. All games belong to their makers.</span>
    </footer>`;
  }

  /* ---------- HOME ---------- */
  function renderHome() {
    const f = S.featured;
    const recent = S.games.slice(0, 24);
    const popular = [...S.games].sort((a, b) => score(b) - score(a)).slice(0, 24);
    const cats = categoryCounts().slice(0, 12);
    // 3D games: the catalog tags them "3d" / "3D games".
    const threeD = S.games
      .filter(g => g.g.some(t => /^3d$/i.test(t) || /^3d games$/i.test(t)))
      .sort((a, b) => score(b) - score(a))
      .slice(0, 24);

    const pickCat = (cat, n = 18) =>
      S.games.filter(g => g.c === cat).sort((a, b) => score(b) - score(a)).slice(0, n);

    const multiplayer = pickCat("Multiplayer");
    const racing = pickCat("Racing");
    const shooting = pickCat("Shooting");
    const action = pickCat("Action");

    const heroSlides = [
      ...f.map(g => `
      <article class="hero-slide" data-open="${esc(g.i)}" tabindex="0" role="link">
        <img src="${esc(g.t)}" alt="" loading="eager">
        <div class="hero-body">
          <span class="tag">Featured · Plays now</span>
          <h3>${esc(g.n)}</h3>
          <p>${esc(g.d)}</p>
          <div class="hero-meta">
            <span>${esc(g.c)} · Free in browser</span>
            <button class="btn btn-sm btn-accent" data-play="${esc(g.i)}">Play ${icon("play", 13)}</button>
          </div>
        </div>
      </article>`),
    ];

    view.innerHTML = `
      <section class="hero">
        <div class="hero-track" id="heroTrack">${heroSlides.join("")}</div>
        <div class="hero-dots" id="heroDots">${heroSlides.map((_, i) => `<button aria-label="Slide ${i + 1}" class="${i === 0 ? "on" : ""}" data-dot="${i}"></button>`).join("")}</div>
      </section>

      ${continueRow()}

      <section class="section">
        <div class="section-head"><h2>Recently added</h2><a href="#/explore">See all →</a></div>
        ${gridHTML(recent)}
      </section>

      <section class="section">${adSlot("home")}</section>

      ${homeRow("3D games", threeD, "#/explore?q=3d")}
      ${homeRow("Play with friends", multiplayer, "#/explore?cat=Multiplayer")}
      ${homeRow("Racing games", racing, "#/explore?cat=Racing")}
      ${homeRow("Shooting games", shooting, "#/explore?cat=Shooting")}
      ${homeRow("Action games", action, "#/explore?cat=Action")}

      <section class="section">
        <div class="section-head"><h2>Browse by category</h2><a href="#/categories">All categories →</a></div>
        <div class="chips">
          <a class="chip" href="#/explore">All games</a>
          ${cats.map(([c, n]) => `<a class="chip" href="#/explore?cat=${encodeURIComponent(c)}">${esc(c)} · ${fmt(n)}</a>`).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Popular right now</h2><a href="#/explore?sort=az">See all →</a></div>
        ${gridHTML(popular)}
      </section>

      ${footer()}`;

    initHero();
  }

  function homeRow(title, list, moreHref) {
    if (!list || !list.length) return "";
    return `<section class="section">
      <div class="section-head"><h2>${title}</h2><a href="${moreHref}">See all →</a></div>
      ${gridHTML(list)}
    </section>`;
  }

  function continueRow() {
    const list = S.recent.map(r => S.byId.get(r.id)).filter(Boolean).slice(0, 12);
    if (!list.length) return "";
    return `<section class="section">
      <div class="section-head"><h2>Continue playing</h2><a href="#/recent">See all →</a></div>
      ${gridHTML(list)}
    </section>`;
  }

  // Deterministic "popular" score so the page is stable between reloads.
  function score(g) {
    let h = 0;
    for (let i = 0; i < g.i.length; i++) h = (h * 31 + g.i.charCodeAt(i)) >>> 0;
    return (h % 100000) + (g.d.length > 150 ? 15000 : 0) + (g.p ? 0 : 4000);
  }

  function categoryCounts() {
    const m = new Map();
    for (const g of S.games) m.set(g.c, (m.get(g.c) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }

  function initHero() {
    const track = $("#heroTrack"), dots = $("#heroDots");
    if (!track || !dots) return;
    const step = () => {
      const slide = track.querySelector(".hero-slide");
      return slide ? slide.getBoundingClientRect().width + 16 : track.clientWidth;
    };
    const go = i => {
      const n = track.children.length;
      i = (i + n) % n;
      track.scrollTo({ left: i * step(), behavior: "smooth" });
    };
    const setDot = () => {
      const i = Math.min(track.children.length - 1, Math.round(track.scrollLeft / step()));
      $$("button", dots).forEach((b, k) => b.classList.toggle("on", k === i));
    };
    track.addEventListener("scroll", () => { cancelAnimationFrame(setDot._r); setDot._r = requestAnimationFrame(setDot); }, { passive: true });
    dots.addEventListener("click", e => {
      const b = e.target.closest("[data-dot]");
      if (b) go(+b.dataset.dot);
    });
    let paused = false;
    track.addEventListener("pointerenter", () => (paused = true));
    track.addEventListener("pointerleave", () => (paused = false));
    S.timers.push(setInterval(() => {
      if (paused || document.hidden) return;
      const i = Math.round(track.scrollLeft / step());
      go((i + 1) % track.children.length);
    }, 6500));
  }

  /* ---------- EXPLORE ---------- */
  function renderExplore() {
    const cats = ["All", ...categoryCounts().map(c => c[0])];
    view.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Explore</p>
          <h1>All games</h1>
        </div>
        <p id="resultCount"></p>
      </div>
      <div class="toolbar">
        <div class="chips" id="catChips">
          ${cats.map(c => `<button class="chip${c === S.cat ? " on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
        </div>
        <label class="select">Sort
          <select id="sortSel">
            <option value="new"${S.sort === "new" ? " selected" : ""}>Newest</option>
            <option value="az"${S.sort === "az" ? " selected" : ""}>A → Z</option>
            <option value="za"${S.sort === "za" ? " selected" : ""}>Z → A</option>
          </select>
        </label>
      </div>
      <div id="exploreGrid"></div>
      <div id="sentinel" style="height:1px"></div>
      <div class="end-note" id="endNote" hidden></div>
      ${footer()}`;

    $("#catChips").addEventListener("click", e => {
      const b = e.target.closest("[data-cat]");
      if (!b) return;
      S.cat = b.dataset.cat;
      $$("#catChips .chip").forEach(c => c.classList.toggle("on", c.dataset.cat === S.cat));
      applyFilter(); paintExplore();
    });
    $("#sortSel").addEventListener("change", e => { S.sort = e.target.value; applyFilter(); paintExplore(); });

    applyFilter();
    paintExplore();
  }

  function paintExplore(reset = true) {
    const box = $("#exploreGrid");
    if (!box) return;
    if (reset) {
      S.shown = 0;
      if (!S.filtered.length) {
        box.innerHTML = `<div class="empty"><h3>No games found</h3><p>Try a shorter word, or clear the category filter.</p></div>`;
        $("#resultCount").textContent = "0 games";
        const en = $("#endNote"); if (en) en.hidden = true;
        return;
      }
      box.innerHTML = `<div class="grid" id="exploreItems"></div><div style="text-align:center;padding:22px 0"><button class="btn btn-ghost" id="moreBtn" hidden>Load more</button></div>`;
    }
    const items = $("#exploreItems");
    const next = S.filtered.slice(S.shown, S.shown + PAGE);
    items.insertAdjacentHTML("beforeend", next.map(g => card(g)).join(""));
    S.shown += next.length;
    $("#resultCount").textContent = `${fmt(S.filtered.length)} game${S.filtered.length === 1 ? "" : "s"}${S.q ? ` for “${S.q}”` : ""}${S.cat !== "All" ? ` in ${S.cat}` : ""}`;
    const done = S.shown >= S.filtered.length;
    const more = $("#moreBtn");
    if (more) {
      more.hidden = done;
      more.textContent = `Load more (${fmt(S.filtered.length - S.shown)} left)`;
    }
    const en = $("#endNote");
    if (en) {
      en.hidden = !done;
      en.textContent = done ? `You reached the end. ${fmt(S.filtered.length)} games shown.` : "";
    }
  }

  /* ---------- CATEGORIES ---------- */
  function renderCategories() {
    const cats = categoryCounts();
    const pick = c => S.games.find(g => g.c === c && !g.p) || S.games.find(g => g.c === c);
    view.innerHTML = `
      <div class="page-head">
        <div>
          <p class="eyebrow">Categories</p>
          <h1>Find your genre</h1>
        </div>
        <p>${cats.length} categories · ${fmt(S.games.length)} games</p>
      </div>
      <div class="cat-grid">
        ${cats.map(([c, n]) => {
          const g = pick(c);
          return `<a class="cat-card" href="#/explore?cat=${encodeURIComponent(c)}">
            ${g ? `<img src="${esc(g.t)}" alt="" loading="lazy">` : ""}
            <div class="in"><h3>${esc(c)}</h3><span>${fmt(n)} games</span></div>
          </a>`;
        }).join("")}
      </div>
      ${footer()}`;
  }

  /* ---------- GAME DETAIL ---------- */
  function compatReport() {
    const out = { webgl: false, webgpu: false, wasm: false };
    try {
      const c = document.createElement("canvas");
      out.webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
      out.wasm = typeof WebAssembly === "object";
      out.webgpu = "gpu" in navigator;
    } catch {}
    return out;
  }

  function renderGame(id) {
    const g = S.byId.get(id);
    if (!g) return renderMissing();
    const fav = S.fav.has(g.i);
    const compat = compatReport();
    const related = S.games.filter(x => x.c === g.c && x.i !== g.i).slice(0, 12);

    view.innerHTML = `
      <a class="btn btn-ghost btn-sm" href="#/explore" style="margin-bottom:14px">${icon("back", 15)} Back to games</a>
      <div class="detail-banner">
        <img class="bg" src="${esc(g.t)}" alt="" aria-hidden="true">
        <div class="shade"></div>
      </div>
      <div class="detail-grid" style="margin-top:-150px;position:relative;padding:0 22px 26px">
        <div class="cover"><img src="${esc(g.t)}" alt="${esc(g.n)}"></div>
        <div>
          <h1>${esc(g.n)}</h1>
          <div class="detail-meta">
            <span class="card-badge" style="position:static">${esc(g.c)}</span>
            <span class="dot"></span><span>Free in browser</span>
            <span class="dot"></span><span>${g.e ? "Runs on " + esc(hostOf(g.u)) : "No install"}</span>
          </div>
          <div class="detail-actions">
            ${g.e && !g.em
              ? `<a class="btn btn-accent btn-lg" href="${esc(g.u)}" target="_blank" rel="noopener noreferrer">${icon("ext", 17)} Play on ${esc(hostOf(g.u))} (new tab)</a>`
              : `<a class="btn btn-accent btn-lg" href="#/play/${esc(g.i)}">${icon("play", 17)} Play now</a>`}
            <button class="btn btn-ghost btn-lg" data-fav="${esc(g.i)}">${icon("heart", 17)} <span>${fav ? "In favorites" : "Favorite"}</span></button>
          </div>
        </div>
      </div>

      <div class="detail-cols">
        <div class="panel">
          <h2>About this game</h2>
          <p>${esc(g.d)}</p>
          <h3>Controls</h3>
          <p>${g.k ? esc(g.k) : "Keyboard and mouse, or touch on a phone. The game shows its own controls on the first screen."}</p>
          ${g.e
            ? `<div class="notice"><b>Plays in this page.</b> The servers of ${esc(hostOf(g.u))} run this game inside PLAYNEX. It needs a live internet connection. The game keeps your progress in this browser.</div>`
            : `<div class="notice"><b>Works in your browser.</b> This game is HTML5, so it runs inside this page. No download, no account. Progress saves inside the game on this device, if the game supports saves.</div>`}
        </div>
        <div>
          <div class="panel" style="margin-bottom:16px">
            <h2>Details</h2>
            <div class="kv"><span>Category</span><b>${esc(g.c)}</b></div>
            <div class="kv"><span>Tags</span><b>${esc(g.g.length ? g.g.join(", ") : g.c)}</b></div>
            <div class="kv"><span>${g.e ? "Hosted by" : "Developer"}</span><b>${g.e ? esc(hostOf(g.u)) : "GameMonetize partner"}</b></div>
            <div class="kv"><span>Version</span><b>Latest web build</b></div>
            <div class="kv"><span>Runtime</span><b>HTML5 / JavaScript</b></div>
            <div class="kv"><span>Game ID</span><b>#${esc(g.i)}</b></div>
            <div class="kv"><span>License</span><b>Free, licensed by the maker</b></div>
          </div>
          <div class="panel">
            <h2>Your browser</h2>
            <div class="kv"><span>WebGL</span><b class="status ${compat.webgl ? "ok" : "off"}"><i class="led"></i>${compat.webgl ? "Ready" : "Missing"}</b></div>
            <div class="kv"><span>WebAssembly</span><b class="status ${compat.wasm ? "ok" : "off"}"><i class="led"></i>${compat.wasm ? "Ready" : "Missing"}</b></div>
            <div class="kv"><span>WebGPU</span><b class="status ${compat.webgpu ? "ok" : "warn"}"><i class="led"></i>${compat.webgpu ? "Available" : "Not offered"}</b></div>
            <p style="font-size:12.5px;color:var(--dim);margin:10px 0 0">This game uses HTML5. It does not need WebGPU.</p>
          </div>
        </div>
      </div>

      <section class="section">
        <div class="section-head"><h2>More ${esc(g.c)} games</h2><a href="#/explore?cat=${encodeURIComponent(g.c)}">See all →</a></div>
        ${gridHTML(related)}
      </section>
      ${footer()}`;
    paintFavLabels();
  }

  function paintFavLabels() {
    $$("[data-fav]").forEach(b => {
      if (b.classList.contains("card-fav")) return;
      const span = b.querySelector("span");
      if (span) span.textContent = S.fav.has(b.dataset.fav) ? "In favorites" : "Favorite";
    });
  }

  function renderMissing() {
    view.innerHTML = `<div class="empty" style="margin-top:40px"><h3>Game not found</h3><p>This game is not in the catalog. It may have been removed.</p><a class="btn btn-accent" href="#/explore" style="margin-top:12px">Browse games</a></div>`;
  }

  /* ---------- PLAY ---------- */
  function renderPlay(id) {
    const g = S.byId.get(id);
    if (!g) return renderMissing();
    markPlayed(g.i);
    if (g.e && !g.em) return renderExternalPlay(g);
    clearTimers();

    view.innerHTML = `
      <div class="player-wrap">
        <div class="player-bar">
          <a class="btn btn-ghost btn-sm" href="#/game/${esc(g.i)}">${icon("back", 15)} Game page</a>
          <h1>${esc(g.n)}</h1>
          <span class="pill">${esc(g.c)}</span>
          ${g.e ? `<span class="pill" title="The maker's server runs this game">Runs on ${esc(hostOf(g.u))}</span>` : ""}
          <div class="spacer"></div>
          <button class="btn btn-ghost btn-sm" data-fav="${esc(g.i)}">${icon("heart", 15)} <span>${S.fav.has(g.i) ? "In favorites" : "Favorite"}</span></button>
          <button class="btn btn-ghost btn-sm" id="fsBtn" title="Fullscreen (F)">${icon("max", 15)} <span>Fullscreen</span></button>
          <a class="btn btn-ghost btn-sm" href="${esc(g.u)}" target="_blank" rel="noopener noreferrer">${icon("ext", 15)} New tab</a>
        </div>

        <div class="player-stage" id="stage">
          <button class="fs-exit" id="fsExit" type="button">${icon("max", 14)} Exit fullscreen</button>
          <div class="player-loading" id="loading">
            <div class="spinner"></div>
            <div><strong style="color:var(--text)">Loading ${esc(g.n)}…</strong><br>Free HTML5 game. No download.</div>
          </div>
          <iframe id="gameFrame" title="${esc(g.n)}" src="${esc(g.u)}"
            allow="autoplay; fullscreen; gamepad; pointer-lock; accelerometer; gyroscope; clipboard-write"
            allowfullscreen></iframe>
        </div>
        ${g.e
          ? `<div class="notice" id="playHint"><b>Game did not start?</b> This game comes from ${esc(hostOf(g.u))}. Its server can be slow, and a few makers block play inside other sites. In that case <a href="${esc(g.u)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">open it in a new tab</a>.</div>`
          : `<div class="notice" id="playHint" style="display:none"><b>The game is slow to start.</b> Some games load 10–20 seconds. If nothing shows, open it in a new tab with the button above. Your network may block the game host.</div>`}
      </div>

      <div class="detail-cols" style="margin-top:22px">
        <div class="panel">
          <h2>Controls</h2>
          <p>${g.k ? esc(g.k) : "Use the keyboard and mouse, or touch on a phone. The game shows its own controls on the first screen."}</p>
        </div>
        <div class="panel">
          <h2>Tips</h2>
          <ul>
            <li>Click the game once to give it keyboard focus.</li>
            <li>Use Fullscreen, or press F, for the best view.</li>
            <li>Saves stay on this device, inside the game.</li>
          </ul>
        </div>
      </div>
      ${adSlot("play")}
      ${footer()}`;

    const frame = $("#gameFrame");
    const loading = $("#loading");
    let started = false;
    const done = () => {
      if (started) return;
      started = true;
      loading.classList.add("hide");
    };
    frame.addEventListener("load", () => {
      frame.dataset.loaded = "1";
      setTimeout(done, 350);
    });
    // Fallback: hide the cover after 12s so the frame is visible either way.
    S.timers.push(setTimeout(() => {
      done();
      if (!frame.dataset.loaded) $("#playHint").style.display = "block";
    }, 12000));
    S.timers.push(setTimeout(() => done(), 4000));

    $("#fsBtn").addEventListener("click", () => toggleFs($("#stage")));
    $("#fsExit").addEventListener("click", () => toggleFs($("#stage")));
    syncFsLabels();
  }

  function renderExternalPlay(g) {
    clearTimers();
    view.innerHTML = `
      <div class="player-wrap">
        <div class="player-bar">
          <a class="btn btn-ghost btn-sm" href="#/game/${esc(g.i)}">${icon("back", 15)} Game page</a>
          <h1>${esc(g.n)}</h1>
          <span class="pill">${esc(g.c)}</span>
          <div class="spacer"></div>
          <button class="btn btn-ghost btn-sm" data-fav="${esc(g.i)}">${icon("heart", 15)} <span>${S.fav.has(g.i) ? "In favorites" : "Favorite"}</span></button>
        </div>
        <div class="panel" style="text-align:center;padding:42px 20px">
          <p class="eyebrow">Maker's setting</p>
          <h2 style="margin:8px 0;font-size:22px">${esc(g.n)} blocks play inside other sites</h2>
          <p style="max-width:560px;margin:0 auto 20px;color:var(--dim)">The maker of ${esc(hostOf(g.u))} turned off play inside other sites. This is their setting, not a PLAYNEX error. The button opens the game in a new tab, and it stays free.</p>
          <a class="btn btn-accent btn-lg" href="${esc(g.u)}" target="_blank" rel="noopener noreferrer">${icon("ext", 17)} Play on ${esc(hostOf(g.u))}</a>
          <p style="margin:18px 0 0"><a href="#/explore" style="color:var(--accent)">Find another game that plays here</a></p>
        </div>
      </div>
      ${footer()}`;
    paintFavLabels();
  }

  /* ---------- LIBRARY / RECENT / FAVORITES ---------- */
  function renderCollection(kind) {
    let ids = [], title = "", sub = "", emptyMsg = "", emptyCta = "";
    if (kind === "fav") {
      ids = [...S.fav];
      title = "Favorites"; sub = "Games you marked with the heart.";
      emptyMsg = "No favorites yet. Tap the heart on any game card.";
    } else if (kind === "recent") {
      ids = S.recent.map(r => r.id);
      title = "Recently played"; sub = "Your last 60 games. Stored on this device only.";
      emptyMsg = "You have not played a game yet.";
    } else {
      ids = [...new Set([...S.recent.map(r => r.id), ...S.fav])];
      title = "My library"; sub = "Everything you played or saved, in one place.";
      emptyMsg = "Your library is empty. Play a game or add a favorite.";
    }
    const list = ids.map(id => S.byId.get(id)).filter(Boolean);
    view.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">Your space</p><h1>${title}</h1></div>
        <p>${sub}</p>
      </div>
      ${list.length
        ? gridHTML(list)
        : `<div class="empty"><h3>Nothing here yet</h3><p>${emptyMsg}</p><a class="btn btn-accent" href="#/explore" style="margin-top:12px">Explore games</a></div>`}
      ${footer()}`;
  }

  /* ---------- PROFILE ---------- */
  const AVATARS = Array.from({ length: 20 }, (_, i) => `assets/avatars/a${i + 1}.svg`);

  function renderProfile() {
    const p = S.profile;
    view.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">Account settings</p><h1>Your profile</h1></div>
        <p>Saved in this browser. Your avatar and name show in the top bar.</p>
      </div>
      <div class="detail-cols">
        <div class="panel">
          <h2>Profile picture</h2>
          <p style="color:var(--dim);font-size:13.5px">Pick one of 20 default avatars.</p>
          <div class="avatar-grid" id="avatarGrid">
            ${AVATARS.map((src, i) => `<button type="button" class="avatar-opt${p.avatar === src ? " on" : ""}" data-avatar="${src}" aria-label="Avatar ${i + 1}" aria-pressed="${p.avatar === src}"><img src="${src}" alt="" width="54" height="54" loading="lazy"></button>`).join("")}
          </div>

          <h2 style="margin-top:26px">Display name</h2>
          <form id="profileForm">
            <div class="form-row">
              <label for="pname">Name shown in the top bar</label>
              <input id="pname" maxlength="24" value="${esc(p.name)}" required>
            </div>
            <button class="btn btn-accent" type="submit">Save profile</button>
          </form>

          <h2 style="margin-top:26px">Progress and saved data</h2>
          <p style="color:var(--dim);font-size:13.5px">Favorites, recently played and your avatar stay on this device. A game keeps its own progress in this browser, if the game has saves. Clearing browser data removes all of it.</p>
          <button class="btn btn-ghost" id="clearData">Clear my data</button>
        </div>
        <div>
          <div class="panel" style="margin-bottom:16px">
            <h2>At a glance</h2>
            <div class="kv"><span>Avatar</span><b>${p.avatar ? "Custom" : "Letter"}</b></div>
            <div class="kv"><span>Favorites</span><b>${S.fav.size}</b></div>
            <div class="kv"><span>Recently played</span><b>${S.recent.length}</b></div>
            <div class="kv"><span>Catalog size</span><b>${fmt(S.games.length)} games</b></div>
          </div>
          <div class="panel">
            <h2>Account and safety</h2>
            <div class="kv"><span>Google / Discord / Apple sign-in</span><b class="status off"><i class="led"></i>Needs server</b></div>
            <div class="kv"><span>Two-step code (2FA)</span><b class="status off"><i class="led"></i>Needs server</b></div>
            <div class="kv"><span>Phone number check</span><b class="status off"><i class="led"></i>Needs server</b></div>
            <div class="kv"><span>Sync between devices</span><b class="status off"><i class="led"></i>Needs server</b></div>
            <p style="font-size:12.5px;color:var(--dim);margin:10px 0 0">
              Sign-in, 2FA and phone checks need a server with secret keys. This build has no server, so it shows the true status instead of a fake login box. Your profile and progress are stored only in this browser.
            </p>
          </div>
        </div>
      </div>
      ${footer()}`;

    $("#avatarGrid").addEventListener("click", e => {
      const b = e.target.closest("[data-avatar]");
      if (!b) return;
      S.profile.avatar = S.profile.avatar === b.dataset.avatar ? "" : b.dataset.avatar;
      saveProfile();
      paintAvatar();
      $$("#avatarGrid .avatar-opt").forEach(o => {
        const on = o.dataset.avatar === S.profile.avatar;
        o.classList.toggle("on", on);
        o.setAttribute("aria-pressed", on);
      });
      toast(S.profile.avatar ? "Avatar saved" : "Back to the letter avatar");
    });

    $("#profileForm").addEventListener("submit", e => {
      e.preventDefault();
      S.profile.name = ($("#pname").value.trim() || "Player").slice(0, 24);
      saveProfile();
      paintAvatar();
      toast("Profile saved on this device");
    });
    $("#clearData").addEventListener("click", () => {
      if (!confirm("Clear your favorites, history and profile from this browser?")) return;
      [KEY.fav, KEY.recent, KEY.profile].forEach(k => localStorage.removeItem(k));
      S.fav = new Set(); S.recent = []; S.profile = { name: "Player", color: "#A3FF52", avatar: "" };
      paintAvatar(); renderProfile(); toast("Local data cleared");
    });
  }

  function paintAvatar() {
    const a = $("#topAvatar");
    if (!a) return;
    if (S.profile.avatar) {
      a.innerHTML = `<img src="${esc(S.profile.avatar)}" alt="Your avatar">`;
      a.style.background = "transparent";
    } else {
      a.textContent = (S.profile.name || "P").trim().charAt(0).toUpperCase() || "P";
      a.style.background = S.profile.color;
    }
  }

  /* ---------- INFO / MONETIZATION PAGES ---------- */
  function renderSupport() {
    view.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">Support</p><h1>Support PLAYNEX</h1></div>
        <p>PLAYNEX is free and open source. Every dollar keeps the catalog growing.</p>
      </div>
      <div class="detail-cols">
        <div class="panel">
          <h2>Where the money goes</h2>
          <ul>
            <li>Bandwidth for ${fmt(S.games.length)} games and thumbnails</li>
            <li>Hosting for the site and the catalog</li>
            <li>Testing on more browsers and phones</li>
          </ul>
          <h2 style="margin-top:22px">How to give</h2>
          <p>Donations run through a payment provider that is available in your region. No provider is connected to this build yet.</p>
          <button class="btn btn-accent" data-mail="Donation" data-subject="I want to support PlayNex">Tell us you want to donate</button>
          <p style="font-size:12.5px;color:var(--dim-2);margin-top:12px">PLAYNEX never stores card details. Payment pages belong to the provider.</p>
        </div>
        <div class="panel">
          <h2>Other ways to help</h2>
          <ul>
            <li>Share your favorite games with friends.</li>
            <li>Report a game that does not load.</li>
            <li>Send a game suggestion for the catalog.</li>
          </ul>
          <a class="btn btn-ghost btn-block" href="#/contact" style="margin-top:12px">Contact us</a>
        </div>
      </div>
      ${footer()}`;
  }

  function renderInfo(slug) {
    const PAGES = {
      about: {
        eyebrow: "About", h1: "PLAYNEX",
        html: `
          <p>PLAYNEX is a browser gaming platform. The name means play, next. The tagline is “Gaming Without Limits.”</p>
          <h2>What works today</h2>
          <ul>
            <li>${fmt(S.games.length)} free HTML5 games in the catalog, each with a cover image.</li>
            <li>Search, categories, game pages and a fullscreen player, in the page or on the whole screen.</li>
            <li>Favorites, recently played and a profile, saved on your device.</li>
          </ul>
          <h2>What is still planned</h2>
          <ul>
            <li>User accounts that sync between devices.</li>
            <li>Paid ad partners. The site already has labeled ad spots that promote catalog games.</li>
            <li>An admin dashboard to manage the catalog.</li>
          </ul>
          <h2>How games run</h2>
          <p>Each game is a licensed HTML5 build from its maker. It runs inside a sandboxed frame. PLAYNEX does not download or run PC executables, and it does not fake playable games.</p>`,
      },
      contact: {
        eyebrow: "Contact", h1: "Talk to us",
        html: `
          <p>Send a bug report, a game idea, or a licensing question. We answer in 2–3 days.</p>
          <div class="form-row"><label for="cName">Your name</label><input id="cName" maxlength="60" placeholder="Name"></div>
          <div class="form-row"><label for="cMsg">Message</label><textarea id="cMsg" rows="5" maxlength="1200" placeholder="What is on your mind?"></textarea></div>
          <button class="btn btn-accent" id="cSend">Open mail draft</button>
          <p style="font-size:12.5px;color:var(--dim-2);margin-top:10px">This form has no server. It opens your mail app with the text ready to send.</p>`,
      },
      privacy: {
        eyebrow: "Legal", h1: "Privacy Policy",
        html: `
          <p>Last updated: December 2026. This policy is short, like the data we keep.</p>
          <h2>What we store</h2>
          <p>Favorites, recently played and your profile name stay in your browser with <code>localStorage</code>. They never leave your device in this build. Clearing browser data removes them.</p>
          <h2>What games collect</h2>
          <p>Games load from GameMonetize. Their servers see your IP address and may set their own cookies or show ads inside the game frame. Their privacy policy applies inside a game.</p>
          <h2>Ads</h2>
          <p>PLAYNEX shows ads in labeled spots, apart from the games. Today these spots promote a real game from the GameMonetize catalog. The ads that play inside a game come from GameMonetize and pay its maker. When a paid ad network is connected, this page will name the network and its cookie use. PLAYNEX runs no payments and has no premium plan.</p>
          <h2>Your choices</h2>
          <ul>
            <li>Clear your data on the Profile page.</li>
            <li>Use a private window to start fresh.</li>
            <li>Block third-party images or frames in your browser settings. Some games will not load.</li>
          </ul>`,
      },
      terms: {
        eyebrow: "Legal", h1: "Terms of Service",
        html: `
          <p>By using PLAYNEX you agree to these terms.</p>
          <h2>The service</h2>
          <p>PLAYNEX is a free catalog of browser games. Games belong to their makers and come to you under their license. We may add or remove games at any time.</p>
          <h2>Fair use</h2>
          <ul>
            <li>Do not try to break, copy or overload the site.</li>
            <li>Do not use the player to distribute or run games you have no right to distribute.</li>
            <li>Do not use PLAYNEX to break the rules of your school or workplace network.</li>
          </ul>
          <h2>No warranty</h2>
          <p>The site is provided “as is”. A game may not load on your network, and progress saved inside a game can be lost. Keep your own backups of anything you care about.</p>
          <h2>Third-party titles</h2>
          <p>Games from other makers open on their own official sites. PLAYNEX does not host, copy or license those games.</p>`,
      },
    };
    const p = PAGES[slug];
    view.innerHTML = `
      <div class="page-head"><div><p class="eyebrow">${p.eyebrow}</p><h1>${p.h1}</h1></div></div>
      <div class="panel prose">${p.html}</div>
      ${footer()}`;
    const send = $("#cSend");
    if (send) send.addEventListener("click", () => {
      const n = $("#cName").value.trim() || "Player";
      const m = $("#cMsg").value.trim();
      if (!m) { toast("Write a message first"); return; }
      openMail("PlayNex contact from " + n, m);
    });
  }

  function openMail(topic, body) {
    const to = "hello@playnex.example";
    const url = `mailto:${to}?subject=${encodeURIComponent("PlayNex — " + topic)}&body=${encodeURIComponent(body || "")}`;
    window.location.href = url;
    toast("Opening your mail app…");
  }

  /* ---------- ROUTER ---------- */
  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [pathPart, queryPart] = raw.split("?");
    const parts = (pathPart || "").split("/").filter(Boolean);
    const query = new URLSearchParams(queryPart || "");
    return { page: parts[0] || "home", arg: parts[1] ? decodeURIComponent(parts[1]) : "", query };
  }

  function setActiveNav(name) {
    $$("#nav a").forEach(a => a.classList.toggle("active", a.dataset.nav === name));
  }

  function render() {
    clearTimers();
    closeSidebar();
    const { page, arg, query } = parseHash();

    if (page === "explore") {
      const q = query.get("q");
      const cat = query.get("cat");
      if (q !== null) { S.q = q; $("#searchInput").value = q; }
      if (cat) S.cat = cat;
      S.sort = query.get("sort") || "new";
      if (S.cat !== "All" && !S.games.some(g => g.c === S.cat)) S.cat = "All";
    } else {
      S.q = ""; S.cat = "All"; S.sort = "new";
    }

    if (!S.games.length) return; // still loading; route() runs after load

    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
    S.page = page;

    switch (page) {
      case "home": setActiveNav("home"); renderHome(); break;
      case "explore": setActiveNav("explore"); renderExplore(); break;
      case "categories": setActiveNav("categories"); renderCategories(); break;
      case "game": setActiveNav(""); renderGame(arg); break;
      case "play": setActiveNav(""); renderPlay(arg); break;
      case "library": setActiveNav("library"); renderCollection("lib"); break;
      case "recent": setActiveNav("recent"); renderCollection("recent"); break;
      case "favorites": setActiveNav("favorites"); renderCollection("fav"); break;
      case "profile": setActiveNav("profile"); renderProfile(); break;
      case "premium": setActiveNav("support"); renderSupport(); break;
      case "support": setActiveNav("support"); renderSupport(); break;
      case "about": case "contact": case "privacy": case "terms":
        setActiveNav(page === "about" ? "about" : "");
        renderInfo(page); break;
      default:
        setActiveNav("");
        view.innerHTML = `<div class="empty" style="margin-top:40px"><h3>Page not found</h3><p>That link does not exist.</p><a class="btn btn-accent" href="#/" style="margin-top:12px">Go home</a></div>`;
    }
    const pc = $("#gameCountPill");
    if (page !== "play") window.scrollTo(0, 0);
    hydrateAds();
  }

  /* ---------- global events ---------- */
  function bindGlobal() {
    window.addEventListener("hashchange", render);

    document.addEventListener("fullscreenchange", syncFsLabels);
    document.addEventListener("webkitfullscreenchange", syncFsLabels);

    // Press F in the player to fill the screen.
    document.addEventListener("keydown", e => {
      if (e.key.toLowerCase() !== "f" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      const stage = $("#stage");
      if (!stage) return;
      e.preventDefault();
      toggleFs(stage);
    });

    document.addEventListener("click", e => {
      if (e.target.closest("#moreBtn")) { paintExplore(false); return; }

      const mail = e.target.closest("[data-mail]");
      if (mail) {
        openMail(mail.dataset.subject || mail.dataset.mail, "Hi PLAYNEX team,\n\n");
        return;
      }
      const fav = e.target.closest("[data-fav]");
      if (fav) { e.preventDefault(); e.stopPropagation(); toggleFav(fav.dataset.fav); paintFavLabels(); return; }

      const play = e.target.closest("[data-play]");
      if (play) { e.preventDefault(); e.stopPropagation(); location.hash = "#/play/" + play.dataset.play; return; }

      const open = e.target.closest("[data-open]");
      if (open) { location.hash = "#/game/" + open.dataset.open; return; }

      if (e.target.closest("#menuBtn")) { $("#sidebar").classList.add("open"); $("#scrim").classList.add("on"); return; }
      if (e.target.closest("#scrim")) closeSidebar();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") closeSidebar();
      if (e.key === "Enter" && e.target.matches("[data-open]")) e.target.click();
      if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault(); $("#searchInput").focus();
      }
    });

    $("#searchForm").addEventListener("submit", e => {
      e.preventDefault();
      const q = $("#searchInput").value.trim();
      location.hash = "#/explore" + (q ? "?q=" + encodeURIComponent(q) : "");
    });

    // Live search: typing in the bar opens the explore view when the user pauses.
    let t;
    $("#searchInput").addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const q = $("#searchInput").value.trim();
        const cur = parseHash();
        if (q && (cur.page === "explore") && cur.arg === "") {
          S.q = q; S.cat = "All"; applyFilter(); paintExplore();
        }
      }, 300);
    });
  }

  function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#scrim").classList.remove("on");
  }

  /* ---------- boot ---------- */
  function skeleton() {
    view.innerHTML = `
      <div class="sk" style="height:260px;margin-bottom:26px"></div>
      <div class="sk" style="height:22px;width:180px;margin-bottom:14px"></div>
      <div class="grid">${Array.from({ length: 12 }, () => `<div class="sk sk-card"></div>`).join("")}</div>`;
  }

  async function boot() {
    $("#year").textContent = new Date().getFullYear();
    $$("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon, 18); });
    paintAvatar();
    bindGlobal();
    skeleton();
    try {
      const res = await fetch("data/games.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      S.games = await res.json();
      S.byId = new Map(S.games.map(g => [g.i, g]));
      S.featured = featuredList();
      $("#gameCountPill").textContent = `${fmt(S.games.length)} games`;
      const si = $("#searchInput");
      if (si) si.placeholder = `Search ${fmt(S.games.length)} games`;
      render();
    } catch (err) {
      view.innerHTML = `<div class="empty" style="margin-top:40px">
        <h3>The game catalog could not load</h3>
        <p>Check your internet connection, then reload the page.</p>
        <button class="btn btn-accent" onclick="location.reload()" style="margin-top:12px">Reload</button>
      </div>`;
    }
  }

  boot();
})();
