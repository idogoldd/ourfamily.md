/* A portable, additive change set. Incoming objects never become archive
   records directly. Rebuild them field by field before merging. */
globalThis.FamilyExchange = (() => {
  const version = "family-additions/1",
    archive = start.archive;
  const invalid = (msg) => {
    throw Error(msg || "Invalid change file.");
  };
  const check = (ok, msg) => {
    if (!ok) invalid(msg);
  };
  const id = (s, p) =>
    typeof s === "string" && new RegExp("^" + p + "[0-9a-f]{24}$").test(s);
  const text = (s, n = 250) => {
    check(typeof s === "string" && s.length <= n && !s.includes("\0"));
    return s.trim();
  };
  const nameKey = (s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u0591-\u05c7]/g, "")
      .replace(/[^\p{L}\p{N}]/gu, "");
  const bytes = (s) => new TextEncoder().encode(s);
  const digest = async (data) =>
    Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
  const ref = async (key) =>
    "o" + (await digest(bytes(archive + "|" + key))).slice(0, 24);
  const keys = (p) =>
    new Set(
      [
        p.name,
        p.he,
        ...(p.aliases || []),
        ...(p.names || []).map((n) => n.value),
      ]
        .filter(Boolean)
        .map(nameKey)
        .filter(Boolean),
    );
  // Suggest close spellings, including a single typo or transposition.
  // Matching is always a conscious decision, even for an exact name.
  function similar(a, b) {
    if (a === b) return true;
    if (a.length > b.length) return similar(b, a);
    if (a.length < 6 || b.length - a.length > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2))
    );
  }
  const linkKey = (kind, a, b) =>
    [
      kind,
      ...(["sibling", "partner", "cousin"].includes(kind)
        ? [a, b].sort()
        : [a, b]),
    ].join(":");
  function readFile(raw) {
    let data;
    if (raw.trimStart().startsWith("<")) {
      const match = raw.match(
        /<script type="application\/json" id="tree-data">([^<]+)<\/script>/,
      );
      check(match);
      data = JSON.parse(match[1]).changes;
    } else data = JSON.parse(raw);
    return validate(data);
  }
  function validate(input) {
    check(
      input?.format === version && input.archive === archive,
      "This change file belongs to a different archive or format.",
    );
    const names = new Set();
    const array = (k, cb) => {
      const rows = input[k];
      check(Array.isArray(rows) && rows.length <= 800);
      return rows.map((row) => {
        check(
          row &&
            id(
              row.id,
              {
                people: "p",
                links: "r",
                stories: "n",
                photos: "m",
                updates: "o",
              }[k],
            ) &&
            !names.has(row.id),
        );
        names.add(row.id);
        return { id: row.id, ...cb(row) };
      });
    };
    const who = (value) => {
      check(id(value, "[op]"));
      return value;
    };
    const tags = (ids) => {
      check(Array.isArray(ids) && ids.length && ids.length <= 500);
      return [...new Set(ids.map(who))];
    };
    const rating = (v) => {
      if (v === undefined || v === "") return "";
      check(
        ["documented", "reported", "likely", "possible", "disputed"].includes(
          v,
        ),
      );
      return v;
    };
    const record = (p) => {
      const name = text(p.name, 450),
        he = text(p.he, 450);
      check(name || he);
      return {
        name,
        he,
        status: rating(p.status),
        born: text(p.born, 450),
        died: text(p.died, 450),
        summary: text(p.summary, 20000),
      };
    };
    const people = array("people", record);
    const updates = array("updates", (p) => ({
      ...record(p),
      original: text(p.original, 450),
      other: text(p.other, 450),
    }));
    const links = array("links", (r) => {
      check(
        [
          "parent",
          "partner",
          "sibling",
          "cousin",
          "guardian",
          "uncle_aunt",
        ].includes(r.kind) && r.from !== r.to,
      );
      return {
        from: who(r.from),
        to: who(r.to),
        kind: r.kind,
        status: rating(r.status),
      };
    });
    const stories = array("stories", (n) => {
      const body = text(n.text, 20000);
      check(body);
      return { people: tags(n.people), text: body };
    });
    const photos = array("photos", (m) => {
      const data = text(m.data, 23 * 1024 * 1024);
      check(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(data));
      return { people: tags(m.people), caption: text(m.caption, 1000), data };
    });
    return {
      format: version,
      archive,
      people,
      updates,
      links,
      stories,
      photos,
    };
  }
  async function inspect(g, album, packet) {
    const refs = new Map(
      await Promise.all(
        g.people.map(async (q) => [
          id(q.id, "o") ? q.id : await ref(q.id),
          q.id,
        ]),
      ),
    );
    const ledger = album.received || {};
    const options = [],
      known = new Map(g.people.map((q) => [q.id, keys(q)]));
    for (const person of packet.people) {
      const old = ledger[person.id];
      if (old) {
        check(known.has(old.target));
        refs.set(person.id, old.target);
        continue;
      }
      const names = keys(person);
      const candidates = [...known.keys()].filter((k) =>
        [...names].some((n) => [...known.get(k)].some((m) => similar(m, n))),
      );
      options.push({ person, candidates });
      known.set(person.id, names);
    }
    for (const key of [
      ...packet.updates.map((p) => p.id),
      ...packet.links.flatMap((r) => [r.from, r.to]),
      ...[...packet.photos, ...packet.stories].flatMap((o) => o.people),
    ])
      check(
        refs.has(key) || packet.people.some((q) => key === q.id),
        "Unknown person in changes.",
      );
    return { options, refs };
  }
  async function prepare(
    g,
    current,
    input,
    choices = {},
    date = new Date().toISOString(),
  ) {
    const packet = validate(input);
    const { options, refs } = await inspect(g, current, packet);
    const album = structuredClone(current),
      ledger = (album.received ??= {});
    const changes = {},
      uploads = [],
      matches = [],
      warnings = [],
      translations = [];
    const people = new Map(g.people.map((q) => [q.id, q]));
    const pending = new Map(),
      notes = new Map(g.notes.map((q) => [q.id, q])),
      media = new Map(g.media.map((q) => [q.id, q]));
    const matchChoices = choices.people || {},
      decisions = choices.edits || {};
    const add = (k, row) => {
      if (!changes[k]) changes[k] = [];
      const i = changes[k].findIndex((x) => x.id === row.id);
      if (i < 0) changes[k].push(row);
      else changes[k][i] = row;
    };
    const resolve = (k) => {
      const key = refs.get(k);
      check(key && people.has(key), "Choose a matching person first.");
      return key;
    };
    const mapTags = (ids) => [...new Set(ids.map(resolve))];
    const union = (a, b) => [...new Set([...a, ...b])];
    const remember = (origin, target, stamp) => {
      ledger[origin] = { target, stamp };
    };
    const same = (o, stamp) => ledger[o]?.stamp === stamp;
    const personStamp = (q) =>
      digest(
        bytes(
          JSON.stringify([
            q.name,
            q.he,
            q.born,
            q.died,
            q.summary,
            ...(q.status ? [q.status] : []),
          ]),
        ),
      );
    const propose = (kind, origin, target, fields, stamp) => {
      const choice = decisions[origin];
      if (!["mine", "theirs"].includes(choice)) {
        warnings.push({ kind, origin, target, fields });
        return false;
      }
      remember(origin, target, stamp);
      return choice === "theirs";
    };
    const setPerson = (row, q, isNew) => {
      const prev = row.name;
      if (q.name) row.name = q.name;
      if (!row.name) row.name = q.he;
      if (q.he && q.he !== row.name) {
        row.aliases = union(row.aliases || [], [q.he]);
        const names = row.names || [];
        if (!names.some((n) => n.value === q.he))
          row.names = [
            { value: q.he, kind: "Hebrew name", script: "Hebr" },
            ...names,
          ];
        translations.push({
          id: row.id,
          field: "name",
          language: "he",
          source: row.name,
          text: q.he,
          manual: true,
        });
      }
      if (!isNew && prev && prev !== row.name)
        row.aliases = union(row.aliases || [], [prev]);
      for (const k of ["born", "died", "summary", "status"])
        if (q[k]) row[k] = q[k];
      people.set(row.id, row);
      add("people", row);
    };
    for (const { person: q, candidates } of options) {
      const sel = matchChoices[q.id] || (!candidates.length ? "new" : "");
      check(sel, "Choose whether a name is a match or a new person.");
      if (sel === "new") {
        check(!people.has(q.id), "This person ID is already in use.");
        setPerson({ id: q.id, status: "reported" }, q, true);
        refs.set(q.id, q.id);
        remember(q.id, q.id, await personStamp(q));
      } else {
        const target = refs.get(sel) || sel;
        check(people.has(target));
        refs.set(q.id, target);
        matches.push(q.id);
        pending.set(q.id, target);
      }
    }
    for (const q of [...packet.people, ...packet.updates]) {
      const target = resolve(q.id),
        prev = people.get(target),
        stamp = await personStamp(q);
      if (same(q.id, stamp)) continue;
      const diffs = [];
      if (q.name && q.name !== prev.name && q.name !== q.original)
        diffs.push(["name", prev.name, q.name]);
      if (q.he && q.he !== q.other && !keys(prev).has(nameKey(q.he)))
        diffs.push(["he", "", q.he]);
      for (const k of ["born", "died", "summary", "status"])
        if (q[k] && q[k] !== prev[k]) diffs.push([k, prev[k] || "", q[k]]);
      if (!diffs.length) {
        if (pending.has(q.id)) remember(q.id, target, stamp);
        continue;
      }
      const selected = propose("person", q.id, target, diffs, stamp);
      if (selected) {
        const incoming = Object.fromEntries(
          diffs.map(([key, , value]) => [key, value]),
        );
        setPerson({ ...prev }, incoming, false);
      }
    }
    const links = [...g.relationships],
      existing = new Set(links.map((r) => linkKey(r.kind, r.from, r.to)));
    for (const r of packet.links) {
      const from = resolve(r.from),
        to = resolve(r.to);
      check(
        from !== to,
        "A match would link a person to themselves. Change the match.",
      );
      const key = linkKey(r.kind, from, to);
      if (existing.has(key)) {
        const prev = g.relationships.find(
          (x) => linkKey(x.kind, x.from, x.to) === key,
        );
        if (prev && r.status && r.status !== prev.status) {
          const stamp = await digest(bytes(JSON.stringify([key, r.status])));
          if (
            !same(r.id, stamp) &&
            propose(
              "link",
              r.id,
              prev.id,
              [["status", prev.status || "", r.status]],
              stamp,
            )
          ) {
            add("relationships", { ...prev, status: r.status });
          }
        }
        matches.push(r.id);
        continue;
      }
      check(!links.some((x) => x.id === r.id), "Relationship ID conflict.");
      if (r.kind === "parent") {
        const ancestors = new Set([from]);
        for (const here of ancestors)
          for (const edge of links)
            if (edge.kind === "parent" && edge.to === here)
              ancestors.add(edge.from);
        check(
          !ancestors.has(to),
          "A match would create a parent cycle. Change the match.",
        );
      }
      const row = {
        from,
        to,
        id: r.id,
        kind: r.kind,
        status: r.status || "reported",
      };
      existing.add(key);
      links.push(row);
      add("relationships", row);
    }
    const canon = (s) =>
      s.normalize("NFKC").replace(/\s+/g, " ").toLowerCase().trim();
    for (const n of packet.stories) {
      const ids = mapTags(n.people),
        stamp = await digest(bytes(JSON.stringify([ids, n.text])));
      if (same(n.id, stamp)) {
        matches.push(n.id);
        continue;
      }
      const prior = ledger[n.id];
      const old = prior
        ? notes.get(prior.target) || g.events.find((e) => e.id === prior.target)
        : [...notes.values(), ...g.events].find(
            (item) =>
              canon(item.text || "") === canon(n.text) &&
              item.people?.some((i) => ids.includes(i)),
          );
      if (old) {
        matches.push(n.id);
        const writable =
          old.kind === "memory" &&
          old.by === "Family tree editor" &&
          !old.private &&
          !old.published;
        if (!writable) {
          // A source-backed story stays unchanged. Keep it as the match.
          remember(n.id, old.id, stamp);
          continue;
        }
        const rewrite = canon(old.text) !== canon(n.text);
        if (
          rewrite &&
          !propose("story", n.id, old.id, [["text", old.text, n.text]], stamp)
        )
          continue;
        const tagged = union(old.people, ids);
        if (rewrite || tagged.length !== old.people.length) {
          const row = {
            ...old,
            people: tagged,
            text: rewrite ? n.text : old.text,
          };
          add("notes", row);
          notes.set(old.id, row);
        }
        remember(n.id, old.id, stamp);
      } else {
        check(!notes.has(n.id) && !prior, "Story ID conflict.");
        const row = {
          id: n.id,
          status: "reported",
          kind: "memory",
          people: ids,
          by: "Family tree editor",
          date,
          text: n.text,
        };
        add("notes", row);
        notes.set(n.id, row);
        remember(n.id, n.id, stamp);
      }
    }
    for (const m of packet.photos) {
      const ids = mapTags(m.people),
        raw = atob(m.data.split(",")[1]);
      const data = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
      const [mime, filename] = globalThis.FamilyAlbum.format(data);
      check(m.data.startsWith("data:" + mime + ";"));
      const sha256 = await digest(data);
      const stamp = await digest(bytes(JSON.stringify([sha256, ids])));
      if (same(m.id, stamp)) {
        matches.push(m.id);
        continue;
      }
      const old = [...media.values()].find((x) => x.sha256 === sha256);
      if (old) {
        matches.push(m.id);
        remember(m.id, old.id, stamp);
        const tags = union(old.people, ids);
        if (tags.length > old.people.length && !old.private && !old.published) {
          const row = { ...old, people: tags };
          add("media", row);
          media.set(old.id, row);
        }
        continue;
      }
      check(!media.has(m.id), "Picture ID conflict.");
      const row = {
        id: m.id,
        people: ids,
        events: [],
        kind: "photo",
        status: "reported",
        caption: m.caption || "Family photograph",
        filename,
        sha256,
      };
      remember(m.id, row.id, stamp);
      add("media", row);
      media.set(row.id, row);
      uploads.push({ id: row.id, data, url: m.data });
    }
    const changed =
      Object.values(changes).some((a) => a.length) ||
      JSON.stringify(current.received || {}) !== JSON.stringify(ledger);
    const currentWording = translations.filter(
      (t) => people.get(t.id).name === t.source,
    );
    return {
      album,
      changes,
      uploads,
      translations: currentWording,
      matches,
      warnings,
      changed,
      refs,
    };
  }
  return { archive, version, ref, readFile, validate, inspect, prepare };
})();
