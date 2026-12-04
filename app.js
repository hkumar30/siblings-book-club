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
})();
