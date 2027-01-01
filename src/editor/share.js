/* The downloaded document is built from an allow-list, not a copy of the
   editor. Use the same graph for preview and export. */
function familyViewport(area, world, points, root) {
  let x = 0,
    y = 0,
    z = 1,
    lock = false,
    prev = null;
  const width = () => area.clientWidth,
    height = () => area.clientHeight;
  const left = Math.min(...points.map((n) => n.x)) - 135,
    right = Math.max(...points.map((n) => n.x)) + 135,
    top = Math.min(...points.map((n) => n.y)) - 95,
    bottom = Math.max(...points.map((n) => n.y)) + 95;
  const scale = () =>
    Math.min(width() / (right - left), (height() - 54) / (bottom - top), 1.2);
  const pose = () => {
    world.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + z + ")";
  };
  function focus(id, factor = Math.max(z, 0.94)) {
    const point = points.find((n) => n.id === id);
    if (!point) return;
    z = factor;
    x = width() / 2 - point.x * z;
    y = (height() - 50) / 2 - point.y * z;
    pose();
  }
  function fit() {
    z = scale();
    x = width() / 2 - ((left + right) * z) / 2;
    y = (height() - 50) / 2 - ((top + bottom) * z) / 2;
    pose();
  }
  function zoom(factor, a = width() / 2, b = (height() - 48) / 2) {
    const before = z;
    z = Math.min(3.2, Math.max(scale() * 0.6, z * factor));
    x = a - ((a - x) * z) / before;
    y = b - ((b - y) * z) / before;
    pose();
  }
  const pointers = new Map();
  function measure() {
    const [a, b] = [...pointers.values()];
    if (!a) return null;
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          len: Math.hypot(a.x - b.x, a.y - b.y),
        }
      : { ...a, len: 0 };
  }
  area.onwheel = (e) => {
    e.preventDefault();
    const b = area.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey || (!e.deltaX && Math.abs(e.deltaY) > 55))
      zoom(Math.exp(-e.deltaY * 0.0025), e.clientX - b.left, e.clientY - b.top);
    else {
      x -= e.deltaX;
      y -= e.deltaY;
      pose();
    }
  };
  area.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest("[data-pan]")) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lock = pointers.size > 1;
    prev = measure();
  };
  area.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = measure(),
      dx = now.x - prev.x,
      dy = now.y - prev.y;
    if (!lock && Math.hypot(dx, dy) < 5) return;
    lock = true;
    area.setPointerCapture(e.pointerId);
    x += dx;
    y += dy;
    if (now.len && prev.len) {
      const b = area.getBoundingClientRect();
      zoom(now.len / prev.len, now.x - b.left, now.y - b.top);
    } else pose();
    prev = now;
  };
  area.onpointerup = area.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    prev = measure();
  };
  area.addEventListener(
    "click",
    (e) => {
      if (lock && e.detail && !e.target.closest("[data-pan]")) {
        e.stopImmediatePropagation();
        lock = false;
      }
    },
    { capture: true },
  );
  area.querySelectorAll("[data-pan]").forEach(
    (b) =>
      (b.onclick = () => {
        const v = b.dataset.pan;
        if (v === "fit") fit();
        else if (v === "home") focus(root, 1);
        else zoom(+v);
      }),
  );
  const start = () => {
    fit();
    if (z < 0.61) focus(root, width() < 660 ? 0.73 : 0.82);
  };
  const observer = new ResizeObserver(() => {
    if (!area.isConnected) {
      observer.disconnect();
      return;
    }
    start();
  });
  observer.observe(area);
  start();
  return { focus, fit, dispose: () => observer.disconnect() };
}
const shareTree = (() => {
  const messages = {
    en: {
      cut: "Cut the tree",
      export: "Cut and export",
      share: "Share a copy",
      pick: "Choose branches",
      preview: "Preview copy",
      back: "Show full tree",
      review: "Review copy",
      hint: "Tap a person to fade their side. Choose a specific line or restore it in the menu.",
      in: "Included",
      out: "Left out",
      selected: "Excluded branches",
      reset: "Reset",
      none: "No branches excluded yet.",
      safe: "Your original tree stays intact.",
      privacy: "Names and relationships only",
      extras:
        "Choose optional pictures, stories and sources before downloading.",
      restore: "Restore branch",
      close: "Close",
      start: "Starting person",
      line: "Select a line",
      whole: "Entire archive",
      view: "Current view",
      find: "Find a person",
      fit: "Fit tree",
      home: "Center",
      side: "This side of the family",
      anc: "Person and ancestors",
      parents: "Both parents’ lines",
      parent: "Disconnect parent",
      alternate: "Kept through another connection",
      editable: "Editable copy",
      return:
        "Relatives can add people, stories and pictures offline. Ask them to send you the downloaded changes file. Open Merge changes under Backup or Save copy to review it.",
      removeOnly: "Remove content linked only to people left out",
      linked:
        "Items shared with at least one included person stay in the copy. Clearing this box also shares material with no remaining person, under the starting profile.",
      shared: "Shared across this cut",
      loose: "No remaining tags",
      allItems: "Select all content",
      formats: "Read-only or editable",
      reviewContent: "Review stories, pictures and sources before sharing.",
      mixedRisk:
        "Text and images may still name or show people you cut. Read through the selected content before sharing. Profile details include spellings. Selected records can include both languages, dates, places and source links.",
      desc: "Person and descendants",
      only: "Only this person",
      warning:
        "Review each item for other people or private details. Selected text is shared exactly as shown. Pictures are re-encoded without camera metadata.",
      profile: "Profile details",
      face: "Portraits",
      photo: "Photos",
      story: "Stories",
      source: "Sources",
      cancel: "Back to cuts",
      copyNote:
        "Downloads a separate HTML copy. Your open tree stays unchanged.",
      download: "Download copy",
      copy: "Read-only copy",
      saved: "Copy downloaded",
      wait: "Preparing copy…",
      failed: "Could not prepare every item. Check the pictures and try again.",
      info: "Atlas, Timeline and Sources work offline with the people and records you include.",
      previewing: "Showing only included people",
      resetView: "Switching views clears the current cuts. Continue?",
      empty: "No matches",
      chosen: "selected",
      confirm: "Apply",
      pending: "Tap a name to cut a branch.",
      more: "Options",
      details: "Review people",
      keep: "Keep this person",
      hide: "Hide options",
      show: "Show options",
      away: "Faded names stay out of the copy.",
      terms: "There may be shared ancestors. Check the names before exporting.",
    },
    he: {
      cut: "חיתוך העץ",
      export: "חיתוך וייצוא",
      share: "שיתוף עותק",
      pick: "בחירת ענפים",
      preview: "תצוגה מקדימה",
      back: "חזרה לעץ המלא",
      review: "בדיקת העותק",
      hint: "לחצו על אדם כדי לעמעם את הצד שלו. בתפריט אפשר לבחור ענף מסוים או להחזירו.",
      in: "בעותק",
      out: "מחוץ לעותק",
      selected: "ענפים שהוסרו מהעותק",
      reset: "איפוס",
      none: "טרם הוסרו ענפים.",
      safe: "העץ המקורי נשמר ללא שינוי.",
      privacy: "שמות וקשרים בלבד",
      extras: "לפני ההורדה ניתן לבחור תמונות, סיפורים ומקורות.",
      restore: "החזרת הענף",
      close: "סגירה",
      start: "במרכז העץ",
      line: "בחירת ענף",
      whole: "כל הארכיון",
      view: "התצוגה הנוכחית",
      find: "חיפוש אדם",
      fit: "התאמת העץ",
      home: "מרכוז",
      side: "הצד הזה של המשפחה",
      anc: "האדם ואבות המשפחה",
      parents: "שני ענפי ההורים",
      parent: "ניתוק ההורה",
      alternate: "נשארו דרך קשר אחר",
      editable: "עותק לעריכה",
      return:
        "קרובי המשפחה יוכלו להוסיף אנשים, סיפורים ותמונות ללא חיבור לרשת. בקשו שישלחו את קובץ השינויים. לבדיקתו פתחו מיזוג שינויים בתפריט גיבוי או שמירת עותק.",
      removeOnly: "הסרת תוכן שמשויך רק לאנשים שהוצאו מהעץ",
      linked:
        "פריט שמשויך לפחות לאדם אחד שנשאר ייכלל בעותק. ביטול הסימון יוסיף לכרטיס האדם המרכזי גם חומרים ללא שיוך שנותר.",
      shared: "משותף לשני הצדדים",
      loose: "ללא שיוך שנותר",
      allItems: "בחירת כל התוכן",
      formats: "עותק לקריאה או לעריכה",
      reviewContent: "בדקו את הסיפורים, התמונות והמקורות לפני השיתוף.",
      mixedRisk:
        "ייתכן שאנשים שהוצאו מהעץ עדיין מוזכרים בטקסט או מופיעים בתמונות. בדקו את התוכן לפני השיתוף. פרטי אנשים כוללים איותים נוספים. הפריטים שנבחרו יכולים לכלול את שתי השפות, תאריכים, מקומות וקישורים למקורות.",
      desc: "האדם והצאצאים",
      only: "רק האדם הזה",
      warning:
        "בדקו שאין בתוכן מידע פרטי או אנשים נוספים. הטקסט ישותף בדיוק כפי שמוצג. התמונות יישמרו ללא נתוני המצלמה.",
      profile: "פרטי אנשים",
      face: "תמונות פרופיל",
      photo: "תמונות",
      story: "סיפורים",
      source: "מקורות",
      cancel: "חזרה לבחירת ענפים",
      copyNote: "העץ יורד כקובץ HTML נפרד. העץ הפתוח נשאר ללא שינוי.",
      download: "הורדת עותק",
      copy: "עותק לקריאה בלבד",
      saved: "העותק הורד",
      wait: "העותק בהכנה…",
      failed: "לא ניתן להכין את כל הפריטים. בדקו את התמונות ונסו שוב.",
      info: "האטלס, ציר הזמן והמקורות זמינים גם ללא חיבור לרשת. הם כוללים רק את האנשים והפריטים שבחרתם.",
      previewing: "מוצגים רק האנשים שנכללים בעותק",
      resetView: "החלפת תצוגה תאפס את הבחירות. להמשיך?",
      empty: "אין התאמות",
      chosen: "נבחרו",
      confirm: "אישור",
      pending: "לחצו על שם לבחירת ענף.",
      more: "אפשרויות",
      details: "רשימת האנשים",
      keep: "שמירת האדם בעותק",
      hide: "הסתרת האפשרויות",
      show: "הצגת האפשרויות",
      away: "שמות מעומעמים לא ייכללו בעותק.",
      terms: "ייתכן שיש אבות משותפים. בדקו את השמות לפני הייצוא.",
    },
  };
  const t = (k) => messages[pairView.code]?.[k] || messages.en[k],
    icon = (key) => faceTools.icon(key);
  const name = (id) => pairView.localName(p(id));
  function trigger() {
    return `<button type="button" class="cut-trigger outline" data-copy data-cut-tree aria-label="${t("cut")}" title="${t("cut")}">${icon("scissors")}<span>${t("cut")}</span></button>`;
  }
  function diagram(model, keep) {
    const sub = {
      root: model.root,
      people: g.people.filter((q) => keep.has(q.id)),
      relationships: model.rel.filter(
        (r) => keep.has(r.from) && keep.has(r.to),
      ),
    };
    return layout(sub, model.root);
  }
  // Start with just the selected scope. Keep every surviving tag on mixed
  // content. Removed-only records can travel without any person references.
  function options(keep, scope) {
    const items = [];
    const safe = (ids) => ids?.some((id) => scope.has(id));
    for (const id of keep) {
      const q = p(id);
      if (!q.private) {
        const fields = {
          born: pairView.record(q, "born"),
          died: pairView.record(q, "died"),
          summary: pairView.record(q, "summary"),
        };
        if (q.status || Object.values(fields).some(Boolean))
          items.push({
            kind: "profile",
            ids: [id],
            text: [
              name(id),
              q.status && confidence.level(q.status),
              ...Object.values(fields),
            ]
              .filter(Boolean)
              .join("\n"),
            fields,
          });
      }
      const m = pictures.avatar(id),
        box = m && album.faces?.[m.id]?.[id];
      if (m && !m.private && (box || m.people.length === 1))
        items.push({ kind: "face", ids: [id], text: name(id), m, box });
    }
    for (const m of g.media) {
      if (
        !safe(m.people) ||
        m.private ||
        !library.has(m) ||
        !["photo", "portrait", "document"].includes(m.kind)
      )
        continue;

      items.push({
        kind: "photo",
        ids: m.people,
        text:
          pairView.record(m, "caption") ||
          m.people
            .filter((id) => keep.has(id))
            .map(name)
            .join(" · "),
        m,
      });
    }
    const sources = new Map();
    function attach(ids, refs) {
      for (const ref of refs || []) {
        if (!sources.has(ref)) sources.set(ref, new Set());
        for (const id of ids || []) sources.get(ref).add(id);
      }
    }
    for (const q of g.people) attach([q.id], q.sources);
    for (const r of g.relationships) attach([r.from, r.to], r.sources);
    for (const m of g.media) attach(m.people, m.sources);
    for (const row of [...g.events, ...g.notes]) {
      const ids = [
        ...new Set([
          ...(row.people || []),
          ...(row.accounts || []).flatMap((a) => (a.person ? [a.person] : [])),
        ]),
      ];
      attach(ids, row.sources);
      if (
        row.private ||
        !safe(ids) ||
        Kin.isGenderEntry(row) ||
        row.kind === "research"
      )
        continue;
      const text = pairView.record(row, "text");
      if (text) items.push({ kind: "story", ids, text, row });
    }
    for (const row of g.sources) {
      const ids = [...(sources.get(row.id) || [])];
      if (row.private || !safe(ids)) continue;
      const text = ["title", "citation"]
        .map((f) => pairView.record(row, f))
        .filter(Boolean)
        .join("\n");
      if (text) items.push({ kind: "source", ids, text, row });
    }
    const hiddenNames = g.people
      .filter((q) => !keep.has(q.id))
      .flatMap((q) => [q.name, pairView.nameIn(q, "he")])
      .filter((v) => v?.trim().includes(" "))
      .map((v) => pairView.clean(v))
      .filter(Boolean);
    return items.map((it) => {
      const tags = FamilyCuts.tags(it.ids, keep);
      const text = pairView.clean(it.text);
      if (!tags.orphan && hiddenNames.some((n) => text.includes(n)))
        tags.mixed = true;
      return { ...it, ...tags };
    });
  }
  function review(model, part) {
    const { keep, gone } = part,
      items = options(keep, model.ids).sort(
        (a, b) => Number(b.mixed) - Number(a.mixed),
      );
    const box = document.createElement("dialog");
    box.className = "cut-review";
    box.dataset.copy = "";
    const eventIds = new Set(g.events.map((e) => e.id));
    const groups = ["profile", "face", "photo", "story", "source"]
      .map((kind) => {
        const rows = items
          .map((it, i) => {
            if (it.kind !== kind) return "";
            const media =
              kind === "face"
                ? pictures.head(it.ids[0])
                : it.m
                  ? `<img loading="lazy" src="${esc(library.file(it.m))}" alt="">`
                  : "";
            return `<label class="allow-item" data-status="${it.orphan ? "removed" : it.mixed ? "mixed" : "kept"}"><input type="checkbox" checked value="${i}">${media}<span dir="auto">${it.mixed || it.orphan ? `<b class="ct-tag">${t(it.mixed ? "shared" : "loose")}</b>` : ""}${esc(it.text)}</span></label>`;
          })
          .join("");
        return rows
          ? `<details data-extras="${kind}"><summary>${t(kind)} · <span></span></summary><div class="extra-list">${rows}</div></details>`
          : "";
      })
      .join("");
    box.innerHTML = `<div class="ct-head"><h2>${t("review")}</h2><button data-back aria-label="${t("close")}">${icon("x")}</button></div><div class="ct-scroll">
 <div class="ct-stats"><div><b>${keep.size}</b> ${t("in")}</div><div><b>${gone.size}</b> ${t("out")}</div></div>
 ${branchFiles.nameField("cut-file-hint")}
 <p class="ct-copy-note">${icon("shield")}<span>${t("copyNote")}</span></p>
 <div class="ct-switch"><button data-format="reader" aria-pressed="true">${t("copy")}</button><button data-format="editable" aria-pressed="false">${t("editable")}</button></div>
 <p data-format-info>${t("info")}</p><div data-atlas-count class="ct-atlas"></div><details class="ct-people"><summary>${t("details")} · ${keep.size}</summary><div>${[
   ...keep,
 ]
   .sort((a, b) => name(a).localeCompare(name(b)))
   .map((id) => `<bdi>${esc(name(id))}</bdi>`)
   .join("")}</div></details>
 <div class="ct-filter"><label><input type="checkbox" data-prune checked>${t("removeOnly")}</label><small>${t("linked")}</small></div>
 ${groups ? `<div class="ct-choice"><button class="outline" data-none>${t("privacy")}</button><button class="outline" data-all-items>${t("allItems")}</button></div><p class="ct-note">${t("mixedRisk")}</p>${groups}` : ""}
 <div role="alert"></div></div>
 <div class="ct-bottom"><span aria-live="polite"></span><button data-back>${t("cancel")}</button><button class="primary" data-download>${icon("export")}${t("download")}</button></div>`;
    const get = (s) => box.querySelector(s),
      all = (s) => [...box.querySelectorAll(s)];
    branchFiles.wireName(box, model.root);
    let editable = false;
    for (const b of all("[data-format]"))
      b.onclick = () => {
        editable = b.dataset.format === "editable";
        all("[data-format]").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)),
        );
        get("[data-format-info]").textContent = t(editable ? "return" : "info");
      };
    const checked = () =>
      all(".allow-item:not([hidden]) input:checked").map(
        (b) => items[Number(b.value)],
      );
    for (const b of all("[data-none],[data-all-items]"))
      b.onclick = () => {
        all(".allow-item input").forEach(
          (x) => (x.checked = b.hasAttribute("data-all-items")),
        );
        box.onchange();
      };
    box.onchange = () => {
      for (const label of all("[data-status=removed]"))
        label.hidden = get("[data-prune]").checked;
      for (const details of all("[data-extras]")) {
        const visible = [
          ...details.querySelectorAll(".allow-item:not([hidden]) input"),
        ];
        details.hidden = !visible.length;
        details.querySelector("summary span").textContent =
          visible.filter((q) => q.checked).length + " / " + visible.length;
      }
      const selected = checked();
      const included = selected.filter((it) => it.ids.length);
      const events = included.filter(
        (it) => it.kind === "story" && eventIds.has(it.row.id),
      );
      const places = new Set(
        events.flatMap((it) =>
          (it.row.locations || [])
            .filter((l) => !l.person || keep.has(l.person))
            .map((l) => l.place),
        ),
      );
      const sources = included.filter((it) => it.kind === "source").length;
      get("[data-atlas-count]").textContent =
        pairView.code === "he"
          ? `בעותק  ·  ${events.length} אירועים  ·  ${places.size} מקומות  ·  ${sources} מקורות`
          : `Included  ·  ${events.length} events  ·  ${places.size} places  ·  ${sources} sources`;
      const mixed = selected.filter((it) => it.mixed).length;
      get("[aria-live]").textContent = selected.length
        ? selected.length +
          " " +
          t("chosen") +
          (mixed ? " · " + mixed + " " + t("shared") : "")
        : t("privacy");
    };
    if (start.branch?.mode === "reader")
      get("[data-format=editable]").hidden = true;
    box.onchange();
    let busy = false;
    box.oncancel = (e) => {
      if (busy) e.preventDefault();
    };
    box.onclose = () => box.remove();
    box
      .querySelectorAll("[data-back]")
      .forEach((b) => (b.onclick = () => box.close()));
    const button = box.querySelector("[data-download]");
    button.onclick = async () => {
      if (busy) return;
      busy = true;
      box
        .querySelectorAll("button,input")
        .forEach((el) => (el.disabled = true));
      button.textContent = t("wait");
      try {
        const extras = [],
          faces = new Map();
        for (const it of checked()) {
          if (!it.ids.every((id) => keep.has(id))) throw Error();
          if (it.kind === "face")
            faces.set(it.ids[0], await faceTools.pixels(it.m, it.box));
          else
            extras.push({
              ...it,
              image:
                it.kind === "photo"
                  ? await faceTools.pixels(it.m, null, 1400)
                  : undefined,
            });
        }
        const title = branchFiles.chosenName(box);
        const html = await branchFiles.exportHtml(
          model,
          keep,
          extras,
          faces,
          editable,
          title,
        );
        branchFiles.downloadCopy(html, title);
        box.close();
      } catch {
        box.querySelector("[role=alert]").textContent = t("failed");
        box
          .querySelectorAll("button,input")
          .forEach((el) => (el.disabled = false));
        button.textContent = t("download");
        busy = false;
      }
    };
    document.body.append(box);
    box.showModal();
    get(".ct-scroll").scrollTop = 0;
  }
  function startCut() {
    const visible = new Set(
      [...main.querySelectorAll("[data-kin]")]
        .map((el) => el.dataset.kin)
        .filter((id) => p(id)),
    );
    const base =
      scope === "core" && dual.ready() ? dual.first() : workspace.root();
    let root = visible.has(base) ? base : [...visible][0];
    if (!root) return;
    let model,
      part,
      selected,
      preview = false,
      pan,
      every = false;
    const rules = new Map();
    const box = document.createElement("dialog");
    box.className = "cut-tool";
    box.dataset.copy = "";
    box.setAttribute("aria-label", t("cut"));
    box.innerHTML = `<div class="ct-head"><div class="ct-brand">${icon("branch")}<div><div class="eyebrow">${t("share")}</div><h2>${esc(name(root))}</h2></div></div>
 <button data-collapse class="outline" aria-expanded="true" title="${t("hide")}" aria-label="${t("hide")}">${icon("list")}</button><button class="ct-mode" data-exit aria-pressed="true">${icon("scissors")}${t("cut")}<span></span></button>
 <button data-exit title="${t("close")}" aria-label="${t("close")}">${icon("x")}</button></div>
 <div class="ct-body"><aside class="ct-panel">
 <div class="ct-aside-title"><h3>${t("pick")}</h3><button data-clear-cuts>${icon("undo")}${t("reset")}</button></div>
 <div class="ct-switch"><button data-scope="view">${t("view")}</button><button data-scope="all">${t("whole")}</button></div>
 <p class="ct-hint">${t("hint")}</p><div class="ct-stats" aria-live="polite"></div><div class="ct-list"></div>
 <div class="ct-export"><div class="ct-safe">${icon("shield")}<div><b>${t("formats")}</b><p>${t("reviewContent")}</p></div></div><button class="primary" data-export>${icon("export")}${t("export")}</button><small>${t("safe")}</small></div></aside>
 <section class="ct-canvas"><div class="ct-tools"><div class="ct-search"><input type="search" dir="auto" aria-label="${t("find")}" placeholder="${t("find")}"><div class="ct-matches" hidden></div></div><button class="outline" data-isolate></button></div>
 <div class="ct-area"></div><div class="ct-popup" hidden></div><div class="ct-key"></div><button data-export class="primary ct-small-export">${icon("export")}${t("export")}</button></section></div>`;
    const get = (s) => box.querySelector(s),
      all = (s) => [...box.querySelectorAll(s)];
    const area = get(".ct-area"),
      popup = get(".ct-popup"),
      input = get("input"),
      hits = get(".ct-matches");
    document.body.append(box);
    box.showModal();
    box.onclose = () => {
      pan?.dispose();
      box.remove();
    };
    box.oncancel = (e) => {
      if (!popup.hidden) {
        e.preventDefault();
        menu(null);
      }
    };
    function menu(id) {
      selected = id;
      popup.hidden = !id;
      for (const el of all("[data-node]"))
        el.classList.toggle("pivot", id === el.dataset.node);
      if (!id) return;
      const opts = model.choices(id, rules);
      popup.innerHTML = `<div class="ct-aside-title"><h3 dir="auto">${esc(name(id))}</h3><button data-dismiss-line aria-label="${t("close")}">${icon("x")}</button></div><div class="ct-opt">${opts.map((o) => `<button data-option="${esc(o.key)}" aria-pressed="${rules.get(id) === o.key}"><i></i><span>${o.who ? t("parent") + " " + esc(name(o.who)) : t(o.key)}</span><small>${o.set.size}</small></button>`).join("")}</div>
  <div class="ct-aside-title"><button data-restore="${id}">${icon("undo")}${t("restore")}</button><button class="primary" data-dismiss-line>${t("confirm")}</button></div>`;
      const anchor = get('[data-node="' + id + '"]')?.getBoundingClientRect();
      if (anchor) {
        const parent = get(".ct-canvas").getBoundingClientRect(),
          width = popup.offsetWidth,
          height = popup.offsetHeight;
        const a =
          anchor.right + 12 + width < parent.right
            ? anchor.right - parent.left + 12
            : anchor.left - parent.left - width - 12;
        popup.style.left =
          Math.max(8, Math.min(a, parent.width - width - 8)) + "px";
        popup.style.top =
          Math.max(
            50,
            Math.min(anchor.top - parent.top, parent.height - height - 8),
          ) + "px";
      }
    }
    function update() {
      part = model.partition(rules);
      const { keep, gone, byRule } = part;
      get(".ct-stats").innerHTML =
        `<div><b>${keep.size}</b>${t("in")}</div><div><b>${gone.size}</b>${t("out")}</div>`;
      get(".ct-list").innerHTML =
        `<b>${t("selected")}</b>${[...byRule].map(([id, ids]) => `<div class="ct-rule"><div><button data-adjust="${id}"><bdi>${esc(name(id))}</bdi> ${icon("down")}</button><button data-restore="${id}" aria-label="${t("restore")}">${icon("x")}</button></div><details><summary>${ids.size ? ids.size + " · " + t("out") : t("alternate")}</summary>${[...ids].map((n) => `<bdi>${esc(name(n))}</bdi>`).join(" · ")}</details></div>`).join("") || `<p>${t("none")}</p>`}`;
      for (const el of all("[data-node]")) {
        const off = gone.has(el.dataset.node);
        el.classList.toggle("excluded", off);
        el.setAttribute("aria-pressed", String(off));
      }
      for (const el of all("[data-from]")) {
        const a = gone.has(el.dataset.from),
          b = gone.has(el.dataset.to);
        el.setAttribute(
          "class",
          a && b
            ? "muted-link"
            : a ||
                b ||
                [...part.severed].some(
                  (r) => r.from === el.dataset.from && r.to === el.dataset.to,
                )
              ? "split-link"
              : "",
        );
      }
      for (const old of all(".ct-snip")) old.remove();
      if (!preview)
        for (const [id, set] of byRule) {
          const pivot = rules.get(id).startsWith("parent-")
            ? rules.get(id).slice(7)
            : id;
          const card = get('[data-node="' + pivot + '"]');
          if (!card) continue;
          const badge = document.createElement("button");
          badge.className = "ct-snip";
          badge.style.left = card.style.left;
          badge.style.top = card.style.top;
          badge.dataset.restore = id;
          badge.title = badge.ariaLabel = t("restore") + " · " + name(id);
          badge.innerHTML = icon("scissors") + set.size;
          card.after(badge);
        }
      const svg = get("svg.ct-lines");
      if (svg)
        for (const path of [...svg.querySelectorAll('path[class=""]')])
          svg.append(path);
      get(".ct-key").innerHTML = preview
        ? t("previewing")
        : `<span>${t("in")}</span><span>${t("out")}</span>`;
      get("[data-isolate]").innerHTML =
        icon("eye") + t(preview ? "back" : "preview");
      all("[data-scope]").forEach((el) =>
        el.setAttribute(
          "aria-pressed",
          String(every === (el.dataset.scope === "all")),
        ),
      );
    }
    function relation(id) {
      const path = pairView.route(id, root);
      const term = path && Kin.locale(pairView.code).term?.(path.relation);
      return term
        ? (path.weak ? "? " : "") + term.charAt(0).toUpperCase() + term.slice(1)
        : workspace.t(path ? "via" : "unlinked");
    }
    function draw() {
      menu(null);
      pan?.dispose();
      hits.hidden = true;
      input.value = "";
      part = model.partition(rules);
      const d = diagram(
        preview ? { ...model, rel: part.remaining } : model,
        preview ? part.keep : model.ids,
      );
      const rels = new Map(model.rel.map((r) => [r.id, r]));
      const lines = d.lines
        .flatMap((l) => l.routes || [])
        .map((route) => {
          const r = rels.get(route.id);
          if (!r) return "";
          return `<path ${r.kind === "guardian" ? "data-care" : ""} data-from="${esc(r.from)}" data-to="${esc(r.to)}" d="${esc(route.d)}" ${tentative(r) ? 'stroke-dasharray="6 6"' : ""}></path>`;
        })
        .join("");
      area.innerHTML = `<div class="share-world"><svg class="ct-lines">${lines}</svg>${d.nodes
        .map((n) => {
          const id = n.id,
            alt = unnamed(p(id)) ? "" : pairView.secondary(p(id));
          return `<button type="button" class="share-node ${id === root ? "root" : ""}" data-node="${id}" title="${esc(name(id))}" style="left:${n.x}px;top:${n.y}px">
   ${preview ? "" : pictures.head(id)}<small>${id === root ? t("start") : esc(relation(id))}</small><bdi>${esc(name(id))}</bdi>${alt ? `<small dir="auto">${esc(alt)}</small>` : ""}</button>`;
        })
        .join("")}</div>
  <div class="panbar" dir="ltr"><button data-pan=".8" aria-label="−">−</button><button data-pan="fit">${t("fit")}</button><button data-pan="1.25" aria-label="+">+</button><button data-pan="home">${t("home")}</button></div>`;
      pan = familyViewport(area, get(".share-world"), d.nodes, root);
      update();
    }
    function changeScope() {
      clear();
      const ids = every ? g.people.map((q) => q.id) : visible;
      model = FamilyCuts.graph(ids, root, pairView.activeLinks());
      draw();
    }
    function clear() {
      rules.clear();
      preview = false;
    }
    function restore(id) {
      menu(null);
      rules.delete(id);
      if (preview) {
        preview = false;
        draw();
      } else update();
    }
    function pick(id, edit = false) {
      if (id === root || preview) {
        menu(null);
        return;
      }
      if (!edit && part.gone.has(id)) {
        const owners = [...part.byRule].filter(([, set]) => set.has(id));
        if (owners.length === 1) return restore(owners[0][0]);
        return menu(owners[0][0]);
      }
      if (!rules.has(id)) rules.set(id, "side");
      update();
      menu(id);
    }
    function suggest() {
      const key = pairView.clean(input.value),
        ids = preview ? part.keep : model.ids;
      hits.innerHTML =
        [...ids]
          .filter((id) =>
            pairView.searchNames(p(id)).some((k) => k.includes(key)),
          )
          .sort((a, b) => name(a).localeCompare(name(b), pairView.code))
          .map(
            (id) =>
              `<button data-go="${id}"><bdi>${esc(name(id))}</bdi><small>${esc(pairView.secondary(p(id)) || "")}</small></button>`,
          )
          .join("") || t("empty");
      hits.hidden = false;
    }
    input.oninput = () => {
      menu(null);
      suggest();
    };
    input.onfocus = () => {
      input.select();
      input.oninput();
    };
    input.onkeydown = (e) => {
      if (e.key === "Enter") hits.querySelector("button")?.click();
      if (e.key === "Escape") {
        hits.hidden = true;
        input.blur();
        e.preventDefault();
      }
    };
    box.onpointerdown = (e) => {
      if (!e.target.closest(".ct-search")) hits.hidden = true;
      if (!e.target.closest(".ct-popup,[data-node],[data-adjust]")) menu(null);
    };
    box.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if ("exit" in d) return box.close();
      if ("collapse" in d) {
        const closed = box.classList.toggle("ct-collapsed");
        b.title = b.ariaLabel = t(closed ? "show" : "hide");
        b.setAttribute("aria-expanded", String(!closed));
        return;
      }
      if ("node" in d) return pick(d.node);
      if ("go" in d) {
        pan.focus(d.go);
        input.value = name(d.go);
        hits.hidden = true;
        return;
      }
      if ("scope" in d) {
        if (every === (d.scope === "all")) return;
        if (rules.size && !confirm(t("resetView"))) return;
        every = d.scope === "all";
        changeScope();
      }
      if ("isolate" in d) {
        preview = !preview;
        draw();
      }
      if ("adjust" in d) {
        if (preview) {
          preview = false;
          draw();
        }
        pan.focus(d.adjust);
        pick(d.adjust, true);
      }
      if ("restore" in d) restore(d.restore);
      if ("option" in d && selected) {
        rules.set(selected, d.option);
        update();
        menu(selected);
      }
      if ("dismissLine" in d) menu(null);
      if ("clearCuts" in d) {
        clear();
        draw();
      }
      if ("export" in d) review({ ...model, rel: part.remaining }, part);
    };
    changeScope();
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cut-tree]")) startCut();
  });
  return { trigger };
})();
