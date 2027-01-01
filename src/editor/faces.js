/* Manual face rectangles. Coordinates are fractions of the original after EXIF orientation. */
const faceTools = (() => {
  const paths = {
    check: "M5 12l4 4 10-10",
    lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
    star: "M12 2l3.1 6.1L22 9.2l-5 4.9 1.2 7L12 18l-6.2 3.1 1.2-7-5-4.9 6.9-1.1Z",
    add: "M5 12h14M12 5v14",
    minus: "M5 12h14",
    next: "M9 5l7 7-7 7",
    back: "M15 5l-7 7 7 7",
    x: "M5 5l14 14M19 5L5 19",
    crop: "M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13",
    move: "M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3",
    faces: "M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5 M9 10v1m6-1v1m-6 3q3 3 6 0",
    down: "M5 9l7 7 7-7",
    question: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 16v-5m0-3v.1",
    photo:
      "M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6M16 9a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 1 1 0 2.8",
    scissors:
      "M8.6 8.6L20 20M8.6 15.4L20 4M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    export: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    undo: "M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12",
    branch: "M3 3h7v5H3zM14 3h7v5h-7zM8 16h8v5H8zM6 8v4h12V8m-6 4v4",
    shield: "M12 2L4 5v6q0 7 8 11 8-4 8-11V5z M8.7 11.6l2.4 2.5 4.8-5.3",
    eye: "M2 12q10-16 20 0-10 16-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    list: "M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1",
    person:
      "M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2",
    tree: "M12 22V10M8 18h8M12 3C4-1 0 12 7 12c-1 4 3 6 5 3 2 3 6 1 5-3 7 0 3-13-5-9z",
  };
  const icon = (k) =>
    ' <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[k] +
    '"/></svg>';

  const messages = {
    en: {
      labels: "Show face tags",
      tag: "Tag faces",
      adjust: "Adjust portrait",
      who: "Who is this?",
      find: "Search in English or Hebrew",
      people: "People in this photo",
      hint: "Tap a face and choose a name. Drag a frame or its corners to adjust it.",
      size: "Zoom",
      move: "Move frame",
      no: "No matches",
      profile: "Profile",
      remove: "Remove tag",
      box: "Place frame",
      apply: "Apply to picture",
      save: "Save tags and portraits",
      original: "The original photo stays intact.",
      cancel: "Cancel",
      star: "Star a person to use their crop on the tree.",
      back: "All faces",
      next: "Next face",
      preview: "Tree preview",
      fine: "Drag the circle over the face. Use the slider to adjust the crop.",
      failed: "Could not open this photo. Try opening the local original.",
      here: "Tap their face in the photo.",
      reset: "Reset frame",
      new: "Tag another face",
      unframe: "Clear frame",
      portrait: "Use as profile picture",
      empty: "Tap anywhere on the photo to tag the first face.",
      close: "Close",
      done: "Done",
      replace: "Move existing frame",
    },
    he: {
      labels: "הצגת תיוגי פנים",
      tag: "תיוג פנים",
      adjust: "התאמת תמונת פרופיל",
      who: "מי בתמונה?",
      find: "חיפוש שם בעברית או באנגלית",
      people: "אנשים בתמונה",
      hint: "לחצו על פנים ובחרו שם. גררו את המסגרת או את הפינות כדי להתאים את החיתוך.",
      size: "הגדלה",
      move: "הזזת המסגרת",
      no: "אין התאמות",
      profile: "פרופיל",
      remove: "הסרת תיוג",
      box: "מיקום מסגרת",
      apply: "החלה על התמונה",
      save: "שמירת תיוגים ותמונות פרופיל",
      original: "התמונה המקורית נשמרת ללא שינוי.",
      cancel: "ביטול",
      star: "סמנו כוכב כדי להשתמש בחיתוך כתמונת הפרופיל בעץ.",
      back: "כל הפנים",
      next: "לפנים הבאות",
      preview: "תצוגה בעץ",
      fine: "גררו את העיגול אל הפנים והתאימו את החיתוך בעזרת המחוון.",
      failed: "לא ניתן לפתוח את התמונה. נסו לפתוח את הקובץ המקומי המקורי.",
      here: "לחצו על הפנים בתמונה.",
      reset: "איפוס המסגרת",
      new: "תיוג פנים נוספות",
      unframe: "הסרת המסגרת",
      portrait: "שימוש כתמונת פרופיל",
      empty: "לחצו על פנים בתמונה כדי להתחיל בתיוג.",
      close: "סגירה",
      done: "סיום",
      replace: "הזזת מסגרת קיימת",
    },
  };
  const t = (k) => messages[pairView.code]?.[k] || messages.en[k];
  const button = (mid, person = "") =>
    `<button type="button" class="outline" data-copy data-face-photo="${esc(mid)}" data-face-person="${esc(person)}">${icon("faces")}${t(person ? "adjust" : "tag")}</button>`;
  const photos = new Map(),
    ready = new Map(),
    jobs = new Map();
  function load(src) {
    if (!photos.has(src)) {
      const img = new Image();
      img.src = src;
      photos.set(
        src,
        img
          .decode()
          .then(() => img)
          .finally(() => photos.delete(src)),
      );
    }
    return photos.get(src);
  }
  async function pixels(m, box, max = 240) {
    const img = await load(library.file(m)),
      w = img.naturalWidth,
      h = img.naturalHeight;
    const [x, y, a, b] = box || [0, 0, 1, 1];
    const canvas = document.createElement("canvas"),
      s = Math.min(1, max / Math.max(a * w, b * h));
    canvas.width = Math.max(1, Math.round(a * w * s));
    canvas.height = Math.max(1, Math.round(b * h * s));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fffef9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      img,
      x * w,
      y * h,
      a * w,
      b * h,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    return canvas.toDataURL("image/jpeg", 0.92);
  }
  let serial = 0;
  function attr(m, id, svg = false) {
    const key = svg ? "href" : "src",
      box = album.faces?.[m.id]?.[id];
    if (!box) return key + '="' + esc(library.file(m)) + '"';
    const tag = [m.id, id, ...box].join(":");
    if (ready.has(tag)) return key + '="' + ready.get(tag) + '"';
    if (!jobs.has(tag)) {
      const num = ++serial;
      jobs.set(tag, num);
      pixels(m, box)
        .then((url) => {
          ready.set(tag, url);
          for (const el of document.querySelectorAll(
            '[data-thumb="' + num + '"]',
          ))
            el.setAttribute(el.localName === "image" ? "href" : "src", url);
        })
        .catch(() => {})
        .finally(() => jobs.delete(tag));
    }
    return 'data-thumb="' + jobs.get(tag) + '"';
  }
  const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
  async function open({
    src,
    tags,
    stars,
    regions,
    initial,
    direct,
    apply,
    abort,
  }) {
    const image = await load(src),
      w = image.naturalWidth,
      h = image.naturalHeight,
      min = Math.min(w, h);
    const ids = new Set(tags),
      chosen = new Set(stars),
      frames = new Map();
    const name = (id) => pairView.localName(p(id));
    for (const [id, [x, y, a, b]] of Object.entries(regions))
      if (ids.has(id))
        frames.set(id, {
          x: (x + a / 2) * w,
          y: (y + b / 2) * h,
          s: Math.min(a * w, b * h),
        });
    let active = initial || frames.keys().next().value || [...ids][0],
      fine = !!initial && frames.has(initial),
      place = null,
      add = false,
      drag,
      applied = false;
    const box = document.createElement("dialog");
    box.className = "face-tool";
    box.dataset.copy = "";
    box.setAttribute("aria-label", t("tag"));
    const get = (s) => box.querySelector(s);
    const all = (s) => [...box.querySelectorAll(s)];
    box.innerHTML = `<div class="fx"><div class="face-title spread"><h2></h2><button class="fx-close" aria-label="${t("close")}">${icon("x")}</button></div>
 <div class="frame"><div class="stage"><div class="print" dir="ltr"></div></div><aside class="inspector"></aside></div>
 <div class="fx-foot spread"><span class="withicon">${icon("lock")}${t("original")}</span><div class="row"><button data-cancel-face>${t("cancel")}</button><button class="primary" data-save-face>${icon("check")}${t(direct ? "save" : "apply")}</button></div></div></div>`;
    document.body.append(box);
    box.onclose = () => {
      observer.disconnect();
      box.remove();
      if (!applied) abort();
    };
    const stage = get(".stage"),
      print = get(".print"),
      aside = get("aside");
    function fit() {
      const scale = Math.min(
        (stage.clientWidth - 26) / w,
        (stage.clientHeight - 28) / h,
      );
      if (scale > 0)
        Object.assign(print.style, {
          width: w * scale + "px",
          height: h * scale + "px",
        });
    }
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    print.style.backgroundImage = 'url("' + src + '")';
    const thumb = (id) => `<i class="portrait" data-preview="${esc(id)}"></i>`;
    const word = (id) => esc(name(id));
    const row = (id) =>
      `<div class="personitem ${id === active ? "active" : ""}"><button data-pick="${id}" class="choose">${thumb(id)}<span><b dir="auto">${word(id)}</b><small>${frames.has(id) ? t("adjust") : t("box")}</small></span></button><button class="star ${chosen.has(id) ? "" : "off"}" data-fav="${id}" aria-pressed="${chosen.has(id)}">${icon("star")}${t("profile")}</button><button class="bare" data-remove="${id}" aria-label="${t("remove")} · ${word(id)}">${icon("x")}</button></div>`;
    const adjust = () =>
      `<div class="fx-meter stack"><div class="spread"><b>${t("size")}</b><button class="text" data-reset-face>${t("reset")}</button></div><div class="meter row" dir="ltr"><button data-zoom="-1" aria-label="−">${icon("minus")}</button><input id="frame-zoom" type="range" min="0" max="1000" aria-label="${t("size")}"><button data-zoom="1" aria-label="+">${icon("add")}</button></div></div>`;
    const frameList = () => [...frames.keys()];
    function paint() {
      const list = frameList(),
        has = frames.has(active),
        scroll = get(".fx-list")?.scrollTop || 0;
      if (!has) fine = false;
      get(".fx").classList.toggle("dark", fine);
      get(".face-title h2").textContent = fine ? t("adjust") : t("tag");
      print.innerHTML = (fine ? [active] : list)
        .map(
          (id) =>
            `<button data-rect="${id}" class="rect ${id === active ? "active" : ""}" aria-label="${t("move")} · ${word(id)}">${fine ? "" : `<span class="tag" dir="auto">${esc(name(id).split(" ")[0])}</span>${id === active ? [0, 1, 2, 3].map((i) => `<i class="handle" data-corner="${i}"></i>`).join("") : ""}`} </button>`,
        )
        .join("");
      aside.innerHTML = fine
        ? `<div class="spread"><button data-all-faces class="text">${t("back")}</button><button data-next-face ${list.length < 2 ? "disabled" : ""}>${t("next")} ${icon("next")}</button></div><div class="step">${list.map((id) => `<button data-pick="${id}" aria-pressed="${active === id}">${thumb(id)}<bdi>${word(id)}</bdi></button>`).join("")}</div>
  <div><h3>${word(active)}</h3><div class="sub">${t("fine")}</div></div>${adjust()}<div class="lab">${t("preview")}</div>
  <div class="minimap">${[active, ...list.filter((id) => id !== active)]
    .slice(0, 2)
    .map(
      (id) =>
        `<div class="mini stack ${active === id ? "active" : ""}">${thumb(id)}<strong dir="auto">${word(id)}</strong><small>${esc(pairView.secondary(p(id)) || "")}</small></div>`,
    )
    .join("")}</div>
  <div class="spread"><button class="star ${chosen.has(active) ? "" : "off"}" data-fav="${active}" aria-pressed="${chosen.has(active)}">${icon("star")}${t("portrait")}</button><button class="text" data-unframe>${t("unframe")}</button></div>`
        : `<div><div class="spread"><h2>${t("people")}</h2><span class="headnum">${ids.size}</span></div><p class="sub">${t("hint")}</p></div>
  <div class="fx-list stack">${[...ids].map(row).join("") || t("empty")}</div>
  <button class="dash" data-new-face>${icon("add")} ${place ? word(place) + " · " : ""}${add || place ? t("here") : t("new")}</button>
  ${has ? `<div class="adjust">${thumb(active)}<div class="stack">${adjust()}<button class="outline" data-detail>${icon("crop")}${t("adjust")}</button></div></div>` : ""}
  <div class="legend row">${icon("star")}${t("star")}</div>`;
      if (get(".fx-list")) get(".fx-list").scrollTop = scroll;
      for (const el of all("[data-preview]")) {
        el.style.backgroundImage = print.style.backgroundImage;
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center";
      }
      for (const id of list) sync(id);
      if (get("input"))
        get("input").oninput = (e) => {
          frames.get(active).s = min * Math.exp(-e.target.value / 260);
          sync(active);
        };
      fit();
    }
    function sync(id) {
      const r = frames.get(id);
      r.s = clamp(r.s, min * Math.exp(-1000 / 260), min);
      r.x = clamp(r.x, r.s / 2, w - r.s / 2);
      r.y = clamp(r.y, r.s / 2, h - r.s / 2);
      const l = r.x - r.s / 2,
        top = r.y - r.s / 2;
      const el = get('[data-rect="' + id + '"]');
      if (el)
        Object.assign(el.style, {
          left: (l / w) * 100 + "%",
          top: (top / h) * 100 + "%",
          width: (r.s / w) * 100 + "%",
          height: (r.s / h) * 100 + "%",
        });
      for (const tile of all('[data-preview="' + id + '"]'))
        Object.assign(tile.style, {
          backgroundSize: (w / r.s) * 100 + "% auto",
          backgroundPosition:
            (w === r.s ? 50 : (l / (w - r.s)) * 100) +
            "% " +
            (h === r.s ? 50 : (top / (h - r.s)) * 100) +
            "%",
        });
      if (active === id && get("input"))
        get("input").value = -260 * Math.log(r.s / min);
    }
    function tag(id, x, y) {
      ids.add(id);
      active = id;
      place = null;
      add = false;
      frames.set(id, { x, y, s: frames.get(id)?.s || min * 0.32 });
      paint();
      get('[data-pick="' + id + '"]')?.scrollIntoView({ block: "nearest" });
    }
    function who(x, y) {
      const picker = document.createElement("dialog");
      picker.className = "fx-picker";
      picker.dataset.copy = "";
      picker.innerHTML = `<div class="row between"><h3>${t("who")}</h3><button aria-label="${t("close")}">${icon("x")}</button></div><input type="search" dir="auto" placeholder="${t("find")}" aria-label="${t("find")}"><div class="fx-search"></div>`;
      picker.onclose = () => picker.remove();
      picker.querySelector("button").onclick = () => picker.close();
      const input = picker.querySelector("input"),
        options = picker.querySelector(".fx-search");
      const rows = g.people
        .map((q) => ({
          id: q.id,
          label: name(q.id),
          keys: pairView.searchNames(q),
          sub: pairView.secondary(q),
        }))
        .sort(
          (a, b) =>
            Number(ids.has(b.id)) - Number(ids.has(a.id)) ||
            a.label.localeCompare(b.label, pairView.code),
        );
      function search() {
        const key = pairView.clean(input.value);
        options.innerHTML =
          rows
            .filter((q) => q.keys.some((k) => k.includes(key)))
            .map(
              (q) =>
                `<button data-fid="${esc(q.id)}"><bdi>${esc(q.label)}</bdi><small>${esc(q.sub || "")} ${frames.has(q.id) ? " · " + t("replace") : ""}</small></button>`,
            )
            .join("") || t("no");
        options.scrollTop = 0;
      }
      options.onclick = (e) => {
        const b = e.target.closest("button");
        if (b) {
          picker.close();
          tag(b.dataset.fid, x, y);
        }
      };
      input.oninput = search;
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          options.querySelector("button")?.click();
        }
      };
      search();
      document.body.append(picker);
      picker.showModal();
      input.focus();
    }
    function xy(e) {
      const b = print.getBoundingClientRect();
      return [
        ((e.clientX - b.left) / b.width) * w,
        ((e.clientY - b.top) / b.height) * h,
      ];
    }
    print.onpointerdown = (e) => {
      if (e.button !== 0 || drag) return;
      const el = e.target.closest("[data-rect]"),
        [x, y] = xy(e);
      if (!el || add || place) {
        drag = { tap: true, x, y, pid: e.pointerId };
      } else {
        active = el.dataset.rect;
        drag = {
          x,
          y,
          pid: e.pointerId,
          p: { ...frames.get(active) },
          corner: e.target.dataset.corner,
        };
      }
      print.setPointerCapture(e.pointerId);
    };
    print.onpointermove = (e) => {
      if (!drag || drag.tap || drag.pid !== e.pointerId) return;
      const [x, y] = xy(e),
        { p, corner } = drag,
        dx = x - drag.x,
        dy = y - drag.y;
      let r = { ...p, x: p.x + dx, y: p.y + dy };
      if (corner != null) {
        const a = [-1, 1, 1, -1][corner],
          b = [-1, -1, 1, 1][corner];
        const diff = clamp((dx * a + dy * b) / 2, min * 0.022 - p.s, min - p.s);
        r = { x: p.x + (diff * a) / 2, y: p.y + (diff * b) / 2, s: p.s + diff };
      }
      frames.set(active, r);
      sync(active);
    };
    print.onpointerup = (e) => {
      if (!drag || drag.pid !== e.pointerId) return;
      const { tap, x, y } = drag;
      drag = null;
      if (tap && !fine) {
        if (place) tag(place, x, y);
        else who(x, y);
        return;
      }
      if (tap && fine) Object.assign(frames.get(active), { x, y });
      paint();
    };
    print.onpointercancel = () => {
      drag = null;
    };
    print.onkeydown = (e) => {
      const id = e.target.dataset.rect;
      if (!id) return;
      const r = frames.get(id);
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        r.x +=
          e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
        r.y += e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0;
        sync(id);
      }
      if (e.key === "Enter") {
        active = id;
        fine = true;
        paint();
      }
    };
    box.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (b.matches(".fx-close,[data-cancel-face]")) {
        box.close();
        return;
      }
      if ("saveFace" in d) {
        const data = {};
        for (const [id, { x, y, s }] of frames)
          data[id] = [
            Math.max(0, (x - s / 2) / w),
            Math.max(0, (y - s / 2) / h),
            s / w,
            s / h,
          ];
        applied = true;
        apply({ ids, stars: chosen, regions: data }, box);
        return;
      }
      if ("zoom" in d) {
        frames.get(active).s *= Math.pow(0.89, +d.zoom);
        sync(active);
        return;
      }
      if ("resetFace" in d) {
        const a = regions[active];
        if (a) {
          const [x, y, u, v] = a;
          frames.set(active, {
            x: (x + u / 2) * w,
            y: (y + v / 2) * h,
            s: u * w,
          });
        } else frames.get(active).s = min * 0.32;
        sync(active);
        return;
      }
      if (d.pick) {
        active = d.pick;
        fine = frames.has(active);
        place = fine ? null : active;
        add = false;
      } else if (d.fav) {
        if (chosen.has(d.fav)) chosen.delete(d.fav);
        else chosen.add(d.fav);
      } else if (d.remove) {
        ids.delete(d.remove);
        frames.delete(d.remove);
        chosen.delete(d.remove);
        if (active === d.remove) active = frameList()[0];
        place = null;
      } else if ("allFaces" in d) fine = false;
      else if ("newFace" in d) {
        place = null;
        add = !add;
      } else if ("nextFace" in d) {
        const list = frameList();
        active = list[(list.indexOf(active) + 1) % list.length];
      } else if ("detail" in d) fine = true;
      else if ("unframe" in d) {
        frames.delete(active);
        fine = false;
        active = frameList()[0];
      } else return;
      paint();
    };
    box.showModal();
    paint();
  }
  // Keep labels aligned with the actual pixels when object-fit adds margins.
  function mark(view, m) {
    const boxes = album.faces?.[m.id];
    if (!boxes) return;
    const img = view.querySelector("img");
    const wrap = document.createElement("div");
    wrap.className = "picture-surface";
    img.replaceWith(wrap);
    wrap.append(img);
    const label = document.createElement("button");
    label.type = "button";
    label.className = "outline see-tags";
    label.innerHTML = icon("eye") + t("labels");
    label.setAttribute("aria-pressed", "false");
    view.querySelector(".photo-meta").prepend(label);
    const items = [];
    for (const [id, [x, y, width, height]] of Object.entries(boxes)) {
      if (!m.people.includes(id) || !p(id)) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.tagId = id;
      b.className = "face-location";
      b.ariaLabel = pairView.localName(p(id));
      const tag = document.createElement("bdi");
      tag.textContent = b.ariaLabel;
      b.append(tag);
      wrap.append(b);
      items.push({ b, x, y, width, height });
    }
    function position() {
      const w = img.naturalWidth,
        h = img.naturalHeight;
      if (!w || !h) return;
      const factor = Math.min(img.clientWidth / w, img.clientHeight / h),
        dw = w * factor,
        dh = h * factor;
      const baseX = (img.clientWidth - dw) / 2,
        baseY = (img.clientHeight - dh) / 2;
      for (const { b, x, y, width, height } of items) {
        Object.assign(b.style, {
          left: baseX + x * dw + "px",
          top: baseY + y * dh + "px",
          width: width * dw + "px",
          height: height * dh + "px",
        });
        b.classList.toggle("above", y + height > 0.84);
      }
    }
    label.onclick = () =>
      label.setAttribute(
        "aria-pressed",
        String(wrap.classList.toggle("show-tags")),
      );
    const observer = new ResizeObserver(position);
    img.onload = position;
    observer.observe(img);
    position();
    return observer;
  }

  return { icon, t, attr, open, button, pixels, mark };
})();
