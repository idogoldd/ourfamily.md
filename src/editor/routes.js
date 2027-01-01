/* SVG helpers. A line may describe a whole group of siblings. Keep per-edge
   geometry as well, so selecting one child never colors the other forks. */
(function (K) {
  function track(
    parent,
    child,
    pair,
    base,
    start,
    top,
    join,
    mid,
    x,
    only,
    outer,
    radius,
  ) {
    const path = pair ? `M${parent.x} ${top} H${x} V${join}` : base;
    if (only) return path + " " + only;
    const sign = Math.sign(child.x - x),
      bend = outer ? radius : 0;
    const r = Math.min(radius, Math.abs(child.x - x) - bend);
    return (
      path +
      ` M${x} ${join} V${mid - bend} Q${x} ${mid} ${x + sign * bend} ${mid} H${child.x - sign * r} Q${child.x} ${mid} ${child.x} ${mid + r} V${child.y - 44}`
    );
  }
  // Old hand-drawn diagrams use absolute M/H/V tracks. Split these tracks
  // at intersections and search their actual geometry, stopping at cards.
  function grid(lines, nodes) {
    const segments = [],
      gallery = new Map(),
      key = (x, y) => x + "," + y;
    const stops = new Set(nodes.map((n) => key(n.x, n.y)));
    for (const l of lines)
      for (const { path } of l.parts) {
        if (/[a-zA-GI-LN-UW-Z]/.test(path)) continue;
        let x, y;
        for (const token of path.matchAll(
          /([MHV])\s*(-?\d+(?:\.\d+)?)(?:[ ,]+(-?\d+(?:\.\d+)?))?/g,
        )) {
          const [, op, value, y2] = token;
          const u = op === "V" ? x : +value,
            v = op === "M" ? +y2 : op === "V" ? +value : y;
          if (op !== "M" && Number.isFinite(x + y))
            segments.push({
              h: y === v,
              l: Math.min(x, u),
              r: Math.max(x, u),
              t: Math.min(y, v),
              b: Math.max(y, v),
            });
          x = u;
          y = v;
        }
      }
    const add = (a, b, w) => {
      if (!gallery.has(a)) gallery.set(a, []);
      gallery.get(a).push([b, w]);
    };
    const points = nodes.map((n) => [n.x, n.y]);
    for (const a of segments) {
      points.push([a.l, a.t], [a.r, a.b]);
      if (a.h)
        for (const b of segments)
          if (!b.h && b.l >= a.l && b.l <= a.r && a.t >= b.t && a.t <= b.b)
            points.push([b.l, a.t]);
    }
    for (const a of segments) {
      const on = points
        .filter(([x, y]) => x >= a.l && x <= a.r && y >= a.t && y <= a.b)
        .sort(([x, y], [u, v]) => x - u || y - v);
      for (let i = 1; i < on.length; i++) {
        const s = on[i - 1],
          e = on[i],
          d = Math.abs(e[0] - s[0]) + Math.abs(e[1] - s[1]);
        if (!d) continue;
        add(key(...s), key(...e), d);
        add(key(...e), key(...s), d);
      }
    }
    return (a, b) => {
      const start = key(a.x, a.y),
        end = key(b.x, b.y);
      const q = new Set([start]),
        dist = new Map([[start, 0]]),
        prev = new Map();
      while (q.size) {
        let u;
        for (const k of q) if (!u || dist.get(k) < dist.get(u)) u = k;
        if (u === end) break;
        q.delete(u);
        for (const [to, weight] of gallery.get(u) || []) {
          if (to !== end && stops.has(to)) continue;
          const d = dist.get(u) + weight;
          if (d < (dist.get(to) ?? Infinity)) {
            dist.set(to, d);
            q.add(to);
            prev.set(to, u);
          }
        }
      }
      if (!prev.has(end)) return "";
      let path = "";
      for (let u = end; u !== start; u = prev.get(u)) path = " L" + u + path;
      return "M" + start + path;
    };
  }
  function geometry({ nodes, lines }) {
    const positions = new Map(nodes.map((n) => [n.id, n]));
    const paths = new Map();
    for (const l of lines)
      for (const { id, d } of l.routes || []) paths.set(id, d);
    let route;
    return (edge) => {
      const a = positions.get(edge.from),
        b = positions.get(edge.to);
      if (!a || !b) return "";
      if (paths.has(edge.link.id)) return paths.get(edge.link.id);
      if (!route)
        route = grid(
          lines.filter((l) => !l.routes),
          nodes,
        );
      const found = route(a, b);
      if (found) return found;
      const y = Math.min(a.y, b.y) - 76;
      return a.y === b.y && Math.abs(a.x - b.x) <= 450
        ? `M${a.x} ${a.y} H${b.x}`
        : `M${a.x} ${a.y} V${y} H${b.x} V${b.y}`;
    };
  }
  function draw(svg, paths) {
    if (!svg) return;
    const tag = (name) =>
      svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", name);
    svg.querySelector(".kin-links")?.remove();
    const group = tag("g");
    group.setAttribute("class", "kin-links");
    for (const { d, weak, likely, id } of paths) {
      if (!d) continue;
      const path = tag("path");
      path.setAttribute("d", d);
      path.setAttribute("data-edge", id);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#00834b");
      path.setAttribute("stroke-width", "2.6");
      path.setAttribute("vector-effect", "non-scaling-stroke");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      if (weak) path.setAttribute("stroke-dasharray", likely ? "1 5" : "7 8");
      group.append(path);
    }
    if (group.childElementCount) svg.append(group);
  }
  K.routes = { geometry, track, draw };
})(
  typeof module === "object" && module.exports
    ? require("./kinship.js")
    : globalThis.FamilyKinship,
);
