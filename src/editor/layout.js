const relative = (r, id) => (r.from === id ? r.to : r.from);
const label = (r, id) =>
  r.kind === "parent"
    ? r.from === id
      ? "Child"
      : "Parent"
    : r.kind === "guardian"
      ? r.from === id
        ? "Ward"
        : "Guardian"
      : r.kind === "uncle_aunt"
        ? r.from === id
          ? "Niece or nephew"
          : "Aunt or uncle"
        : r.kind;
const tentative = (r) => r.status === "possible" || r.status === "disputed";

// A partner or co-parent group travels together when spacing the generations.
// Sharing a child affects placement only. It never draws a marriage.
function groups(ids, ordered = true) {
  const byId = new Map(ids.map((id) => [id, [id]]));
  function join(a, b) {
    let left = byId.get(a),
      right = byId.get(b);
    if (left === right) return false;
    if (ordered) {
      if (left[0] === a) left.reverse();
      if (right.at(-1) === b) right.reverse();
    } else if (left.length < right.length) [left, right] = [right, left];
    left.push(...right);
    for (const id of right) byId.set(id, left);
    return true;
  }
  return { byId, join };
}

// In each row, move families toward their relatives while maintaining order.
// Pool overlapping neighbours so a crowded branch can shift in either direction.
function align(row) {
  const pools = [];
  let offset = 0;
  for (const [i, b] of row.entries()) {
    const center = offset + b.ids.length / 2;
    let sum = b.x - center,
      weight = 1;
    for (const e of b.edges) {
      if (!e.step) continue;
      sum += e.weight * (e.other.x + e.there - e.at - center);
      weight += e.weight;
    }
    let start = i;
    while (pools.length) {
      const last = pools.at(-1);
      if (last.sum / last.weight <= sum / weight) break;
      start = last.start;
      sum += last.sum;
      weight += last.weight;
      pools.pop();
    }
    pools.push({ start, end: i, sum, weight });
    b.x = center;
    offset += b.ids.length + 0.16;
  }
  for (const p of pools)
    for (let i = p.start; i <= p.end; i++) row[i].x += p.sum / p.weight;
}

// Labels are always relative to the highlighted person. Two people with
// a child in common are not necessarily recorded as partners.
function kinship(g, id) {
  const roles = new Map();
  const parents = new Map(),
    children = new Map();
  for (const r of g.relationships) {
    if (r.from !== id && r.to !== id) continue;
    const other = relative(r, id);
    roles.set(other, { title: label(r, id), weak: tentative(r) });
    if (r.kind === "parent")
      (r.to === id ? parents : children).set(other, tentative(r));
  }
  for (const r of g.relationships) {
    if (r.kind !== "parent" || r.to === id || r.from === id) continue;
    if (parents.has(r.from) && !roles.has(r.to))
      roles.set(r.to, {
        title: "Sibling",
        weak: tentative(r) || parents.get(r.from),
      });
    if (children.has(r.to) && !roles.has(r.from))
      roles.set(r.from, {
        title: "Co-parent",
        weak: tentative(r) || children.get(r.to),
      });
  }
  return roles;
}

