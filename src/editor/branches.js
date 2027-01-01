/* Pure cut planning. No writes, no stored membership flags and no archive IDs
   in the output model. A side is defined relative to the chosen starting person. */
globalThis.FamilyCuts = (() => {
  const usable = (r) => !["rejected", "disproved"].includes(r.status);
  function graph(ids, root, links) {
    ids = new Set(ids);
    if (!ids.has(root)) throw Error("Missing starting person");
    const rel = links.filter(
      (r) => ids.has(r.from) && ids.has(r.to) && usable(r),
    );
    const map = () => new Map([...ids].map((id) => [id, []]));
    const up = map(),
      down = map(),
      near = map();
    for (const r of rel) {
      near.get(r.from).push([r.to, r]);
      near.get(r.to).push([r.from, r]);
      if (r.kind === "parent") {
        up.get(r.to).push([r.from, r]);
        down.get(r.from).push([r.to, r]);
      }
    }
    function visit(m, start, blocked = new Set(), severed = new Set()) {
      const found = new Set();
      if (!blocked.has(start)) found.add(start);
      for (const here of found)
        for (const [next, r] of m.get(here))
          if (!blocked.has(next) && !severed.has(r)) found.add(next);
      return found;
    }
    const original = visit(near, root),
      anc = visit(up, root),
      desc = visit(down, root);
    const definitions = new Map();
    for (const id of ids) {
      if (id === root) continue;
      const list = new Map();
      function node(key, domain) {
        list.set(key, { key, domain, block: id, edges: [] });
      }
      node("side", null);
      const parents = up.get(id).filter(([a]) => a !== root && !desc.has(id));
      if (parents.length) {
        node("anc", visit(up, id, new Set([root])));
        if (parents.length > 1)
          list.set("parents", {
            key: "parents",
            edges: parents.map((x) => x[1]),
            domain: new Set(
              parents.flatMap(([p]) => [...visit(up, p, new Set([id, root]))]),
            ),
          });
        for (const [who, r] of parents) {
          const key = "parent-" + who;
          if (!list.has(key))
            list.set(key, {
              key,
              who,
              edges: [],
              domain: visit(up, who, new Set([id, root])),
            });
          list.get(key).edges.push(r);
        }
      }
      if (down.get(id).length && !anc.has(id))
        node("desc", visit(down, id, new Set([root])));
      node("only", new Set([id]));
      definitions.set(id, list);
    }
    function partition(rules) {
      const blocked = new Set(),
        severed = new Set(),
        byRule = new Map(),
        entries = [];
      for (const [id, key] of rules) {
        const def = definitions.get(id)?.get(key);
        if (!def) throw Error("Invalid branch");
        entries.push([id, def]);
        if (def.block && key !== "only") blocked.add(id);
        for (const edge of def.edges) severed.add(edge);
      }
      const still = visit(near, root, blocked, severed);
      // Loop through every recorded path after applying all cuts. Only walk
      // newly disconnected nodes. Separate pre-existing components are untouched.
      const lost = new Set([...original].filter((id) => !still.has(id)));
      const gone = new Set(blocked);
      for (const [id, { block, edges, domain }] of entries) {
        const set = new Set(block ? [id] : []);
        const add = (x) => {
          if (lost.has(x) && (!domain || domain.has(x))) set.add(x);
        };
        for (const edge of edges) add(edge.from);
        for (const x of set)
          for (const [other, r] of near.get(x)) if (!severed.has(r)) add(other);
        for (const x of set) gone.add(x);
        byRule.set(id, set);
      }
      const keep = new Set([...ids].filter((id) => !gone.has(id)));
      const remaining = rel.filter(
        (r) => keep.has(r.from) && keep.has(r.to) && !severed.has(r),
      );
      return { keep, gone, byRule, severed, remaining };
    }
    function choices(id, rules = new Map()) {
      const result = [];
      for (const { key, who } of definitions.get(id)?.values() || []) {
        const part = partition(new Map(rules).set(id, key));
        result.push({ key, who, set: part.byRule.get(id) });
      }
      return result;
    }
    return { ids, root, rel, choices, partition };
  }

  function project(model, keep, names) {
    if (!keep.has(model.root)) throw Error("Missing starting person");
    const index = new Map(),
      people = [];
    for (const id of model.ids)
      if (keep.has(id)) {
        index.set(id, people.length);
        const [en, he] = names(id);
        people.push({ en, he });
      }
    const links = model.rel
      .filter((r) => index.has(r.from) && index.has(r.to))
      .map((r) => [
        index.get(r.from),
        index.get(r.to),
        r.former ? "former" : r.kind,
        ["likely", "possible", "uncertain", "disputed", "hypothesis"].includes(
          r.status,
        ),
      ]);
    return { index, data: { people, links, root: index.get(model.root) } };
  }
  function tags(original, keep) {
    const ids = [...new Set(original)].filter((id) => keep.has(id));
    return {
      ids,
      orphan: ids.length === 0,
      mixed: ids.length > 0 && original.some((id) => !keep.has(id)),
    };
  }
  return { graph, project, tags };
})();
