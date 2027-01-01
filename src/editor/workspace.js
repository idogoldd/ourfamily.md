/* View choices stay in the browser. The family's recorded root never changes. */
const workspace = (() => {
  const mobile = matchMedia("(max-width: 850px)");
  let state = {
      id: "",
      layout: "vertical",
      depth: 4,
      closed: false,
      auto: false,
    },
    sheet = false,
    fanData = null;
  const words = {
    en: {
      center: "Center the tree on",
      here: "Center tree here",
      show: "Show in tree",
      expanded: "This view is temporarily expanded. Choose Reset to return.",
      my: "Centered tree",
      layout: "Layout",
      vertical: "Generations",
      side: "Sideways",
      fan: "Fan chart",
      network: "Connections",
      single: "1 generation",
      generations: "generations",
      whole: "Show all generations",
      back: "Return to my tree",
      open: "Tree settings",
      hide: "Hide settings",
      focus: "Center person",
      less: "Fewer generations",
      more: "More generations",
      hint: "The center person counts as the first generation.",
      fanHint:
        "Parents and earlier ancestors. A dashed edge marks an uncertain link.",
      none: "No parents recorded for this person.",
      all: "All generations",
      choose: "Search English or Hebrew",
      branch: "Zoom to a branch",
      auto: "Automatic with zoom",
      via: "Connected through family",
      relative: "Relative",
      unlinked: "No recorded path",
      near: "Co-parent",
      raised: "Raised {name}",
      raisedBy: "Raised by {name}",
      profile: "Open profile",
      people: "people",
      hidden:
        "Some branches exceed the display limit. Center on an ancestor to see more.",
    },
    he: {
      center: "מרכז העץ",
      here: "הצבה במרכז העץ",
      show: "הצגה בעץ",
      expanded: "התצוגה הורחבה זמנית. לחצו על איפוס כדי לחזור לתצוגה הקודמת.",
      my: "עץ ממוקד",
      layout: "תצוגה",
      vertical: "דורות",
      side: "לרוחב",
      fan: "מניפה",
      network: "קשרים",
      single: "דור אחד",
      generations: "דורות",
      whole: "הצגת כל הדורות",
      back: "חזרה לעץ שלי",
      open: "הגדרות העץ",
      hide: "הסתרת ההגדרות",
      focus: "במרכז העץ",
      less: "פחות דורות",
      more: "עוד דורות",
      hint: "האדם שבמרכז נחשב לדור הראשון.",
      fanHint: "הורים ודורות קודמים. קו מקווקו מסמן קשר לא ודאי.",
      none: "עדיין אין הורים רשומים לאדם הזה.",
      all: "כל הדורות",
      choose: "חיפוש בעברית או באנגלית",
      branch: "התמקדות בענף",
      auto: "התאמה אוטומטית להגדלה",
      via: "קשר דרך המשפחה",
      relative: "קרוב משפחה",
      unlinked: "אין מסלול מתועד",
      near: "הורה משותף",
      raised: "שותפות בגידול של {name}",
      raisedF: "גידלה את {name}",
      raisedM: "גידל את {name}",
      raisedBy: "בבית של {name}",
      raisedByF: "גדלה אצל {name}",
      raisedByM: "גדל אצל {name}",
      profile: "פתיחת כרטיס",
      people: "אנשים",
      hidden:
        "חלק מהענפים חורגים ממגבלת התצוגה. אפשר להתמקד באחד מאבות המשפחה כדי לראות עוד.",
    },
  };
  const t = (k) => words[pairView.code]?.[k] || words.en[k];
  const icons = {
    network:
      "M12 9a3 3 0 1 1 0-6a3 3 0 1 1 0 6M5 21a3 3 0 1 1 0-6a3 3 0 1 1 0 6M19 21a3 3 0 1 1 0-6a3 3 0 1 1 0 6M6.5 15L11 9M13 9L17.5 15M8 18H16",
    vertical: "M3 5h8v4H3zM14 5h7v4h-7zM7 15h10v4H7zM7 9v3h10V9M12 12v3",
    side: "M3 9h6v6H3zM15 3h6v6h-6zM15 15h6v6h-6zM9 12h3V6h3M12 12v6h3",
    fan: "M3 17a10 10 0 1 1 18 0L12 20zM12 20V3M12 20L5 7M12 20l7-13",
    panel: "M3 4H21V20H3ZM10 4V20M6 8H7M6 12H7",
  };
  const icon = (k) =>
    `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
  const centered = () => scope === "focus" || scope === "all";
  const root = () => (p(state.id) ? state.id : g.root || g.people[0]?.id);
  const name = () => pairView.localName(p(root()));
  const open = () => (mobile.matches ? sheet : !state.closed);
  // The next saved copy carries the view. Do not persist IDs in browser storage.
  function saveState() {
    start.viewSettings = structuredClone(state);
  }
  function restore() {
    try {
      const saved = start.viewSettings;
      if (
        saved &&
        p(saved.id) &&
        ["vertical", "side", "fan", "network"].includes(saved.layout) &&
        Number.isInteger(saved.depth) &&
        saved.depth >= 0
      )
        state = { ...state, ...saved };
    } catch {}
    state.id = root();
    lastPerson = state.id;
    if (location.hash !== "#core" && scope === "core")
      scope = state.depth === 0 && state.layout !== "fan" ? "all" : "focus";
    readLink();
  }
  function readLink() {
    // Restore the originating view without applying the focus route defaults
    // or saving the person being looked up as the user's new center.
    if (location.hash.startsWith("#show/")) {
      const [, target, center, branch] = location.hash.slice(1).split("/");
      if (p(target)) {
        const paired =
          branch === "core" &&
          state.both?.ids?.[0] === center &&
          p(state.both.ids[1]);
        if (!paired && p(center)) state.id = center;
        lastPerson = paired ? center : root();
        scope = paired
          ? "core"
          : branch &&
              branch !== "core" &&
              branches.some(([key]) => key === branch)
            ? branch
            : !state.depth && state.layout !== "fan"
              ? "all"
              : "focus";
        return;
      }
    }
    const match = location.hash.match(
      /^#(focus|fan|side|all)\/([A-Za-z0-9._-]+)$/,
    );
    if (match && p(match[2])) {
      state.id = match[2];
      lastPerson = state.id;
      state.layout =
        match[1] === "side" ? "side" : match[1] === "fan" ? "fan" : "vertical";
      state.depth = match[1] === "all" ? 0 : 4;
      state.auto = false;
      scope = match[1] === "all" ? "all" : "focus";
      saveState();
    } else if (scope === "all") {
      state.depth = 0;
      if (state.layout === "fan") state.layout = "vertical";
    } else if (scope === "focus" && !state.depth && state.layout !== "fan")
      scope = "all";
  }
  function header() {
    const title = document.querySelector("header .title h1");
    const ids =
      scope === "core" ? (dual.ready() ? dual.roots() : []) : [root()];
    if (ids.length)
      title.innerHTML = ids
        .map((id) => pairView.profileLink(id, pairView.localName(p(id))))
        .join(pairView.code === "he" ? " · " : " &amp; ");
    else title.textContent = dual.heading();
    title.title = title.textContent;
    const copyName = g.title;
    document.title = copyName
      ? copyName + " · " + title.textContent
      : title.textContent + " · " + pairView.translate("Family tree");
  }
  function refresh(clear = false) {
    if (clear) pairView.clear();
    if (dialog.open) dialog.close();
    scope = !state.depth && state.layout !== "fan" ? "all" : "focus";
    saveState();

    if (location.hash)
      history.replaceState(null, "", location.href.split("#")[0]);
    render("tree");
  }
  function changeCenter(id) {
    if (!p(id)) return;
    state.id = id;
    sheet = false;
    lastPerson = id;
    refresh(true);
  }
  function changeBranch(key) {
    if (key === "all") {
      state.depth = 0;
      state.auto = false;
      if (state.layout === "fan") state.layout = "vertical";
    }
    if (key === "focus" && !state.depth) {
      state.depth = 4;
      state.auto = false;
    }
    sheet = false;
    saveState();
  }
  // Describe upbringing without implying legal adoption or guardianship.
  function careRole(id, other) {
    const link = links(id).find(
      (r) =>
        r.kind === "guardian" &&
        relative(r, id) === other &&
        !["rejected", "disproved"].includes(r.status),
    );
    if (!link) return "";
    const key = link.from === id ? "raised" : "raisedBy";
    const suffix =
      { f: "F", female: "F", m: "M", male: "M" }[pairView.gender(p(id))] || "";
    const pattern = words[pairView.code]?.[key + suffix] || t(key);
    const name = pairView.localName(p(other)).trim().split(/\s+/)[0];
    return pattern.replace("{name}", () => name);
  }
  function relativeRole(id) {
    if (scope === "core") return dual.role(id);
    if (id === root()) return t("focus");
    const result = pairView.route(id, root());
    if (!result) return t("unlinked");
    const text = Kin.locale(pairView.code).term?.(result.relation);
    return (
      (result.weak ? "? " : "") +
      (text ? text[0].toLocaleUpperCase() + text.slice(1) : t("via"))
    );
  }
  function neighborhood(depth) {
    if (!depth) return new Set(g.people.map((q) => q.id));
    const ids = new Set([root()]),
      links = g.relationships.filter(
        (r) => !["rejected", "disproved"].includes(r.status),
      );
    // Each outward step crosses one parent/child generation. Add immediate
    // siblings and partners without traversing unrelated in-law branches.
    if (depth > 1)
      for (const link of links)
        if (link.kind === "partner" && [link.from, link.to].includes(root()))
          ids.add(relative(link, root()));
    let frontier = new Set(ids);
    for (let i = 1; i < depth && frontier.size; i++) {
      const more = new Set();
      for (const r of links) {
        if (!["parent", "guardian", "sibling"].includes(r.kind)) continue;
        for (const [a, b] of [
          [r.from, r.to],
          [r.to, r.from],
        ])
          if (frontier.has(a) && !ids.has(b)) more.add(b);
      }
      for (const id of more) ids.add(id);
      frontier = more;
    }
    const base = new Set(ids),
      direct = kinship(g, root());
    for (const r of links)
      if (r.kind === "partner") {
        if (base.has(r.from)) ids.add(r.to);
        if (base.has(r.to)) ids.add(r.from);
      }
    if (depth > 1)
      for (const [id, role] of direct)
        if (
          !["cousin", "Aunt or uncle", "Niece or nephew"].includes(role.title)
        )
          ids.add(id);
    return ids;
  }
  function card(n, ids) {
    const q = p(n.id),
      text = pairView.localName(q),
      isRoot = scope === "core" ? dual.chosen(n.id) : n.id === root(),
      care =
        !isRoot &&
        links(n.id).find(
          (r) =>
            r.kind === "guardian" &&
            ids.has(relative(r, n.id)) &&
            (r.from === n.id ||
              (scope === "core" ? dual.chosen(r.from) : r.from === root())) &&
            !["rejected", "disproved"].includes(r.status),
        ),
      role =
        (care && careRole(n.id, relative(care, n.id))) || relativeRole(n.id),
      other = pairView.secondary(q);
    const photo = pictures.avatar(q.id);
    const via = n.via
      ? `<button class="via-person" style="left:${n.x}px;top:${n.y + 46}px" data-center="${esc(n.via.id)}">${esc(pairView.translate(n.via.label))} · ${esc(pairView.localName(p(n.via.id)))}</button>`
      : "";
    return `<button type="button" class="node dynamic-node ${isRoot ? "root-node" : ""} ${unnamed(q) ? "placeholder" : ""}" data-act="person:${esc(n.id)}" style="left:${n.x}px;top:${n.y}px;--tone:${color(q.id)}">
      ${photo ? `<img ${faceTools.attr(photo, q.id)} alt="">` : ""}<span class="role" data-copy>${esc(role)}</span><strong dir="auto" style="font-size:${text.length > 21 ? 14 : text.length > 15 ? 17 : 20}px">${esc(text)}</strong>${other ? `<span class="alt" dir="auto" data-copy>${esc(other)}</span>` : ""}</button>${state.layout === "side" ? "" : via}`;
  }
  // A lookup outside the visible generations adds just its connecting path
  // to this render. Never change the saved depth, layout, pair, or graph.
  let preview = "";
  function showPerson(id) {
    if (!p(id)) return;
    if (dialog.open) dialog.close();
    sheet = false;
    if (view !== "tree" || (scope === "core" && !dual.ready())) {
      if (scope === "core" && !dual.ready()) scope = "focus";
      if (
        ["#list", "#stories", "#records", "#pictures"].includes(location.hash)
      ) {
        history.replaceState(null, "", location.href.split("#")[0]);
      }
      render("tree");
    } else if (mobile.matches) setOpen();
    if (pairView.reveal(id)) return;
    const previous = main.querySelector("#tree")?.dataset.returnScope || scope;
    if (!centered() && scope !== "core") scope = "focus";
    preview = id;
    try {
      render("tree");
    } finally {
      preview = "";
    }
    scene.dataset.returnScope = previous;
    if (!pairView.reveal(id)) return;
    notify(t("expanded"));
  }
  function resetPreview() {
    const previous = main.querySelector("#tree")?.dataset.returnScope;
    if (!previous) return;
    scope = previous;
    render("tree");
  }
  function diagram() {
    fanData = null;
    if (state.layout === "fan") {
      const fan = scope === "core" ? dual.fans(fanDiagram) : fanDiagram();
      if (!preview || fan.ids.has(preview)) return fan;
      // A spouse or descendant can't be placed in an ancestor sector.
      // Use cards for this lookup, preserving the user's fan settings.
    }
    const ids = scope === "core" ? dual.members() : neighborhood(state.depth);
    if (preview) {
      const centers = scope === "core" ? dual.roots() : [root()];
      const paths = centers
        .map((id) => pairView.route(id, preview)?.ids)
        .filter(Boolean);
      for (const id of paths.sort((a, b) => a.length - b.length)[0] || [
        preview,
      ])
        ids.add(id);
    }
    const branch = {
      ...g,
      root: scope === "core" ? dual.first() : root(),
      people: g.people.filter((q) => ids.has(q.id)),
      relationships: g.relationships.filter(
        (r) =>
          ids.has(r.from) &&
          ids.has(r.to) &&
          !["rejected", "disproved"].includes(r.status),
      ),
    };
    if (state.layout === "network") return network.diagram(branch, ids);
    const d = layout(branch, branch.root),
      side = state.layout === "side";
    if (side) {
      // Same SVG paths and relationship highlights, with upright cards.
      // Transform the actual path coordinates, keeping stroke widths uniform.
      const rotate = (path) =>
        path.replace(/([MHVCQL])([^MHVCQL]*)/g, (_, cmd, values) => {
          const nums = values.trim().split(/[ ,]+/).map(Number);
          if (cmd === "H") return "V" + nums[0] * 0.59 + " ";
          if (cmd === "V") return "H" + nums[0] * 2.24 + " ";
          const result = [];
          for (let i = 0; i < nums.length; i += 2)
            result.push(nums[i + 1] * 2.24, nums[i] * 0.59);
          return cmd + result.join(" ") + " ";
        });
      const draw = Kin.routes.geometry(d);
      for (const line of d.lines)
        for (const part of line.parts) part.path = rotate(part.path);
      d.edge = (e) => rotate(draw(e));
      d.nodes = d.nodes.map((n) => ({ ...n, x: n.y * 2.24, y: n.x * 0.59 }));
    }
    const xs = d.nodes.map((n) => n.x),
      ys = d.nodes.map((n) => n.y),
      left = Math.min(...xs) - 124,
      top = Math.min(...ys) - 92;
    const lines = d.lines
      .map((l) =>
        l.parts
          .map(
            (t) =>
              `<path d="${t.path}" stroke="${color(l.members.at(-1))}" ${l.care ? `data-care="${esc(l.routes[0].id)}"` : ""} stroke-opacity=".72" stroke-width="2.4" fill="none" stroke-linejoin="round" ${t.weak ? 'stroke-dasharray="6 6"' : ""}></path>`,
          )
          .join(""),
      )
      .join("");
    const route = d.edge || Kin.routes.geometry(d);
    const marks = branch.relationships
      .map((link) => {
        const path = route({ ...link, link });
        return path
          ? `<path data-evidence="${esc(link.status)}" class="evidence-route" fill="none" d="${path}"/>`
          : "";
      })
      .join("");
    const svg = `<svg class="lines ${side ? "side-lines" : ""}" width="1" height="1" aria-hidden="true">${lines}${marks}</svg>`;
    return {
      d,
      ids,
      layout: side ? "side" : "vertical",
      body: svg + d.nodes.map((n) => card(n, ids)).join(""),
      left,
      top,
      width: Math.max(...xs) + 124 - left,
      height: Math.max(...ys) + 86 - top,
    };
  }
  function renderDiagram() {
    const {
      d,
      ids,
      body,
      left,
      top,
      width,
      height,
      layout = "fan",
    } = diagram();
    w = width;
    h = height;
    main.innerHTML = `<div id="tree" class="explore-tree ${layout}"><div id="map"><div style="position:absolute;left:${-left}px;top:${-top}px">${body}</div></div><div class="row controls">${action("minus", "", "minus", "", "Zoom out")}${action("fit", "Fit tree", "fit")}${action("plus", "", "plus", "", "Zoom in")}</div><div class="treehint">${ids.size} ${t("people")}</div></div>`;
    scene = $("#tree");
    pairView.init(d, ids);
    bindScene();
    if (layout === "network") return network.bind();
    if (scope === "core") return dual.frame(d, left, top);
    if (layout !== "fan" && zoom < 0.67) {
      const center = d.nodes.find((n) => n.id === root());
      zoom = mobile.matches ? 0.76 : 0.85;
      let { x, y } = center;
      // Keep the child and both kinds of links in view on first opening.
      const care = d.lines.find((l) => l.care && l.members.includes(center.id));
      if (care) {
        const child = care.members[1];
        const family = new Set([
          child,
          ...parents(child),
          ...d.lines
            .filter((l) => l.care && l.members[1] === child)
            .map((l) => l.members[0]),
        ]);
        const group = d.nodes.filter((n) => family.has(n.id));
        const xs = group.map((n) => n.x),
          ys = group.map((n) => n.y);
        const width = scene.clientWidth,
          height = scene.clientHeight - 55;
        const dx = Math.max(...xs) - Math.min(...xs),
          dy = Math.max(...ys) - Math.min(...ys);
        zoom = Math.min(
          zoom,
          Math.max(0.28, Math.min(width / (dx + 246), height / (dy + 152))),
        );
        const adjust = (v, coords, margin, size) =>
          Math.min(
            Math.min(...coords) + size / (2 * zoom) - margin,
            Math.max(v, Math.max(...coords) - size / (2 * zoom) + margin),
          );
        x = adjust(x, xs, 123, width);
        y = adjust(y, ys, 71, height);
      }
      tx = scene.clientWidth / 2 - (x - left) * zoom;
      ty = (scene.clientHeight - 55) / 2 - (y - top) * zoom;
      pose();
    }
  }
  let depthCache;
  function maxDepth() {
    if (depthCache?.g === g && depthCache.id === root()) return depthCache.n;
    let ids = neighborhood(1),
      n = 1;
    while (n < g.people.length) {
      const next = neighborhood(n + 1);
      if (next.size === ids.size && n > 1) break;
      ids = next;
      n++;
    }
    depthCache = { g, id: root(), n };
    return n;
  }
  function mount() {
    if (view !== "tree") {
      main.classList.remove("panel-on");
      return;
    }
    if (scope === "core") return dual.panel(open(), toggle);
    const fan = centered() && state.layout === "fan";
    const max = fan ? fanData.depth + 1 : maxDepth();
    const depth = state.depth ? Math.min(state.depth, max) : 0;
    const initials = name()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0])
      .join("");
    const branches = fan
      ? fanData.sectors.filter(
          (s) =>
            s.depth === 2 &&
            fanData.sectors.some(
              (a) => a.depth > 2 && a.path.startsWith(s.path),
            ),
        )
      : [];
    const panel = document.createElement("aside");
    panel.id = "tree-panel";
    panel.setAttribute("aria-label", t("open"));
    panel.dataset.copy = "";
    panel.innerHTML = `<div class="panel-row"><span class="eyebrow">${t("center")}</span><button data-tool="toggle" aria-label="${t("hide")}" title="${t("hide")}">×</button></div>
    <button class="panel-person" data-tool="pick">${pictures.head(root()) || "<i>" + esc(initials) + "</i>"}<bdi>${esc(name())}</bdi>⌄</button>
    <div class="tree-search"><input type="search" dir="auto" autocomplete="off" placeholder="${t("choose")}" aria-label="${t("center")}"><div class="tree-matches" hidden></div></div>
    <div class="panel-division"><div class="eyebrow">${t("layout")}</div><div class="panel-layout">${["vertical", "side", "fan", "network"].map((k) => `<button data-layout="${k}" aria-pressed="${centered() && state.layout === k}">${icon(k)}${t(k)}</button>`).join("")}</div></div>
    <div class="panel-division"><div class="eyebrow">${t("generations")}</div>
    <div class="panel-depth"><button data-tool="less" aria-label="${t("less")}" ${depth === 1 || max === 1 ? "disabled" : ""}>−</button><b aria-live="polite">${depth === 1 ? t("single") : depth ? depth + " " + t("generations") : t("all")}</b><button data-tool="more" aria-label="${t("more")}" ${!depth || depth >= max ? "disabled" : ""}>＋</button></div>
    <p>${fan ? (max === 1 ? t("none") : t("fanHint")) : t("hint")}</p>
    ${fan && max > 2 ? `<label class="auto-depth"><input type="checkbox" ${state.auto ? "checked" : ""}>${t("auto")}</label>` : ""}
    ${fan && fanData.truncated ? `<p>${t("hidden")}</p>` : ""}</div>
    <div class="panel-division panel-links">
    <button data-tool="all">${t("whole")} ${icon("vertical")}</button>
    <button data-center="${esc(g.root)}" data-home>${t("back")} ↩</button></div>
    ${branches.length ? `<div class="panel-division panel-links"><div class="eyebrow">${t("branch")}</div>${branches.map((s) => `<button data-zoom="${s.path}">${esc(pairView.localName(s.person))} ⤢</button>`).join("")}</div>` : ""}`;
    main.append(panel);
    const shade = document.createElement("button");
    shade.className = "tree-shade";
    shade.dataset.tool = "toggle";
    shade.ariaLabel = t("hide");
    main.append(shade);
    const input = panel.querySelector("input[type=search]"),
      results = panel.querySelector(".tree-matches");
    function suggest() {
      const term = pairView.clean(input.value);
      const rows = g.people
        .filter((q) => pairView.searchNames(q).some((s) => s.includes(term)))
        .sort((a, b) =>
          pairView
            .localName(a)
            .localeCompare(pairView.localName(b), pairView.code),
        );
      results.hidden = false;
      results.innerHTML =
        rows
          .map(
            (q) =>
              `<button data-center="${esc(q.id)}" aria-pressed="${root() === q.id}"><bdi>${esc(pairView.localName(q))}</bdi><small>${esc([pairView.nameIn(q, pairView.code === "he" ? "en" : "he"), q.born, q.died].filter(Boolean).join(" · "))}</small></button>`,
          )
          .join("") || esc(pairView.translate("No matching names."));
    }
    input.onfocus = input.oninput = suggest;
    panel.querySelector(".tree-search").onfocusout = (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) results.hidden = true;
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        const first = results.querySelector("button");
        if (e.key === "Enter") first?.click();
        else first?.focus();
      }
    };
    panel.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (!results.hidden) {
          results.hidden = true;
          input.blur();
        } else toggle();
      }
    };
    panel
      .querySelector(".auto-depth input")
      ?.addEventListener("change", (e) => {
        state.auto = e.target.checked;
        if (state.auto) state.depth = 0;
        refresh();
      });
    panel.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.layout) {
        if (
          b.dataset.layout === "fan" &&
          state.layout !== "fan" &&
          !state.depth
        )
          state.depth = 4;
        state.layout = b.dataset.layout;
        sheet = false;
        refresh();
      }
      if (b.dataset.zoom) {
        const path = b.dataset.zoom;
        state.depth = 0;
        state.auto = false;
        sheet = false;
        refresh();
        zoomBranch(path);
      }
      const k = b.dataset.tool;
      if (k === "pick") {
        input.focus();
        suggest();
      }
      if (["less", "more", "all"].includes(k)) {
        state.auto = false;
        state.depth =
          k === "all"
            ? 0
            : Math.min(
                max,
                Math.max(1, (depth || max) + (k === "less" ? -1 : 1)),
              );
        const scroll = panel.scrollTop;
        refresh();
        $("#tree-panel").scrollTop = scroll;
      }
    };
    setOpen();
  }
  function setOpen() {
    main.classList.toggle(
      "panel-on",
      open() && (scope !== "core" || dual.ready()),
    );
    const button = $("#tree-panel");
    if (button) button.hidden = !open();
    const tool = main.querySelector(".panel-toggle");
    if (tool) {
      tool.setAttribute("aria-expanded", String(open()));
      tool.title = tool.ariaLabel = t(open() ? "hide" : "open");
    }
  }
  function toggle() {
    const width = scene?.clientWidth;
    if (mobile.matches) sheet = !sheet;
    else {
      state.closed = !state.closed;
      saveState();
    }
    setOpen();
    if ($("#map")) {
      if (!mobile.matches && centered() && state.layout === "fan") fit();
      else {
        tx += (scene.clientWidth - width) / 2;
        pose();
      }
    }
  }
  function bar() {
    const toggle = `<button class="panel-toggle" data-tool="toggle" aria-controls="tree-panel" title="${t(open() ? "hide" : "open")}" aria-label="${t(open() ? "hide" : "open")}" aria-expanded="${open()}">${icon("panel")}</button>`;
    return toggle;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tool],[data-center],[data-show-tree]");
    if (!b) return;
    if (b.dataset.tool === "toggle") toggle();
    if (b.dataset.showTree) showPerson(b.dataset.showTree);
    if (b.dataset.center) {
      if (b.hasAttribute("data-home")) {
        state.depth = 4;
        state.auto = false;
      }
      changeCenter(b.dataset.center);
    }
  });
  mobile.onchange = () => {
    sheet = false;
    if (view === "tree") setOpen();
  };
  function prepare() {
    main.classList.toggle("panel-on", view === "tree" && open());
  }

  // Local Atlas geometry, adapted from atlas-src/web/fan.tsx
  const rad = Math.PI / 180;
  const core = 74;
  const ring = 112;
  const point = (r, a) => [r * Math.sin(a * rad), -r * Math.cos(a * rad)];
  const palette = ["#f0d7b8", "#f4e3ba", "#bad9c3", "#c1dce0"];
  function fanLayout(g, focus, portrait = false) {
    const spread = portrait ? 151 : 126;
    const people = new Map(g.people.map((p) => [p.id, p]));
    const parents = new Map();
    for (const r of g.relationships) {
      if (r.kind !== "parent" || !people.has(r.from)) continue;
      const list = parents.get(r.to) ?? [];
      if (!list.some((a) => a.from === r.from)) list.push(r);
      parents.set(r.to, list);
    }
    const sectors = [];
    let depth = 0,
      truncated = false;
    function visit(child, seen, branch) {
      if (sectors.length >= 2048) {
        truncated = true;
        return;
      }
      sectors.push(child);
      depth = Math.max(child.depth, depth);
      const links = parents.get(child.person.id) ?? [];
      if (!links.length) return;
      const angle =
        (child.end - child.start) /
        Math.max(child.depth < 5 ? 2 : 1, links.length);
      links.forEach((r, i) => {
        if (seen.has(r.from)) return;
        const person = people.get(r.from);
        const family =
          child.depth === 0 ? i * 2 : child.depth === 1 ? branch + i : branch;
        const color =
          child.depth === 0
            ? ["#efd2b3", "#b8d7bf"][i % 2]
            : palette[family % palette.length];
        visit(
          {
            path: child.path + i + "/",
            person,
            depth: child.depth + 1,
            start: child.start + i * angle,
            end: child.start + (i + 1) * angle,
            color,
            uncertain: tentative(r) || tentative(person),
            confidence: r.status || "",
          },
          new Set([...seen, r.from]),
          family,
        );
      });
    }
    const root = people.get(focus);
    if (root)
      visit(
        {
          path: "/",
          person: root,
          depth: 0,
          start: -spread,
          end: spread,
          color: "var(--paper)",
          uncertain: tentative(root),
        },
        new Set([focus]),
        0,
      );
    const radius = core + ring * depth;
    const bottom = Math.max(core, point(radius, spread)[1]);
    return {
      sectors,
      depth,
      radius,
      bottom,
      truncated,
      portrait,
    };
  }
  function fanBounds(sectors, path = "/") {
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (const s of sectors) {
      if (!s.path.startsWith(path)) continue;
      if (!s.depth) {
        left = top = -core;
        right = bottom = core;
        continue;
      }
      const outer = core + s.depth * ring;
      for (const a of [s.start, s.end, -90, 0, 90]) {
        if (a < s.start || a > s.end) continue;
        for (const r of [outer - ring, outer]) {
          const [x, y] = point(r, a);
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
    return {
      left,
      right,
      top,
      bottom,
    };
  }
  function wedge(
    { start: a, end: b, depth },
    thickness = ring,
    outer = core + ring * depth,
  ) {
    const inner = outer - thickness;
    return `M${point(inner, a)} L${point(outer, a)} A${outer},${outer} 0 0 1 ${point(outer, b)} L${point(inner, b)} A${inner},${inner} 0 0 0 ${point(inner, a)}Z`;
  }

  function fanDiagram(id = root()) {
    fanData = fanLayout(g, id, mobile.matches);
    const requested =
      preview && fanData.sectors.find((s) => s.person.id === preview);
    const depth =
      requested && state.depth
        ? Math.max(state.depth, requested.depth + 1)
        : state.depth;
    const sectors = fanData.sectors.filter((s) => !depth || s.depth < depth),
      ids = new Set(sectors.map((s) => s.person.id));
    const bounds = fanBounds(sectors),
      left = bounds.left - 9,
      top = bounds.top - 9;
    const nodes = [],
      lines = [],
      gates = new Map();
    const content = sectors
      .map((s) => {
        const q = s.person,
          r = s.depth ? core + ring * (s.depth - 0.5) : 0,
          mid = (s.start + s.end) / 2;
        const [x, y] = point(r, mid);
        nodes.push({ id: q.id, x, y });
        const label = pairView.localName(q),
          parts = label.split(" ");
        const text =
          parts.length < 3 ? parts : [parts[0], parts.slice(1).join(" ")];
        const narrow = s.depth ? Math.max(3, r * rad * (s.end - s.start)) : 160;
        const angle = narrow < 126 ? (mid > 0 ? mid - 90 : mid + 90) : 0;
        const size = Math.max(
          2,
          Math.min(
            s.depth ? 19 : 22,
            (s.depth ? 94 : 126) /
              (Math.max(...text.map((t) => t.length)) * 0.57),
            narrow / (text.length * 1.35),
          ),
        );
        const portrait = narrow > 105 && pictures.avatar(q.id);
        const photo = portrait
          ? `<image x="-17" y="-42" width="34" height="34" ${faceTools.attr(portrait, q.id, true)} preserveAspectRatio="xMidYMid slice"/>`
          : "";
        if (s.depth) {
          const parent = sectors.find(
            (a) => s.path === a.path + s.path.split("/").at(-2) + "/",
          );
          const border = core + ring * (s.depth - 1);
          if (parent)
            gates.set(
              [q.id, parent.person.id].sort().join(","),
              `M${point(border - 11, mid)}L${point(border + 11, mid)}`,
            );
        }
        const shape = s.depth
          ? `<path d="${wedge(s)}" fill="${s.color}"/>`
          : `<circle r="${core}" fill="#193f36"/>`;
        return `<g data-act="person:${esc(q.id)}" tabindex="0" role="button" aria-label="${esc(label)}" data-band="${s.depth}" data-evidence="${esc(s.confidence || q.status)}" class="fan-person ${s.uncertain ? "uncertain" : ""}"><title>${esc(label + " · " + relativeRole(q.id))}</title>${shape}<g transform="translate(${x} ${y}) rotate(${angle})" text-anchor="middle" pointer-events="none">${photo}${text.map((line, i) => `<text data-copy direction="${isHe(label) ? "rtl" : "ltr"}" y="${(i - (text.length - 1) / 2) * size * 1.1 + size * 0.33 + (photo ? 18 : 0)}" font-size="${size}">${esc(line)}</text>`).join("")}</g></g>`;
      })
      .join("");
    const edge = (e) => gates.get([e.from, e.to].sort().join(",")) || "";
    const body = `<svg class="fan-svg lines" width="1" height="1" role="group" aria-label="${t("fan")}">${content}</svg>`;
    return {
      d: { nodes, lines, edge },
      ids,
      body,
      left,
      top,
      width: bounds.right - left + 9,
      height: bounds.bottom - top + 9,
    };
  }
  function zoomBranch(path) {
    const bounds = fanBounds(fanData.sectors, path),
      origin = $("#map").firstElementChild.style;
    zoom = Math.min(
      3,
      (scene.clientWidth - 35) / (bounds.right - bounds.left),
      (scene.clientHeight - 85) / (bounds.bottom - bounds.top),
    );
    tx =
      scene.clientWidth / 2 -
      ((bounds.left + bounds.right) / 2 + parseFloat(origin.left)) * zoom;
    ty =
      (scene.clientHeight - 55) / 2 -
      ((bounds.top + bounds.bottom) / 2 + parseFloat(origin.top)) * zoom;
    pose();
  }
  function adapt() {
    if (!state.auto || !centered() || state.layout !== "fan" || !fanData)
      return;
    const depth = Math.max(
      2,
      Math.min(
        fanData.depth,
        Math.floor(Math.log2(Math.max(0.01, zoom) / 0.28) * 1.95) + 2,
      ),
    );
    for (const n of main.querySelectorAll("[data-band]")) {
      const hidden = +n.dataset.band > depth && !n.hasAttribute("data-order");
      n.style.opacity = hidden ? ".16" : "";
      n.querySelector("g").style.visibility = hidden ? "hidden" : "";
    }
    const label = main.querySelector(".panel-depth b");
    if (label)
      label.textContent =
        Math.min(depth + 1, fanData.depth + 1) + " " + t("generations");
  }
  // Pointer and keyboard previews do not modify the pair being compared.
  function trace(id) {
    const roles = id ? kinship(g, id) : null;
    for (const item of main.querySelectorAll("[data-kin]")) {
      const same = id === item.dataset.kin,
        role = roles?.get(item.dataset.kin);
      item.classList.toggle("kin-muted", !!id && !same && !role);
      item.classList.toggle("kin-near", !!role);
      item.classList.toggle("kin-hover", same);
      const slot = item.querySelector(".role");
      if (slot) {
        if (!role && slot.hasAttribute("data-was")) {
          slot.textContent = slot.dataset.was;
          delete slot.dataset.was;
        }
        if (role) {
          slot.dataset.was ??= slot.textContent;
          const str = role.title[0].toUpperCase() + role.title.slice(1);
          slot.textContent =
            (str === "Co-parent"
              ? t("near")
              : (["Guardian", "Ward"].includes(str) &&
                  careRole(item.dataset.kin, id)) ||
                pairView.translate(str)) + (role.weak ? " ?" : "");
        }
      }
    }
  }
  let press,
    timer,
    block = false;
  const hit = (e) => e.target.closest?.("[data-kin]")?.dataset.kin;
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "mouse" && !e.buttons && hit(e) && !dialog.open)
      trace(hit(e));
  });
  document.addEventListener("pointerout", (e) => {
    if (
      e.pointerType === "mouse" &&
      hit(e) &&
      e.relatedTarget?.closest?.("[data-kin]")?.dataset.kin !== hit(e)
    )
      trace();
  });
  document.addEventListener("focusin", (e) => {
    if (hit(e) && e.target.matches(":focus-visible")) trace(hit(e));
  });
  document.addEventListener("focusout", (e) => {
    if (hit(e)) trace();
  });
  function cancel() {
    clearTimeout(timer);
    if (press && block) trace();
    press = null;
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      cancel();
      block = false;
      const id = hit(e);
      if (!id || e.pointerType === "mouse") return;
      press = e;
      timer = setTimeout(() => {
        trace(id);
        block = true;
      }, 450);
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (
        press &&
        Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 7
      )
        cancel();
    },
    true,
  );
  for (const name of ["pointerup", "pointercancel"])
    document.addEventListener(name, cancel, true);
  document.addEventListener(
    "click",
    (e) => {
      if (block && hit(e)) {
        block = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  document.addEventListener("contextmenu", (e) => {
    if (press && hit(e)) e.preventDefault();
  });
  return {
    t,
    relativeRole,
    careRole,
    prepare,
    restore,
    readLink,
    header,
    renderDiagram,
    icon,
    saveState,
    showPerson,
    resetPreview,
    closeSheet() {
      sheet = false;
    },
    fanDepth: (ids) =>
      1 + Math.max(...ids.map((id) => fanLayout(g, id, mobile.matches).depth)),
    renderPair(config) {
      const saved = state;
      state = {
        ...state,
        layout: config.layout,
        depth: config.depth,
        auto: false,
      };
      try {
        renderDiagram();
      } finally {
        state = saved;
      }
    },
    centered,
    mount,
    changeBranch,
    adapt,
    bar,
    root,
    get state() {
      return state;
    },
  };
})();
