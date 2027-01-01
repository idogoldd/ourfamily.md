// Evidence is recorded independently for a person and for each direct link.
// Filtering changes the display only, including in an exported reader file.
const confidence = (() => {
  const values = ["documented", "reported", "likely", "possible", "disputed"];
  const t = (en, he) => (pairView.code === "he" ? he : en);
  const title = () => t("Confidence", "רמת ודאות");
  const level = (k) =>
    k
      ? pairView.code === "he"
        ? pairView.translate(k)
        : k[0].toUpperCase() + k.slice(1)
      : t("Unrated", "ללא דירוג");
  function field(key, value, text) {
    const choices = value ? values : ["", ...values];
    return `<label data-copy><span dir="auto">${esc(text)}</span><select data-rating aria-label="${esc(text)}" name="${esc(key)}">${opts(
      choices.map((k) => [k, level(k)]),
      value || "",
    )}</select></label>`;
  }
  function relations(q) {
    if (!q)
      return field(
        "newLinkConfidence",
        "reported",
        t("Relationship confidence", "ודאות הקשר"),
      );
    const rows = links(q.id);
    if (!rows.length) return "";
    return `<details class="evidence-links" data-copy><summary>${t("Relationship confidence", "ודאות הקשרים")} · ${rows.length}</summary><div class="fields">${rows
      .map((r) => {
        const id = relative(r, q.id),
          role = label(r, q.id);
        return field(
          "link:" + r.id,
          r.status,
          pairView.localName(p(id)) +
            " · " +
            pairView.translate(role[0].toUpperCase() + role.slice(1)),
        );
      })
      .join("")}</div></details>`;
  }
  function changes(q, val, sources) {
    return links(q.id).flatMap((r) => {
      const status = val("link:" + r.id);
      return values.includes(status) && status !== r.status
        ? [
            {
              ...r,
              status,
              sources: [...new Set([...(r.sources || []), ...sources])],
            },
          ]
        : [];
    });
  }
  function enhance(root) {
    for (const select of root.querySelectorAll("select[data-rating]")) {
      const control = FamilyControls.enhance(select, "rating");
      const label = select.labels?.[0];
      if (label && control) label.htmlFor = control.trigger.id;
    }
  }
  let filter = "";
  function mount(panel) {
    const section = document.createElement("section");
    section.className = "panel-division evidence-filter";
    section.innerHTML = `<label class="eyebrow" for="confidence-filter">${title()}</label><select id="confidence-filter" data-rating aria-label="${title()}">${opts([["", t("All levels", "כל הרמות")], ...values.map((v) => [v, level(v)]), ["none", level("")]], filter)}</select><p role="status"></p>`;
    panel.querySelector(".panel-layout").parentElement.after(section);
    const select = section.querySelector("select");
    const apply = () => {
      filter = select.value;
      const matches = (q) => !filter || (q.status || "none") === filter;
      const cards = [...main.querySelectorAll("[data-kin]")];
      const visible = new Set(cards.map((el) => el.dataset.kin));
      const people = new Set(
        g.people
          .filter((q) => visible.has(q.id) && matches(q))
          .map((q) => q.id),
      );
      const edges = g.relationships.filter(
        (r) => visible.has(r.from) && visible.has(r.to) && matches(r),
      );
      const ends = new Set(edges.flatMap((r) => [r.from, r.to]));
      for (const el of cards) {
        const id = el.dataset.kin,
          q = p(id);
        el.dataset.confidence = q.status || "none";
        el.title =
          pairView.localName(q) +
          " · " +
          level(q.status) +
          " · " +
          pairView.t("short");
        el.classList.toggle("confidence-dim", !people.has(id) && !ends.has(id));
        el.classList.toggle("confidence-match", !!filter && people.has(id));
        el.classList.toggle(
          "confidence-via",
          !!filter && ends.has(id) && !people.has(id),
        );
      }
      for (const line of main.querySelectorAll("path[data-evidence]")) {
        const on = matches({ status: line.dataset.evidence });
        line.classList.toggle("confidence-dim", !on);
        line.classList.toggle("confidence-edge", !!filter && on);
      }
      section.querySelector("p").textContent = filter
        ? t(
            people.size +
              " profiles · " +
              edges.length +
              " links. Dimming does not exclude anyone from export.",
            people.size +
              " כרטיסים · " +
              edges.length +
              " קשרים. עמעום אינו מסיר אנשים מהייצוא.",
          )
        : t(
            "Dotted indicates likely. Dashed indicates possible or disputed.",
            "נקודות מציינות קשר כמעט ודאי. קו מקווקו מציין קשר אפשרי או שנוי במחלוקת.",
          );
    };
    select.onchange = apply;
    enhance(section);
    apply();
  }
  return {
    mount,
    enhance,
    relations,
    changes,
    level,
    person: (q) =>
      field(
        "confidence",
        q ? q.status : "reported",
        t("Profile confidence", "ודאות פרטי הכרטיס"),
      ),
  };
})();
