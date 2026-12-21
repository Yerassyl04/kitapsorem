(function () {
  "use strict";

  const GAP = 2;          // кітаптар арасындағы саңылау, px
  const SIDE_PAD = 28;    // .row-inner сол+оң шегінісі, px

  // Кітап түстері: [фон, жазу түсі, сызықтар түсі]
  const PALETTE = [
    ["#7a1f1f", "#f3dfb8", "#d8b46a"],
    ["#1f3a5c", "#efe2c4", "#cfa95c"],
    ["#28513a", "#f1e4c6", "#d3b06b"],
    ["#c9a24a", "#2b1b0c", "#5a3a14"],
    ["#e7dcc2", "#3a2414", "#8a5a33"],
    ["#2a2522", "#e9d9b8", "#b8954f"],
    ["#5e3a6b", "#f0e2c8", "#d1ad66"],
    ["#a4492a", "#f6e6c6", "#e2c27e"],
    ["#3f6b70", "#f2e6cb", "#d6b674"],
    ["#6b4a2b", "#f1e2c2", "#d4af68"],
    ["#8c2f4b", "#f5e3c9", "#ddb973"],
    ["#43502a", "#efe3c2", "#cdb06a"],
    // қосымша түстер
    ["#14213d", "#f1e3c3", "#d8b46a"], // қою көк
    ["#2f6f9f", "#f4e8cf", "#e2c27e"], // аспан көк
    ["#3b3f8f", "#f1e4ca", "#d9b56c"], // индиго
    ["#7a8fa6", "#1f1a14", "#3a2c1a"], // сұр-көк
    ["#0f5e5a", "#f2e6cb", "#d6b674"], // изумруд
    ["#6f8f5e", "#1f1a10", "#3d2f16"], // шалфей
    ["#1e3b2a", "#ecdcb8", "#c9a75c"], // орман
    ["#b0882c", "#22160a", "#4d3210"], // охра
    ["#d9b45a", "#2b1b0c", "#5a3a14"], // қыша
    ["#c86b3c", "#fbeed6", "#f0d08c"], // терракота
    ["#e07a5f", "#2a140c", "#5a2a14"], // маржан
    ["#9e2b25", "#f6e5c6", "#e4c07a"], // лағыл
    ["#5a1a2c", "#f0dcc0", "#cfa35a"], // шие
    ["#a8577a", "#f8e9d6", "#ecc98a"], // күлгін-қызғылт
    ["#8e7cc3", "#1e1630", "#3b2d5a"], // лаванда
    ["#3d1f4f", "#efdfc4", "#cfa95c"], // қою күлгін
    ["#4a2c1d", "#efdcbd", "#c9a15a"], // шоколад
    ["#d8c7a3", "#2e1f10", "#6b4a26"], // құм
    ["#f1ead8", "#2a2420", "#7a5a30"], // сүт түсті
    ["#3a3d40", "#e6d8bb", "#b89650"], // графит
    ["#111111", "#e8d6a8", "#c9a45a"], // қара
    ["#7d8c3c", "#1d1a0c", "#3a3414"], // зәйтүн-жасыл
  ];

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TEMPLATES = 8; // assets/templates/spine-N.jpg және cover-N.jpg саны

  // Өз түсі берілген кітапқа жазу түсін таңдау (ашық фонда қою, қою фонда ашық)
  function inkFor(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.6 ? ["#2b1b0c", "#5a3a14"] : ["#f3e3c3", "#d8b46a"];
  }

  // Бет санына қарай өлшемдер
  function measure(book, prevColor) {
    const h = hash(book.title + book.author);
    const pages = book.pages || 200;
    const t = Math.round(clamp(8 + pages * 0.055, 14, 60));
    const height = Math.round(170 + (h % 36) + Math.min(pages, 900) / 900 * 22);
    const depth = Math.round(height * 0.7);
    // Атау түбіне сыюы үшін әріп өлшемін кішірейтеміз
    const room = height * 0.62 - 4;
    const fitFs = room / (book.title.length * 0.66);
    const fs = Math.round(clamp(Math.min((t - 6) * 0.62, fitFs, 13.5), 7.5, 13.5) * 10) / 10;
    // Шаблон (1–8) мен түс: books.js-те style/color берілсе, соны аламыз
    const style = clamp(book.style || ((h >>> 5) % TEMPLATES) + 1, 1, TEMPLATES);
    let ci = h % PALETTE.length;
    if (ci === prevColor) ci = (ci + 7) % PALETTE.length; // көршісімен бірдей болмасын
    let color = PALETTE[ci];
    if (book.color) color = [book.color, ...inkFor(book.color)];
    return { t, height, depth, fs, style, color, ci };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function makeBook(book, prevColor) {
    const m = measure(book, prevColor);
    const b = el("div", "book");
    b.tabIndex = 0;
    b.setAttribute("role", "button");
    b.setAttribute("aria-label", `${book.title} — ${book.author}, ${book.pages} бет`);
    b.style.setProperty("--t", m.t + "px");
    b.style.setProperty("--h", m.height + "px");
    b.style.setProperty("--d", m.depth + "px");
    b.style.setProperty("--fs", m.fs + "px");
    b.style.setProperty("--c", m.color[0]);
    b.style.setProperty("--ink", m.color[1]);
    b.style.setProperty("--band", m.color[2]);
    b.style.setProperty("--spine-img", `url("./assets/templates/spine-${m.style}.jpg")`);
    b.style.setProperty("--cover-img", `url("./assets/templates/cover-${m.style}.jpg")`);

    const spine = el("div", "face spine");
    spine.appendChild(el("span", "spine-title", book.title));

    const cover = el("div", "face cover");
    const frame = el("div", "cover-frame");
    frame.appendChild(el("div", "cover-author", book.author));
    frame.appendChild(el("div", "cover-title", book.title));
    frame.appendChild(el("div", "cover-pages", `≈ ${book.pages} бет`));
    cover.appendChild(frame);

    b.append(spine, cover, el("div", "face backcover"), el("div", "face edge"), el("div", "face top-face"));
    b._book = book;
    b._width = m.t;
    b._ci = m.ci;
    return b;
  }


  // ---------- Сұрыптау ----------
  function hueOf(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, bl = (n & 255) / 255;
    const max = Math.max(r, g, bl), min = Math.min(r, g, bl), d = max - min;
    const light = (max + min) / 2;
    if (d < 0.08) return 1000 + light; // сұр/қара/ақ — соңында, ашықтығы бойынша
    let h = max === r ? ((g - bl) / d) % 6 : max === g ? (bl - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  }
  const collator = new Intl.Collator(["kk", "ru", "en"], { sensitivity: "base" });
  const surnameOf = (a) => a.split(/\s+/).pop();
  const SORTS = {
    default: null,
    title: (a, b) => collator.compare(a._book.title, b._book.title),
    author: (a, b) => collator.compare(surnameOf(a._book.author), surnameOf(b._book.author)) ||
                      collator.compare(a._book.title, b._book.title),
    pages: (a, b) => (b._book.pages || 0) - (a._book.pages || 0),
    color: (a, b) => a._hue - b._hue,
  };
  let sortKey = localStorage.getItem("shelf-sort") || "default";
  if (!(sortKey in SORTS)) sortKey = "default";

  // ---------- Сөрелерді салу ----------
  const caseEl = document.getElementById("case");
  let SECTIONS = [];
  let lastWidth = 0;

  // Кітап түйіндері бір рет жасалады, сұрыптағанда тек орны ауысады
  function buildNodes() {
    SECTIONS.forEach((section) => {
      let prev = -1;
      section.nodes = section.books.map((bk) => {
        const node = makeBook(bk, prev);
        prev = node._ci;
        node._hue = hueOf(node.style.getPropertyValue("--c"));
        return node;
      });
    });
  }

  function render(force) {
    const width = caseEl.clientWidth;
    if (width === lastWidth && !force) return;
    lastWidth = width;

    // FLIP анимациясы үшін ескі орындарды есте сақтаймыз
    const before = new Map();
    caseEl.querySelectorAll(".book").forEach((n) => before.set(n, n.getBoundingClientRect()));

    caseEl.innerHTML = "";
    SECTIONS.forEach((section) => {
      const sec = el("section", "section");
      sec.appendChild(el("div", "plaque", section.name));
      const shelf = el("div", "shelf");
      sec.appendChild(shelf);
      caseEl.appendChild(sec);

      const avail = shelf.clientWidth - SIDE_PAD;
      const books = section.nodes.slice();
      if (SORTS[sortKey]) books.sort(SORTS[sortKey]);

      let rows = [[]];
      let used = 0;
      books.forEach((b) => {
        const w = b._width + GAP;
        if (used + w > avail && rows[rows.length - 1].length) {
          rows.push([]);
          used = 0;
        }
        rows[rows.length - 1].push(b);
        used += w;
      });

      rows.forEach((rowBooks) => {
        const row = el("div", "row");
        const inner = el("div", "row-inner");
        inner.appendChild(el("div", "plank-top"));
        rowBooks.forEach((b) => inner.appendChild(b));
        row.append(inner, el("div", "plank-front"));
        shelf.appendChild(row);
      });
    });

    if (typeof applySearch === "function" && searchInput.value) applySearch(false);
    if (!force || !before.size) return;
    const moved = [];
    caseEl.querySelectorAll(".book").forEach((n) => {
      const old = before.get(n);
      if (!old) return;
      const now = n.getBoundingClientRect();
      const dx = old.left - now.left, dy = old.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      n.style.transition = "none";
      n.style.translate = `${dx}px ${dy}px`;
      moved.push(n);
    });
    caseEl.offsetWidth; // reflow
    moved.forEach((n, i) => {
      n.style.transition = `translate .7s cubic-bezier(.2,.8,.2,1) ${Math.min(i * 6, 300)}ms, transform .55s cubic-bezier(.2,.8,.2,1)`;
      n.style.translate = "0px 0px";
    });
  }

  // Сұрыптау: бір батырма, тінтуірді апарғанда тізім ашылады
  const sortBar = document.getElementById("sort");
  const sortToggle = document.getElementById("sort-toggle");
  function markSort() {
    sortBar.querySelectorAll("button[data-sort]").forEach((btn) => {
      const on = btn.dataset.sort === sortKey;
      btn.setAttribute("aria-checked", on ? "true" : "false");
    });
  }
  function setMenu(open) {
    sortBar.classList.toggle("open", open);
    sortToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  // Телефонда және пернетақтада: басқанда ашылады/жабылады
  sortToggle.addEventListener("click", () => setMenu(!sortBar.classList.contains("open")));
  document.addEventListener("click", (e) => { if (!sortBar.contains(e.target)) setMenu(false); });
  sortBar.addEventListener("keydown", (e) => { if (e.key === "Escape") { setMenu(false); sortToggle.focus(); } });
  sortBar.addEventListener("mouseleave", () => setMenu(false));

  sortBar.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-sort]");
    if (!btn) return;
    setMenu(false);
    btn.blur();
    sortBar.classList.add("closing"); // hover болса да тізім жабылсын
    if (btn.dataset.sort === sortKey) return;
    sortKey = btn.dataset.sort;
    localStorage.setItem("shelf-sort", sortKey);
    markSort();
    caseEl.querySelectorAll(".book.open").forEach((x) => x.classList.remove("open"));
    render(true);
    scheduleShifts();
  });
  sortBar.addEventListener("mouseleave", () => sortBar.classList.remove("closing"));
  markSort();

  // ---------- Іздеу ----------
  const searchBox = document.getElementById("search");
  const searchInput = document.getElementById("search-input");
  const norm = (t) => t.toLowerCase().replace(/ё/g, "е").trim();

  function applySearch(scroll) {
    const q = norm(searchInput.value);
    let first = null;
    caseEl.querySelectorAll(".book").forEach((n) => {
      const hit = !q || norm(n._book.title + " " + n._book.author).includes(q);
      n.classList.toggle("dim", !hit);
      n.classList.toggle("hit", !!q && hit);
      if (q && hit && !first) first = n;
    });
    searchBox.classList.toggle("empty-result", !!q && !first);
    if (scroll && first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function openSearch(open) {
    searchBox.classList.toggle("open", open);
    if (open) searchInput.focus();
  }
  document.getElementById("search-toggle").addEventListener("click", () => {
    if (!searchBox.classList.contains("open")) return openSearch(true);
    if (!searchInput.value) openSearch(false);
    else searchInput.focus();
  });
  let searchTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => applySearch(true), 200);
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      searchInput.value = "";
      applySearch(false);
      openSearch(false);
    }
  });
  searchInput.addEventListener("blur", () => { if (!searchInput.value) openSearch(false); });

  // ---------- Жазу және басу ----------
  const caption = document.getElementById("caption");

  function showCaption(book) {
    caption.innerHTML = "";
    caption.append(
      el("strong", null, book.title),
      document.createTextNode(" — " + book.author + " "),
      el("em", null, `· ≈ ${book.pages} бет`)
    );
    caption.classList.add("show");
  }
  const hideCaption = () => caption.classList.remove("show");

  caseEl.addEventListener("mouseover", (e) => {
    const b = e.target.closest(".book");
    if (b) showCaption(b._book);
  });
  caseEl.addEventListener("mouseleave", hideCaption);
  caseEl.addEventListener("focusin", (e) => {
    const b = e.target.closest(".book");
    if (b) showCaption(b._book);
  });

  // Телефонда: басқанда ашылады, қайта басқанда жабылады
  caseEl.addEventListener("click", (e) => {
    const b = e.target.closest(".book");
    const wasOpen = b && b.classList.contains("open");
    caseEl.querySelectorAll(".book.open").forEach((x) => x.classList.remove("open"));
    if (b && !wasOpen) {
      b.classList.add("open");
      showCaption(b._book);
    } else {
      hideCaption();
    }
  });

  // Шеткі кітаптар: ашылғандағы орнын өлшеп, сөреден шықса ішке қарай жылжытамыз
  function measureShifts() {
    const books = [...caseEl.querySelectorAll(".book")];
    caseEl.classList.add("no-anim", "measuring");
    const data = books.map((b) => {
      const row = b.closest(".row").getBoundingClientRect();
      const r1 = b.querySelector(".spine").getBoundingClientRect();
      const r2 = b.querySelector(".cover").getBoundingClientRect();
      return { b, row, left: Math.min(r1.left, r2.left), right: Math.max(r1.right, r2.right) };
    });
    caseEl.classList.remove("measuring");
    void caseEl.offsetWidth; // жабық күйге анимациясыз ораламыз
    caseEl.classList.remove("no-anim");
    const m = 12;
    data.forEach(({ b, row, left, right }) => {
      let shift = 0;
      if (left < row.left + m) shift = row.left + m - left;
      else if (right > row.right - m) shift = row.right - m - right;
      b.style.setProperty("--shift", Math.round(shift) + "px");
    });
  }
  let shiftTimer;
  const scheduleShifts = () => { clearTimeout(shiftTimer); shiftTimer = setTimeout(measureShifts, 900); };

  let timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { render(); scheduleShifts(); }, 150);
  });

  SECTIONS = window.BOOKS || [];
  buildNodes();
  render(false);
  scheduleShifts();
})();