function layout(g, focus, phone = false) {
  const ids = g.people.map((p) => p.id);
  const family = groups(ids),
    connected = groups(ids, false);
  const parents = new Map();
  const direct = [],
    additional = [];
  for (const r of g.relationships) {
    if (!family.byId.has(r.from) || !family.byId.has(r.to)) continue;
    if (r.kind !== "parent" && r.kind !== "partner") {
      additional.push(r);
      continue;
    }
    connected.join(r.from, r.to);
    direct.push(r);
    if (r.kind === "partner") family.join(r.from, r.to);
    else {
      const list = parents.get(r.to) ?? [];
      if (list.length) family.join(list[0].from, r.from);
      list.push(r);
      parents.set(r.to, list);
    }
  }
  // Only use a collateral link when the documented lines do not already
  // connect these people. A sibling-only record must never imply a parent.
  const priority = {
    guardian: 0,
    sibling: 1,
    uncle_aunt: 2,
    cousin: 3,
    parent: 0,
    partner: 0,
  };
  additional.sort((a, b) => priority[a.kind] - priority[b.kind]);
  const links = direct.concat(
    additional.filter((r) => connected.join(r.from, r.to)),
  );
  // Keep the central line close enough to follow even when distant
  // relatives have dozens of children in the same generation.
  const rootId = g.root || focus;
  const close = new Set([
    rootId,
    ...(parents.get(rootId) ?? []).map((r) => r.from),
  ]);
  const ancestry = new Set([rootId]);
  for (const id of ancestry)
    for (const link of parents.get(id) ?? []) ancestry.add(link.from);
  // The fan assigns its four colours by parent order. Carry those same
  // colours out to the extended family, stopping at the next branch.
  const tones = new Map([[rootId, -1]]);
  const adjacent = new Map(ids.map((id) => [id, []]));
  for (const r of links) {
    adjacent.get(r.from).push(r);
    adjacent.get(r.to).push(r);
  }
  for (const [i, p] of (parents.get(rootId) ?? []).entries()) {
    tones.set(p.from, 4 + (i % 2));
    for (const [j, a] of (parents.get(p.from) ?? []).entries())
      tones.set(a.from, (2 * i + j) % 4);
  }
  for (const [id, tone] of tones)
    for (const link of adjacent.get(id) ?? []) {
      const other = relative(link, id);
      if (!tones.has(other)) tones.set(other, tone);
    }
  const blocks = new Map();
  for (const [id, members] of family.byId) {
    if (blocks.has(id)) continue;
    const block = { ids: members, x: 0, row: 0, edges: [] };
    for (const member of members) blocks.set(member, block);
  }
  const index = (b, id) => b.ids.indexOf(id) - (b.ids.length - 1) / 2;
  for (const r of links) {
    const a = blocks.get(r.from),
      b = blocks.get(r.to);
    if (a === b) continue;
    const step = r.kind === "sibling" || r.kind === "cousin" ? 0 : 1;
    const at = index(a, r.from),
      there = index(b, r.to);
    const weight =
      r.kind === "parent" && ancestry.has(r.to)
        ? close.has(r.to)
          ? 64
          : 6
        : 1;
    a.edges.push({ other: b, step, at, there, weight });
    b.edges.push({ other: a, step: -step, at: there, there: at, weight });
  }

  const pitch = phone ? 164 : 236;
  const positions = new Map();
  const seen = new Set();
  let left = 0;
  // Anchor ordering to the archive, so navigating to a new person never
  // rearranges their relatives. Place separate families side by side.
  for (const id of [g.root || focus, ...ids]) {
    const root = blocks.get(id);
    if (!root || seen.has(root)) continue;
    const rows = new Map();
    const stack = [{ b: root, emit: false }];
    seen.add(root);
    while (stack.length) {
      const { b, emit } = stack.pop();
      if (emit) {
        const row = rows.get(b.row) ?? [];
        row.push(b);
        rows.set(b.row, row);
        continue;
      }
      // Visit each partner's side together before moving to the other side.
      const edges = b.edges.toSorted((a, b) => a.at - b.at || a.step - b.step);
      const before = [],
        after = [];
      for (const { other, step, at } of edges) {
        if (seen.has(other)) continue;
        seen.add(other);
        other.row = b.row + step;
        (at < 0 ? before : after).push(other);
      }
      for (const child of after.reverse())
        stack.push({ b: child, emit: false });
      stack.push({ b, emit: true });
      for (const child of before.reverse())
        stack.push({ b: child, emit: false });
    }
    const ordered = [...rows.keys()]
      .sort((a, b) => a - b)
      .map((y) => rows.get(y));
    for (const row of ordered) align(row);
    ordered.reverse();
    for (const direction of [1, -1]) {
      for (const row of ordered) {
        const keys = new Map(
          row.map((b) => {
            const rel = b.edges.filter((e) => e.step === direction);
            const key = rel.length
              ? rel.reduce((a, e) => a + e.other.x + e.there, 0) / rel.length
              : b.x;
            return [b, key];
          }),
        );
        row.sort((a, b) => keys.get(a) - keys.get(b));
        align(row);
      }
      ordered.reverse();
    }
    // Leave the middle clear for the direct line. People without known
    // parents can sit beside their branch without crossing a parent link.
    for (const row of ordered) {
      const core = row.filter((b) => b.ids.some((id) => ancestry.has(id)));
      if (core.length < 2) continue;
      const first = row.indexOf(core[0]),
        last = row.indexOf(core.at(-1));
      const middle = row.slice(first, last + 1);
      const outer = middle.filter(
        (b) => !b.edges.some((e) => e.step !== 0) && !core.includes(b),
      );
      row.splice(
        first,
        middle.length,
        ...outer.filter((b) => b.ids.some((id) => (tones.get(id) ?? 0) < 2)),
        ...middle.filter((b) => !outer.includes(b)),
        ...outer.filter((b) => !b.ids.some((id) => (tones.get(id) ?? 0) < 2)),
      );
    }
    // When exploring a child's upbringing, keep caregivers who have no
    // other branches next to the parent group without merging them into it.
    const careFocus = new Set(
      additional
        .filter((r) => r.kind === "guardian" && [r.from, r.to].includes(rootId))
        .map((r) => r.to),
    );
    for (const child of careFocus) {
      const firstParent = parents.get(child)?.[0];
      if (!firstParent) continue;
      const familyBlock = blocks.get(firstParent.from);
      const row = rows.get(familyBlock.row);
      if (!row?.includes(familyBlock)) continue;
      const carers = row.filter(
        (b) =>
          b.ids.length === 1 &&
          b.edges.length === 1 &&
          additional.some(
            (r) =>
              r.kind === "guardian" && r.to === child && r.from === b.ids[0],
          ),
      );
      for (const b of carers) row.splice(row.indexOf(b), 1);
      row.splice(row.indexOf(familyBlock) + 1, 0, ...carers);
    }
    for (let i = 0; i < 12; i++) {
      for (const row of ordered) align(row);
      ordered.reverse();
    }
    const shift =
      left - Math.min(...ordered.map(([b]) => b.x - b.ids.length / 2));
    for (const row of ordered)
      for (const b of row) {
        for (const [i, key] of b.ids.entries()) {
          const x = b.x + shift + i - (b.ids.length - 1) / 2;
          positions.set(key, {
            id: key,
            x: Math.round(x * pitch),
            y: b.row * 190,
            tone: tones.get(key) ?? -1,
          });
          left = Math.max(left, x + 1.5);
        }
      }
  }

  // A short, navigable reference replaces a long cross-tree line when
  // the only evidence is e.g. a sibling relationship with no known parents.
  const visited = new Set();
  for (const first of [rootId, ...ids]) {
    if (visited.has(first)) continue;
    const queue = [first];
    visited.add(first);
    for (const id of queue)
      for (const r of adjacent.get(id) ?? []) {
        const other = relative(r, id);
        if (visited.has(other)) continue;
        visited.add(other);
        queue.push(other);
        if (!["parent", "partner", "guardian"].includes(r.kind))
          positions.get(other).via = {
            id,
            label: label(r, other),
            weak: tentative(r),
          };
      }
  }
  return {
    nodes: [...positions.values()],
    lines: connect(direct, parents, positions, pitch).concat(
      careLines(additional, positions),
    ),
  };
}

