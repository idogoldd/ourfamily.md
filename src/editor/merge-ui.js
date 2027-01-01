// Read returned files as inert data. Match first, review the actual changes,
// then commit the whole set in one undoable save.
const mergeUI = (() => {
  const t = (en, he) => (pairView.code === "he" ? he : en);
  const title = () => t("Merge changes", "מיזוג שינויים");
  const fmt = (person) =>
    [person.name || person.he, person.born].filter(Boolean).join(" · ");
  const name = (id) => (p(id) ? pairView.localName(p(id)) : id);
  const fieldNames = () => ({
    name: t("Name", "שם"),
    he: t("Hebrew name", "שם בעברית"),
    born: t("Born", "לידה"),
    died: t("Died", "פטירה"),
    status: t("Confidence", "רמת ודאות"),
    summary: t("About", "פרטים"),
    text: t("Story", "סיפור"),
  });
  async function apply(plan) {
    const { edits, missing } = await bilingual.prepare(
      plan.changes,
      plan.translations,
    );
    {
      const next = structuredClone(g);
      for (const [k, rows] of Object.entries(plan.changes))
        for (const item of rows) {
          const index = next[k].findIndex((x) => x.id === item.id);
          if (index < 0) next[k].push(item);
          else next[k][index] = item;
        }
      previous = { g, translations, album, images: start.images };
      translations = bilingual.apply(edits);
      start.images = {
        ...start.images,
        ...Object.fromEntries(plan.uploads.map((f) => [f.id, f.url])),
      };
      g = next;
      album = plan.album;
      dirty = true;
    }
    return missing;
  }
  function open() {
    if (document.querySelector("dialog.merge-box")) return;
    const box = document.createElement("dialog");
    box.dataset.copy = "";
    box.className = "cut-review merge-box";
    box.innerHTML = `<div class="ct-head"><h2>${title()}</h2><button data-cancel aria-label="${t("Close", "סגירה")}">${faceTools.icon("x")}</button></div><div class="ct-scroll"><div class="mg-main"></div><div role="alert"></div></div><div class="ct-bottom"><span aria-live="polite"></span><button data-back></button><button class="primary" data-next></button></div>`;
    const get = (s) => box.querySelector(s),
      body = get(".mg-main"),
      alert = get("[role=alert]"),
      status = get("[aria-live]"),
      back = get("[data-back]"),
      next = get("[data-next]");
    let busy = false,
      packet,
      options,
      refs,
      names,
      choices;
    const el = (tag, text, parent = body, cls = "") => {
      const e = document.createElement(tag);
      e.className = cls;
      e.textContent = text || "";
      parent.append(e);
      return e;
    };
    const line = (text, parent = body) => {
      const b = el("p", text, parent);
      b.dir = "auto";
      return b;
    };
    const group = (txt, host = body) => {
      const row = el("div", "", host, "mg-card");
      el("b", txt, row).dir = "auto";
      return row;
    };
    const entry = (list, key, txt) => {
      const item = el("option", txt, list);
      item.value = key;
    };
    const close = () => {
      if (!busy) box.close();
    };
    get("[data-cancel]").onclick = close;
    box.oncancel = (e) => {
      if (busy) e.preventDefault();
    };
    box.onclose = () => box.remove();
    function screen(heading, before, after, action) {
      body.replaceChildren();
      get(".ct-scroll").scrollTop = 0;
      alert.textContent = status.textContent = "";
      if (heading) el("h3", heading);
      back.onclick = before || close;
      back.textContent = before ? t("Back", "חזרה") : t("Close", "סגירה");
      next.hidden = !action;
      next.textContent = after || "";
      next.disabled = false;
      next.onclick = async () => {
        if (busy) return;
        const current = body.firstChild;
        busy = true;
        alert.textContent = "";
        status.textContent = t("Working…", "בתהליך…");
        const controls = [
          ...box.querySelectorAll("input,button,select"),
        ].filter((e) => !e.disabled);
        for (const q of controls) q.disabled = true;
        try {
          await action();
        } catch (e) {
          alert.textContent =
            e.message ||
            t("Unable to read this file.", "לא ניתן לקרוא את הקובץ.");
          alert.scrollIntoView({ block: "nearest" });
        } finally {
          busy = false;
          if (body.firstChild === current) {
            status.textContent = "";
            for (const q of controls) q.disabled = false;
          } else {
            back.disabled = false;
            get("[data-cancel]").disabled = false;
          }
        }
      };
    }
    function pick() {
      screen(
        t("Choose a returned file", "בחירת קובץ שהוחזר"),
        null,
        t("Review file", "בדיקת הקובץ"),
        async () => {
          const file = input.files[0];
          if (!file || file.size > 200 * 1024 * 1024)
            throw Error(
              t("Choose a file up to 200 MB.", "בחרו קובץ עד 200 מ״ב."),
            );
          try {
            packet = FamilyExchange.readFile(await file.text());
            for (const pic of packet.photos) {
              const image = new Image();
              image.src = pic.data;
              await image.decode();
            }
            ({ options, refs } = await FamilyExchange.inspect(
              g,
              album,
              packet,
            ));
          } catch (e) {
            throw Error(
              t(
                "Choose a valid changes file from this family tree.",
                "בחרו קובץ שינויים תקין שנוצר מהעץ הזה.",
              ),
            );
          }
          if (new Blob([JSON.stringify(packet)]).size > 95 * 1024 * 1024)
            throw Error(
              t("The changes exceed 95 MB.", "השינויים גדולים מ־95 מ״ב."),
            );
          choices = { people: {}, edits: {} };
          names = new Map([...refs].map(([key, id]) => [key, name(id)]));
          for (const person of packet.people) names.set(person.id, fmt(person));
          if (options.length) match();
          else await review();
        },
      );
      el(
        "p",
        t(
          "Select Family changes.json or the editable HTML your relative saved. You’ll review additions and resolve matches before saving. People left out of the copy stay in your archive.",
          "בחרו בקובץ השינויים או בקובץ HTML לעריכה ששמרו בני המשפחה. לפני השמירה תוכלו לבדוק תוספות והתאמות. מי שהושמט מהעותק יישאר בעץ המקורי.",
        ),
      );
      const input = el("input");
      input.type = "file";
      input.accept = ".json,.html,.htm";
      input.dataset.import = "";
      input.ariaLabel = t("Returned file", "קובץ שהוחזר");
      next.disabled = true;
      input.onchange = () => (next.disabled = !input.files.length);
      el(
        "small",
        t(
          "The file is read on this device. No data is sent to relatives automatically.",
          "הקובץ נקרא במכשיר זה. המידע אינו נשלח לקרובים באופן אוטומטי.",
        ),
      );
    }
    const details = (person, host) => {
      for (const key of ["he", "born", "died", "summary"])
        if (person[key] && person[key] !== person.name)
          line(fieldNames()[key] + " · " + person[key], host);
    };
    const labels = () => ({
      parent: t("parent of", "הורה של"),
      partner: t("partner of", "בן או בת זוג של"),
      sibling: t("sibling of", "אח או אחות של"),
      guardian: t("guardian of", "אפוטרופוס של"),
      uncle_aunt: t("aunt or uncle of", "דוד או דודה של"),
      cousin: t("cousin of", "בן או בת דוד של"),
    });
    const relation = (link, nam) =>
      [nam(link.from), labels()[link.kind], nam(link.to)].join("  ·  ");
    function match() {
      const checks = [];
      screen(
        t("Match people", "התאמת אנשים"),
        pick,
        t("Preview merge", "תצוגה מקדימה"),
        async () => {
          if (checks.some((q) => !q.value))
            throw Error(
              t("Resolve all possible matches.", "בחרו התאמה לכל שם דומה."),
            );
          choices.edits = {};
          await review();
        },
      );
      el(
        "p",
        t(
          "Choose someone already in your tree or create a person. Check names in either language, dates and family links.",
          "בחרו אדם שכבר נמצא בעץ או צרו אדם חדש. בדקו שמות בשתי השפות, תאריכים וקשרים.",
        ),
      );
      const cache = new Map();
      const people = g.people
        .slice()
        .sort((a, b) => name(a.id).localeCompare(name(b.id), pairView.code));
      for (const { person: q, candidates } of options) {
        const row = group(fmt(q));
        details(q, row);
        for (const r of packet.links.filter(
          (r) => r.to === q.id || r.from === q.id,
        ))
          line(
            relation(r, (id) => names.get(id)),
            row,
          );
        const select = el("select", "", row);
        select.ariaLabel = fmt(q);
        select.dataset.match = q.id;
        checks.push(select);
        if (candidates.length)
          entry(
            select,
            "",
            t("Possible match · choose…", "התאמה אפשרית · בחרו…"),
          );
        entry(select, "new", t("Create new person", "יצירת אדם חדש"));
        const desc = (id) => {
          if (cache.has(id)) return cache.get(id);
          const item = p(id);
          if (!item) return names.get(id) + " · " + t("incoming", "בקובץ");
          const near = g.relationships
            .filter((r) => r.from === id || r.to === id)
            .slice(0, 2)
            .map((r) => name(r.from === id ? r.to : r.from));
          const label = [
            name(id),
            pairView.secondary(item),
            item.born,
            near.join(", "),
            id,
          ]
            .filter(Boolean)
            .join(" · ");
          cache.set(id, label);
          return label;
        };
        for (const id of candidates) entry(select, id, "★ " + desc(id));
        for (const person of people)
          if (!candidates.includes(person.id))
            entry(select, person.id, desc(person.id));
        if (choices.people[q.id]) select.value = choices.people[q.id];
        select.onchange = () => (choices.people[q.id] = select.value);
        select.onchange();
      }
    }
    async function review() {
      const plan = await FamilyExchange.prepare(g, album, packet, choices);
      const actual = (id) => (p(id) ? name(id) : names.get(id) || id);
      const changed = plan.changed || plan.warnings.length;
      const counts = [
        ["people", t("People", "אנשים")],
        ["relationships", t("Links", "קשרים")],
        ["notes", t("Stories", "סיפורים")],
        ["media", t("Pictures", "תמונות")],
      ];
      screen(
        changed
          ? t("Review changes", "בדיקת השינויים")
          : t("Nothing new to merge", "אין שינויים חדשים למיזוג"),
        options.length ? match : pick,
        t("Merge changes", "מיזוג שינויים"),
        changed
          ? async () => {
              const final = await FamilyExchange.prepare(
                g,
                album,
                packet,
                choices,
              );
              if (final.warnings.length)
                throw Error(
                  t(
                    "Choose how to handle each difference.",
                    "בחרו כיצד לטפל בכל הבדל.",
                  ),
                );
              if (!final.changed) {
                await review();
                return;
              }
              status.textContent = t("Saving…", "שמירה…");
              const missing = await apply(final);
              box.close();
              render();
              if (missing) bilingual.finish(missing);
              else
                notify(
                  t(
                    "Merged. Save your updated HTML copy.",
                    "השינויים מוזגו. שמרו עותק HTML מעודכן.",
                  ),
                );
            }
          : null,
      );
      if (!changed) {
        el(
          "p",
          t(
            "All returned items are already in your tree or this file has no additions.",
            "כל הפריטים כבר בעץ או שאין בקובץ תוספות.",
          ),
        );
        return;
      }
      const grid = el("div", "", body, "mg-totals");
      for (const [key, txt] of counts) {
        const count = plan.changes[key]?.length;
        if (count) el("div", txt + " · " + count, grid);
      }
      if (plan.warnings.length)
        el(
          "div",
          t("Differences to review", "הבדלים לבדיקה") +
            " · " +
            plan.warnings.length,
          grid,
        );
      if (!grid.childElementCount) grid.remove();
      if (plan.matches.length)
        el(
          "small",
          t("Matched existing items", "פריטים שהותאמו לרשומות קיימות") +
            " · " +
            plan.matches.length,
        );
      for (const q of packet.people)
        if (choices.people[q.id] && choices.people[q.id] !== "new")
          line(fmt(q) + "  →  " + actual(plan.refs.get(q.id)));
      if (!Object.values(plan.changes).length && !plan.warnings.length)
        el(
          "small",
          t(
            "Only the matches will be remembered for future imports.",
            "רק ההתאמות יישמרו לייבוא הבא.",
          ),
        );
      if (plan.warnings.length) {
        el("h3", t("Resolve differences", "טיפול בהבדלים"));
        for (const warn of plan.warnings) {
          const row = group(
            warn.kind === "person"
              ? actual(warn.target)
              : warn.kind === "link"
                ? relation(
                    g.relationships.find((r) => r.id === warn.target),
                    actual,
                  )
                : t("Story", "סיפור"),
          );
          for (const [field, before, incoming] of warn.fields) {
            el("strong", fieldNames()[field], row);
            line(
              t("Current · ", "קיים · ") +
                (field === "status" ? confidence.level(before) : before || "—"),
              row,
            );
            line(
              t("Incoming · ", "מוצע · ") +
                (field === "status" ? confidence.level(incoming) : incoming),
              row,
            );
          }
          const select = el("select", "", row);
          select.dataset.resolve = warn.origin;
          select.ariaLabel = t("Choose version", "בחירת גרסה");
          entry(select, "", t("Choose version…", "בחירת גרסה…"));
          entry(select, "mine", t("Keep mine", "שמירת הקיים"));
          entry(
            select,
            "theirs",
            t("Accept incoming fields", "קבלת השדות המוצעים"),
          );
          select.onchange = () => (choices.edits[warn.origin] = select.value);
        }
      }
      for (const q of plan.changes.people || [])
        details(q, group(fmt(q) + " · " + confidence.level(q.status)));
      for (const r of plan.changes.relationships || [])
        line(relation(r, actual) + " · " + confidence.level(r.status));
      for (const n of plan.changes.notes || [])
        line(n.text, group(n.people.map(actual).join(" · ")));
      for (const pic of plan.changes.media || []) {
        const row = group(pic.people.map(actual).join(" · "));
        const src =
          plan.uploads.find((u) => u.id === pic.id)?.url ||
          (library.has(pic) && library.file(pic));
        if (src) {
          const img = el("img", "", row);
          img.src = src;
          img.alt = pic.caption;
        }
        line(pic.caption, row);
      }
      el(
        "small",
        t(
          "One Undo reverses this entire merge.",
          "פעולת ביטול אחת תחזיר את המצב שלפני המיזוג.",
        ),
      );
    }
    document.body.append(box);
    pick();
    box.showModal();
  }
  return { open, title };
})();
