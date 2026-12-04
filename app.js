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

  root.classList.add("ready");
  if (embed) return;

  // The shelf, oldest on the left
  $("shelf").innerHTML = books.map((b, i) => {
    const now = i === latest;
    return `
      <a class="volume" href="${now ? "./" : "?book=" + slug(b)}"${i === index ? ' aria-current="page"' : ""}>
        <div class="vol-book" style="--spine:${esc(b.spine || "#2a2a2a")}">
          <img src="${esc(b.cover)}" alt="" loading="lazy" />
        </div>
        <div class="cap">
          <span class="m">${esc(b.month)}${now ? " · <em>this month</em>" : ""}</span>
          <b>${esc(b.title)}</b>
          <span class="a">${esc(b.author)}</span>
        </div>
      </a>`;
  }).join("");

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