// A care relationship is a separate route, never a parent or partnership.
// Keep both routes even when the adults already have a path to the child.
function careLines(links, positions, customPath) {
  const lines = [];
  for (const r of links) {
    if (r.kind !== "guardian" || ["rejected", "disproved"].includes(r.status))
      continue;
    const a = positions.get(r.from),
      b = positions.get(r.to);
    if (!a || !b) continue;
    const side = a.x < b.x ? -1 : 1;
    const down = b.y > a.y ? 1 : -1;
    // The usual parent stem enters at the centre. Use a separate port and
    // run the care link below the sibling tracks, clear of the cards.
    const path = customPath
      ? customPath(a, b)
      : elbow(
          a.x,
          a.y + down * 36,
          b.x + side * 60,
          b.y - down * 36,
          b.y - down * 69,
        );
    lines.push({
      members: [a.id, b.id],
      care: true,
      routes: [{ id: r.id, d: path }],
      parts: [{ path, weak: tentative(r) }],
    });
  }
  return lines;
}

// A family has one join and one fork. Only an explicit partnership gets a
// horizontal bar. Co-parents without a partner record join below their cards.
function connect(links, parents, positions, pitch) {
  const lines = [];
  const families = new Map();
  const at = (id) => positions.get(id);
  const pair = (ids) => JSON.stringify(ids.toSorted());
  const couples = new Set();
  for (const r of links) {
    if (r.kind !== "partner") continue;
    const a = at(r.from),
      b = at(r.to);
    const members = [a.id, b.id];
    const near = Math.abs(a.x - b.x) <= pitch + 1;
    if (near) couples.add(pair(members));
    const d = Math.sign(b.x - a.x) * (pitch === 164 ? 68 : 99);
    const path = near
      ? `M${a.x + d} ${a.y} H${b.x - d}`
      : elbow(a.x, a.y - 44, b.x, a.y - 44, a.y - 84);
    lines.push({
      members,
      routes: [{ id: r.id, d: path }],
      tone: a.tone,
      parts: [{ path, weak: tentative(r) }],
    });
  }
  for (const [id, rels] of parents) {
    const ids = rels.map((r) => r.from),
      key = pair(ids);
    const family = families.get(key) ?? { adults: ids.map(at), children: [] };
    family.children.push(at(id));
    families.set(key, family);
  }
  const middle = (nodes) => {
    const xs = nodes.map((p) => p.x);
    return (Math.min(...xs) + Math.max(...xs)) / 2;
  };
  // Give unrelated families separate tracks when their spans overlap.
  // A single horizontal fork serves all siblings, regardless of family size.
  const tracks = new Map();
  const joins = new Map();
  const spans = [...families]
    .map(([key, { adults, children }]) => {
      children.sort((a, b) => a.x - b.x);
      const center = middle(adults);
      for (const a of adults) {
        const xs = joins.get(a.id) ?? [];
        xs.push(center);
        joins.set(a.id, xs);
      }
      return {
        key,
        adults,
        children,
        center,
        left: Math.min(center, children[0].x),
        right: Math.max(center, children.at(-1).x),
      };
    })
    .sort((a, b) => a.left - b.left);
  const routed = spans.map((span) => {
    const y = span.adults[0].y;
    const ends = tracks.get(y) ?? [];
    let slot = ends.findIndex((end) => end + 26 < span.left);
    if (slot === -1) slot = ends.length;
    ends[slot] = span.right;
    tracks.set(y, ends);
    return { ...span, slot, ends };
  });
  for (const {
    key,
    adults,
    children,
    center: x,
    left,
    right,
    slot,
    ends,
  } of routed) {
    const members = [...adults, ...children].map((n) => n.id);
    const parts = [];
    const top = adults[0].y;
    const weak = (child) => parents.get(child.id).some(tentative);
    const uncertain = children.every(weak);
    const startX = (adult) => {
      const connections = joins.get(adult.id).toSorted((a, b) => a - b);
      return (
        adult.x +
        Math.min(38, 82 / connections.length) *
          (connections.indexOf(x) - (connections.length - 1) / 2)
      );
    };
    const join = top + 66;
    const mid =
      top + (ends.length === 1 ? 98 : 82 + (slot * 30) / (ends.length - 1));
    if (couples.has(key) || adults.length === 1) {
      const single = adults.length === 1;
      const start = single && children.length === 1 ? startX(adults[0]) : x;
      parts.push({
        path: `M${start} ${top + (single ? 44 : 0)} V${join}`,
        weak: uncertain,
      });
    } else {
      for (const adult of adults) {
        const unproven = children.every((c) =>
          parents.get(c.id).some((r) => r.from === adult.id && tentative(r)),
        );
        parts.push({
          path: elbow(startX(adult), top + 44, x, join, join),
          weak: unproven,
        });
      }
    }
    const from =
      adults.length === 1 && children.length === 1 ? startX(adults[0]) : x;
    const underpass = parts.length;
    const routes = [];
    function traceChild(child, only = "", outer = 0, radius = 0) {
      adults.forEach((adult, i) => {
        const id = parents.get(child.id).find((r) => r.from === adult.id)?.id;
        routes.push({
          id,
          d: FamilyKinship.routes.track(
            adult,
            child,
            couples.has(key),
            parts[i]?.path,
            startX(adult),
            top,
            join,
            mid,
            x,
            only,
            outer,
            radius,
          ),
        });
      });
    }
    if (children.length === 1) {
      const child = children[0],
        bottom = child.y - 44;
      const path =
        Math.abs(from - child.x) < pitch && ends.length === 1
          ? `M${from} ${join} C${from} ${bottom - 22} ${child.x} ${join + 22} ${child.x} ${bottom}`
          : elbow(from, join, child.x, bottom, mid);
      traceChild(child, path);
      parts.push({ path, weak: uncertain });
    } else {
      const outer = x < children[0].x ? 1 : x > children.at(-1).x ? -1 : 0;
      // If the stem lands near an outside child, shorten the corner so
      // the stem still meets the fork. At the endpoint it forms a T.
      const radius = Math.min(
        12,
        (right - left) / 4,
        outer ? Infinity : Math.min(x - left, right - x),
      );
      const stem = outer
        ? `M${x} ${join} V${mid - radius} Q${x} ${mid} ${x + outer * radius} ${mid}`
        : `M${x} ${join} V${mid}`;
      const fork = `M${left + radius} ${mid} H${right - radius}`;
      parts.push({ path: stem + " " + fork, weak: uncertain });
      for (const c of children) {
        traceChild(c, "", outer, radius);
        const d = c.x === left ? 1 : c.x === right ? -1 : 0;
        const curve = d ? `Q${c.x} ${mid} ${c.x} ${mid + radius}` : "";
        parts.push({
          path: `M${c.x + d * radius} ${mid} ${curve} V${c.y - 44}`,
          weak: weak(c),
        });
      }
    }
    const central = children.find((c) => c.tone === 4 || c.tone === 5);
    lines.push({
      members,
      underpass,
      routes,
      tone: central?.tone ?? children[0].tone,
      parts,
    });
  }
  return lines;
}

function elbow(x, y, end, bottom, mid) {
  const r = Math.min(13, Math.abs(end - x) / 2, Math.abs(mid - y));
  const k = Math.min(r, Math.abs(bottom - mid));
  const d = Math.sign(end - x);
  if (!d) return `M${x} ${y} V${bottom}`;
  const first = mid - Math.sign(mid - y) * r,
    last = mid + Math.sign(bottom - mid) * k;
  return `M${x} ${y} V${first} Q${x} ${mid} ${x + d * r} ${mid} H${end - d * k} Q${end} ${mid} ${end} ${last} V${bottom}`;
}
