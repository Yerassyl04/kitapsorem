(function () {
  "use strict";

  const SECTIONS = window.BOOKS || [];
  const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)"];
  const SERIES_HEX = ["#338ced", "#e76624", "#00a888"]; // tooltip-тегі белгі үшін
  // Бөлім түсі бөлімнің өзіне байланады (реті емес): бөлім саны өзгерсе де түс ауыспайды
  const colorOf = (si) => SERIES[si] || "var(--topic)";

  // Бір автордың әр тілдегі жазылуы бір адам ретінде есептеледі
  const AUTHOR_ALIAS = { "F. Dostoevsky": "Ф. Достоевский", "N. Sparks": "Н. Спаркс" };

  const books = SECTIONS.flatMap((s, si) =>
    s.books.map((b) => ({
      ...b,
      si,
      section: s.name,
      who: AUTHOR_ALIAS[b.author] || b.author,
      topics: b.topics && b.topics.length ? b.topics : ["Басқа"],
    }))
  );

  const fmt = (n) => n.toLocaleString("ru-RU");
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  // ---------- Tooltip ----------
  const tip = document.getElementById("tooltip");
  function showTip(evt, html) {
    tip.innerHTML = html;
    tip.classList.add("show");
    moveTip(evt);
  }
  function moveTip(evt) {
    const r = tip.getBoundingClientRect();
    let x, y;
    if (evt.clientX != null && evt.type.startsWith("mouse")) {
      x = evt.clientX + 14;
      y = evt.clientY + 14;
    } else {
      const b = evt.target.getBoundingClientRect();
      x = b.right + 8;
      y = b.top;
    }
    if (x + r.width > innerWidth - 8) x = Math.max(8, x - r.width - 28);
    if (y + r.height > innerHeight - 8) y = innerHeight - r.height - 8;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  const hideTip = () => tip.classList.remove("show");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sw = (si) => `<span class="sw" style="background:${SERIES_HEX[si]}"></span>`;

  // ---------- Жалпы көрсеткіштер ----------
  const totalPages = d3.sum(books, (b) => b.pages);
  const authors = d3.group(books, (b) => b.who);
  const thickest = d3.greatest(books, (b) => b.pages);
  const tiles = [
    ["Кітаптар", fmt(books.length), `${SECTIONS.length} бөлім`],
    ["Беттер", fmt(totalPages), `орташа ${Math.round(totalPages / books.length)} бет`],
    ["Авторлар", fmt(authors.size), `${[...authors.values()].filter((v) => v.length > 1).length} автордың бірнеше кітабы`],
    ["Ең қалың кітап", `${fmt(thickest.pages)} бет`, thickest.title],
  ];
  const tilesEl = document.getElementById("tiles");
  tiles.forEach(([label, value, note]) => {
    const t = el("div", "tile");
    t.append(el("div", "label", label), el("div", "value", value), el("div", "note", note));
    tilesEl.appendChild(t);
  });

  // ---------- Белгі (legend) ----------
  const legend = document.getElementById("legend");
  SECTIONS.forEach((s, si) => {
    const item = el("span");
    const i = el("i");
    i.style.background = colorOf(si);
    item.append(i, document.createTextNode(s.name));
    legend.appendChild(item);
  });

  // ---------- Граф иконкалары ----------
  // 24×24 өлшеміндегі контурлар: адам — автор, ашық кітап — тақырып
  const ICON = {
    author: "M12 3.2a4.3 4.3 0 1 1 0 8.6a4.3 4.3 0 0 1 0-8.6zM3.6 21c0-4.6 3.8-7.6 8.4-7.6s8.4 3 8.4 7.6z",
    topic: "M2.5 5.2C5.6 3.9 8.7 4 11.3 5.6V20c-2.6-1.5-5.7-1.6-8.8-.4zM21.5 5.2c-3.1-1.3-6.2-1.2-8.8.4V20c2.6-1.5 5.7-1.6 8.8-.4z",
  };
  const iconSvg = (kind, bg, fg) =>
    `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">` +
    (kind === "topic"
      ? `<rect x="0.5" y="0.5" width="23" height="23" rx="6" fill="${bg}" stroke="#d9b36a" stroke-width="1"/>`
      : `<circle cx="12" cy="12" r="11.5" fill="${bg}"/>`) +
    `<path d="${ICON[kind]}" fill="${fg}" transform="translate(4.2 4.2) scale(.65)"/></svg>`;
  (function graphKey() {
    const host = document.getElementById("graph-key");
    if (!host) return;
    host.innerHTML =
      `<span>${iconSvg("author", "#7f8a96", "#fff")}Автор <small>(түсі — бөлімі, өлшемі — оқылған беті)</small></span>` +
      `<span>${iconSvg("topic", "#6f6458", "#f7e4bd")}Тақырып</span>` +
      `<span><svg viewBox="0 0 30 10" width="30" height="10" aria-hidden="true"><line x1="1" y1="5" x2="29" y2="5" stroke="#cdb995" stroke-width="1.5"/></svg>Автордың кітабы осы тақырыпта</span>`;
  })();

  // ---------- Topic Map ----------
  const byTopic = d3.groups(books, (b) => b.topics[0])
    .map(([name, list]) => ({ name, children: list.map((b) => ({ ...b, value: b.pages })) }))
    .sort((a, b) => d3.sum(b.children, (c) => c.value) - d3.sum(a.children, (c) => c.value));

  function drawTopicMap() {
    const host = document.getElementById("topic-map");
    host.innerHTML = "";
    const W = host.clientWidth;
    const H = Math.max(480, Math.min(760, W * 0.56));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Көпіршіктер картасы: әр тақырып өз ішінде жиналады,
    // ал тақырып дөңгелектері бүкіл панельге жайылады
    const k = Math.sqrt((0.4 * W * H) / (Math.PI * totalPages));
    const groups = byTopic.map((g, i) => {
      const value = d3.sum(g.children, (c) => c.value);
      const R = Math.max(26, k * Math.sqrt(value));
      const sub = d3.hierarchy({ name: g.name, children: g.children })
        .sum((d) => d.value || 0)
        .sort((a, b) => b.value - a.value);
      d3.pack().size([2 * R, 2 * R]).padding(3)(sub);
      return { name: g.name, value, r: R, node: sub, x: W / 2 + Math.cos(i * 2.4) * (20 + i * 22) * (W / H), y: H / 2 + Math.sin(i * 2.4) * (20 + i * 16) };
    });
    const sim = d3.forceSimulation(groups)
      .force("x", d3.forceX(W / 2).strength(0.03))
      .force("y", d3.forceY(H / 2).strength(0.05))
      .force("collide", d3.forceCollide((d) => d.r + 12).iterations(6))
      .stop();
    // Әр қадамда дөңгелектерді панель ішінде ұстаймыз, сонда бір-бірін баспайды
    for (let i = 0; i < 600; i++) {
      sim.tick();
      groups.forEach((g) => {
        g.x = Math.max(g.r + 4, Math.min(W - g.r - 4, g.x));
        g.y = Math.max(g.r + 18, Math.min(H - g.r - 4, g.y));
      });
    }
    groups.forEach((g) => {
      // ішкі кітаптардың абсолют орны
      g.node.leaves().forEach((l) => { l.ax = g.x - g.r + l.x; l.ay = g.y - g.r + l.y; l.group = g; });
    });
    const root = {
      children: groups.map((g) => ({ x: g.x, y: g.y, r: g.r, data: { name: g.name }, g })),
      leaves: () => groups.flatMap((g) => g.node.leaves().map((l) => ({ x: l.ax, y: l.ay, r: l.r, data: l.data, parent: null, g }))),
    };
    const leafData = root.leaves();
    leafData.forEach((l) => { l.parent = root.children.find((c) => c.g === l.g); });

    const svg = d3.select(host).append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Тақырыптар картасы: кітаптар тақырыбы бойынша топталған көпіршіктер, өлшемі бет санына сай");

    const defs = svg.append("defs");
    // Көпіршікке жұмсақ көлем беретін жарық
    const glow = defs.append("radialGradient").attr("id", "bubble-shine").attr("cx", "35%").attr("cy", "30%").attr("r", "70%");
    glow.append("stop").attr("offset", "0%").attr("stop-color", "#fff").attr("stop-opacity", 0.28);
    glow.append("stop").attr("offset", "55%").attr("stop-color", "#fff").attr("stop-opacity", 0.04);
    glow.append("stop").attr("offset", "100%").attr("stop-color", "#000").attr("stop-opacity", 0.22);

    // Тақырып дөңгелектері
    const topics = svg.append("g").selectAll("g").data(root.children).join("g")
      .attr("class", "pk-topic")
      .attr("transform", (d) => `translate(${d.x},${d.y})`);
    topics.append("circle")
      .attr("r", reduce ? (d) => d.r : 0)
      .transition().duration(reduce ? 0 : 700).ease(d3.easeCubicOut)
      .attr("r", (d) => d.r);

    // Кітап көпіршіктері
    const leaves = svg.append("g").selectAll("g").data(leafData).join("g")
      .attr("class", "pk-book")
      .attr("tabindex", 0)
      .attr("role", "img")
      .attr("aria-label", (d) => `${d.data.title} — ${d.data.author}, ${d.data.pages} бет, ${d.parent.data.name}`)
      .attr("transform", (d) => `translate(${d.x},${d.y})`);
    const bubbles = leaves.append("g").attr("class", "pk-bubble");
    bubbles.append("circle").attr("class", "pk-fill").attr("r", (d) => d.r).attr("fill", (d) => colorOf(d.data.si));
    bubbles.append("circle").attr("class", "pk-shine").attr("r", (d) => d.r).attr("fill", "url(#bubble-shine)");
    if (!reduce) {
      bubbles.attr("transform", "scale(0)")
        .transition().delay((d, i) => 250 + i * 9).duration(600).ease(d3.easeBackOut.overshoot(1.4))
        .attr("transform", "scale(1)");
    }

    // Кітап атауы тек үлкен көпіршікте, сыйған жағдайда ғана
    leaves.filter((d) => d.r >= 30).append("text")
      .attr("class", "pk-label")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .text((d) => d.data.title)
      .each(function (d) {
        const max = d.r * 1.7;
        let t = d.data.title;
        while (this.getComputedTextLength() > max && t.length > 3) {
          t = t.slice(0, -1);
          this.textContent = t + "…";
        }
        if (this.textContent.length < 5) this.textContent = "";
      });

    // Тақырып атауы дөңгелектің жоғарғы шетіне, жапсырма түрінде
    const tags = svg.append("g").selectAll("g").data(root.children).join("g")
      .attr("class", "pk-tag")
      .attr("transform", (d) => `translate(${d.x},${Math.max(14, d.y - d.r + 2)})`);
    tags.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .text((d) => d.data.name);
    tags.insert("rect", "text")
      .each(function () {
        const bb = this.nextSibling.getBBox();
        d3.select(this)
          .attr("x", bb.x - 9).attr("y", bb.y - 4)
          .attr("width", bb.width + 18).attr("height", bb.height + 8)
          .attr("rx", (bb.height + 8) / 2);
      });
    if (!reduce) tags.attr("opacity", 0).transition().delay(500).duration(500).attr("opacity", 1);

    const tipHtml = (d) =>
      `<b>${esc(d.data.title)}</b>${esc(d.data.author)} · ${fmt(d.data.pages)} бет<br>` +
      `<span class="muted">Тақырыптары: ${esc(d.data.topics.join(", "))}</span><br>` +
      `${sw(d.data.si)}<span class="muted">${esc(d.data.section)}</span>`;
    leaves
      .on("mouseenter focus", function (e, d) {
        svg.classed("hovering", true);
        topics.classed("active", (t) => t === d.parent);
        d3.select(this).classed("active", true).raise();
        showTip(e, tipHtml(d));
      })
      .on("mousemove", moveTip)
      .on("mouseleave blur", function () {
        svg.classed("hovering", false);
        topics.classed("active", false);
        d3.select(this).classed("active", false);
        hideTip();
      });
  }

  // Кесте түрі
  (function topicTable() {
    const t = el("table");
    t.innerHTML = "<thead><tr><th>Тақырып</th><th class='num'>Кітап</th><th class='num'>Бет</th><th>Кітаптар</th></tr></thead>";
    const tb = el("tbody");
    byTopic.forEach((g) => {
      const tr = el("tr");
      tr.append(
        el("td", null, g.name),
        el("td", "num", g.children.length),
        el("td", "num", fmt(d3.sum(g.children, (c) => c.value))),
        el("td", null, g.children.map((c) => c.title).join(", "))
      );
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    document.getElementById("topic-table").appendChild(t);
  })();

  // ---------- Author Graph ----------
  const authorList = [...authors].map(([name, list]) => {
    const bySec = d3.rollup(list, (v) => d3.sum(v, (b) => b.pages), (b) => b.si);
    const si = d3.greatest([...bySec], (d) => d[1])[0];
    return {
      id: "a:" + name,
      kind: "author",
      name,
      books: list,
      pages: d3.sum(list, (b) => b.pages),
      si,
      topics: [...new Set(list.flatMap((b) => b.topics))],
    };
  });
  const topicCount = d3.rollup(books.flatMap((b) => b.topics), (v) => v.length, (t) => t);
  const topicNodes = [...topicCount].map(([name, n]) => ({ id: "t:" + name, kind: "topic", name, n }));
  const graphLinks = authorList.flatMap((a) => a.topics.map((t) => ({ source: a.id, target: "t:" + t })));

  function drawGraph() {
    const host = document.getElementById("author-graph");
    host.innerHTML = "";
    const W = host.clientWidth;
    const H = host.clientHeight;

    const nodes = [...topicNodes.map((d) => ({ ...d })), ...authorList.map((d) => ({ ...d }))];
    const links = graphLinks.map((d) => ({ ...d }));
    const rAuthor = d3.scaleSqrt().domain([0, d3.max(authorList, (a) => a.pages)]).range([8, 22]);
    const rTopic = d3.scaleSqrt().domain([0, d3.max(topicNodes, (t) => t.n)]).range([12, 21]);
    const radius = (d) => (d.kind === "topic" ? rTopic(d.n) : rAuthor(d.pages));

    const neighbors = new Map(nodes.map((n) => [n.id, new Set([n.id])]));
    links.forEach((l) => {
      neighbors.get(l.source).add(l.target);
      neighbors.get(l.target).add(l.source);
    });

    const svg = d3.select(host).append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Авторлар графы: авторлар мен олар жазған тақырыптар арасындағы байланыс");

    const link = svg.append("g").selectAll("line").data(links).join("line").attr("class", "link");

    const node = svg.append("g").selectAll("g").data(nodes).join("g")
      .attr("class", (d) => "node " + d.kind)
      .attr("tabindex", 0)
      .attr("role", "img")
      .attr("aria-label", (d) =>
        d.kind === "topic"
          ? `Тақырып: ${d.name}, ${d.n} кітап`
          : `${d.name}: ${d.books.length} кітап, ${d.pages} бет`);

    // Автор — дөңгелек ішінде адам белгісі; тақырып — жез жиекті шаршы ішінде кітап белгісі
    node.filter((d) => d.kind === "author").append("circle")
      .attr("r", radius)
      .attr("fill", (d) => colorOf(d.si));
    node.filter((d) => d.kind === "topic").append("rect")
      .attr("x", (d) => -radius(d)).attr("y", (d) => -radius(d))
      .attr("width", (d) => 2 * radius(d)).attr("height", (d) => 2 * radius(d))
      .attr("rx", (d) => radius(d) * 0.32);
    node.append("path")
      .attr("class", "glyph")
      .attr("d", (d) => ICON[d.kind])
      .attr("transform", (d) => {
        const k = (radius(d) * (d.kind === "topic" ? 1.3 : 1.25)) / 24;
        return `translate(${-12 * k},${-12 * k}) scale(${k})`;
      });

    // Жазулар: барлық автор мен тақырыптың аты әрдайым көрінеді.
    // Автор аты дөңгелектің астында, ортасында тұрады, ені өлшеніп,
    // жазулар бір-бірін баспайтындай соқтығысу радиусына қосылады.
    node.append("text")
      .attr("text-anchor", "middle")
      .attr("x", 0)
      .attr("y", (d) => radius(d) + (d.kind === "author" ? 12 : 16))
      .text((d) => d.name)
      .each(function (d) { d.lw = this.getComputedTextLength(); });

    // Hover: көршілерді жарықтандыру
    function focusOn(d) {
      const near = neighbors.get(d.id);
      host.classList.add("focus");
      node.classed("near", (n) => near.has(n.id));
      link.classed("near", (l) => l.source.id === d.id || l.target.id === d.id);
    }
    function clearFocus() {
      host.classList.remove("focus");
      node.classed("near", false);
      link.classed("near", false);
    }
    const tipHtml = (d) =>
      d.kind === "topic"
        ? `<b>${esc(d.name)}</b><span class="muted">${d.n} кітап · ${neighbors.get(d.id).size - 1} автор</span>`
        : `<b>${esc(d.name)}</b>${sw(d.si)}<span class="muted">${d.books.length} кітап · ${fmt(d.pages)} бет</span><br>` +
          d.books.map((b) => "· " + esc(b.title)).join("<br>");
    node
      .on("mouseenter focus", (e, d) => { focusOn(d); showTip(e, tipHtml(d)); })
      .on("mousemove", moveTip)
      .on("mouseleave blur", () => { clearFocus(); hideTip(); });

    const pad = 12;
    const clamp = (d) => {
      const r = radius(d) + pad;
      const side = Math.max(r, d.lw / 2 + 4);
      d.x = Math.max(side, Math.min(W - side, d.x));
      d.y = Math.max(r, Math.min(H - r - 18, d.y));
    };
    // Соқтығысу: автор — аты сыятын шеңбер, тақырып — дөңгелек пен оң жағындағы жазу
    const collideR = (d) =>
      d.kind === "topic" ? Math.max(radius(d) + 18, d.lw / 2 + 10) : Math.max(radius(d) + 8, d.lw / 2 + 7);
    // Бастапқы орындар детерминді: әр жолы бірдей сурет шығады
    nodes.forEach((d, i) => {
      const a = i * 2.39996, rr = 10 + 9 * Math.sqrt(i);
      d.x = W / 2 + Math.cos(a) * rr * (W / H);
      d.y = H / 2 + Math.sin(a) * rr;
    });
    const sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d) => d.id).distance((l) => 60 + radius(l.target)).strength(0.12))
      .force("charge", d3.forceManyBody().strength((d) => (d.kind === "topic" ? -900 : -90)))
      .force("collide", d3.forceCollide().radius(collideR).iterations(4))
      .force("x", d3.forceX(W / 2).strength(0.025))
      .force("y", d3.forceY(H / 2).strength(0.06))
      .stop();
    for (let i = 0; i < 700; i++) { sim.tick(); nodes.forEach(clamp); }

    const draw = () => {
      link
        .attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y)
        .attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y);
      node.attr("transform", (d) => `translate(${d.x},${d.y})`);
    };
    draw();
    sim.on("tick", () => { nodes.forEach(clamp); draw(); });

    node.call(d3.drag()
      .on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.25).restart(); d.fx = d.x; d.fy = d.y; hideTip(); })
      .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
      .on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));
  }

  // Кесте түрі
  (function authorTable() {
    const t = el("table");
    t.innerHTML = "<thead><tr><th>Автор</th><th>Бөлім</th><th class='num'>Кітап</th><th class='num'>Бет</th><th>Тақырыптар</th></tr></thead>";
    const tb = el("tbody");
    authorList.slice().sort((a, b) => b.pages - a.pages).forEach((a) => {
      const tr = el("tr");
      tr.append(
        el("td", null, a.name),
        el("td", null, SECTIONS[a.si].name),
        el("td", "num", a.books.length),
        el("td", "num", fmt(a.pages)),
        el("td", null, a.topics.join(", "))
      );
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    document.getElementById("author-table").appendChild(t);
  })();

  // ---------- Салу және өлшем өзгергенде қайта салу ----------
  function drawAll() {
    drawTopicMap();
    drawGraph();
  }
  let lastW = 0, timer;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (Math.abs(innerWidth - lastW) > 40) { lastW = innerWidth; drawAll(); }
    }, 200);
  });
  lastW = innerWidth;
  drawAll();
})();
