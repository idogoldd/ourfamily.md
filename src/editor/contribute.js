/* Build a fresh, portable family edition from approved material. Never
 * serialize the owner DOM or supply a second, unfiltered graph to Atlas. */
const branchFiles = (() => {
  const fields = (row, keys) =>
    Object.fromEntries(
      keys.filter((k) => row[k] !== undefined).map((k) => [k, row[k]]),
    );
  const t = (en, he) => (pairView.code === "he" ? he : en);
  const str = (data) => JSON.stringify(data).replaceAll("<", "\\u003c");
  const empty = () => ({
    format: FamilyExchange.version,
    archive: FamilyExchange.archive,
    people: [],
    updates: [],
    links: [],
    stories: [],
    photos: [],
  });
  function inject(template, data) {
    const slot =
      /(<script type="application\/json" id="tree-data">)(?=<\/script>)/g;
    if (template.match(slot)?.length !== 1)
      throw Error("Invalid editor template");
    return template.replace(slot, (head) => head + str(data));
  }
  // The cut tool only downloads a new Blob. Never pass the source file
  // or an archive write handle to an export, even when cutting a branch again.
  const offeredNames = new Set();
  const nameKey = (name) => name.normalize("NFKC").toLowerCase();
  function defaultName(id, now = new Date()) {
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((n) => String(n).padStart(2, "0"))
      .join("-");
    return pairView.localName(p(id)) + " - " + date;
  }
  function cleanName(value) {
    // Limit both Unicode text length and filename bytes, allowing space for
    // a collision suffix. Never interpret a typed name as a path or HTML.
    const normalized = String(value || "")
      .normalize("NFC")
      .replace(
        /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>:"/\\|?*]+/g,
        " ",
      )
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\.+|[. ]+$/g, "")
      .replace(/(?:\.html?)+$/i, "")
      .trim();
    let name = "",
      bytes = 0;
    const encoder = new TextEncoder();
    for (const char of normalized) {
      bytes += encoder.encode(char).length;
      if (bytes > 210 || name.length >= 100) break;
      name += char;
    }
    name = name.replace(/[. ]+$/g, "");
    return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name)
      ? "_" + name
      : name;
  }
  function filename(title) {
    const stem = cleanName(title) || t("Family tree", "אילן יוחסין");
    let current = location.pathname.split("/").pop();
    try {
      current = decodeURIComponent(current);
    } catch {}
    const reserved = new Set([
      nameKey(current),
      "family tree.html",
      "family tree.htm",
    ]);
    if (g.title) reserved.add(nameKey(cleanName(g.title) + ".html"));
    let candidate = stem + ".html";
    for (
      let n = 2;
      reserved.has(nameKey(candidate)) || offeredNames.has(nameKey(candidate));
      n++
    )
      candidate = stem + " (" + n + ").html";
    return candidate;
  }
  function nameField(hint = "ct-file-hint") {
    return `<label class="ct-name" data-copy>${t("Exported tree name", "שם העץ לייצוא")}<input data-export-name type="text" dir="auto" maxlength="100" autocomplete="off" spellcheck="false" aria-describedby="${hint}"></label>
      <div id="${hint}" class="ct-file-hint" data-copy>${t("Filename", "שם הקובץ")} · <bdi data-filename dir="ltr"></bdi></div>`;
  }
  function chosenName(box = dialog) {
    const input = box.querySelector("[data-export-name]");
    return cleanName(input.value) || cleanName(input.placeholder);
  }
  function wireName(
    box = dialog,
    id = scope === "core" && dual.ready() ? dual.first() : workspace.root(),
  ) {
    const input = box.querySelector("[data-export-name]");
    input.value = input.placeholder = defaultName(id);
    input.oninput = () => {
      box.querySelector("[data-filename]").textContent = filename(
        chosenName(box),
      );
    };
    input.oninput();
  }
  function downloadCopy(html, title) {
    const file = filename(title);
    offeredNames.add(nameKey(file));
    download(file, html, "text/html;charset=utf-8");
  }
  async function exportHtml(model, keep, extras, faces, editable, title) {
    const readOnly = start.branch?.mode === "reader" || !editable;
    const graph = {
      version: g.version,
      title: cleanName(title) || "Family tree",
      people: [],
      relationships: [],
      events: [],
      notes: [],
      places: [],
      media: [],
      sources: [],
    };
    const out = {
      g: graph,
      album: FamilyAlbum.blank(),
      translations: {},
      images: {},
      archive: start.archive,
      branch: {
        mode: readOnly ? "reader" : "editable",
        lang: pairView.code,
        unlinked: [],
      },
    };
    const people = new Map(),
      refs = new Map(),
      locations = new Set();
    await Promise.all(
      [...keep].map(async (id) => {
        const ref = /^o[0-9a-f]{24}$/.test(id)
          ? id
          : await FamilyExchange.ref(id);
        people.set(id, ref);
      }),
    );
    const ids = (list) => [
      ...new Set(
        (list || []).filter((id) => people.has(id)).map((id) => people.get(id)),
      ),
    ];
    const map = (key, prefix) => {
      if (!refs.has(key)) refs.set(key, uuid(prefix));
      return refs.get(key);
    };
    const sources = (q) =>
      (q.sources || [])
        .filter((id) => sourceIds.has(id))
        .map((id) => map(id, "s"));
    const selected = extras.filter(
      (e) => e.ids.length && e.ids.every((id) => keep.has(id)),
    );
    const of = (kind) => selected.filter((e) => e.kind === kind);
    const profiles = new Set(of("profile").map((it) => it.ids[0]));
    const sourceIds = new Set(of("source").map((it) => it.row.id));
    const storyIds = new Set(of("story").map((it) => it.row.id));
    const tagged = new Map();
    // Keep the translations of approved fields only. Build new keys using
    // edition IDs, so a deleted or unchecked record cannot resurface by language.
    function wording(original, row, keys) {
      for (const k of keys)
        for (const lang of ["en", "he"]) {
          if (!row[k]) continue;
          const text =
            k === "name" && people.has(original.id)
              ? pairView.nameIn(original, lang)
              : pairView.record(original, k, Kin.locale(lang));
          if (text && text !== row[k])
            out.translations[[row.id, k, lang].join(":")] = {
              source: row[k],
              text,
              manual: true,
            };
        }
      return row;
    }
    for (const entry of of("source")) {
      const q = entry.row,
        id = map(q.id, "s");
      const row = {
        id,
        ...fields(q, ["title", "citation", "kind", "repository"]),
      };
      if (/^https?:\/\//i.test(q.url || "")) row.url = q.url;
      graph.sources.push(wording(q, row, ["title", "citation"]));
      for (const person of entry.ids) {
        if (!tagged.has(person)) tagged.set(person, []);
        tagged.get(person).push(id);
      }
    }
    graph.root = people.get(model.root);
    for (const q of g.people)
      if (keep.has(q.id)) {
        const id = people.get(q.id),
          en = pairView.nameIn(q, "en"),
          he = pairView.nameIn(q, "he");
        const row = {
          id,
          name: en || he,
          gender: pairView.gender(q),
          sources: tagged.get(q.id) || [],
        };
        if (he && he !== row.name)
          row.names = [{ value: he, kind: "Hebrew name", script: "Hebr" }];
        if (profiles.has(q.id)) {
          Object.assign(
            row,
            fields(q, ["status", "born", "died", "life", "summary"]),
          );
          if (q.names?.length)
            row.names = q.names.map((n) =>
              fields(n, ["value", "kind", "language", "script"]),
            );
          if (q.aliases?.length) row.aliases = [...q.aliases];
        }
        graph.people.push(wording(q, row, ["name", "born", "died", "summary"]));
      }
    for (const r of model.rel) {
      if (!keep.has(r.from) || !keep.has(r.to)) continue;
      graph.relationships.push({
        id: uuid("r"),
        from: people.get(r.from),
        to: people.get(r.to),
        ...fields(r, ["kind", "status", "lineage", "former"]),
        sources: sources(r),
      });
    }
    const events = new Set(g.events.map((e) => e.id));
    for (const entry of of("story")) {
      const q = entry.row,
        event = events.has(q.id);
      const row = {
        id: map(q.id, event ? "e" : "n"),
        people: ids(entry.ids),
        sources: sources(q),
        ...fields(q, ["kind", "text", "status", "date"]),
      };
      if (event) {
        // Structured dates and location edges drive both the line and the map.
        if (q.year !== undefined) row.year = q.year;
        if (q.endYear !== undefined) row.endYear = q.endYear;
        if (q.when) row.when = structuredClone(q.when);
        row.locations = (q.locations || [])
          .filter(
            (l) =>
              g.places.some((p) => p.id === l.place && !p.private) &&
              (!l.person || keep.has(l.person)),
          )
          .map((l) => {
            locations.add(l.place);
            return { place: map(l.place, "l"), ...fields(l, ["role"]) };
          });
        if (q.accounts)
          row.accounts = q.accounts
            .filter((a) => a.person && keep.has(a.person))
            .map((a) => ({
              person: people.get(a.person),
              ...fields(a, ["text", "kind"]),
              sources: sources(a),
            }));
      }
      graph[event ? "events" : "notes"].push(wording(q, row, ["text"]));
    }
    for (const place of g.places)
      if (locations.has(place.id)) {
        graph.places.push(
          wording(
            place,
            {
              id: map(place.id, "l"),
              ...fields(place, [
                "name",
                "country",
                "lat",
                "lng",
                "precision",
                "aliases",
              ]),
            },
            ["name"],
          ),
        );
      }
    const images = new Map();
    for (const it of of("photo")) {
      const m = it.m,
        mid = map(m.id, "m"),
        tags = ids(it.ids);
      const links = FamilyAlbum.stories(g, album, m).filter((id) =>
        storyIds.has(id),
      );
      const row = {
        id: mid,
        kind: m.kind,
        filename: "picture.jpg",
        caption: m.caption || it.text,
        ...fields(m, ["status", "translation"]),
        sources: sources(m),
        people: tags,
        events: links.filter((id) => events.has(id)).map((id) => refs.get(id)),
      };
      out.album.stories[mid] = links
        .filter((id) => !events.has(id))
        .map((id) => refs.get(id));
      const boxes = Object.entries(album.faces?.[m.id] || {}).filter(([id]) =>
        it.ids.includes(id),
      );
      if (boxes.length)
        out.album.faces[mid] = Object.fromEntries(
          boxes.map(([id, box]) => [people.get(id), box]),
        );
      graph.media.push(wording(m, row, ["caption"]));
      out.images[mid] = it.image;
      images.set(m.id, mid);
      // Retain the digest of this edition's own pixels for local duplicate checks.
      const raw = atob(it.image.split(",")[1]),
        bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      row.sha256 = Array.from(new Uint8Array(digest), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
    }
    for (const id of keep) {
      const key = people.get(id);
      out.album.portraits[key] = null;
      if (!faces.has(id)) continue;
      const old = pictures.avatar(id),
        full = images.get(old?.id);
      if (full) {
        out.album.portraits[key] = full;
        continue;
      }
      const pid = uuid("m");
      out.album.portraits[key] = pid;
      out.images[pid] = faces.get(id);
      graph.media.push({
        id: pid,
        kind: "portrait",
        filename: "portrait.jpg",
        caption: pairView.localName(p(id)),
        people: [key],
        events: [],
        sources: [],
      });
    }
    // An explicitly requested unlinked supplement is kept outside every
    // directory, index and Atlas layer. It never restores people or pins.
    for (const item of extras)
      if (!item.ids.length)
        out.branch.unlinked.push({ text: item.text, image: item.image });
    out.viewSettings = {
      id: graph.root,
      layout: "vertical",
      depth: 0,
      closed: false,
      auto: false,
    };
    if (!readOnly) {
      out.changes = empty();
      out.branch.base = baseline(graph);
    }
    // Keep only wording that still matches the approved export, including nested fields.
    out.dictionary = FamilyTools.relevant(graph, start.dictionary || {});
    return inject(original, out);
  }
  function baseline(graph) {
    return {
      people: structuredClone(graph.people),
      relationships: graph.relationships.map((r) => r.id),
      ratings: Object.fromEntries(
        graph.relationships.map((r) => [r.id, r.status || ""]),
      ),
      notes: graph.notes.map((n) => n.id),
      media: graph.media.map((m) => m.id),
    };
  }
  function changes() {
    const packet = empty(),
      base = start.branch.base;
    const profiles = new Map(base.people.map((q) => [q.id, q]));
    const hebrew = (q) =>
      q.names?.find((n) => n.script === "Hebr" || n.language === "he")?.value ||
      "";
    for (const q of g.people) {
      const prev = profiles.get(q.id),
        added = q.names?.find(
          (n) =>
            n.kind === "Hebrew name" &&
            !(prev?.names || []).some((a) => a.value === n.value),
        );
      const row = {
        id: q.id,
        name: q.name,
        status: q.status && prev?.status !== q.status ? q.status : "",
        he: added?.value || hebrew(q),
        born: q.born || "",
        died: q.died || "",
        summary: q.summary || "",
      };
      if (!prev) {
        packet.people.push(row);
        continue;
      }
      for (const k of ["born", "died", "summary"])
        if (prev[k] === q[k]) row[k] = "";
      if (
        q.name !== prev.name ||
        added ||
        row.born ||
        row.died ||
        row.summary ||
        row.status
      )
        packet.updates.push({
          ...row,
          original: prev.name,
          other: hebrew(prev),
        });
    }
    for (const r of g.relationships)
      if (
        !base.relationships.includes(r.id) ||
        (base.ratings && r.status && base.ratings[r.id] !== r.status)
      )
        packet.links.push(fields(r, ["id", "from", "to", "kind", "status"]));
    for (const n of g.notes)
      if (
        !base.notes.includes(n.id) &&
        n.kind === "memory" &&
        !Kin.isGenderEntry(n)
      )
        packet.stories.push(fields(n, ["id", "people", "text"]));
    for (const m of g.media)
      if (!base.media.includes(m.id) && m.people?.length && start.images[m.id])
        packet.photos.push({
          id: m.id,
          people: m.people,
          caption: m.caption || "",
          data: start.images[m.id],
        });
    return packet;
  }
  function saveCopy() {
    const next = {
      ...start,
      g,
      translations,
      album,
      images: start.images,
      viewSettings: workspace.state,
      branch: { ...start.branch, lang: pairView.code },
      changes: start.branch.mode === "editable" ? changes() : undefined,
    };
    const title = chosenName();
    next.g = { ...g, title };
    downloadCopy(inject(original, next), title);
    dirty = false;
    dialog.close();
    header();
    notify("Open the downloaded file to continue next time.");
  }
  function send() {
    const packet = changes();
    if (!Object.values(packet).some((q) => Array.isArray(q) && q.length)) {
      notify(t("No new contributions yet.", "אין תוספות חדשות."));
      return;
    }
    const text = JSON.stringify(packet);
    if (new Blob([text]).size > 95 * 1024 * 1024) {
      notify(
        t(
          "Changes exceed 95 MB. Save the editable copy.",
          "השינויים גדולים מ־95 מ״ב. שמרו את העותק לעריכה.",
        ),
      );
      return;
    }
    download("Family changes.json", text, "application/json");
  }
  // Only owner files can export a reusable archive dictionary. Field-specific
  // translations that disagree for the same source remain in the HTML only.
  function exportWording(code) {
    const strings = new Map(Object.entries(start.dictionary?.[code] || {}));
    const choices = new Map(),
      skip = new Set();
    for (const rows of [
      g.people,
      g.places,
      g.sources,
      g.events,
      g.notes,
      g.media,
    ]) {
      for (const row of rows)
        for (const k of [
          "name",
          "title",
          "text",
          "summary",
          "born",
          "died",
          "caption",
          "citation",
          "country",
          "precision",
        ]) {
          const source = row[k];
          if (!source || source.length > 20000) continue;
          const entry = translations[[row.id, k, code].join(":")];
          if (!entry?.manual || entry.source !== source || !entry.text?.trim())
            continue;
          if (
            entry.text.length > 20000 ||
            (choices.has(source) && choices.get(source) !== entry.text)
          )
            skip.add(source);
          choices.set(source, entry.text);
        }
    }
    for (const [source, text] of choices)
      if (!skip.has(source)) strings.set(source, text);
    for (const source of skip) strings.delete(source);
    if (skip.size)
      notify(
        t(
          "Conflicting or oversized entries were omitted.",
          "ערכים סותרים או ארוכים מדי הושמטו.",
        ),
      );
    download(
      code + ".json",
      JSON.stringify({ strings: Object.fromEntries(strings) }, null, 2),
      "application/json",
    );
  }
  function backup() {
    if (start.branch.mode === "owner") {
      openBox(
        "Save copy",
        `<div class="inner"><p>${t("Keep the downloaded file as your working copy. It includes all records and pictures in this tree. Use Cut the tree to share a smaller branch.", "הקובץ שתורידו ישמש להמשך העריכה ויכלול את כל הרשומות והתמונות בעץ. לשיתוף ענף קטן יותר בחרו בחיתוך עץ.")}</p>
      ${nameField()}
      <div class="row wrap">${action("html", "Save updated HTML", "save", "primary")}${action("merge", mergeUI.title(), "save", "outline")}</div>
      <details data-copy><summary>${t("Export translations", "ייצוא תרגומים")}</summary><p>${t("For the private translations folder. Review dictionary matches and manual edits before publishing. The same wording can occur in multiple records.", "לתיקיית התרגומים הפרטית. בדקו את התרגומים והתיקונים הידניים לפני פרסום. אותו נוסח עשוי להופיע בכמה רשומות.")}</p>
      <div class="row"><button type="button" class="outline" data-dict="en">English · en.json</button><button type="button" class="outline" data-dict="he">עברית · he.json</button></div></details></div>`,
      );
      for (const button of dialog.querySelectorAll("[data-dict]"))
        button.onclick = () => exportWording(button.dataset.dict);
      wireName();
      return;
    }
    openBox(
      "Save copy",
      `<div class="inner"><h2>${t("Your family contributions", "התוספות שלכם")}</h2><p>${t("Save the editable HTML to continue later. Send the changes file back to the owner to merge new people, relationships, profile suggestions, stories and tagged photos.", "שמרו את קובץ העץ לעריכה כדי להמשיך בהמשך. שלחו את קובץ השינויים לבעלי העץ למיזוג אנשים, קשרים, הצעות לפרופילים, סיפורים ותמונות מתויגות.")}</p>
   ${nameField()}
   <div class="row wrap">${action("html", "Save updated HTML", "save", "primary")}${action("return", t("Download changes", "הורדת שינויים"), "save", "outline")}${action("merge", mergeUI.title(), "save", "outline")}</div>
   <p class="branch-message">${t("Personal settings, portrait choices, translations and edits to existing pictures stay in this copy. New pictures are returned with original metadata.", "הגדרות, בחירת תמונות פרופיל, תרגומים ושינויים בתמונות קיימות נשארים בעותק הזה. תמונות חדשות מוחזרות עם נתוני הצילום המקוריים.")}</p></div>`,
    );
    wireName();
  }
  function loose(id) {
    if (id !== g.root || !start.branch.unlinked.length) return "";
    return `<details><summary>${t("Unlinked material", "חומרים ללא שיוך")}</summary>${start.branch.unlinked.map((row) => `${row.image ? `<img style="max-width:100%" src="${esc(row.image)}" alt="">` : ""}<p dir="auto">${esc(row.text)}</p>`).join("")}</details>`;
  }
  return {
    nameField,
    wireName,
    chosenName,
    defaultName,
    cleanName,
    filename,
    exportHtml,
    downloadCopy,
    saveCopy,
    send,
    backup,
    loose,
  };
})();
