/* Editing pictures is deliberately separate from editing the people, stories
   and archival records themselves. A picture has one file and many links. */
const pictures = (() => {
  const A = globalThis.FamilyAlbum;
  const messages = {
    en: {
      add: "Upload picture",
      edit: "Edit tags and stories",
      save: "Save picture",
      saving: "Saving…",
      saved: "Picture saved",
      picked: "Profile picture saved",
      cancel: "Cancel",
      choose: "Choose an image",
      change: "Change image",
      formats: "JPEG, PNG or WebP up to 16 MB",
      bad: "Choose a valid JPEG, PNG or WebP up to 16 MB.",
      drop: "or drop it here",
      required: "Choose a picture first.",
      caption: "Caption",
      captionHint: "What is happening in this picture?",
      other: "Caption in the other language",
      picture: "Family photograph",
      tag: "Tag people",
      tagHint: "Search names in English or Hebrew",
      story: "Link to stories",
      storyHint: "Search stories in English or Hebrew",
      link: "Add picture",
      profile: "Profile picture",
      profileChoose: "Choose profile picture",
      profileEdit: "Change profile picture",
      profileHint:
        "Select a star to use this picture on that person’s tree card.",
      remove: "Remove",
      existing: "Choose from pictures",
      tagged: "Tagged pictures",
      more: "Other pictures",
      untagged: "Choosing another picture also tags this person in it.",
      find: "Search pictures",
      none: "No matches",
      uploadNew: "Upload new picture",
      clear: "Remove profile picture",
      offline:
        "Choose Save copy after saving to keep this picture in your HTML file.",
      back: "Back",
      available: "Linked stories",
      select: "Select",
      person: "Tagged people",
      done: "Done",
      failed: "Could not save this picture. Please try again.",
      loading: "Loading picture…",
      noFiles: "No pictures yet. Upload one to get started.",
      unlink: "Remove this tag",
      show: "Show in Stories",
      old: "The tree changed in another window. Reload before editing.",
    },
    he: {
      add: "העלאת תמונה",
      edit: "עריכת תיוגים וסיפורים",
      save: "שמירת תמונה",
      saving: "שומר…",
      saved: "התמונה נשמרה",
      picked: "תמונת הפרופיל נשמרה",
      cancel: "ביטול",
      choose: "בחירת תמונה",
      change: "החלפת תמונה",
      formats: "JPEG, PNG או WebP עד 16 מ״ב",
      bad: "יש לבחור תמונת JPEG, PNG או WebP תקינה עד 16 מ״ב.",
      drop: "או גרירת תמונה לכאן",
      required: "יש לבחור תמונה תחילה.",
      caption: "כיתוב",
      captionHint: "מה קורה בתמונה?",
      other: "כיתוב בשפה השנייה",
      picture: "תמונה משפחתית",
      tag: "תיוג אנשים",
      tagHint: "חיפוש שם בעברית או באנגלית",
      story: "קישור לסיפורים",
      storyHint: "חיפוש סיפורים בעברית או באנגלית",
      link: "הוספת תמונה",
      profile: "תמונת פרופיל",
      profileChoose: "בחירת תמונת פרופיל",
      profileEdit: "החלפת תמונת פרופיל",
      profileHint: "לחצו על הכוכב כדי להשתמש בתמונה בכרטיס של אותו אדם בעץ.",
      remove: "הסרה",
      existing: "בחירה מהתמונות",
      tagged: "תמונות מתויגות",
      more: "תמונות אחרות",
      untagged: "בחירה בתמונה אחרת תתייג בה גם את האדם הזה.",
      find: "חיפוש תמונות",
      none: "לא נמצאו התאמות",
      uploadNew: "העלאת תמונה חדשה",
      clear: "הסרת תמונת הפרופיל",
      offline:
        "אחרי השמירה יש לבחור בשמירת עותק כדי לשמור את התמונה בקובץ ה־HTML.",
      back: "חזרה",
      available: "סיפורים מקושרים",
      select: "בחירה",
      person: "אנשים מתויגים",
      done: "סיום",
      failed: "לא ניתן לשמור את התמונה. נסו שוב.",
      loading: "טוען תמונה…",
      noFiles: "עדיין אין תמונות. אפשר להעלות תמונה חדשה.",
      unlink: "הסרת התיוג",
      show: "הצגה בסיפורים",
      old: "העץ השתנה בחלון אחר. יש לרענן את הדף לפני העריכה.",
    },
  };
  const t = (k) => messages[pairView.code]?.[k] || messages.en[k];
  const person = (id) => pairView.localName(p(id));
  const image = (m) => esc(library.file(m));
  const avatar = (id) => {
    const m = A.picture(g, album, id);
    return m && library.has(m) ? m : null;
  };
  const head = (id, cls = "face-icon") => {
    const m = avatar(id);
    return m ? `<img class="${cls}" ${faceTools.attr(m, id)} alt="">` : "";
  };
  const title = (m) =>
    bilingual.lookup(m, "caption", pairView.code)?.text ||
    (pairView.code === "he" && m.translation && !m.transcription
      ? m.translation
      : m.caption);
  const add = (id = "", story = "") =>
    `<button data-copy type="button" class="outline add-image" data-upload="${esc(id)}" data-story="${esc(story)}">${ico("plus")}${t(story ? "link" : "add")}</button>`;
  function profileHeader(id) {
    const pic = avatar(id);
    return `<div class="profile-camera" data-copy>
      <button type="button" data-portrait="${esc(id)}" class="portrait-choice">${head(id) || `<span class="monogram">${esc(person(id).slice(0, 1))}</span>`} <span>${t(pic ? "profileEdit" : "profileChoose")}</span></button>
      ${pic ? faceTools.button(pic.id, id) : ""} ${add(id)}</div>`;
  }
  const allStories = () => [
    ...g.notes
      .filter((n) => !Kin.isGenderEntry(n))
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    ...g.events,
  ];
  const links = (m) => A.stories(g, album, m);
  let lastGraph, lastAlbum, byStory;
  function linked(id) {
    if (lastGraph !== g || lastAlbum !== album) {
      byStory = new Map();
      for (const m of g.media)
        if (library.has(m))
          for (const key of links(m)) {
            if (!byStory.has(key)) byStory.set(key, []);
            byStory.get(key).push(m);
          }
      lastGraph = g;
      lastAlbum = album;
    }
    return byStory.get(id) || [];
  }
  function details(m) {
    const ids = links(m);
    const stories = allStories().filter((e) => ids.includes(e.id));
    return `<div class="photo-meta">${faceTools.button(m.id)}<button class="outline" type="button" data-edit-photo="${esc(m.id)}">${ico("edit")}${t("edit")}</button>${m.people.length ? `<div>${m.people.map((id) => `<button type="button" class="photo-tag" data-tag-id="${esc(id)}">${esc(person(id))}</button>`).join("")}</div>` : ""}
      ${stories.length ? `<details><summary>${t("available")} · ${stories.length}</summary>${stories.map((e) => `<p dir="auto">${esc(pairView.record(e, "text"))}</p>`).join("")}</details>` : ""}</div>`;
  }
  function decorate() {
    for (const card of main.querySelectorAll("button[data-kin]")) {
      if (card.querySelector("img")) continue;
      const photo = head(card.dataset.kin, "tree-photo");
      if (photo) card.insertAdjacentHTML("afterbegin", photo);
    }
  }
  function modal(title, body) {
    const box = document.createElement("dialog");
    box.className = "album-box";
    box.dataset.copy = "";
    box.setAttribute("aria-label", title);
    box.innerHTML = `<div class="row between album-bar"><h3>${esc(title)}</h3><button data-dismiss type="button" aria-label="${t("cancel")}">${ico("close")}</button></div>${body}`;
    box.querySelector("[data-dismiss]").onclick = () => box.close();
    box.oncancel = (e) => {
      if (box.dataset.busy) e.preventDefault();
    };
    box.onclose = () => box.remove();
    document.body.append(box);
    box.showModal();
    return box;
  }
  async function persist(box, op, blob, back, story) {
    if (box.dataset.busy) return;
    const err = box.querySelector("[role=alert]");
    const buttons = [...box.querySelectorAll("input,button,textarea")].filter(
      (el) => !el.disabled,
    );
    box.dataset.busy = "1";
    buttons.forEach((b) => (b.disabled = true));
    const submit = box.querySelector("[type=submit]");
    if (submit) submit.textContent = t("saving");
    try {
      await save(null, false, [], { op, blob });
    } catch (error) {
      err.textContent =
        error.message ===
        "The tree changed in another window. Reload before editing."
          ? t("old")
          : error.message || t("failed");
      err.scrollIntoView({ block: "nearest" });
      delete box.dataset.busy;
      buttons.forEach((b) => (b.disabled = false));
      if (submit) submit.textContent = t("save");
      return;
    }
    const position = scrollY,
      backY = dialog.scrollTop;
    box.close();
    if (!back && !story && view === "stories" && blob)
      library.select("pictures", true);
    render();
    if (back && p(back)) {
      profile(back);
      const section = dialog.querySelector(".profile-photos");
      if (section && blob) section.open = true;
      dialog.scrollTop = backY;
    } else if (view === "stories" && blob && !story) {
      window.scrollTo(0, 0);
    } else window.scrollTo(0, position);
    notify(t(op.kind === "photo" ? "saved" : "picked"));
  }
  async function readPhoto(file) {
    if (!file || file.size > A.limit || !file.size) throw Error(t("bad"));
    const buffer = await file.arrayBuffer();
    const [mime, filename] = A.format(new Uint8Array(buffer));
    const data = await new Promise((ok, fail) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = fail;
      r.readAsDataURL(new Blob([buffer], { type: mime }));
    });
    const preview = new Image();
    preview.src = data;
    await preview.decode();
    if (!preview.naturalWidth || !preview.naturalHeight) throw Error(t("bad"));
    const sha256 = [
      ...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
    ]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    return { data, meta: { filename, sha256 } };
  }
  function pickPicture({ back, story = "", portrait = false }) {
    const current = back && avatar(back);
    const box = modal(
      t(portrait ? "profileChoose" : "existing"),
      `<div class="album-inner">
      ${portrait ? `<h3 dir="auto">${esc(person(back))}</h3>` : ""}
      <div class="row between wrap"><button type="button" class="primary" data-new>${ico("plus")}${t("uploadNew")}</button>
      ${current && portrait ? `<button class="outline" data-clear>${t("clear")}</button>` : ""}</div>
      <input type="search" dir="auto" placeholder="${t("find")}" aria-label="${t("find")}">
      <p class="error" role="alert"></p><div class="photo-choices"></div>
      </div>`,
    );
    const search = box.querySelector("[type=search]"),
      list = box.querySelector(".photo-choices");
    box.querySelector("[data-new]").onclick = () => {
      box.close();
      edit({ back, story, portrait });
    };
    const set = (id) =>
      persist(box, { kind: "portrait", person: back, id }, null, back, "");
    const clear = box.querySelector("[data-clear]");
    if (clear) clear.onclick = () => set(null);
    function paint() {
      const term = pairView.clean(search.value);
      const photos = g.media.filter(
        (m) =>
          library.has(m) &&
          pairView
            .clean(
              [
                m.caption,
                m.translation,
                ...m.people.flatMap((id) => pairView.searchNames(p(id))),
              ].join(" "),
            )
            .includes(term),
      );
      const groups = portrait
        ? [
            photos.filter((m) => m.people.includes(back)),
            photos.filter((m) => !m.people.includes(back)),
          ]
        : [photos];
      list.innerHTML =
        groups
          .map((group, i) =>
            group.length
              ? `${portrait ? `<h4>${t(i ? "more" : "tagged")}</h4>${i ? `<p class="muted">${t("untagged")}</p>` : ""}` : ""}
        <div class="album-tiles">${group.map((m) => `<button type="button" data-use="${esc(m.id)}" aria-pressed="${current?.id === m.id}"><img loading="lazy" src="${image(m)}" alt=""><span dir="auto">${esc(title(m))}</span></button>`).join("")}</div>`
              : "",
          )
          .join("") || t(term ? "none" : "noFiles");
    }
    search.oninput = paint;
    list.onclick = (e) => {
      const id = e.target.closest("[data-use]")?.dataset.use;
      if (!id) return;
      if (portrait) set(id);
      else {
        box.close();
        edit({ id, story, back });
      }
    };
    paint();
  }
  function edit({
    id = "",
    back = "",
    story = "",
    portrait = false,
    autoFace = false,
    initialFace = "",
  } = {}) {
    const old = g.media.find((m) => m.id === id);
    const locked = old?.status === "documented";
    const hebrew = pairView.code === "he";
    const primary = hebrew
      ? old?.translation || ""
      : old?.caption === old?.translation
        ? ""
        : old?.caption || "";
    const alternate = hebrew
      ? old?.caption === old?.translation
        ? ""
        : old?.caption || ""
      : old?.translation || "";
    const tags = new Set(old?.people || []);
    if (!old && back) tags.add(back);
    const stars = new Set(
      [...tags].filter((x) => old && avatar(x)?.id === old.id),
    );
    if (portrait && back) stars.add(back);
    let regions = structuredClone(album.faces?.[id] || {});
    const selected = new Set(old ? links(old) : []);
    if (story) selected.add(story);
    const box = modal(
      t(old ? "edit" : "add"),
      `<form class="photo-edit">
      <div class="album-inner photo-grid-form">
      <section>
        <div class="photo-drop" ${old ? "data-existing" : ""}>
          <img alt="" ${old ? `src="${image(old)}"` : "hidden"}>
          ${old ? "" : `<label class="photo-select"><input type="file" accept="image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp"><span>${t("choose")}</span><small>${t("drop")}</small></label>`}
        </div>
        <button type="button" class="outline launch-face" data-open-faces ${old ? "" : "hidden"}>${faceTools.icon("faces")}${faceTools.t("tag")}</button>
        ${old ? "" : `<div class="row wrap between"><small class="muted">${t("formats")}</small>${story ? `<button type="button" class="outline" data-pool>${t("existing")}</button>` : ""}</div>`}
        ${locked ? `<p dir="auto">${esc(title(old))}</p>` : `<label>${t("caption")}<input maxlength="1000" type="text" name="caption" dir="auto" placeholder="${t("captionHint")}" value="${esc(primary)}"></label><details><summary>${t("other")}</summary><input type="text" name="translation" aria-label="${t("other")}" maxlength="1000" dir="auto" value="${esc(alternate)}"></details>`}
        <p class="muted">${t("offline")}</p>
      </section>
      <section>
        <div class="tag-control"><h4>${t("tag")}</h4><div class="chosen-tags"></div>
        <p class="muted">${t("profileHint")}</p>
        <input type="search" dir="auto" name="names" autocomplete="off" placeholder="${t("tagHint")}" aria-label="${t("tag")}"><div class="tag-list"></div></div>
        <details class="story-control" ${selected.size ? "open" : ""}><summary>${t("story")} <span></span></summary>
        <div class="linked-stories"></div><input type="search" name="stories" dir="auto" aria-label="${t("story")}" placeholder="${t("storyHint")}"><div class="story-list"></div></details>
      </section></div>
      <div class="album-bottom"><div role="alert" class="error"></div><button type="button" data-cancel>${t("cancel")}</button><button type="submit" class="primary">${t("save")}</button></div>
    </form>`,
    );
    const el = (s) => box.querySelector(s),
      form = el("form"),
      drop = el(".photo-drop"),
      msg = el("[role=alert]"),
      saveBtn = el("[type=submit]");
    let blob,
      version = 0;
    async function choose(file) {
      if (!file || box.dataset.busy) return;
      const now = ++version;
      saveBtn.disabled = true;
      msg.textContent = t("loading");
      try {
        const data = await readPhoto(file);
        if (now !== version) return;
        blob = data;
        regions = {};
        el("[data-open-faces]").hidden = false;
        const preview = drop.querySelector("img");
        preview.src = data.data;
        preview.hidden = false;
        drop.classList.add("ready");
        el(".photo-select span").textContent = t("change");
        msg.textContent = "";
      } catch {
        if (now === version) {
          msg.textContent = t("bad");
          blob = null;
          el("[data-open-faces]").hidden = true;
          drop.classList.remove("ready");
          drop.querySelector("img").hidden = true;
          el(".photo-select span").textContent = t("choose");
        }
      } finally {
        if (now === version) saveBtn.disabled = false;
      }
    }
    if (!old) {
      el("[type=file]").onchange = (e) => choose(e.target.files[0]);
      drop.ondragover = (e) => {
        e.preventDefault();
        drop.classList.add("over");
      };
      drop.ondragleave = () => drop.classList.remove("over");
      drop.ondrop = (e) => {
        e.preventDefault();
        drop.classList.remove("over");
        choose(e.dataTransfer.files[0]);
      };
      if (el("[data-pool]"))
        el("[data-pool]").onclick = () => {
          box.close();
          pickPicture({ back, story });
        };
    }
    const people = g.people
      .map((q) => ({
        id: q.id,
        label: person(q.id),
        other: pairView.nameIn(q, pairView.code === "he" ? "en" : "he"),
        keys: pairView.searchNames(q),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, pairView.code));
    const items = allStories().map((e) => ({
      id: e.id,
      label: pairView.record(e, "text"),
      type: pairView.translate(e.kind || "Memory"),
      matches: pairView.clean(
        [
          e.text,
          e.kind,
          e.when?.original,
          ...Kin.locales().map((key) =>
            pairView.record(e, "text", Kin.locale(key)),
          ),
          ...e.people.flatMap((id) => pairView.searchNames(p(id))),
        ].join(" "),
      ),
    }));
    function selectedTags() {
      el(".chosen-tags").innerHTML = [...tags]
        .map(
          (id) =>
            `<div><button type="button" class="profile-star" data-star="${esc(id)}" aria-label="${t("profile")} · ${esc(person(id))}" title="${t("profile")}" aria-pressed="${stars.has(id)}">${stars.has(id) ? "★" : "☆"}</button><bdi>${esc(person(id))}</bdi><button type="button" aria-label="${t("unlink")} · ${esc(person(id))}" data-untag="${esc(id)}">×</button></div>`,
        )
        .join("");
    }
    function names() {
      const term = pairView.clean(form.elements.names.value);
      el(".tag-list").innerHTML =
        people
          .filter((q) => q.keys.some((k) => k.includes(term)))
          .map(
            (q) =>
              `<label><input type="checkbox" value="${esc(q.id)}" ${tags.has(q.id) ? "checked" : ""}><span><bdi>${esc(q.label)}</bdi> <small>${esc(q.other && q.label !== q.other ? q.other : pairView.translate(roleFor(q.id)))}</small></span></label>`,
          )
          .join("") || t("none");
    }
    function selectedStories() {
      el(".story-control summary span").textContent = selected.size
        ? " · " + selected.size
        : "";
      el(".linked-stories").innerHTML = items
        .filter((e) => selected.has(e.id))
        .map(
          (e) =>
            `<button type="button" data-unlink="${esc(e.id)}" title="${t("remove")}"><bdi>${esc(e.label)}</bdi> ×</button>`,
        )
        .join("");
    }
    function stories() {
      const term = pairView.clean(form.elements.stories.value);
      el(".story-list").innerHTML =
        items
          .filter((e) => e.matches.includes(term))
          .map(
            (e) =>
              `<label><input type="checkbox" value="${esc(e.id)}" ${selected.has(e.id) ? "checked" : ""}><span><small>${esc(e.type)}</small><bdi>${esc(e.label)}</bdi></span></label>`,
          )
          .join("") || t("none");
    }
    const launch = async (direct = false) => {
      if (!old && !blob) return;
      try {
        await faceTools.open({
          src: old ? library.file(old) : blob.data,
          tags,
          stars,
          regions,
          initial: initialFace,
          direct,
          apply(result, tool) {
            tags.clear();
            stars.clear();
            for (const id of result.ids) tags.add(id);
            for (const id of result.stars) stars.add(id);
            regions = result.regions;
            selectedTags();
            names();
            tool.close();
            if (direct) form.requestSubmit();
          },
          abort() {
            if (direct) box.close();
          },
        });
      } catch {
        msg.textContent = faceTools.t("failed");
      }
    };
    el("[data-open-faces]").onclick = () => launch();
    drop.querySelector("img").onclick = () => launch();
    form.elements.names.oninput = names;
    form.elements.stories.oninput = stories;
    box.querySelector("[data-cancel]").onclick = () => box.close();
    el(".tag-list").onchange = (e) => {
      const c = e.target;
      if (c.checked) tags.add(c.value);
      else {
        tags.delete(c.value);
        delete regions[c.value];
        stars.delete(c.value);
      }
      selectedTags();
    };
    el(".chosen-tags").onclick = (e) => {
      const d = e.target.closest("button")?.dataset;
      if (!d) return;
      if (d.star) {
        if (stars.has(d.star)) stars.delete(d.star);
        else stars.add(d.star);
      }
      if (d.untag) {
        tags.delete(d.untag);
        delete regions[d.untag];
        stars.delete(d.untag);
        names();
      }
      selectedTags();
    };
    el(".story-list").onchange = (e) => {
      const c = e.target;
      if (c.checked) selected.add(c.value);
      else selected.delete(c.value);
      selectedStories();
    };
    el(".linked-stories").onclick = (e) => {
      const b = e.target.closest("button");
      if (b) {
        selected.delete(b.dataset.unlink);
        selectedStories();
        stories();
      }
    };
    for (const input of box.querySelectorAll("input[type=search]"))
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          const c = input.nextElementSibling.querySelector("input");
          c?.click();
          input.select();
        }
      };
    selectedTags();
    names();
    selectedStories();
    stories();
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!old && !blob) {
        msg.textContent = t("required");
        return;
      }
      const mainText = form.elements.caption?.value.trim();
      const otherText = form.elements.translation?.value.trim();
      const english = hebrew ? otherText : mainText;
      const hebrewText = hebrew ? mainText : otherText;
      const caption = english || hebrewText || "Family photograph";
      const translation = hebrewText || (!english ? "תמונה משפחתית" : "");
      const op = {
        kind: "photo",
        id: old?.id || uuid("m"),
        caption,
        translation,
        people: [...tags],
        stories: [...selected],
        profiles: [...stars],
        faces: regions,
      };
      persist(box, op, blob, back, story);
    };
    if (autoFace) launch(true);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(
      "[data-portrait],[data-upload],[data-edit-photo],[data-tag-id],[data-face-photo]",
    );
    if (!b) return;
    const back = dialog.open ? lastPerson : "",
      d = b.dataset;
    if (d.facePhoto) {
      b.closest("dialog.image-view")?.close();
      edit({
        id: d.facePhoto,
        back,
        autoFace: true,
        initialFace: d.facePerson,
      });
      return;
    }
    if (d.portrait) pickPicture({ back: d.portrait, portrait: true });
    if (d.upload !== undefined)
      edit({ back: d.upload || back, story: d.story });
    if (d.editPhoto) {
      b.closest("dialog").close();
      edit({ id: d.editPhoto, back });
    }
    if (d.tagId) {
      b.closest("dialog").close();
      profile(d.tagId);
    }
  });
  return { avatar, profileHeader, add, linked, details, head, decorate };
})();
