/* Private bilingual editor. User corrections are attached to a specific field
   and exact original wording. They never become new genealogical evidence. */
const bilingual = (() => {
  const t = (key, data) => pairView.t(key, data);
  const fields = {
    people: ["name", "summary", "born", "died"],
    events: ["text"],
    notes: ["text"],
    sources: ["title", "citation"],
    places: ["name"],
  };
  const key = (id, field, language) => id + ":" + field + ":" + language;
  const opposite = (code) => (code === "he" ? "en" : "he");
  function language(text) {
    const he = (text.match(/[\u05d0-\u05ea]/g) || []).length;
    const en = (text.match(/[A-Za-z]/g) || []).length;
    return he + en ? (he > en * 0.75 ? "he" : "en") : pairView.code;
  }
  function lookup(item, field, code) {
    const entry = translations[key(item.id, field, code)];
    if (entry?.source === item[field]) return entry;
    const source = item[field];
    const text = FamilyTools.dictionaryText(source, start.dictionary?.[code]);
    return text && text !== source ? { source, text, manual: true } : null;
  }
  function apply(edits) {
    const next = { ...translations };
    for (const entry of edits) {
      const { id, field, language, source, text, manual } = entry;
      const k = key(id, field, language),
        prior = next[k];
      next[k] = { source, text, manual };
      if (!manual && prior?.manual && prior.source !== source)
        next[k].previous = prior.text;
      else if (!manual && prior?.previous) next[k].previous = prior.previous;
    }
    return next;
  }
  async function translate(batch) {
    if (!batch.length) return [];
    // A large family contribution may exceed the local translator's batch size.
    if (
      batch.length > 20 ||
      batch.reduce((n, x) => n + x.text.length, 0) > 60000
    ) {
      const combined = [];
      let pending = [],
        size = 0;
      for (const item of batch) {
        if (
          pending.length &&
          (pending.length >= 20 || size + item.text.length > 60000)
        ) {
          combined.push(...(await translate(pending)));
          pending = [];
          size = 0;
        }
        pending.push(item);
        size += item.text.length;
      }
      if (pending.length === batch.length) return batch.map(() => null);
      return combined.concat(await translate(pending));
    }
    // A standalone HTML copy may also have an installed browser language pack.
    // Do not request a download and never send records to an external service.
    const result = [];
    for (const { text, source } of batch) {
      let translator,
        translated = null;
      try {
        const options = {
          sourceLanguage: source,
          targetLanguage: opposite(source),
        };
        if (
          (await globalThis.Translator?.availability(options)) === "available"
        ) {
          translator = await globalThis.Translator.create(options);
          translated = await translator.translate(text);
        }
      } catch {
      } finally {
        translator?.destroy();
      }
      result.push(translated);
    }
    return result;
  }
  function patch(row, field, language, text, manual = true) {
    return {
      id: row.id,
      field,
      language,
      source: row[field],
      text: text.trim(),
      manual,
    };
  }
  function valid(text, target, source) {
    return (
      typeof text === "string" &&
      text.trim() &&
      text.length <= 60000 &&
      (target === "he" ? /[א-ת]/ : /[A-Za-z]/).test(text) &&
      source.trim() !== text.trim()
    );
  }
  async function prepare(changes, edits) {
    const pending = [],
      fixed = [...edits];
    for (const [collection, keys] of Object.entries(fields)) {
      for (const row of changes[collection] || []) {
        if (Kin.isGenderEntry(row)) continue;
        const old = g[collection].find((x) => x.id === row.id);
        for (const field of keys) {
          const value = row[field];
          if (!value || value === old?.[field] || !/[A-Za-zא-ת]/.test(value))
            continue;
          if (
            collection === "sources" &&
            (/^Family entry · \d{4}-\d\d-\d\d$/.test(value) ||
              field === "citation")
          )
            continue;
          // A newly recorded birthplace is shown and translated through its
          // associated birth event. The place index retains its literal spelling.
          if (collection === "places") continue;
          const to = opposite(language(value));
          if (
            fixed.some(
              (e) => e.id === row.id && e.field === field && e.language === to,
            ) ||
            lookup(row, field, to)
          )
            continue;
          pending.push(patch(row, field, to, "", false));
        }
      }
    }
    if (!pending.length) return { edits: fixed, missing: 0 };
    const result = await translate(
      pending.map((e) => ({ source: opposite(e.language), text: e.source })),
    );
    let missing = 0;
    pending.forEach((e, i) => {
      if (valid(result[i], e.language, e.source))
        fixed.push({ ...e, text: result[i].trim() });
      else missing++;
    });
    for (const source of changes.sources || []) {
      const title = fixed.find(
        (e) => e.id === source.id && e.field === "title",
      );
      if (title && source.citation?.startsWith(source.title + " · "))
        fixed.push(
          patch(
            source,
            "citation",
            title.language,
            title.text + source.citation.slice(source.title.length),
            false,
          ),
        );
    }
    return { edits: fixed, missing };
  }

  const owned = (item) =>
    item?.kind === "memory" && item.by === "Family tree editor";
  function button(id, caption = "editTranslation") {
    return `<button type="button" class="translation-action" data-act="wording:${esc(id)}">${ico("edit")}<span>${esc(t(caption))}</span></button>`;
  }
  function storyActions(item) {
    return `<div class="translation-actions">${owned(item) ? action("storyEdit:" + item.id, t("editStory"), "edit") : ""}${button(item.id)}</div>`;
  }
  function hint() {
    return `<p class="translation-note">${esc(t("offlineHint"))}</p>`;
  }
  function finish(missing) {
    const message = t(missing ? "savedWithoutOffline" : "translationCopy");
    if (missing && dialog.open) {
      const notice = document.createElement("p");
      notice.className = "translation-note";
      notice.setAttribute("role", "status");
      notice.textContent = message;
      dialog.querySelector(".inner")?.prepend(notice);
      return;
    }
    notify(message);
    if (missing) {
      clearTimeout(noticeTimer);
      const toast = $("#toast");
      toast.style.pointerEvents = "auto";
      const close = document.createElement("button");
      close.textContent = t("dismissMessage");
      close.onclick = () => {
        toast.textContent = "";
        toast.style.pointerEvents = "";
      };
      toast.append(close);
    }
  }
  async function waiting(form, work) {
    if (form.dataset.busy) return;
    const submit = form.querySelector("button[type=submit]"),
      was = submit.textContent;
    form.dataset.busy = "true";
    const stop = (e) => e.preventDefault();
    dialog.addEventListener("cancel", stop);
    const close = dialog.querySelector("[data-act=close]");
    close.disabled = true;
    form.setAttribute("aria-busy", "true");
    submit.disabled = true;
    submit.textContent = t(
      form.classList.contains("translation-form") ? "savingWords" : "working",
    );
    const lock = [
      ...form.querySelectorAll("input,textarea,select,button[type=button]"),
    ].filter((e) => !e.disabled);
    for (const el of lock) el.disabled = true;
    try {
      return await work();
    } finally {
      for (const el of lock) el.disabled = false;
      close.disabled = false;
      dialog.removeEventListener("cancel", stop);
      submit.disabled = false;
      submit.textContent = was;
      form.removeAttribute("aria-busy");
      delete form.dataset.busy;
    }
  }
  function returnTo(person, record) {
    dialog.close();
    render();
    if (person && p(person)) profile(person);
    else if (record) {
      const el = main.querySelector(
        '[data-record="' +
          CSS.escape(record) +
          '"],[data-source="' +
          CSS.escape(record) +
          '"]',
      );
      el?.scrollIntoView({ block: "center" });
    }
  }
  function renderError(form, message) {
    const el = form.querySelector(".error");
    el.textContent = pairView.translate(message);
    el.scrollIntoView({ block: "nearest" });
  }
  function story(personId = null, editId = null) {
    const old = editId && g.notes.find((n) => n.id === editId);
    if (editId && !owned(old)) return;
    const back = dialog.open ? lastPerson : null;
    const selected = new Set(old?.people || (personId ? [personId] : []));
    const oppositeCode = opposite(pairView.code);
    const list = g.people
      .map((q) => ({
        id: q.id,
        name: pairView.localName(q),
        other: pairView.nameIn(q, oppositeCode),
        names: pairView.searchNames(q),
        role: pairView.translate(roleFor(q.id)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, pairView.code));
    const person = `<fieldset class="story-picker" data-copy>
      <legend>${esc(t("storyPerson"))}</legend>
      <div class="picker-hint">${esc(t("storyPeopleHint"))}</div>
      <div class="story-picks"></div>
      <input type="search" dir="auto" autocomplete="off" class="story-search" placeholder="${esc(t("searchNames"))}" aria-label="${esc(t("searchNames"))}" aria-controls="story-results">
      <div id="story-results" role="group" aria-label="${esc(t("storyPerson"))}"></div>
      <div class="story-count" role="status"></div>
    </fieldset>`;
    openBox(
      t(old ? "editStory" : "addStory"),
      `<form class="inner story-editor">
      ${person}${area(t("storyText"), "storyText", old?.text || "", t("storyExample"))}
      ${hint()}
      <details class="own-wording"><summary>${esc(t("ownTranslation"))}</summary>${area(t("otherVersion"), "otherVersion")}</details>
      <div class="error" role="alert"></div>
      <button type="submit" class="primary">${esc(t("saveStory"))}</button></form>`,
    );
    const form = dialog.querySelector("form");
    const source = form.elements.storyText;
    const search = form.querySelector(".story-search"),
      results = form.querySelector("#story-results");
    const picks = form.querySelector(".story-picks"),
      counter = form.querySelector(".story-count");
    function updatePicks() {
      picks.innerHTML = [...selected]
        .map((id) => {
          const name = pairView.localName(p(id));
          return `<button type="button" data-remove="${esc(id)}" aria-label="${esc(t("removePerson") + " " + name)}"><bdi>${esc(name)}</bdi>${ico("close")}</button>`;
        })
        .join("");
      for (const row of results.querySelectorAll("[data-choice]"))
        row.setAttribute(
          "aria-pressed",
          String(selected.has(row.dataset.choice)),
        );
      counter.textContent = t("peopleSelected") + " · " + selected.size;
      search.setCustomValidity(selected.size ? "" : t("requirePeople"));
    }
    function filterNames() {
      const term = pairView.clean(search.value);
      const rows = list.filter(
        (x) => !term || x.names.some((n) => n.includes(term)),
      );
      if (term) {
        const rank = (x) =>
          x.names.includes(term)
            ? 0
            : x.names.some((n) => n.startsWith(term))
              ? 1
              : 2;
        rows.sort((a, b) => rank(a) - rank(b));
      }
      results.innerHTML =
        rows
          .map(
            (
              { id, name, other, role },
              index,
            ) => `<button type="button" tabindex="${index ? -1 : 0}" data-choice="${esc(id)}" aria-pressed="${selected.has(id)}">
        <span class="story-check" aria-hidden="true">✓</span>
        <span><bdi>${esc(name)}</bdi>${other !== name ? ' <bdi class="story-alt">' + esc(other) + "</bdi>" : ""}<small dir="auto">${esc(role)}</small></span></button>`,
          )
          .join("") ||
        "<p>" + esc(pairView.translate("No matching names.")) + "</p>";
      results.scrollTop = 0;
    }
    results.onfocusin = (e) => {
      if (!e.target.matches("[data-choice]")) return;
      results.querySelector('[tabindex="0"]')?.setAttribute("tabindex", "-1");
      e.target.tabIndex = 0;
    };
    results.onclick = (e) => {
      const id = e.target.closest("[data-choice]")?.dataset.choice;
      if (!id) return;
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      updatePicks();
      if (selected.has(id)) picks.scrollTop = picks.scrollHeight;
    };
    picks.onclick = (e) => {
      const id = e.target.closest("[data-remove]")?.dataset.remove;
      if (!id) return;
      selected.delete(id);
      updatePicks();
      search.focus({ preventScroll: true });
    };
    search.oninput = filterNames;
    search.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "Enter") {
        e.preventDefault();
        const first = results.querySelector("button");
        if (e.key === "Enter") {
          first?.click();
          search.select();
        } else first?.focus();
      }
    };
    results.onkeydown = (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
      else (e.target.previousElementSibling || search).focus();
    };
    filterNames();
    updatePicks();
    source.required = true;
    source.rows = 4;
    form.elements.otherVersion.rows = 4;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (form.dataset.busy) return;
      const text = source.value.trim(),
        manual = form.elements.otherVersion.value.trim();
      if (!text) return renderError(form, t("emptyStory"));
      const people = [...selected];
      if (!people.length) return renderError(form, t("requirePeople"));
      const item = old
        ? { ...old, text, people }
        : {
            id: uuid("n"),
            status: "reported",
            kind: "memory",
            people,
            by: "Family tree editor",
            date: new Date().toISOString(),
            text,
          };
      const overrides = manual
        ? [patch(item, "text", opposite(language(text)), manual)]
        : [];
      const changed =
        !old ||
        old.text !== text ||
        JSON.stringify(people) !== JSON.stringify(old.people);
      if (!changed && !manual) {
        returnTo(back, item.id);
        return;
      }
      try {
        const miss = await waiting(form, () =>
          save(changed ? { notes: [item] } : {}, false, overrides),
        );
        lastPerson = back || people[0];
        if (!back && !old) library.select("stories", true);
        returnTo(back, item.id);
        finish(miss);
      } catch (error) {
        renderError(form, error.message);
      }
    };
  }
  const captions = {
    name: "fieldName",
    summary: "fieldBio",
    text: "storyText",
    title: "sourceTitle",
    citation: "sourceDetails",
    born: "fieldBirth",
    died: "fieldDeath",
  };
  function edit(id) {
    const collection = Object.keys(fields).find((k) =>
      g[k].some((x) => x.id === id),
    );
    const item = collection && g[collection].find((x) => x.id === id);
    if (!item || Kin.isGenderEntry(item)) return;
    const back = dialog.open ? lastPerson : null;
    const rows = fields[collection].filter((k) => item[k]);
    const title =
      collection === "people"
        ? pairView.localName(item)
        : collection === "sources"
          ? t("sourceTitle")
          : t("storyText");
    const controls = rows
      .map(
        (k) => `<section class="translation-field" data-field="${k}">
      <h3>${esc(t(captions[k]))}</h3>
      <small>${esc(t("sourceWording"))}</small><p class="wording-original" data-original dir="auto">${esc(item[k])}</p>
      <div class="row between wrap">
        <div class="wording-tabs" role="group" aria-label="${esc(t("displayLanguage"))}">
        <button type="button" data-lang="en" lang="en">English</button>
        <button type="button" data-lang="he" lang="he">עברית</button></div>
        <button type="button" class="suggest">${esc(t("suggest"))}</button>
      </div>
      <textarea data-target="${k}" rows="${k === "text" || k === "summary" || k === "citation" ? 5 : 2}" maxlength="60000"></textarea>
      <div class="row between wrap"><small role="status"></small><button type="button" hidden class="restore">${esc(t("restore"))}</button></div>
    </section>`,
      )
      .join("");
    openBox(
      t("editTranslations"),
      `<form class="inner translation-form"><h2 dir="auto" data-copy>${esc(title)}</h2>
      <p class="muted">${esc(t("manualHint"))}</p>${controls}
      <div class="error" role="alert"></div>
      <button type="submit" class="primary">${esc(t("saveTranslation"))}</button></form>`,
    );
    const form = dialog.querySelector("form"),
      drafts = [];
    for (const section of form.querySelectorAll("[data-field]")) {
      const field = section.dataset.field,
        area = section.querySelector("textarea");
      const status = section.querySelector("[role=status]"),
        retry = section.querySelector(".suggest"),
        restore = section.querySelector(".restore");
      const src = language(item[field]);
      const tabs = Array.from(section.querySelectorAll("[data-lang]"));
      let active;
      function select(code) {
        const locale = Kin.locale(code),
          entry = lookup(item, field, code);
        let draft = drafts.find((d) => d.field === field && d.code === code);
        if (!draft) {
          let value = pairView.record(item, field, locale);
          if (!entry && field === "name" && collection === "people")
            value = pairView.nameIn(item, code);
          if (
            !entry &&
            ["born", "died"].includes(field) &&
            value === item[field]
          )
            value = pairView.dateIn(item, field, code);
          if (
            !entry &&
            value === item[field] &&
            code !== src &&
            /[a-zA-Zא-ת]/.test(value)
          )
            value = "";
          draft = {
            field,
            code,
            value,
            initial: value,
            manual: entry?.manual ?? true,
            mode: entry
              ? entry.manual
                ? "human"
                : "machine"
              : value
                ? "currentVersion"
                : "missingVersion",
            entry,
          };
          drafts.push(draft);
        }
        active = draft;
        tabs.forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.lang === code)),
        );
        area.lang = code;
        area.dir = locale.dir;
        area.value = draft.value;
        area.setAttribute(
          "aria-label",
          t(captions[field]) + " · " + t(code === "he" ? "hebrew" : "english"),
        );
        area.placeholder = t("enterTranslation");
        status.textContent = t(draft.mode);
        restore.hidden = !entry?.previous;
        retry.hidden = code === src;
      }
      for (const b of tabs) b.onclick = () => select(b.dataset.lang);
      area.oninput = () => {
        active.value = area.value;
        active.manual = true;
        active.mode = "human";
        status.textContent = t("human");
      };
      retry.onclick = async () => {
        const draft = active,
          old = draft.value;
        status.textContent = t("working");
        retry.disabled = true;
        try {
          const [text] = await translate([{ source: src, text: item[field] }]);
          if (draft.value !== old) return;
          if (valid(text, draft.code, item[field])) {
            draft.value = text;
            draft.manual = false;
            draft.mode = "machine";
            if (draft === active) select(draft.code);
          } else if (draft === active) status.textContent = t("notAvailable");
        } finally {
          retry.disabled = false;
        }
      };
      restore.onclick = () => {
        area.value = active.entry.previous;
        area.oninput();
      };
      select(opposite(src));
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const changed = drafts.filter((d) => d.value.trim() !== d.initial.trim());
      if (changed.some((d) => !d.value.trim()))
        return renderError(form, t("emptyTranslation"));
      if (!changed.length) {
        returnTo(back, item.id);
        return;
      }
      const edits = changed.map((d) =>
        patch(item, d.field, d.code, d.value, d.manual),
      );
      try {
        await waiting(form, () => save({}, false, edits));
        returnTo(back, item.id);
        finish(0);
      } catch (error) {
        renderError(form, error.message);
      }
    };
  }
  return {
    lookup,
    patch,
    apply,
    prepare,
    story,
    owned,
    storyActions,
    edit,
    button,
    waiting,
    finish,
    hint,
    language,
  };
})();
