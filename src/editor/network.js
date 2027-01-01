// Use the same settled spring positions as the site. Native tree buttons keep
// comparison, keyboard navigation, photo cropping and branch selection intact.
const network = (() => {
  let index, rows;
  const t = (en, he) => (pairView.code === "he" ? he : en);
  function diagram(branch, ids) {
    const centers = new Set(scope === "core" ? dual.roots() : [branch.root]);
    const nodes = branch.people.map((q, i) => {
      const r = 12 * Math.sqrt(i + 1),
        angle = i * 2.399963;
      return {
        id: q.id,
        name: pairView.localName(q),
        q,
        degree: 0,
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        vx: 0,
        vy: 0,
        edges: [],
      };
    });
    index = new Map(nodes.map((n) => [n.id, n]));
    const lines = branch.relationships.map((link, i) => {
      const a = index.get(link.from),
        b = index.get(link.to);
      const line = { link, a, b, i, partner: link.kind === "partner" };
      for (const node of [a, b]) {
        node.degree++;
        node.edges.push(line);
      }
      return line;
    });
    FamilyTools.settleGraph(nodes, lines, 420);
    const scale = nodes.length > 100 ? 1.8 : 2.65;
    for (const n of nodes) {
      n.x *= scale;
      n.y *= scale;
    }
    const path = (a, b) => (a && b ? `M${a.x} ${a.y}L${b.x} ${b.y}` : "");
    const edge = (e) => path(index.get(e.from), index.get(e.to));
    const links = lines
      .map(
        ({ a, b, link, partner, i }) =>
          `<path data-line="${i}" data-evidence="${esc(link.status)}" data-ends="${esc(a.id + " " + b.id)}" class="net-edge ${partner ? "couple" : ""}" d="${path(a, b)}"/>`,
      )
      .join("");
    const spots = nodes
      .map((n) => {
        const size = Math.min(68, 38 + n.degree * 4);
        const photo = pictures.head(n.id, "network-photo");
        const initials = n.name
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => Array.from(s)[0])
          .join("");
        return `<button type="button" class="network-node ${centers.has(n.id) ? "net-center" : ""}" data-act="person:${esc(n.id)}" style="left:${n.x}px;top:${n.y}px;--diameter:${size}px" aria-label="${esc(n.name)}">${photo || `<bdi data-copy>${esc(initials)}</bdi>`}<span class="net-name" data-copy dir="auto">${esc(n.name)}</span></button>`;
      })
      .join("");
    rows = [...nodes].sort(
      (a, b) =>
        b.degree - a.degree || a.name.localeCompare(b.name, pairView.code),
    );
    const xs = nodes.map((n) => n.x),
      ys = nodes.map((n) => n.y);
    const left = Math.min(...xs) - 106,
      top = Math.min(...ys) - 76;
    return {
      d: { nodes, lines, edge },
      ids,
      layout: "network",
      left,
      top,
      width: Math.max(...xs) + 106 - left,
      height: Math.max(...ys) + 91 - top,
      body: `<svg class="lines" width="1" height="1" aria-hidden="true">${links}</svg>${spots}`,
    };
  }

  function labels() {
    if (!scene?.classList.contains("network")) return;
    const boxes = [];
    for (const node of rows) {
      if (!node.button) continue;
      const w = Math.min(180, 18 + node.name.length * 8) / Math.max(0.65, zoom);
      const x = node.x,
        y = node.y + Math.min(34, 19 + node.degree * 2);
      const blocked = (pos) =>
        boxes.some(
          ([a, b, r]) =>
            Math.abs(a - x) < (r + w) / 2 &&
            Math.abs(pos - b) < 28 / Math.max(0.65, zoom),
        );
      const above = node.y - (y - node.y) - 30;
      const flip = blocked(y);
      const hide = zoom < 0.24 || (flip && blocked(above) && rows.length > 14);
      node.button.classList.toggle("net-flip", flip && !hide);
      node.button.classList.toggle("compact", hide);
      if (!hide) boxes.push([x, flip ? above : y, w]);
    }
  }
  function bind() {
    for (const button of scene.querySelectorAll(".network-node"))
      index.get(button.dataset.kin).button = button;
    for (const line of scene.querySelectorAll("[data-line]")) {
      const n = index.get(line.dataset.ends.split(" ")[0]);
      n.edges.find((e) => e.i === +line.dataset.line).el = line;
    }
    labels();
    scene.moveNode = (button, dx, dy) => {
      const node = index.get(button.dataset.kin);
      node.x += dx / zoom;
      node.y += dy / zoom;
      button.style.left = node.x + "px";
      button.style.top = node.y + "px";
      for (const { a, b, el } of node.edges)
        el.setAttribute("d", `M${a.x} ${a.y}L${b.x} ${b.y}`);
      if (pairView.pair().length === 2) pairView.refreshRelationship();
      labels();
    };
  }
  function mount(panel) {
    if (!scene?.classList.contains("network")) return;
    const box = document.createElement("section");
    box.className = "panel-division network-directory";
    box.innerHTML = `<div class="eyebrow">${workspace.t("network")} · ${rows.length}</div>
    <p>${t("Drag a circle to move it. Gold lines join partners.", "גררו עיגול כדי להזיז אותו. קווים זהובים מחברים בני זוג.")}</p>
    <input type="search" dir="auto" aria-label="${workspace.t("network")}" placeholder="${workspace.t("choose")}"><div class="network-results"></div>`;
    panel.append(box);
    const input = box.querySelector("input"),
      list = box.querySelector(".network-results");
    input.oninput = () => {
      const term = pairView.clean(input.value);
      let result = "";
      for (const n of rows) {
        const match =
          !term || pairView.searchNames(n.q).some((k) => k.includes(term));
        n.button.classList.toggle("net-missing", !match);
        if (match)
          result += `<button type="button" data-locate="${esc(n.id)}"><bdi>${esc(n.name)}</bdi><small>${n.degree} ${t("links", "קשרים")}</small></button>`;
      }
      list.innerHTML = result || `<p>${t("No matches", "אין תוצאות")}</p>`;
    };
    list.onclick = (e) => {
      const id = e.target.closest("[data-locate]")?.dataset.locate;
      if (id) workspace.showPerson(id);
    };
    input.oninput();
  }
  return { diagram, bind, mount, labels };
})();
