/* Portrait crops and story links never modify the original media. */
globalThis.FamilyAlbum = (() => {
  const blank = () => ({ portraits: {}, stories: {}, faces: {} });
  const limit = 16 * 1024 * 1024;
  function picture(g, album, person) {
    const id = album.portraits[person];
    if (id === null) return;
    return g.media.find(
      (m) =>
        m.people.includes(person) &&
        (id !== undefined
          ? m.id === id
          : m.kind === "portrait" && m.people.length === 1),
    );
  }
  function format(bytes) {
    const at = (i, letters) =>
      [...letters].every((c, j) => bytes[i + j] === c.charCodeAt(0));
    if (bytes.length > limit || bytes.length < 12)
      throw Error("Invalid image size.");
    if (at(0, "\xff\xd8\xff")) return ["image/jpeg", "original.jpg"];
    if (at(0, "\x89PNG\r\n\x1a\n") && at(12, "IHDR"))
      return ["image/png", "original.png"];
    if (at(0, "RIFF") && at(8, "WEBP") && at(12, "VP8"))
      return ["image/webp", "original.webp"];
    throw Error("Unsupported picture format.");
  }
  const eligible = (n) =>
    !(
      n.by === "Family tree editor" &&
      n.kind === "research" &&
      /^Gender · /.test(n.text)
    );
  function stories(g, album, m) {
    // Keep the original archive's source-based matches until someone edits
    // this picture. An explicit empty list must stay empty after a reload.
    const manual = album.stories[m.id];
    const matches = (row) =>
      row.sources?.some((id) => m.sources?.includes(id)) &&
      row.people.some((id) => m.people.includes(id));
    const events =
      m.events?.length || manual
        ? m.events || []
        : g.events.filter(matches).map((e) => e.id);
    const notes =
      manual ??
      g.notes.filter((n) => eligible(n) && matches(n)).map((n) => n.id);
    return [...events, ...notes];
  }
  function plan(g, current, op, file) {
    const album = structuredClone(current);
    function check(ok) {
      if (!ok) throw Error("Invalid picture selection.");
    }
    const ids = (list, valid) => {
      check(
        Array.isArray(list) &&
          new Set(list).size === list.length &&
          list.length <= 1000 &&
          list.every((id) => valid.has(id)),
      );
      return list;
    };
    const people = new Set(g.people.map((p) => p.id));
    const events = new Set(g.events.map((e) => e.id));
    const notes = new Set(g.notes.filter(eligible).map((n) => n.id));
    const old = g.media.find((m) => m.id === op.id);
    if (old) check(["portrait", "document", "photo"].includes(old.kind));
    if (op.kind === "portrait") {
      check(!file && people.has(op.person) && (op.id === null || old));
      album.portraits[op.person] = op.id;
      // An explicit choice from the full album also tags this person.
      const changes =
        old && !old.people.includes(op.person)
          ? { media: [{ ...old, people: [...old.people, op.person] }] }
          : {};
      return { changes, album };
    }
    check(op.kind === "photo" && (/^m[0-9a-f]{24}$/.test(op.id) || old));
    check(file ? !old : !!old);
    const tagged = ids(op.people, people);
    const attached = ids(op.stories, new Set([...events, ...notes]));
    const selected = ids(op.profiles, new Set(tagged));
    const row = old
      ? { ...old }
      : {
          id: op.id,
          kind: "photo",
          status: "reported",
          filename: file.filename,
          sha256: file.sha256,
        };
    if (!old || old.status !== "documented") {
      check(
        typeof op.caption === "string" &&
          op.caption.trim() &&
          op.caption.length <= 1000,
      );
      row.caption = op.caption.trim();
      if (op.translation) {
        check(
          typeof op.translation === "string" && op.translation.length <= 1000,
        );
        row.translation = op.translation.trim();
      } else delete row.translation;
    }
    // Fractions of the decoded, oriented original, in left/top/width/height order.
    album.faces ??= {};
    const previous = album.faces[row.id] || {};
    const regions =
      op.faces ??
      Object.fromEntries(
        Object.entries(previous).filter(([id]) => tagged.includes(id)),
      );
    check(typeof regions === "object" && !Array.isArray(regions));
    for (const [id, rect] of Object.entries(regions)) {
      check(
        tagged.includes(id) &&
          Array.isArray(rect) &&
          rect.length === 4 &&
          rect.every(Number.isFinite),
      );
      const [x, y, w, h] = rect;
      check(
        x >= 0 &&
          y >= 0 &&
          w > 0 &&
          h > 0 &&
          x + w <= 1.0000001 &&
          y + h <= 1.0000001,
      );
    }
    if (Object.keys(regions).length)
      album.faces[row.id] = structuredClone(regions);
    else delete album.faces[row.id];
    row.people = tagged;
    row.events = attached.filter((id) => events.has(id));
    album.stories[row.id] = attached.filter((id) => notes.has(id));
    for (const id of new Set([...(old?.people || []), ...tagged])) {
      if (selected.includes(id)) album.portraits[id] = row.id;
      else if (picture(g, current, id)?.id === row.id)
        album.portraits[id] = null;
    }
    return { changes: { media: [row] }, album };
  }
  return { blank, limit, picture, format, plan, stories };
})();
