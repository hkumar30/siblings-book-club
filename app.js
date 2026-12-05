(async function () {
  const club = window.BOOK_CLUB;
  const books = club.books;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const slug = b => b.slug || b.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const root = document.documentElement;

  // ?book=<slug> shows a past month; otherwise the newest one.
  // ?embed is used by the archive's previews.
  const params = new URLSearchParams(location.search);
  const embed = params.has("embed");
  const latest = books.length - 1;
  let index = books.findIndex(b => slug(b) === params.get("book"));
  if (index < 0) index = latest;
  const book = books[index];
  const calm = embed || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hold the hero until its fonts are in (at most 0.8 s), so it appears once,
  // already in the right type, with no font swap or jump.
  const fontsIn = (async () => {
    const sheet = $("fonts");
    if (sheet && sheet.media !== "all") await new Promise(r => {
      sheet.addEventListener("load", r, { once: true });
      sheet.addEventListener("error", r, { once: true });
    });
    await Promise.all(["300 1em Fraunces", "italic 300 1em Fraunces", "400 1em 'Inter Tight'",
      "500 1em 'Inter Tight'", "700 1em 'Inter Tight'", "600 1em Barlow", "700 1em Barlow"]
      .map(f => document.fonts.load(f)));
  })().catch(() => {});
  const fontsOrTimeout = Promise.race([fontsIn, new Promise(r => setTimeout(r, 800))]);
  if (embed) root.classList.add("embed");

  // Text
  document.title = `${book.title} · ${club.clubName}`;
  $("author").textContent = book.author;
  $("month").textContent = book.month;
  $("club").textContent = club.clubName;
  if (book.hook) { $("hook").textContent = book.hook; $("hook").hidden = false; }
  if (index !== latest && !embed) $("return").hidden = false;

  root.style.setProperty("--tone-1", (book.tone || [])[0] || "#555");
  root.style.setProperty("--tone-2", (book.tone || [])[1] || "#333");
  root.style.setProperty("--spine", book.spine || "#2a2a2a");

  if (book.credit) {
    const c = $("credit");
    c.textContent = book.credit.text;
    if (book.credit.url) c.href = book.credit.url; else c.removeAttribute("href");
    c.hidden = false;
  }

  const cover = $("cover");
  cover.fetchPriority = "high";
  cover.src = book.cover;
  cover.alt = `${book.title} by ${book.author}, front cover`;

  // Theme: the book's own scene and lettering
  const load = (tag, attrs) => new Promise(res => {
    const el = Object.assign(document.createElement(tag), attrs);
    el.onload = el.onerror = res;
    document.head.appendChild(el);
  });
  let theme = null;
  if (book.theme) {
    const base = `themes/${book.theme}/`;
    await Promise.all([
      load("link", { rel: "stylesheet", href: base + "theme.css" }),
      load("script", { src: base + "theme.js" })
    ]);
    theme = (window.THEMES || {})[book.theme] || null;
  }

  const title = $("title");
  if (theme) {
    root.classList.add("themed", "theme-" + book.theme);
    $("scene").innerHTML = theme.scene || "";
    if (theme.title) {
      title.innerHTML = theme.title(book);
      title.setAttribute("aria-label", book.title);
    } else title.textContent = book.title;
    if (theme.init) theme.init($("hero"), { calm });
  } else {
    title.textContent = book.title;
    if (book.title.length > 14) title.classList.add("long");
    if (book.title.length > 26) title.classList.add("xlong");
  }

  await fontsOrTimeout;
  root.classList.add("ready");
  if (embed) return;

  // The shelf: a numbered index, oldest first
  $("count").textContent = books.length + (books.length === 1 ? " book" : " books");
  $("shelf").innerHTML = books.map((b, i) => {
    const now = i === latest;
    return `
      <li><a href="${now ? "./" : "?book=" + slug(b)}" data-i="${i}"${i === index ? ' aria-current="page"' : ""}>
        <span class="n">${String(i + 1).padStart(3, "0")}</span>
        <img class="thumb" src="${esc(b.cover)}" alt="" loading="lazy" />
        <span class="t">${esc(b.title)}</span>
        <span class="au">${esc(b.author)}</span>
        <span class="mo">${esc(b.month)}${now ? "<em>Now</em>" : ""}</span>
      </a></li>`;
  }).join("");

  // Who's where: each reader's place in the current book
  if (book.reading && index === latest) whosWhere(book, slug(book));

  // Hovering a row shows that book's cover beside the cursor
  // (one <img> is reused; it only changes when you move to a different book,
  // and it moves with transform, so following the cursor never re-lays out the page)
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const peek = $("peek"), img = new Image(), list = $("shelf");
    img.alt = ""; img.decoding = "async"; peek.appendChild(img);
    let shown = -1, mx = 0, my = 0, queued = false;
    const place = () => { queued = false; peek.style.transform = `translate3d(${mx + 150}px, ${my}px, 0)`; };
    list.addEventListener("pointerover", e => {
      const a = e.target.closest("a[data-i]"); if (!a) return;
      const i = +a.dataset.i;
      if (i !== shown) { shown = i; img.src = books[i].cover; }
      peek.classList.add("on");
    });
    list.addEventListener("pointerleave", () => peek.classList.remove("on"));
    list.addEventListener("pointermove", e => {
      mx = e.clientX; my = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(place); }
    });
  }

  // The book turns toward the cursor, only while the hero is on screen
  const el = $("book");
  if (!calm && matchMedia("(pointer: fine)").matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    addEventListener("mousemove", e => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    });
    const loop = () => {
      x += (tx - x) * 0.06; y += (ty - y) * 0.06;
      el.style.setProperty("--ry", `${-22 + x * 22}deg`);
      el.style.setProperty("--rx", `${3 - y * 10}deg`);
      el.style.setProperty("--sheen", `${-x * 60}%`);
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(loop);
    }).observe($("hero"));
  }

  function whosWhere(book, bookId) {
    const plan = book.reading, readers = club.readers || [], db = club.db || {};
    const sec = $("together"), rowsEl = $("tg-rows"), form = $("tg-form");
    const day = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
    const goal = day(plan.goal), today = new Date(); today.setHours(0, 0, 0, 0);
    const left = Math.round((goal - today) / 864e5);
    const at = ch => ch / plan.chapters * 100;
    let data = {}, seen = false;

    $("tg-goal").textContent = goal.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    $("tg-left").textContent = left > 1 ? `Finish line · ${left} days to go` : left === 1 ? "Finish line · 1 day to go"
      : left === 0 ? "Finish line is today" : "Finish line has passed";
    $("tg-cps").innerHTML = (plan.talkAt || []).map(c => `<span style="left:${at(c)}%">Chapter ${c}</span>`).join("");
    sec.hidden = false;

    const draw = () => {
      rowsEl.innerHTML = readers.map(r => {
        const d = data[r];
        return `<div class="tg-row"><div class="tg-name">${esc(r)}</div><div>
          <div class="tg-num${d ? "" : " none"}"><span>${d ? 0 : "—"}</span>${d ? "<small>%</small>" : ""}</div>
          <div class="tg-line">${(plan.talkAt || []).map(c => `<s style="left:${at(c)}%"></s>`).join("")}<i></i></div></div></div>`;
      }).join("");
      if (seen) reveal();
    };
    // the lines grow and the numbers count up once the section is on screen
    const reveal = () => readers.forEach((r, i) => {
      const d = data[r], row = rowsEl.children[i]; if (!d || !row) return;
      const to = Math.round(d.page / d.total * 100), num = row.querySelector(".tg-num span");
      requestAnimationFrame(() => { row.querySelector(".tg-line i").style.width = (d.page / d.total * 100) + "%"; });
      if (calm) { num.textContent = to; return; }
      const t0 = performance.now();
      const tick = t => { const k = Math.min(1, (t - t0) / 1400); num.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { seen = true; reveal(); o.disconnect(); } }, { threshold: .3 }).observe(rowsEl);

    const api = (path, opts = {}) => fetch(`${db.url}/rest/v1/${path}`, { ...opts,
      headers: { apikey: db.key, Authorization: `Bearer ${db.key}`, "Content-Type": "application/json", ...(opts.headers || {}) } });
    const load = async () => {
      if (!db.url) return;
      try {
        const res = await api(`progress?book=eq.${encodeURIComponent(bookId)}&select=reader,page,total,kindle`);
        if (!res.ok) return;
        data = {}; (await res.json()).forEach(d => { data[d.reader] = d; });
        draw();
      } catch (e) {}
    };
    draw(); load();

    // Updating your page
    const msg = $("tg-msg"), page = $("tg-page"), total = $("tg-total"), kindle = $("tg-kindle"), code = $("tg-code");
    let who = localStorage.getItem("bc-reader");
    if (!readers.includes(who)) who = null;
    const pick = r => {
      who = r;
      $("tg-names").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === r));
      const d = data[r], mine = JSON.parse(localStorage.getItem("bc-ed-" + bookId + "-" + r) || "null");
      const k = d ? d.kindle : !!(mine && mine.kindle);
      kindle.checked = k; total.disabled = k;
      total.value = k ? 100 : (d ? d.total : mine ? mine.total : "");
      page.value = d ? d.page : "";
    };
    $("tg-names").innerHTML = readers.map(r => `<button type="button" data-r="${esc(r)}" aria-pressed="false">${esc(r)}</button>`).join("");
    $("tg-names").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(b.dataset.r); });
    kindle.addEventListener("change", () => { total.disabled = kindle.checked; if (kindle.checked) total.value = 100; else total.value = ""; });
    $("tg-open").addEventListener("click", () => {
      form.hidden = false; $("tg-open").parentElement.hidden = true; msg.textContent = "";
      code.value = localStorage.getItem("bc-code") || "";
      if (who) pick(who);
      (who ? page : $("tg-names").querySelector("button")).focus();
    });
    $("tg-cancel").addEventListener("click", () => { form.hidden = true; $("tg-open").parentElement.hidden = false; });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!who) { msg.textContent = "Pick your name first."; return; }
      const p = +page.value, t = kindle.checked ? 100 : +total.value;
      if (!(t > 0) || p < 0 || p > t) { msg.textContent = `The page should be between 0 and ${t || "your total"}.`; return; }
      if (!db.url) { msg.textContent = "Saving isn't set up yet."; return; }
      msg.textContent = "Saving…";
      try {
        const res = await api("rpc/set_progress", { method: "POST", body: JSON.stringify({
          p_book: bookId, p_reader: who, p_page: p, p_total: t, p_kindle: kindle.checked, p_code: code.value }) });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          msg.textContent = /passcode/.test(err.message || "") ? "That passcode didn't work." : "Couldn't save. Try again in a moment.";
          return;
        }
        localStorage.setItem("bc-reader", who);
        localStorage.setItem("bc-code", code.value);
        localStorage.setItem("bc-ed-" + bookId + "-" + who, JSON.stringify({ total: t, kindle: kindle.checked }));
        data[who] = { reader: who, page: p, total: t, kindle: kindle.checked };
        draw();
        form.hidden = true; $("tg-open").parentElement.hidden = false;
      } catch (err) { msg.textContent = "Couldn't reach the server. Check your connection."; }
    });
  }
})();
