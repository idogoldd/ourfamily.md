/* Search across both languages and join tagged media to their sources. */
const library = (() => {
  let tab = "stories",
    query = "",
    together = false;
  const picked = new Set();
  const labels = {
    en: {
      stories: "Stories",
      pictures: "Pictures",
      records: "Records",
      people: "Filter by person",
      reset: "Clear filters",
      any: "Any selected person",
      all: "Everyone selected",
      matches: "Results",
      none: "No matches. Try a different name or clear the filters.",
      find: "Search in English or Hebrew",
      archives: "Linked archive records",
      local: "Saved locally",
      photos: "Photographs",
      scans: "Scanned documents",
      back: "Previous",
      next: "Next",
      close: "Close",
      save: "Download image",
      original: "View source",
      done: "Done",
      photosFor: "Pictures and documents",
    },
    he: {
      stories: "סיפורים",
      pictures: "תמונות",
      records: "מקורות",
      people: "סינון לפי אדם",
      reset: "ניקוי מסננים",
      any: "לפחות אחד מהנבחרים",
      all: "כל הנבחרים יחד",
      matches: "תוצאות",
      none: "אין תוצאות. אפשר לנסות שם אחר או לנקות את המסננים.",
      find: "חיפוש בעברית או באנגלית",
      archives: "קישורים לארכיונים",
      local: "שמורות במכשיר",
      photos: "תצלומים",
      scans: "מסמכים סרוקים",
      back: "הקודם",
      next: "הבא",
      close: "סגירה",
      save: "הורדת תמונה",
      original: "למקור",
      done: "סיום",
      photosFor: "תמונות ומסמכים",
    },
  };
  const t = (k) => labels[pairView.code]?.[k] || labels.en[k];
  // These catalogues identify related material, even if an image cannot be copied.
  const archiveIds = {
    has: (id) => g.sources.some((s) => s.id === id && s.url),
  };
  const images = () => g.media.filter((m) => start.images?.[m.id]);
  const file = (m) => start.images[m.id];
  const caption = (m) =>
    bilingual.lookup(m, "caption", pairView.code)?.text ||
    (pairView.code === "he" && m.translation && !m.transcription
      ? m.translation
      : m.caption);
  const source = (id) => g.sources.find((s) => s.id === id);
  const idsFor = (s) => [
    ...new Set([
      ...g.people.filter((q) => q.sources?.includes(s.id)).map((q) => q.id),
      ...[...g.events, ...g.notes, ...g.media]
        .filter((e) => e.sources?.includes(s.id))
        .flatMap((e) => e.people || []),
      ...g.relationships
        .filter((r) => r.sources?.includes(s.id))
        .flatMap((r) => [r.from, r.to]),
    ]),
  ];
  const external = (s) =>
    `<a class="archive-item" data-copy target="_blank" rel="noopener noreferrer" href="${esc(s.url)}"><bdi>${esc(pairView.record(s, "title"))}</bdi> ↗</a>`;
  function strip(items, large = false) {
    return items.length
      ? `<div class="${large ? "photo-grid" : "photo-strip"}">${items.map((m) => `<button type="button" class="photo-thumb" data-photo="${esc(m.id)}" title="${esc(caption(m))}"><img loading="lazy" src="${esc(file(m))}" alt="${esc(caption(m))}">${large ? `<span data-copy dir="auto">${esc(caption(m))}</span>` : ""}</button>`).join("")}</div>`
      : "";
  }
  function profileImages(id) {
    const files = images().filter((m) => m.people.includes(id));
    const links = g.sources.filter(
      (s) => archiveIds.has(s.id) && idsFor(s).includes(id),
    );
    return files.length || links.length
      ? `<details class="profile-photos"><summary>${t("photosFor")} · ${files.length + links.length}</summary>${files.length ? `<h4>${t("local")} · ${files.length}</h4>${strip(files)}` : ""}${links.length ? `<h4>${t("archives")} · ${links.length}</h4>${links.map(external).join("")}` : ""}</details>`
      : "";
  }
  function show(button) {
    const ids = Array.from(
      button.parentElement.querySelectorAll("[data-photo]"),
      (e) => e.dataset.photo,
    );
    let i = ids.indexOf(button.dataset.photo);
    const box = document.createElement("dialog");
    box.className = "image-view";
    document.body.append(box);
    let markers;
    function paint(step) {
      markers?.disconnect();
      i = (i + step + ids.length) % ids.length;
      const m = g.media.find((m) => m.id === ids[i]),
        s = source(m.sources?.[0]);
      box.innerHTML = `<div class="row between"><b dir="ltr">${i + 1} / ${ids.length}</b><button data-dismiss>${t("close")} ×</button></div><img src="${esc(file(m))}" alt="${esc(caption(m))}"><p dir="auto" aria-live="polite">${pairView.mentions(caption(m) || "", m.people)}</p>${pictures.details(m)}<div class="row wrap between">${ids.length > 1 ? `<button class="outline" data-prev>${t("back")}</button>` : ""}<a href="${esc(file(m))}" download="${esc(m.filename)}">${t("save")}</a>${s && /^https:\/\//.test(s.url) ? `<a target="_blank" rel="noopener noreferrer" href="${esc(s.url)}">${t("original")} ↗</a>` : ""}${ids.length > 1 ? `<button class="outline" data-next>${t("next")}</button>` : ""}</div>`;
      markers = faceTools.mark(box, m);
      box
        .querySelector(
          step > 0
            ? "[data-next]"
            : step < 0
              ? "[data-prev]"
              : "[data-dismiss]",
        )
        ?.focus();
    }
    box.onclick = (e) => {
      if (e.target.matches("[data-dismiss]")) box.close();
      else if (e.target.matches("[data-next]")) paint(1);
      else if (e.target.matches("[data-prev]")) paint(-1);
    };
    box.onkeydown = (e) => {
      if (ids.length > 1 && ["ArrowLeft", "ArrowRight"].includes(e.key))
        paint(
          (e.key === "ArrowRight" ? 1 : -1) * (pairView.code === "he" ? -1 : 1),
        );
    };
    box.onclose = () => {
      markers?.disconnect();
      box.remove();
      button.focus({ preventScroll: true });
    };
    paint(0);
    box.showModal();
  }
  document.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("[data-photo]");
      if (button) show(button);
      const picker = document.getElementById("lib-picker");
      if (picker && !picker.contains(e.target)) picker.open = false;
    },
    true,
  );
  function renderPage() {
    const notes = g.notes.filter((n) => !Kin.isGenderEntry(n));
    const logs = [
      ...notes
        .filter(bilingual.owned)
        .sort((a, b) => String(b.date).localeCompare(String(a.date))),
      ...g.events,
      ...notes.filter((n) => !bilingual.owned(n)),
    ];
    const files = images()
        .slice()
        .sort(
          (a, b) =>
            Number(a.status === "documented") -
            Number(b.status === "documented"),
        ),
      sources = g.sources,
      records = new Map(sources.map((s) => [s.id, idsFor(s)]));
    const person = (q) => esc(pairView.localName(q));
    const names = new Map(g.people.map((q) => [q.id, pairView.searchNames(q)]));
    const localized = (item, f) => [
      item[f],
      ...Kin.locales().map((key) => pairView.record(item, f, Kin.locale(key))),
    ];
    const index = new Map();
    for (const item of [...logs, ...files, ...sources]) {
      const ids = item.people || records.get(item.id) || [];
      index.set(item.id, {
        ids,
        text: pairView.clean(
          [
            item.kind,
            ...Kin.locales().map((key) => Kin.locale(key).ui[item.kind]),
            item.when?.original,
            item.date,
            item.by,
            item.caption,
            item.translation,
            item.repository,
            item.reference,
            ...["title", "text", "citation", "caption"].flatMap((f) =>
              item[f] ? localized(item, f) : [],
            ),
            ...ids.flatMap((id) => names.get(id) || []),
            ...(item.locations || []).flatMap((l) => {
              const place = g.places.find((a) => a.id === l.place);
              return [place?.name, ...(place?.aliases || [])];
            }),
          ].join(" "),
        ),
      });
    }
    const people = g.people
      .slice()
      .sort((a, b) =>
        pairView
          .localName(a)
          .localeCompare(pairView.localName(b), pairView.code),
      );
    main.innerHTML = `<section class="page library">
      <div class="row wrap between"><h2>Family stories</h2><div class="row wrap">${pictures.add()}${action("story", pairView.t("addStory"), "plus", "primary story-add")}</div></div>
      <div class="lib-tabs" data-copy>${["stories", "pictures", "records"].map((k) => `<button data-section="${k}" aria-pressed="${tab === k}">${t(k)}</button>`).join("")}</div>
      <div class="lib-controls" data-copy><input type="search" dir="auto" class="search" id="lib-query" placeholder="${t("find")}" aria-label="${t("find")}" value="${esc(query)}">
      <details id="lib-picker"><summary>${t("people")} <span></span> ▾</summary><div class="lib-panel">
      <input type="search" dir="auto" aria-label="${t("people")}" placeholder="${t("find")}"><div id="lib-options"></div><button class="primary" data-done>${t("done")}</button></div></details>
      <button id="lib-reset">${t("reset")}</button></div><div class="row wrap" id="lib-chips" data-copy></div>
      <p class="muted" role="status" id="lib-count" data-copy></p><div id="lib-results"></div>
      </section>`;
    const picker = $("#lib-picker"),
      input = picker.querySelector("input"),
      options = $("#lib-options");
    function choices() {
      const term = pairView.clean(input.value);
      options.innerHTML =
        people
          .filter((q) => names.get(q.id).some((name) => name.includes(term)))
          .map(
            (q) =>
              `<label><input type="checkbox" value="${esc(q.id)}" ${picked.has(q.id) ? "checked" : ""}><span><bdi>${person(q)}</bdi><small>${esc(pairView.translate(roleFor(q.id)))}</small></span></label>`,
          )
          .join("") || `<p>${t("none")}</p>`;
    }
    function refresh() {
      const terms = pairView.clean(query).split(" ").filter(Boolean);
      function match(item) {
        const { ids, text } = index.get(item.id);
        return (
          (!picked.size ||
            [...picked][together ? "every" : "some"]((id) =>
              ids.includes(id),
            )) &&
          terms.every((word) => text.includes(word))
        );
      }
      $("#lib-reset").disabled = !query && !picked.size;
      picker.querySelector("summary span").textContent = picked.size
        ? "· " + picked.size
        : "";
      $("#lib-chips").innerHTML =
        [...picked]
          .map(
            (id) =>
              `<span class="selected-person">${pairView.profileLink(id, pairView.localName(p(id)))}<button data-remove="${esc(id)}" aria-label="${pairView.code === "he" ? "הסרה מהסינון" : "Remove filter"} · ${person(p(id))}">×</button></span>`,
          )
          .join("") +
        (picked.size > 1
          ? `<button class="outline" data-match aria-pressed="${together}">${t(together ? "all" : "any")} ⇄</button>`
          : "");
      const area = $("#lib-results");
      let count = 0;
      if (tab === "stories") {
        const rows = logs.filter(match);
        count = rows.length;
        area.innerHTML = `<div class="grid">${rows
          .map((e) => {
            const pics = pictures.linked(e.id);
            const links = (e.sources || [])
              .filter((id) => archiveIds.has(id))
              .map(source)
              .filter(Boolean);
            return `<article><div class="eyebrow">${esc(e.status || "Reported")}</div><h3>${esc(e.kind || "Memory")}</h3>${e.when?.original ? `<bdi class="muted">${esc(e.when.original)}</bdi>` : ""}${strip(pics)}${pairView.narrative(e)}${pictures.add("", e.id)}${links.map(external).join("")}</article>`;
          })
          .join("")}</div>`;
      } else if (tab === "pictures") {
        const pics = files.filter(match),
          links = sources.filter((s) => archiveIds.has(s.id) && match(s));
        count = pics.length + links.length;
        area.innerHTML =
          ["photos", "scans"]
            .map((k) => {
              const group = pics.filter(
                (m) => (m.kind === "document") === (k === "scans"),
              );
              return group.length
                ? `<h3>${t(k)} · ${group.length}</h3>${strip(group, true)}`
                : "";
            })
            .join("") +
          (links.length
            ? `<h3>${t("archives")} ↗ · ${links.length}</h3><div class="grid">${links.map(external).join("")}</div>`
            : "");
      } else {
        const rows = sources.filter(match);
        count = rows.length;
        area.innerHTML = `<div class="grid">${rows.map((s) => pairView.source(s).replace("</article>", () => strip(files.filter((m) => m.sources?.includes(s.id))) + "</article>")).join("")}</div>`;
      }
      $("#lib-count").textContent = count
        ? t("matches") + " · " + count
        : t("none");
      pairView.ui(area);
    }
    input.oninput = choices;
    picker.ontoggle = () => {
      if (picker.open) {
        choices();
        input.focus();
      }
    };
    picker.onkeydown = (e) => {
      if (e.key === "Escape") {
        picker.open = false;
        picker.querySelector("summary").focus();
      }
    };
    picker.querySelector("[data-done]").onclick = () => (picker.open = false);
    options.onchange = (e) => {
      const c = e.target;
      if (c.checked) picked.add(c.value);
      else picked.delete(c.value);
      refresh();
    };
    $("#lib-query").oninput = (e) => {
      query = e.target.value;
      refresh();
    };
    $("#lib-reset").onclick = () => {
      query = input.value = $("#lib-query").value = "";
      picked.clear();
      together = false;
      refresh();
    };
    $("#lib-chips").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.remove) picked.delete(b.dataset.remove);
      else together = !together;
      refresh();
    };
    for (const b of main.querySelectorAll("[data-section]"))
      b.onclick = () => {
        tab = b.dataset.section;
        for (const btn of main.querySelectorAll("[data-section]"))
          btn.setAttribute("aria-pressed", String(btn === b));
        refresh();
      };
    refresh();
  }
  return {
    strip,
    renderPage,
    idsFor,
    profileImages,
    t,
    file,
    has: (m) => !!start.images?.[m.id],
    select: (key, reset = false) => {
      tab = key;
      if (reset) {
        picked.clear();
        query = "";
        together = false;
      }
    },
  };
})();
