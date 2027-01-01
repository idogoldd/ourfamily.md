/* Both families is a view over the graph. The selected pair never creates a
   relationship, even if the two trees have no path between them. */
const dual = (() => {
  let config = { ids: [], depth: 4, layout: "vertical" },
    draft = [],
    sideBySide = null;
  const labels = {
    en: {
      title: "Both families",
      first: "First person",
      second: "Second person",
      intro: "Choose two people",
      hint: "Search in either language. Their families will appear together with the connections recorded in your tree.",
      change: "Change pair",
      show: "Show both families",
      clear: "Clear",
      swap: "Swap people",
      from: "Relative of",
      empty: "No matching names.",
      pick: "Select a person",
      new: "Start over",
      near: "The count includes the two people and extends up and down their family lines.",
      only: "No recorded path between these two people.",
      names: "Search English or Hebrew",
      use: "Use selected pair",
      fanHelp: "Each fan shows the known ancestors of one person.",
    },
    he: {
      title: "שתי המשפחות",
      first: "אדם ראשון",
      second: "אדם שני",
      intro: "בחירת שני אנשים",
      hint: "אפשר לחפש בשתי השפות. שתי המשפחות יוצגו יחד לפי הקשרים שתועדו בעץ.",
      change: "החלפת הצמד",
      show: "הצגת שתי המשפחות",
      clear: "ניקוי",
      swap: "החלפת סדר",
      from: "קרוב משפחה של",
      empty: "לא נמצאו שמות מתאימים.",
      pick: "בחירת אדם",
      new: "בחירה מחדש",
      near: "הספירה מתחילה בשני האנשים וממשיכה לדורות שמעליהם ומתחתיהם.",
      only: "אין קשר מתועד בין שני האנשים.",
      names: "חיפוש שם בעברית או באנגלית",
      use: "שימוש בצמד המסומן",
      fanHelp: "כל מניפה מראה את אבות המשפחה של אדם אחד.",
    },
  };
  const t = (k) => labels[pairView.code]?.[k] || labels.en[k];
  const valid = (ids) =>
    Array.isArray(ids) &&
    ids.length === 2 &&
    new Set(ids).size === 2 &&
    ids.every((id) => typeof id === "string" && p(id));
  const ready = () => valid(config.ids);
  const name = (id) => pairView.localName(p(id));
  const chosen = (id) => config.ids.includes(id);
  const first = () => config.ids[0];
  const heading = () =>
    ready()
      ? config.ids.map(name).join(pairView.code === "he" ? " · " : " & ")
      : t("title");
  const remember = () => {
    workspace.state.both = { ...config, ids: config.ids.slice() };
    workspace.saveState();
  };
  function restore() {
    const saved = workspace.state.both;
    if (
      saved &&
      valid(saved.ids) &&
      Number.isInteger(saved.depth) &&
      saved.depth >= 0 &&
      saved.depth <= 100 &&
      ["vertical", "side", "fan", "network"].includes(saved.layout)
    ) {
      config = {
        ids: saved.ids.slice(),
        depth: saved.depth,
        layout: saved.layout,
      };
    }
    const match = location.hash.match(
      /^#core\/([a-z0-9._-]+)\/([a-z0-9._-]+)$/i,
    );
    if (match && valid(match.slice(1))) {
      scope = "core";
      config.ids = match.slice(1);
      remember();
    }
    if (scope === "core" && ready()) lastPerson = first();
  }
  function seed(ids) {
    draft = [];
    if (valid(ids)) {
      config.ids = ids.slice();
      remember();
    }
    if (ready()) lastPerson = first();
  }
  function choose(ids) {
    if (!valid(ids)) return;
    if (dialog.open) dialog.close();
    pairView.clear();
    config.ids = ids.slice();
    draft = [];
    lastPerson = first();
    workspace.closeSheet();
    remember();
    history.replaceState(null, "", location.href.split("#")[0] + "#core");
    render("tree");
  }
  const slot = (id, i) =>
    `<button type="button" class="pair-slot" data-slot="${i}"><small>${t(i ? "second" : "first")}</small><strong>${id ? pictures.head(id) : ""}<bdi>${id ? esc(name(id)) : t("pick")}</bdi></strong></button>`;
  function picker(inDialog = false, at = 0) {
    let ids = inDialog ? config.ids.slice() : draft.slice(),
      index = at;
    const content = `<section class="family-chooser" data-copy>
      ${inDialog ? "" : `<div class="eyebrow">${t("title")}</div><h2>${t("intro")}</h2>`}
      <p class="muted">${t("hint")}</p>
      <div class="dual-slots"></div>
      <input type="search" dir="auto" class="dual-input" placeholder="${t("names")}" aria-label="${t("names")}" autocomplete="off">
      <div class="dual-options"></div>
      <div class="row between wrap dual-bottom"><button type="button" data-clear>${t("new")}</button><button type="button" class="primary" data-build>${t("show")}</button></div>
    </section>`;
    if (inDialog) openBox(t("change"), content);
    else {
      main.classList.remove("panel-on");
      main.innerHTML = content;
      scene = null;
    }
    const area = (inDialog ? dialog : main).querySelector(".family-chooser");
    const slots = area.querySelector(".dual-slots"),
      search = area.querySelector("input"),
      options = area.querySelector(".dual-options"),
      build = area.querySelector("[data-build]");
    const rows = g.people
      .map((q) => ({
        id: q.id,
        label: name(q.id),
        other: pairView.nameIn(q, pairView.code === "he" ? "en" : "he"),
        keys: pairView.searchNames(q),
        dates: ["born", "died"]
          .map((k) => pairView.dateIn(q, k))
          .filter(Boolean)
          .join(" – "),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, pairView.code));
    function choices() {
      const term = pairView.clean(search.value);
      options.innerHTML =
        rows
          .filter((q) => q.keys.some((k) => k.includes(term)))
          .map(
            (
              q,
            ) => `<button type="button" data-dual-id="${esc(q.id)}" aria-pressed="${ids.includes(q.id)}" ${ids[1 - index] === q.id ? "disabled" : ""}>
        ${pictures.head(q.id) || `<span class="monogram">${esc(q.label[0])}</span>`}<span><bdi>${esc(q.label)}</bdi><small>${[
          q.other !== q.label ? q.other : "",
          q.dates || pairView.translate(roleFor(q.id)),
        ]
          .filter(Boolean)
          .map((v) => "<bdi>" + esc(v) + "</bdi>")
          .join(
            " · ",
          )}</small></span>${ids.includes(q.id) ? "✓" : ""}</button>`,
          )
          .join("") || t("empty");
      options.scrollTop = 0;
    }
    function paint() {
      if (!inDialog) draft = ids.slice();
      slots.innerHTML =
        slot(ids[0], 0) +
        `<button type="button" data-swap aria-label="${t("swap")}" ${valid(ids) ? "" : "disabled"}>⇄</button>` +
        slot(ids[1], 1);
      slots
        .querySelector('[data-slot="' + index + '"]')
        .setAttribute("aria-pressed", "true");
      search.value = "";
      search.setAttribute(
        "aria-label",
        t(index ? "second" : "first") + " · " + t("names"),
      );
      build.disabled = !valid(ids);
      choices();
    }
    slots.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-swap")) ids.reverse();
      else index = Number(b.dataset.slot);
      paint();
      search.focus();
    };
    options.onclick = (e) => {
      const b = e.target.closest("[data-dual-id]");
      if (!b || b.disabled) return;
      ids[index] = b.dataset.dualId;
      if (!ids[1 - index]) index = 1 - index;
      paint();
      if (valid(ids)) build.focus({ preventScroll: true });
      else search.focus();
    };
    search.oninput = choices;
    search.onkeydown = (e) => {
      if (!e.isComposing && ["Enter", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const button = options.querySelector("button:not(:disabled)");
        if (e.key === "Enter") button?.click();
        else button?.focus();
      }
    };
    area.querySelector("[data-clear]").onclick = () => {
      ids = [];
      index = 0;
      paint();
      search.focus();
    };
    build.onclick = () => choose(ids);
    paint();
    if (inDialog) search.focus();
  }
  function role(id) {
    if (chosen(id)) return t(id === first() ? "first" : "second");
    const candidates = config.ids
      .map((who) => ({ who, path: pairView.route(id, who) }))
      .filter((r) => r.path)
      .sort((a, b) => a.path.steps.length - b.path.steps.length);
    const best = candidates[0];
    if (!best) return workspace.t("unlinked");
    const label =
      Kin.locale(pairView.code).term?.(best.path.relation) ||
      workspace.t("relative");
    return (
      (best.path.weak ? "? " : "") +
      label[0].toLocaleUpperCase() +
      label.slice(1) +
      " · " +
      name(best.who).split(" ")[0]
    );
  }
  // Walk each person's direct lines independently. Taking the union deduplicates
  // shared ancestors and children. The recorded route joins more distant pairs.
  function members(depth = config.depth) {
    const ids = new Set(config.ids);
    const links = g.relationships.filter(
      (r) => !["rejected", "disproved"].includes(r.status),
    );
    const graph = links.filter((r) => r.kind === "parent");
    for (const id of config.ids) {
      for (const [src, dest] of [
        ["to", "from"],
        ["from", "to"],
      ]) {
        const visited = new Set([id]);
        let frontier = new Set([id]);
        for (let i = 1; frontier.size && (!depth || i < depth); i++) {
          const next = new Set();
          for (const r of graph)
            if (frontier.has(r[src]) && !visited.has(r[dest])) {
              ids.add(r[dest]);
              visited.add(r[dest]);
              next.add(r[dest]);
            }
          frontier = next;
        }
      }
      if (depth !== 1)
        for (const [other] of kinship(
          {
            relationships: links.filter((r) =>
              ["parent", "sibling", "partner", "guardian"].includes(r.kind),
            ),
          },
          id,
        )) {
          ids.add(other);
        }
    }
    if (config.layout !== "fan")
      for (const id of pairView.route(...config.ids)?.ids || []) ids.add(id);
    return ids;
  }
  function fans(build) {
    const a = build(first()),
      b = build(config.ids[1]);
    const stacked = window.innerWidth < 740;
    const width = stacked ? Math.max(a.width, b.width) : a.width + b.width + 45;
    const height = stacked
      ? a.height + b.height + 45
      : Math.max(a.height, b.height);
    const offsets = [a, b].map((r, i) => [
      (stacked ? (width - r.width) / 2 : i ? a.width + 45 : 0) - r.left,
      (stacked ? (i ? a.height + 45 : 0) : (height - r.height) / 2) - r.top,
    ]);
    const translate = (r, i) =>
      `<g transform="translate(${offsets[i].join(" ")})">${r.body.slice(r.body.indexOf(">") + 1, -6)}</g>`;
    const nodes = [a, b].flatMap((r, i) =>
      r.d.nodes.map((n) => ({
        ...n,
        x: n.x + offsets[i][0],
        y: n.y + offsets[i][1],
      })),
    );
    const edge = (e) =>
      [a, b]
        .map((r, i) =>
          r.d
            .edge(e)
            .replace(
              /([ML])([-+.0-9e]+),([-+.0-9e]+)/g,
              (_, cmd, x, y) =>
                cmd + (+x + offsets[i][0]) + "," + (+y + offsets[i][1]),
            ),
        )
        .join(" ")
        .trim();
    sideBySide = !stacked;
    return {
      d: { nodes, lines: [], edge },
      ids: new Set([...a.ids, ...b.ids]),
      body: `<svg class="fan-svg lines" width="1" height="1" role="group" aria-label="${esc(heading())}">${translate(a, 0)}${translate(b, 1)}</svg>`,
      left: 0,
      top: 0,
      width,
      height,
    };
  }
  function frame(d, left, top) {
    if (config.layout === "fan") return;
    const centers = d.nodes.filter((n) => chosen(n.id));
    const dx = Math.abs(centers[0].x - centers[1].x),
      dy = Math.abs(centers[0].y - centers[1].y);
    const width = scene.clientWidth,
      height = scene.clientHeight - 55;
    const target = Math.min(
      0.83,
      (width - 30) / (dx + 225),
      (height - 24) / (dy + 155),
    );
    if (zoom >= target || zoom > 0.6) return;
    zoom = target;
    tx = width / 2 - ((centers[0].x + centers[1].x) / 2 - left) * zoom;
    ty = height / 2 - ((centers[0].y + centers[1].y) / 2 - top) * zoom;
    pose();
  }
  function draw() {
    if (!ready()) {
      picker();
      return;
    }
    workspace.renderPair(config);
  }
  const shortcut = () =>
    `<button type="button" class="change-two outline" data-pair-edit title="${t("change")}" aria-label="${t("change")}">${ico("people")}<span>${t("change")}</span></button>`;
  function panel(open) {
    if (!ready()) {
      main.classList.remove("panel-on");
      return;
    }
    const el = document.createElement("aside");
    el.id = "tree-panel";
    el.dataset.copy = "";
    el.hidden = !open;
    el.className = "pair-panel";
    const wt = workspace.t;
    let max = 1;
    const total = members(0).size;
    while (max < g.people.length && members(max).size < total) max++;
    if (config.layout === "fan") max = workspace.fanDepth(config.ids);
    const n = config.depth ? Math.min(config.depth, max) : 0;
    el.innerHTML = `<div class="panel-row"><span class="eyebrow">${t("title")}</span><button data-tool="toggle" aria-label="${wt("hide")}">×</button></div>
      ${config.ids.map(slot).join("")}
      <button class="outline edit-two" data-pair-edit>${t("change")} ⇄</button>
      <div class="panel-division"><div class="eyebrow">${wt("layout")}</div><div class="panel-layout">${["vertical", "side", "fan", "network"].map((k) => `<button data-two-layout="${k}" aria-pressed="${config.layout === k}">${workspace.icon(k)}${wt(k)}</button>`).join("")}</div></div>
      <div class="panel-division"><div class="eyebrow">${wt("generations")}</div><div class="panel-depth"><button data-depth="-1" aria-label="${wt("less")}" ${n === 1 || max === 1 ? "disabled" : ""}>−</button><b>${n === 1 ? wt("single") : n ? n + " " + wt("generations") : wt("all")}</b><button data-depth="1" aria-label="${wt("more")}" ${!n || n >= max ? "disabled" : ""}>＋</button></div>
      <p>${t(config.layout === "fan" ? "fanHelp" : "near")}</p>
      ${!pairView.route(...config.ids) ? `<p>${t("only")}</p>` : ""}</div>
      <div class="panel-links panel-division"><button data-depth="0">${wt("whole")} ${workspace.icon("vertical")}</button>
      <button data-center="${esc(g.root)}" data-home>${wt("back")} ↩</button></div>`;
    const shade = document.createElement("button");
    shade.className = "tree-shade";
    shade.dataset.tool = "toggle";
    shade.ariaLabel = wt("hide");
    main.append(el, shade);
    el.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-slot")) {
        picker(true, +b.dataset.slot);
        return;
      }
      if (b.dataset.twoLayout) {
        config.layout = b.dataset.twoLayout;
        workspace.closeSheet();
      } else if (b.hasAttribute("data-depth")) {
        const step = +b.dataset.depth;
        config.depth = step ? Math.min(max, Math.max(1, (n || max) + step)) : 0;
      } else return;
      remember();
      render("tree");
    };
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-pair-edit]")) picker(true);
  });
  window.addEventListener("resize", () => {
    if (
      scope === "core" &&
      view === "tree" &&
      ready() &&
      config.layout === "fan" &&
      sideBySide !== window.innerWidth >= 740
    )
      render();
  });
  return {
    restore,
    seed,
    chosen,
    first,
    roots: () => config.ids.slice(),
    heading,
    draw,
    role,
    members,
    frame,
    fans,
    panel,
    shortcut,
    ready,
  };
})();
