/* Portable family graph. No DOM, storage, network, or archive identifiers.
 * A parent edge points from parent to child. Words describe the first choice
 * relative to the second. Returned steps also identify the precise SVG edges.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FamilyKinship = api;
})(globalThis, function () {
  "use strict";
  const types = {
    parent: ["D", "U"],
    sibling: ["S", "S"],
    partner: ["P", "P"],
    cousin: ["C", "C"],
    guardian: ["G", "W"],
    uncle_aunt: ["A", "N"],
    grandparent: ["DD", "UU"],
  };
  const costs = {
    S: 2.1,
    P: 1.55,
    C: 3.9,
    G: 2.6,
    W: 2.6,
    A: 2.95,
    N: 2.95,
    DD: 2.1,
    UU: 2.1,
  };
  const uncertain = (r) =>
    ["likely", "possible", "disputed", "uncertain", "hypothesis"].includes(
      r.status,
    );
  const registry = new Map();
  function register(code, pack) {
    if (!pack || !code)
      throw new TypeError("Expected a locale code and dictionary");
    registry.set(code, pack);
  }
  function locale(code = "en") {
    const en = registry.get("en") || {},
      dict = registry.get(code) || en;
    function text(key, vars = {}) {
      const template = dict.messages?.[key] ?? en.messages?.[key] ?? key;
      return template.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m));
    }
    return {
      code,
      term: dict.term || en.term,
      dir: dict.dir || "ltr",
      text,
      describe: (result, labels) =>
        (dict.describe || en.describe)(result, labels, text),
      records: dict.records || {},
      ui: dict.ui || {},
      rules: dict.rules || [],
      format: dict.format,
      names: dict.names || {},
    };
  }
  // The strict v2 format supports dated, person-linked notes. Use the most
  // recent editor choice without altering the source person's evidence.
  function isGenderEntry(n) {
    return (
      n?.by === "Family tree editor" &&
      n.kind === "research" &&
      n.people?.length === 1 &&
      /^Gender · (Male|Female|Non)$/.test(n.text)
    );
  }
  function genderIndex(data) {
    const choices = new Map();
    for (const n of data.notes || []) {
      if (!isGenderEntry(n)) continue;
      const id = n.people[0],
        prior = choices.get(id);
      if (!prior || String(n.date || "") >= String(prior.date || ""))
        choices.set(id, n);
    }
    return new Map(
      [...choices].map(([id, n]) => [
        id,
        n.text.slice("Gender · ".length).toLowerCase(),
      ]),
    );
  }
  function graph(data, options = {}) {
    const choices = genderIndex(data);
    const byId = new Map(data.people.map((p) => [p.id, p]));
    const edges = new Map(),
      parents = new Map();
    for (const id of byId.keys()) {
      edges.set(id, []);
      parents.set(id, new Set());
    }
    const gender = (id) => {
      const p = byId.get(id);
      const value =
        choices.get(id) || options.gender?.(p) || p?.gender || p?.sex || "";
      return (
        { male: "m", female: "f", m: "m", f: "f" }[
          String(value).toLowerCase()
        ] || "x"
      );
    };
    for (const link of [...data.relationships, ...(options.extra || [])]) {
      const { from, to, kind } = link;
      if (
        !byId.has(from) ||
        !byId.has(to) ||
        from === to ||
        !Object.hasOwn(types, kind) ||
        ["rejected", "disproved"].includes(link.status)
      )
        continue;
      const [a, b] = types[kind];
      edges.get(from).push({ from, to, link, step: a });
      edges.get(to).push({ from: to, to: from, link, step: b });
      if (kind === "parent" && !uncertain(link)) parents.get(to).add(from);
    }
    // A best-supported route wins before a shorter conjectural one. Prefer
    // displayed parents over redundant direct sibling assertions.
    function find(start, end, visible) {
      if (!byId.has(start) || !byId.has(end)) return null;
      const scores = new Map([[start, 0]]),
        prev = new Map(),
        pending = new Set([start]);
      const unit = 10 * (byId.size + 1);
      while (pending.size) {
        let u;
        for (const candidate of pending)
          if (u === undefined || scores.get(candidate) < scores.get(u))
            u = candidate;
        if (u === end) break;
        pending.delete(u);
        for (const edge of edges.get(u)) {
          const { to, link, step } = edge;
          const weight =
            (costs[step] || 1) +
            (uncertain(link) ? unit : 0) +
            (visible && !visible.has(to) && to !== end ? 0.35 : 0);
          const alt = scores.get(u) + weight;
          if (alt < (scores.get(to) ?? Infinity)) {
            scores.set(to, alt);
            prev.set(to, edge);
            pending.add(to);
          }
        }
      }
      if (!scores.has(end)) return null;
      const steps = [];
      for (let v = end; v !== start; v = prev.get(v).from)
        steps.unshift(prev.get(v));
      const ids = [start, ...steps.map((e) => e.to)];
      const weak = steps.some((e) => uncertain(e.link));
      const info = {
        ids,
        steps,
        weak,
        sex: gender(start),
        otherSex: gender(end),
        code: steps.map((s) => s.step).join(""),
      };
      function label(code, subject, index) {
        const relationship = (kind, extra = {}) => ({
          kind,
          sex: gender(subject),
          ...extra,
        });
        if (!code) return relationship("self");
        if (code === "P")
          return relationship(
            options.former?.(steps[index].link) ? "former" : "partner",
          );
        if (code === "C") return relationship("cousin");
        if (code === "A") return relationship("aunt");
        if (code === "N") return relationship("niece");
        if (code === "G") return relationship("guardian");
        if (code === "W") return relationship("ward");
        if (code === "DU") return relationship("coparent");
        if (/^D+$/.test(code))
          return relationship("ancestor", { depth: code.length });
        if (/^U+$/.test(code))
          return relationship("descendant", { depth: code.length });
        if (/^U*SD*$/.test(code)) code = code.replace("S", "UD");
        if (/^U+D+$/.test(code)) {
          // A known grandparent does not tell us which of their children
          // is the parent. Do not infer collateral kinship across that gap.
          if (steps.some((e) => e.link.kind === "grandparent"))
            return relationship("chain");
          const up = code.indexOf("D"),
            down = code.length - up;
          const siblings = up === 1 && down === 1;
          const a = parents.get(subject),
            b = parents.get(ids[index + (steps[index]?.step === "S" ? 1 : 2)]);
          if (siblings) {
            const half =
              a?.size === 2 &&
              b?.size === 2 &&
              [...a].filter((v) => b.has(v)).length === 1;
            return relationship(half ? "halfSibling" : "sibling");
          }
          if (up === 1) return relationship("aunt", { depth: down - 2 });
          if (down === 1) return relationship("niece", { depth: up - 2 });
          return relationship("cousin", {
            degree: Math.min(up, down) - 1,
            removed: Math.abs(up - down),
          });
        }
        if (["PD", "UP"].includes(code))
          return relationship(
            code === "PD" ? "parentsPartner" : "partnersChild",
          );
        if (code === "DP") return relationship("parentInLaw");
        if (code === "PU") return relationship("childInLaw");
        if (["PUD", "UDP", "PS", "SP"].includes(code))
          return relationship("siblingInLaw");
        if (["PUDP", "PSP"].includes(code))
          return relationship("siblingsPartners");
        if (code === "DPU") return relationship("inlawParents");
        if (code.startsWith("P") && code.length > 1) {
          const via = label(code.slice(1), ids[index + 1], index + 1);
          if (via.kind !== "chain" && via.kind !== "ofPartner")
            return relationship("partnerOf", { via });
        }
        if (code.endsWith("P")) {
          const via = label(code.slice(0, -1), subject, index);
          if (via.kind !== "chain") return relationship("ofPartner", { via });
        }
        return relationship("chain");
      }
      info.relation = label(info.code, start, 0);
      info.alsoCousins =
        info.code === "P" &&
        edges
          .get(start)
          .some((e) => e.step === "C" && e.to === end && !uncertain(e.link));
      return info;
    }
    return { find, byId, edges };
  }
  // Delegated click works on mouse, keyboard-generated clicks and touch. No
  // pointerup/click double processing. Two distinct people can be tapped fast.
  function bind(root, { identify, change, open, delay = 360 }) {
    let pair = [],
      last = null;
    function set(next) {
      pair = next.slice(0, 2);
      change(pair.slice());
    }
    function select(id) {
      set(
        pair.includes(id)
          ? pair.filter((x) => x !== id)
          : pair.length === 2
            ? [id]
            : [...pair, id],
      );
    }
    function click(e) {
      const id = identify(e.target);
      if (
        id == null ||
        e.button > 0 ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const now = e.timeStamp;
      if (
        last &&
        id === last.id &&
        (now - last.at <= delay || e.detail === 2) &&
        e.detail !== 0
      ) {
        const prev = last.before;
        last = null;
        set(prev);
        open(id);
        return;
      }
      last = e.detail === 0 ? null : { id, at: now, before: pair.slice() };
      select(id);
    }
    function key(e) {
      if (e.key === "Escape" && pair.length) {
        last = null;
        set([]);
        return;
      }
      if (e.key !== "Enter" && e.key !== " ") return;
      const id = identify(e.target);
      if (id == null) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      last = null;
      if (!e.repeat) e.key === "Enter" ? open(id) : select(id);
    }
    root.addEventListener("click", click, true);
    root.addEventListener("keydown", key, true);
    return {
      get: () => pair.slice(),
      set(ids) {
        last = null;
        set(ids);
      },
      swap() {
        last = null;
        set([...pair].reverse());
      },
      clear() {
        last = null;
        set([]);
      },
      destroy() {
        root.removeEventListener("click", click, true);
        root.removeEventListener("keydown", key, true);
      },
    };
  }
  function extend(code, fields) {
    Object.assign(registry.get(code), fields);
  }
  return {
    graph,
    bind,
    register,
    locale,
    extend,
    genderIndex,
    isGenderEntry,
    locales: () => [...registry.keys()],
    uncertain,
  };
});
