let { g, translations = {}, album = FamilyAlbum.blank() } = start;

// Build every download from a blank data slot before rendering any records.
// If an extension or a future markup change breaks the slot, fail closed.
document.getElementById("tree-data").textContent = "";
const original = "<!doctype html>\n" + document.documentElement.outerHTML;
const $ = (s) => document.querySelector(s),
  dialog = $("#dialog"),
  main = $("#main");
const paths = {
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4M17 3v4M3 10h18M7 14h3M14 17h3",
  sources:
    "M5 3h10l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8 12h7M8 16h5",
  map: "M3 19V9h5v10zM16 19V9h5v10zM10 3h4v4h-4zM5 9V7h14v2M12 9v7",
  people:
    "M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 7M18 15q4 1 4 6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  fit: "M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6",
  close: "M5 5l14 14M5 19L19 5",
  print: "M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z",
  save: "M12 2v13M6 9l6 6 6-6M3 15v6h18v-6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  undo: "M3 4v7h7M3 11Q16-2 21 12Q23 19 14 21",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2C5 6 5 18 12 22 19 18 19 6 12 2",
  edit: "M3 17l14-14 4 4-14 14H3zM14 6l4 4",
  back: "M21 12H3M10 5l-7 7 7 7",
  more: "M8 5l7 7-7 7",
};
const ico = (n) =>
  `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${paths[n]}"/></svg>`;
const esc = (s) =>
  String(s ?? "").replace(
    /[<>"'&]/g,
    (x) =>
      ({ "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "&": "&amp;" })[
        x
      ],
  );
const p = (id) => g.people.find((v) => v.id === id),
  name = (id) => p(id)?.name || "",
  links = (id) => g.relationships.filter((r) => [r.from, r.to].includes(id)),
  parents = (id) =>
    links(id)
      .filter((r) => r.kind === "parent" && r.to === id)
      .map((r) => r.from),
  children = (id) =>
    links(id)
      .filter((r) => r.kind === "parent" && r.from === id)
      .map((r) => r.to),
  partners = (id) =>
    links(id)
      .filter((r) => r.kind === "partner")
      .map((r) => relative(r, id));

const readonly = start.branch.mode === "reader";
document.documentElement.classList.add("branch-copy");
if (start.branch.mode === "owner")
  document.documentElement.classList.add("owner-copy");
if (readonly) document.documentElement.classList.add("readonly-branch");
let scope = ["#all", "#core"].includes(location.hash)
  ? location.hash.slice(1)
  : "focus";
const unnamed = FamilyTools.isUnnamed,
  color = () => "#557f6a";
const isHe = (s) => /[א-ת]/.test(s);
const alt = (q) =>
  q.names?.find((n) => n.script === "Hebr" && n.value !== q.name)?.value || "";
function roleFor(id) {
  return workspace.relativeRole(id) || workspace.t("relative");
}

const display = (q) => `<bdi data-original>${esc(pairView.localName(q))}</bdi>`;
const showName = (id) => display(p(id));
let view = "tree",
  previous = null,
  dirty = false,
  noticeTimer,
  scene,
  lastPerson = g.root,
  filter = "",
  zoom = 1,
  tx = 0,
  ty = 0,
  w = 0,
  h = 0;
function notify(msg) {
  $("#toast").style.pointerEvents = "";
  $("#toast").textContent = pairView.translate(msg);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#toast").textContent = ""), 4700);
}
function action(act, txt, icon = "", cls = "", tip = "") {
  return `<button type="button" class="${cls}" data-act="${esc(act)}" title="${esc(tip || txt)}" aria-label="${esc(tip || txt)}">${icon ? ico(icon) : ""}${txt ? `<span>${esc(txt)}</span>` : ""}</button>`;
}

/* Adapter for the OurFamily editor. Graph, geometry and locales are independent
 * of this adapter. */
const Kin = globalThis.FamilyKinship;
const pairView = (() => {
  let code = start.branch.lang;
  let lang = Kin.locale(code),
    drawEdge,
    diagram,
    current,
    cache,
    model,
    activeScope;
  const t = (key, data) => lang.text(key, data);
  const controlIcon = (d) =>
    `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const globe = controlIcon(
    "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3C6 8 6 16 12 21C18 16 18 8 12 3",
  );
  const bridge = controlIcon(
    "M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M22 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M7 6h9a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9",
  );
  const flip = controlIcon("M4 8h16l-4-4M20 16H4l4 4");
  const scale = controlIcon("M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5M8 12h8");
  function languageButton() {
    const next = Kin.locales(),
      key = next[(next.indexOf(code) + 1) % next.length];
    const label =
      next.length === 2
        ? t("language")
        : new Intl.DisplayNames([key], { type: "language" }).of(key);
    return `<button type="button" class="language" data-pair="lang" title="${esc(next.length === 2 ? t("languageTip") : t("languageLabel"))}" lang="${esc(key)}">${globe}<bdi>${esc(label)}</bdi></button>`;
  }
  function changeLanguage() {
    const list = Kin.locales();
    code = list[(list.indexOf(code) + 1) % list.length];
    lang = Kin.locale(code);

    const old = [zoom, tx, ty],
      hasMap = !!$("#map"),
      y = scrollY;
    render(view);
    if (hasMap && $("#map")) {
      [zoom, tx, ty] = old;
      pose();
    }
    if (y) window.scrollTo(0, y);
  }
  const heName = (q) => {
    const candidates = (q.names || []).filter(
      (n) =>
        (n.language === "he" || n.script === "Hebr") &&
        !/possible|former|before marriage|tentative/i.test(n.kind),
    );
    const selected =
      candidates.find((n) => ["Full name", "Married name"].includes(n.kind)) ||
      candidates.find((n) => n.kind === "Hebrew name") ||
      candidates[0];
    return isHe(q.name) && !/[a-z]/i.test(q.name)
      ? q.name
      : selected?.value ||
          (!unnamed(q) &&
            q.aliases?.find(
              (x) =>
                isHe(x) &&
                !q.names?.some(
                  (n) =>
                    n.value === x &&
                    /former|before marriage|possible/i.test(n.kind),
                ),
            )) ||
          "";
  };
  // Match a translation only while the recorded field still has the same value.
  // Never apply UI substitutions to user prose, names or literal transcriptions.
  function record(item, field, locale = lang) {
    const value = item?.[field] || "";
    const edited = item && bilingual.lookup(item, field, locale.code);
    if (edited) return edited.text;
    const pair = locale.records?.[item?.id]?.[field];
    if (Array.isArray(pair) && pair[0] === value) return pair[1];
    if (
      (field === "title" && /^Family entry · \d{4}-\d\d-\d\d$/.test(value)) ||
      (field === "citation" &&
        /^Entered through the family editor · [\d.:TZ-]+$/.test(value))
    ) {
      const [label, stamp] = value.split(" · ");
      return (locale.ui[label] || label) + " · " + stamp;
    }
    return value;
  }
  let mentionIndex, mentionGraph, mentionTranslations;
  function profileLink(id, text, inline = true) {
    const title =
      (code === "he" ? "פתיחת כרטיס אישי" : "Open profile") +
      " · " +
      localName(p(id));
    return `<button type="button" class="${inline ? "profile-mention" : "profile-chip"}" data-profile="${esc(id)}" data-copy title="${esc(title)}"><bdi>${esc(text)}</bdi></button>`;
  }
  function mentions(text, ids = []) {
    if (g !== mentionGraph || translations !== mentionTranslations) {
      mentionIndex = Kin.mentions(
        g.people.filter((q) => !unnamed(q)),
        (q) => [nameIn(q, "en"), nameIn(q, "he")],
      );
      mentionGraph = g;
      mentionTranslations = translations;
    }
    return richText.render(text, (chunk) =>
      mentionIndex(chunk, ids)
        .map((part) =>
          part.id ? profileLink(part.id, part.text) : esc(part.text),
        )
        .join(""),
    );
  }
  function participants(ids = []) {
    const people = [...new Set(ids)].map(p).filter(Boolean);
    if (!people.length) return "";
    const content = `<div class="profile-chips">${people.map((q) => profileLink(q.id, localName(q), false)).join("")}</div>`;
    return people.length <= 5
      ? content
      : `<details class="profile-group"><summary>${esc(translate("People"))} · ${people.length}</summary>${content}</details>`;
  }
  function originals(item, fields, ids = item.people) {
    if (!fields.some((field) => record(item, field) !== item[field])) return "";
    const copy = fields
      .map(
        (field) =>
          `<p dir="auto" data-original>${mentions(item[field] || "", ids)}</p>`,
      )
      .join("");
    return `<details class="original-copy"><summary>${esc(translate("Original wording"))}</summary>${copy}</details>`;
  }
  function narrative(item, field = "text") {
    const ids =
      field === "summary"
        ? links(item.id).map((r) => relative(r, item.id))
        : item.people;
    return `<div class="record-copy" data-record="${esc(item.id)}"><p dir="auto" data-copy>${mentions(record(item, field), ids)}</p>${originals(item, [field], ids)}${participants(item.people)}${field === "text" ? bilingual.storyActions(item) : ""}</div>`;
  }
  function source(item, profile = false) {
    const ids = library.idsFor(item),
      title = record(item, "title"),
      citation = mentions(record(item, "citation"), ids);
    const link = (text) =>
      /^https:\/\//.test(item.url)
        ? `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`
        : text;
    const original =
      originals(item, ["title", "citation"], ids) + participants(ids);
    if (profile)
      return `<div class="profile-source" data-record="${esc(item.id)}"><b data-copy>${link(esc(title))}</b><p data-copy dir="auto">${citation}</p>${original}<div class="translation-actions">${bilingual.button(item.id)}</div></div>`;
    const lead = item.kind === "Research lead only";
    return `<article data-source="${esc(item.id)}"><div class="eyebrow">${esc(lead ? item.repository : item.kind)}</div><h3 data-copy dir="auto">${mentions(title, ids)}</h3><div class="record-copy"><p data-copy dir="auto">${citation}</p>${original}</div>${link(esc(translate(lead ? "View source" : "Open original")))}<div class="translation-actions">${bilingual.button(item.id)}</div></article>`;
  }
  function dateIn(q, k, displayCode = code) {
    const l = Kin.locale(displayCode),
      value = record(q, k, l);
    if (!value || bilingual.lookup(q, k, displayCode)) return value;
    if (displayCode === "he" && FamilyTools.localDate(value, true) !== value)
      return FamilyTools.localDate(value, true);
    return l.ui[value] || l.format?.(value, (x) => l.ui[x] || x) || value;
  }
  function dates(q) {
    if (q.born && q.died) return dateIn(q, "born") + " – " + dateIn(q, "died");
    if (q.born) return translate("Born") + " " + dateIn(q, "born");
    return q.died ? translate("Died") + " " + dateIn(q, "died") : "";
  }
  const clean = (x) =>
    String(x || "")
      .toLocaleLowerCase()
      .replace(/[\u0591-\u05c7'’׳״".\u200e\u200f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  function searchNames(q) {
    return [
      ...new Set(
        [
          q.name,
          ...Kin.locales().map((key) => nameIn(q, key)),
          ...(q.aliases || []),
          ...(q.names || []).map((n) => n.value),
        ]
          .map(clean)
          .filter(Boolean),
      ),
    ];
  }
  function directory() {
    // The search index includes both languages regardless of the visible one.
    const locales = Kin.locales().map((key) => Kin.locale(key));
    const text = (item, field) => [
      item[field],
      ...locales.map((l) => record(item, field, l)),
    ];
    const byPerson = new Map(g.people.map((q) => [q.id, []]));
    for (const entry of [...g.events, ...g.notes]) {
      if (Kin.isGenderEntry(entry)) continue;
      const fields = [
        ...text(entry, "text"),
        ...(entry.locations || []).flatMap((loc) => {
          const place = g.places.find((p) => p.id === loc.place);
          return place ? [place.name, ...(place.aliases || [])] : [];
        }),
      ];
      for (const id of entry.people || []) byPerson.get(id)?.push(...fields);
    }
    const rows = g.people.map((q) => {
      const name = localName(q),
        role = translate(roleFor(q.id));
      const names = [
        ...searchNames(q),
        ...locales.map((l) => clean(l.ui[q.name])).filter(Boolean),
      ];
      const index = clean(
        [
          role,
          roleFor(q.id),
          ...text(q, "summary"),
          ...byPerson.get(q.id),
          q.born,
          q.died,
        ].join(" "),
      );
      const info = [
        role !== name ? role : "",
        unnamed(q) && !readonly ? translate("＋ Add name") : dates(q),
      ].filter(Boolean);
      const html = `<button class="person" data-act="person:${esc(q.id)}">${pictures.head(q.id) || '<span class="monogram" aria-hidden="true">' + esc(name.charAt(0)) + "</span>"}<div data-copy><b dir="auto">${esc(name)}</b><small>${info.map((x) => "<bdi>" + esc(x) + "</bdi>").join(" · ")}</small></div></button>`;
      return { name, names, index, html };
    });
    const sorter = new Intl.Collator(code, {
      numeric: true,
      sensitivity: "base",
    });
    rows.sort((a, b) => sorter.compare(a.name, b.name));
    return (query) => {
      const term = clean(query),
        ranked = [[], [], [], []];
      for (const row of rows) {
        const { names, index } = row;
        if (!term || names.includes(term)) ranked[0].push(row);
        else if (names.some((n) => n.startsWith(term))) ranked[1].push(row);
        else if (names.some((n) => n.includes(term))) ranked[2].push(row);
        else if (index.includes(term)) ranked[3].push(row);
      }
      const list = ranked.flat();
      $("#matches").textContent = translate(
        list.length + " of " + rows.length + " people",
      );
      $("#grid").innerHTML =
        list.map((x) => x.html).join("") ||
        "<p>" + esc(translate("No matching names.")) + "</p>";
    };
  }

  function nameIn(q, displayCode) {
    if (!q) return "";
    const l = Kin.locale(displayCode);
    const entry = bilingual.lookup(q, "name", displayCode);
    if (entry) return entry.text;
    if (unnamed(q))
      return displayCode === code ? translate(q.name) : l.ui[q.name] || q.name;
    const spelling = record(q, "name", l);
    if (spelling !== q.name) return spelling;
    const label = Object.hasOwn(l.names, q.name) ? l.names[q.name] : q.name;
    return displayCode === "he" ? heName(q) || label : label;
  }
  function localName(q) {
    return nameIn(q, code);
  }
  function secondary(q) {
    if (unnamed(q)) return readonly ? "" : tUI("＋ Add name");
    const other = code === "he" ? "en" : "he";
    if (
      bilingual.lookup(q, "name", other) ||
      bilingual.lookup(q, "name", code)
    ) {
      const line = nameIn(q, other);
      return line !== localName(q) ? line : "";
    }
    if (code === "he" && localName(q) !== q.name) return q.name;

    return alt(q);
  }
  // Use only recorded roles for defaults. An explicit choice, including
  // Non, takes precedence over that grammatical fallback.
  let choiceCache, choices;
  function gender(q) {
    if (choiceCache !== g) {
      choices = Kin.genderIndex(g);
      choiceCache = g;
    }
    return choices.get(q.id) || sex(q);
  }
  function refreshRelationship() {
    if (view === "tree") paint(selected.get());
  }
  function sex(q) {
    return q.gender || "x";
  }
  function getGraph() {
    if (cache !== g) {
      cache = g;
      model = Kin.graph(g, { gender: sex, former: (r) => r.former });
    }
    return model;
  }
  const normalize = (s) => s.trim().replace(/\s+/g, " ");
  function tUI(s) {
    const val = normalize(s);
    if (Object.hasOwn(lang.ui, val)) return lang.ui[val];
    for (const [re, sub] of lang.rules)
      if (!val.includes(" · ") && re.test(val)) return val.replace(re, sub);
    return val;
  }
  function translate(s) {
    if (!s?.trim()) return s;
    const val = normalize(s),
      simple = tUI(s);
    if (simple !== val) return simple;
    if (lang.format) {
      const translated = lang.format(val, tUI);
      if (translated !== val) return translated;
    }
    if (val.includes(" · ")) return val.split(" · ").map(tUI).join(" · ");
    return val;
  }
  function ui(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const n of texts) {
      const host = n.parentElement;
      if (
        !n.nodeValue.trim() ||
        host.closest(
          ".node .alt,.node strong,.kinname strong,.kinname [lang],textarea,script,style,[data-original],[data-copy],.nameRow b,.family-path,.language",
        )
      )
        continue;
      const s = n.nodeValue,
        out = translate(s);
      if (out !== normalize(s))
        n.nodeValue = s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0];
    }
    for (const el of root.querySelectorAll(
      "[title],[placeholder],[aria-label]",
    )) {
      if (el.closest(".language,[data-copy],[data-original]")) continue;
      for (const k of ["title", "placeholder", "aria-label"])
        if (el.hasAttribute(k))
          el.setAttribute(k, translate(el.getAttribute(k)));
    }
  }
  function headerLocale() {
    const html = document.documentElement;
    html.lang = code;
    html.dir = lang.dir;
    const title = document.querySelector("header .title");
    title.querySelector(".eyebrow").textContent = tUI("Family tree");
    $("#nav").setAttribute("aria-label", tUI("Sections"));
    $("#actions").insertAdjacentHTML("beforeend", languageButton());
    $("#printnote").textContent = tUI(
      "Private family account · Family testimony and archived records. Dotted links need confirmation. Lines join parents to children. A horizontal line between two names indicates a reported partnership.",
    );
    ui(document.querySelector("header"));
    ui(document.querySelector("footer"));
  }
  const selector =
    '.fan-person[data-act],button[data-act^="person:"],button.kinname[data-act^="edit:"]';
  const personId = (el) => el.dataset.act.split(":")[1];
  function identify(target) {
    const el = target.closest(selector);
    if (!el || !main.contains(el) || view !== "tree" || dialog.open) return;
    return personId(el);
  }
  function open(id) {
    profile(id);
  }
  const selected = Kin.bind(main, { identify, open, change: paint });
  function init(layout, family) {
    diagram = layout;
    drawEdge = diagram && (diagram.edge || Kin.routes.geometry(diagram));
    main.insertAdjacentHTML(
      "afterbegin",
      '<section id="relationship" class="family-path" aria-live="polite" aria-atomic="true"></section>',
    );
    if ($("#tree .treehint")) $("#tree .treehint").textContent = t("drag");
    for (const el of main.querySelectorAll(selector)) {
      const id = personId(el);
      el.dataset.kin = id;
      el.setAttribute("aria-keyshortcuts", "Space Enter");
      el.title = localName(p(id)) + " · " + t("short");
    }
    pictures.decorate();
    ui(main);
    if (code === "he")
      for (const el of main.querySelectorAll(".kinname strong,.kinchild bdi")) {
        const q = p(el.closest("[data-kin]")?.dataset.kin);
        if (q && el.textContent === q.name) el.textContent = localName(q);
      }
    if (activeScope !== scope) {
      activeScope = scope;
      selected.clear();
    } else selected.set(selected.get().filter((id) => p(id)));
    if (diagram) {
      fit();
      {
        const search = document.createElement("button");
        search.type = "button";
        search.dataset.pair = "find";
        search.title = t("find");
        search.setAttribute("aria-label", t("find"));
        search.innerHTML = controlIcon(
          "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",
        );
        $(".controls").append(search);
      }
    }
    const picker = $("#tree-picker");
    if (picker) {
      picker.title =
        picker.selectedOptions[0].textContent +
        " · " +
        translate(family.size + " of " + g.people.length + " people");
      const trigger = $("#nav .tree-trigger");
      if (trigger) trigger.title = picker.title;
    }
  }
  function control(key, label, icon, visible = false) {
    return `<button type="button" data-pair="${key}" title="${esc(t(label))}" aria-label="${esc(t(label))}">${icon}${visible ? "<span>" + esc(t(label)) + "</span>" : ""}</button>`;
  }
  function paint(ids) {
    const bar = $("#relationship");
    if (!bar) return;
    const buttons = [...main.querySelectorAll("[data-kin]")],
      visible = new Set(buttons.map((b) => b.dataset.kin));
    const label = (id) => localName(p(id)),
      isolate = (id) => "\u2068" + label(id) + "\u2069";
    let title = t("choose"),
      caption = t("help"),
      route = null,
      actions = "",
      path = "";
    const [one, two] = ids;
    if (one) {
      title = isolate(one);
      caption = t("second");
    }
    if (two) {
      route = getGraph().find(one, two, visible);
      const via = route?.ids.slice(1, -1) || [];
      const names = {
        a: isolate(one),
        b: isolate(two),
        via: via.map(isolate).join(" › "),
      };
      title = route ? lang.describe(route, names) : t("noPath", names);
      if (route) {
        const hidden = route.ids.some(
          (id) =>
            !visible.has(id) ||
            (diagram && !diagram.nodes.some((n) => n.id === id)),
        );
        if (diagram && !hidden)
          actions = control("focus", "focus", scale, true) + actions;
        if (hidden && scope !== "all")
          actions = control("all", "show", scale, true) + actions;
        actions = control("swap", "swap", flip) + actions;
        path = route.ids
          .map(
            (k, i) =>
              `${i ? '<i class="' + (Kin.uncertain(route.steps[i - 1].link) ? "gap" : "") + '"></i>' : ""}${profileLink(k, label(k))}`,
          )
          .join("");
      }
    }
    current = route;
    const line = path
      ? `<div class="chain" tabindex="0">${path}</div>`
      : `<span class="path-help">${esc(caption)}</span>`;
    const resetIcon = controlIcon("M3 11a9 9 0 1 1 2.45 7.15M3 4v7h7");
    const reset = `<button type="button" class="path-reset" data-pair="reset" title="${esc(t("resetHint"))}"${one || main.querySelector("#tree[data-return-scope]") ? "" : " disabled"}>${resetIcon}<span>${esc(t("reset"))}</span></button>`;
    // Kinship phrases isolate names to keep Hebrew and English in order.
    // Label only exact, unambiguous occurrences in the selected route.
    const phrase = esc(title).replace(
      /\u2068([^\u2069]*)\u2069/g,
      (copy, word) => {
        const matches = (route?.ids || ids).filter(
          (k) => esc(label(k)) === word,
        );
        return matches.length === 1
          ? profileLink(matches[0], label(matches[0]))
          : copy;
      },
    );
    bar.dataset.count = ids.length;
    bar.innerHTML = `<div class="path-inner">${workspace.bar()}${shareTree.trigger()}${scope === "core" ? dual.shortcut() : ""}<div class="path-copy"><div class="path-head"><div class="path-title" dir="${lang.dir}" title="${esc(title)}">${route?.weak ? "<em>" + esc(t("weak")) + "</em> " : ""}${phrase}</div>${reset}</div>${line}</div>${actions ? `<div class="path-actions">${actions}</div>` : ""}</div>`;
    for (const el of buttons) {
      const id = el.dataset.kin,
        idx = ids.indexOf(id);
      el.classList.toggle(
        "kin-via",
        !!route && idx === -1 && route.ids.includes(id),
      );
      el.setAttribute("aria-pressed", String(idx !== -1));
      if (idx >= 0) el.dataset.order = idx + 1;
      else delete el.dataset.order;
    }
    if (diagram)
      Kin.routes.draw(
        $("#map svg.lines"),
        (route?.steps || []).map((edge) => ({
          id: edge.link.id,
          d: drawEdge(edge),
          weak: Kin.uncertain(edge.link),
          likely: edge.link.status === "likely",
        })),
      );
    else rowLinks();
  }
  function rowLinks() {
    const page = $(".kinpage");
    if (!page) return;
    page.querySelector(".row-paths")?.remove();
    if (!current) return;
    const area = page.getBoundingClientRect();
    const candidates = (id) =>
      [...page.querySelectorAll("[data-kin]")]
        .filter((el) => el.dataset.kin === id)
        .map((el) => el.getBoundingClientRect());
    const geometry = [];
    const drawn = current.ids.filter((id) => candidates(id).length);
    for (let i = 1; i < drawn.length; i++) {
      const from = drawn[i - 1],
        to = drawn[i];
      const part = current.steps.slice(
        current.ids.indexOf(from),
        current.ids.indexOf(to),
      );
      const link = {
        id: part.map((e) => e.link.id).join("/"),
        status: part.some((e) => Kin.uncertain(e.link))
          ? "possible"
          : "reported",
      };
      let best,
        dist = Infinity;
      for (const a of candidates(from))
        for (const b of candidates(to)) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < dist) {
            best = [a, b];
            dist = d;
          }
        }
      if (!best) continue;
      const [a, b] = best;
      const x = (r) => r.left + r.width / 2 - area.left,
        y = (r) => r.top + r.height / 2 - area.top;
      // Run long connections in the gutter, with short stubs at each card.
      const near = Math.abs(y(a) - y(b)) < 16;
      const gap = b.left - a.right > 0 ? b.left - a.right : a.left - b.right;
      const between =
        (x(a) < x(b) ? a.right + b.left : b.right + a.left) / 2 - area.left;
      const bridge =
        gap > 0 && gap < 180 && Math.abs(y(a) - y(b)) < a.height + b.height;
      const side = x(a) + x(b) < area.width ? 8 : area.width - 8;
      const start = a.bottom - area.top + 3,
        end = b.bottom - area.top + 3;
      const d = bridge
        ? `M${x(a)} ${y(a)} H${between} V${y(b)} H${x(b)}`
        : near
          ? `M${x(a)} ${start - 8} V${start} H${x(b)} V${end - 8}`
          : `M${x(a)} ${start - 8} V${start} H${side} V${end} H${x(b)} V${end - 8}`;
      geometry.push({ id: link.id, d, weak: Kin.uncertain(link) });
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "row-paths");
    page.prepend(svg);
    Kin.routes.draw(svg, geometry);
  }
  // Move the viewport only as far as necessary. The selected card is
  // separate from the layout's root, including in two-person views.
  function framePerson(id) {
    const node = diagram?.nodes.find((n) => n.id === id);
    const map = main.querySelector("#map");
    if (!node || !map || !scene) return;
    const origin = map.firstElementChild.style;
    const x = node.x + parseFloat(origin.left),
      y = node.y + parseFloat(origin.top);
    const width = scene.clientWidth,
      height = scene.clientHeight - 58;
    let z = Math.min(Math.max(zoom, 0.85), width / 254, height / 180);
    // Where both fit at a readable scale, keep the center person in sight too.
    const centers = scope === "core" ? dual.roots() : [workspace.root()];
    const anchors = diagram.nodes.filter((n) => centers.includes(n.id));
    const xs = [node.x, ...anchors.map((n) => n.x)],
      ys = [node.y, ...anchors.map((n) => n.y)];
    const both = Math.min(
      (width - 24) / (Math.max(...xs) - Math.min(...xs) + 240),
      (height - 24) / (Math.max(...ys) - Math.min(...ys) + 168),
    );
    if (both >= 0.62) z = Math.min(z, both);
    if (!(z > 0)) return;
    const shift = (pos, offset, span, padding, coordinates, origin) => {
      const center = span / 2;
      const next = center + ((offset - center) * z) / zoom;
      const margin = Math.min(center, padding * z + 12);
      const low = both >= 0.62 ? Math.min(...coordinates) + origin : pos;
      const high = both >= 0.62 ? Math.max(...coordinates) + origin : pos;
      return Math.max(
        margin - low * z,
        Math.min(span - margin - high * z, next),
      );
    };
    tx = shift(x, tx, width, 120, xs, parseFloat(origin.left));
    ty = shift(y, ty, height, 84, ys, parseFloat(origin.top));
    zoom = z;
    pose();
  }
  function reveal(id) {
    const card = [...main.querySelectorAll("[data-kin]")].find(
      (el) => el.dataset.kin === id,
    );
    if (!card) return false;
    selected.set([id]);
    if (diagram?.nodes.some((n) => n.id === id)) framePerson(id);
    else card.scrollIntoView({ block: "center", inline: "nearest" });
    card.focus({ preventScroll: true });
    return true;
  }
  function locate() {
    const candidates = [...new Set(diagram.nodes.map((n) => n.id))].map((id) =>
      p(id),
    );
    openBox(
      t("find"),
      '<div class="inner"><input class="search" dir="auto" type="search" aria-label="' +
        esc(t("find")) +
        '" placeholder="' +
        esc(t("find")) +
        '"><div class="picker-list"></div></div>',
    );
    const query = dialog.querySelector("input"),
      box = dialog.querySelector(".picker-list");
    query.oninput = () => {
      const term = clean(query.value);
      box.replaceChildren();
      for (const q of candidates
        .filter((q) => searchNames(q).some((n) => n.includes(term)))
        .sort((a, b) => localName(a).localeCompare(localName(b), code))) {
        const btn = document.createElement("button");
        btn.className = "link";
        const title = document.createElement("bdi"),
          role = document.createElement("span");
        title.textContent = localName(q);
        role.textContent = workspace.centered()
          ? workspace.relativeRole(q.id)
          : translate(roleFor(q.id));
        btn.append(title, role);
        btn.onclick = () => {
          dialog.close();
          const prior = selected.get();
          selected.set(
            prior.length === 1 && prior[0] !== q.id ? [prior[0], q.id] : [q.id],
          );
          if (current) focus();
          else {
            const node = diagram.nodes.find((n) => n.id === q.id);
            const origin = $("#map").firstElementChild.style;
            zoom = 0.91;
            tx =
              scene.clientWidth / 2 - (node.x + parseFloat(origin.left)) * zoom;
            ty =
              (scene.clientHeight - 58) / 2 -
              (node.y + parseFloat(origin.top)) * zoom;
            pose();
          }
        };
        box.append(btn);
      }
      if (!box.childElementCount)
        box.textContent = translate("No matching names.");
      dialog.scrollTop = 0;
    };
    query.oninput();
    query.focus();
  }
  function focus() {
    if (!current || !diagram || !scene) return;
    const nodes = diagram.nodes.filter((n) => current.ids.includes(n.id));
    if (!nodes.length) return;
    const dx = parseFloat($("#map").firstElementChild.style.left),
      dy = parseFloat($("#map").firstElementChild.style.top);
    const x = nodes.map((n) => n.x + dx),
      y = nodes.map((n) => n.y + dy),
      W = scene.clientWidth,
      H = scene.clientHeight - 58;
    zoom = Math.min(
      1.35,
      (W - 30) / (Math.max(...x) - Math.min(...x) + 260),
      (H - 15) / (Math.max(...y) - Math.min(...y) + 182),
    );
    tx = (W - (Math.min(...x) + Math.max(...x)) * zoom) / 2;
    ty = (H - (Math.min(...y) + Math.max(...y)) * zoom) / 2;
    pose();
  }
  document.addEventListener("click", (e) => {
    switch (e.target.closest("[data-pair]")?.dataset.pair) {
      case "lang":
        changeLanguage();
        break;
      case "find":
        locate();
        break;
      case "reset": {
        const wasKeyboard = e.detail === 0;
        const first = main.querySelector('[data-order="1"]');
        selected.clear();
        workspace.resetPreview();
        if (wasKeyboard) first?.focus({ preventScroll: true });
        break;
      }
      case "swap":
        selected.swap();
        break;
      case "focus":
        focus();
        break;
      case "all": {
        const ids = selected.get();
        workspace.changeBranch("all");
        scope = "all";

        render("tree");
        selected.set(ids);
        focus();
        break;
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !document.querySelector("dialog[open]") &&
      view === "tree"
    ) {
      if (selected.get().length) selected.clear();
      workspace.resetPreview();
    }
  });
  window.addEventListener("resize", () => {
    if (!diagram && view === "tree") requestAnimationFrame(rowLinks);
  });
  return {
    changeLanguage,
    reveal,
    activeLinks: () => [
      ...new Set(
        [...getGraph().edges.values()].flatMap((list) =>
          list.map((e) => e.link),
        ),
      ),
    ],
    pair: () => selected.get(),
    route: (a, b) => getGraph().find(a, b),
    clear: () => selected.clear(),
    init,
    ui,
    clean,
    searchNames,
    headerLocale,
    localName,
    nameIn,
    dateIn,
    secondary,
    t,
    translate,
    gender,
    refreshRelationship,
    directory,
    narrative,
    mentions,
    participants,
    profileLink,
    source,
    record,
    get code() {
      return code;
    },
  };
})();

const branches = [
  ["focus", "Centered tree"],
  ["core", "Both families"],
  ["all", "Everyone"],
];
function showBranch(key) {
  if (!branches.some(([id]) => id === key)) return;
  if (key === "core") dual.seed(pairView.pair());
  workspace.changeBranch(key);
  scope = key;

  if (key === "core" || location.hash.startsWith("#core"))
    history.replaceState(null, "", location.href.split("#")[0] + "#" + key);
  render("tree");
}
// Header navigation preferences stay in this browser, separate from the tree.

const branchUI = (() => {
  const key = "family-tree-branch-navigation-v1";
  let barVisible = false,
    disconnect = null;
  try {
    barVisible = localStorage.getItem(key) === "bar";
  } catch {}
  const paths = {
    bar: "M3 6h18M3 18h18M4 10v4h5v-4zM13 10v4h7v-4z",
    arrow: "M15 5l-7 7 7 7",
  };
  const icon = (k) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
  function markup() {
    const label = esc(pairView.t("treeMenu"));
    return `<div class="branch-switch">
     <div class="branch-picker">${ico("map")}<select id="tree-picker" aria-label="${label}">${branches.map(([id, text]) => `<option value="${id}"${scope === id ? " selected" : ""}>${esc(pairView.translate(text))}</option>`).join("")}</select></div>
     <button type="button" class="mode-switch" aria-controls="branch-row">${icon("bar")}<span></span></button>
   </div>`;
  }
  function mount() {
    disconnect?.();
    disconnect = null;
    document.getElementById("branch-row")?.remove();
    const header = document.querySelector("header");
    if (view !== "tree") return;
    const picker = $("#tree-picker");
    FamilyControls.enhance(picker, "tree");
    picker.addEventListener("change", () => {
      showBranch(picker.value);
      $("#nav .tree-trigger")?.focus({ preventScroll: true });
    });
    const row = document.createElement("div");
    row.id = "branch-row";
    row.className = "branch-row";
    const arrow = (sign) =>
      `<button type="button" data-shift="${sign}" aria-label="${esc(pairView.t(sign === -1 ? "prevBranches" : "nextBranches"))}">${icon("arrow")}</button>`;
    row.innerHTML =
      arrow(-1) +
      `<nav id="branch-strip" class="branch-strip" aria-label="${esc(pairView.t("treeMenu"))}">${branches.map(([id, text]) => `<button type="button" data-branch="${id}" aria-current="${id === scope}">${esc(pairView.translate(text))}</button>`).join("")}</nav>` +
      arrow(1);
    const button = $("#nav .mode-switch");
    function updateBar() {
      row.hidden = !barVisible;
      button.setAttribute("aria-expanded", String(barVisible));
      button.querySelector("span").textContent = pairView.t(
        barVisible ? "hideBar" : "showBar",
      );
      button.title = pairView.t(barVisible ? "hideBarHint" : "showBarHint");
      button.setAttribute("aria-label", button.title);
    }
    updateBar();
    header.after(row);
    button.addEventListener("click", () => {
      FamilyControls.close();
      const y = main.getBoundingClientRect().top;
      barVisible = !barVisible;
      try {
        localStorage.setItem(key, barVisible ? "bar" : "dropdown");
      } catch {}
      updateBar();
      // Keep the existing tree centered without replacing the picker or selection.
      if ($("#map")) {
        ty += (y - main.getBoundingClientRect().top) / 2;
        pose();
      }
    });
    const strip = row.querySelector("nav");
    strip.addEventListener("click", (e) => {
      const item = e.target.closest("button[data-branch]");
      if (!item || item.dataset.branch === scope) return;
      const x = strip.scrollLeft;
      showBranch(item.dataset.branch);
      const next = $("#branch-strip");
      next.scrollLeft = x;
      const chosen = next.querySelector("[aria-current=true]");
      chosen.focus({ preventScroll: true });
      chosen.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    strip.addEventListener("keydown", (e) => {
      const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const buttons = [...strip.children],
        d =
          (e.key === "ArrowRight" ? 1 : -1) *
          (document.documentElement.dir === "rtl" ? -1 : 1);
      const index =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? buttons.length - 1
            : buttons.indexOf(e.target) + d;
      buttons[(index + buttons.length) % buttons.length].focus();
    });
    disconnect = FamilyControls.scrollRow(row);
  }
  return { markup, mount };
})();

// Gender is an optional presentation choice. A dated entry belongs only to
// its person and does not change the evidence status of that person's profile.
const genderField = (() => {
  const keys = ["male", "female", "non"];
  const t = (key) => pairView.t(key);
  function value(q) {
    return q
      ? { m: "male", f: "female", male: "male", female: "female" }[
          pairView.gender(q)
        ] || "non"
      : "non";
  }
  function markup(q, quick = false) {
    const initial = value(q),
      label = esc(t("gender"));
    return `<div class="gender-field${quick ? " quick-gender" : ""}"><span class="gender-caption">${label}</span><div class="gender-select"><select name="gender" aria-label="${label}" data-initial="${initial}">${keys.map((k) => `<option value="${k}"${initial === k ? " selected" : ""}>${esc(t(k))}</option>`).join("")}</select></div>${quick ? '<small role="status" class="gender-status"></small>' : ""}</div>`;
  }
  function record(id, key, sources = []) {
    if (!keys.includes(key)) throw Error(t("invalidGender"));
    return {
      id: uuid("n"),
      kind: "research",
      people: [id],
      text: "Gender · " + key[0].toUpperCase() + key.slice(1),
      by: "Family tree editor",
      date: new Date().toISOString(),
      status: "reported",
      ...(sources.length ? { sources } : {}),
    };
  }
  function mount(q, quick) {
    const select = dialog.querySelector('select[name="gender"]');
    const control = FamilyControls.enhance(select, "gender");
    if (!quick) return;
    const status = dialog.querySelector(".gender-status");
    select.addEventListener("change", async () => {
      const before = select.dataset.initial,
        next = select.value;
      if (before === next) return;
      select.disabled = true;
      control.sync();
      status.textContent = t("savingGender");
      try {
        await save({ notes: [record(q.id, next)] });
        select.dataset.initial = next;
        header();
        pairView.refreshRelationship();
        status.textContent = t("localGender");
      } catch (error) {
        select.value = before;
        status.textContent = pairView.translate(error.message);
      } finally {
        select.disabled = false;
        control.sync();
      }
    });
  }
  return { markup, record, mount, value };
})();

function header() {
  FamilyControls.close();
  $("#nav").innerHTML = [
    ["tree", "Tree", "map"],
    ["list", "People · " + g.people.length, "people"],
    ["stories", "Stories", "book"],
    ["atlas", "Atlas", "globe"],
    ["timeline", "Timeline", "calendar"],
    ["sources", "Sources", "sources"],
  ]
    .map(([key, title, icon]) =>
      key === "tree" && view === "tree"
        ? branchUI.markup()
        : action(key, title, icon, key === view ? "current" : ""),
    )
    .join("");
  $("#nav .current")?.setAttribute("aria-current", "page");
  $("#actions").innerHTML =
    action("save", "Save copy", "save", "outline") +
    action("add", "Add relative", "plus", "primary");
  $("#status").innerHTML =
    ico("lock") +
    `<small>${dirty ? "Save a copy to keep your changes" : "Private · Offline copy"}</small><span class="hideMob"> &nbsp;·&nbsp; ${g.people.length} people &nbsp;·&nbsp; Family accounts &amp; records</span>`;
  $("#footbuttons").innerHTML =
    (previous ? action("undo", "Undo", "undo") : "") +
    action("help", "How to add") +
    action("print", "Print", "print");
  pairView.headerLocale();
  workspace.header();
  if (start.branch.mode === "editable")
    $("#footbuttons").insertAdjacentHTML(
      "afterbegin",
      '<button data-act="return" data-return>' +
        (pairView.code === "he" ? "הורדת שינויים" : "Download changes") +
        "</button>",
    );
  else
    $('#footbuttons [data-act="help"]').textContent =
      pairView.code === "he" ? "עזרה" : "Help";
  branchUI.mount();
}
function render(v = view) {
  view = v;
  workspace.prepare();
  header();
  if (view === "tree") {
    tree();
    workspace.mount();
    const panel = $("#tree-panel");
    if (panel) {
      confidence.mount(panel);
      network.mount(panel);
    }
  } else {
    if (view === "list") people();
    else stories();
    pairView.ui(main);
  }
}

function tree() {
  if (scope === "core") return dual.draw();
  return workspace.renderDiagram();
}
function bindScene() {
  let moving = null;
  let drag = null,
    skip = false;
  const touches = new Map();
  let pinch = null,
    ignore = false;
  scene.onpointerdown = (e) => {
    if (e.target.closest("a,.controls,.addslot") || e.button !== 0) return;
    moving = e.target.closest(".network-node");
    if (!touches.size) ignore = false;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size === 2) {
      moving = null;
      const [[a, b], [c, d]] = [...touches.values()];
      pinch = Math.max(1, Math.hypot(a - c, b - d));
      drag = null;
      ignore = true;
    } else if (touches.size === 1)
      drag = [e.clientX - tx, e.clientY - ty, e.clientX, e.clientY];
  };
  scene.addEventListener(
    "click",
    (e) => {
      if (ignore && e.detail) {
        ignore = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  scene.onpointermove = (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && touches.size === 2) {
      const [[a, b], [c, d]] = [...touches.values()],
        box = scene.getBoundingClientRect();
      const distance = Math.max(1, Math.hypot(a - c, b - d));
      changeZoom(
        distance / pinch,
        (a + c) / 2 - box.left,
        (b + d) / 2 - box.top,
      );
      pinch = distance;
      return;
    }
    if (
      !drag ||
      (!ignore && Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) < 7)
    )
      return;
    ignore = true;
    scene.setPointerCapture(e.pointerId);
    scene.classList.add("drag");
    if (moving && scene.moveNode) {
      scene.moveNode(moving, e.clientX - drag[2], e.clientY - drag[3]);
      drag[2] = e.clientX;
      drag[3] = e.clientY;
      return;
    }
    tx = e.clientX - drag[0];
    ty = e.clientY - drag[1];
    pose();
  };
  scene.onpointerup = scene.onpointercancel = (e) => {
    touches.delete(e.pointerId);
    pinch = null;
    drag = null;
    scene.classList.remove("drag");
  };
  scene.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !scene.hasPointerCapture(e.pointerId))
      scene.onpointerup(e);
  };
  scene.onwheel = (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || (!e.deltaX && Math.abs(e.deltaY) > 65)) {
      const b = scene.getBoundingClientRect();
      changeZoom(
        Math.exp(-e.deltaY * 0.003),
        e.clientX - b.left,
        e.clientY - b.top,
      );
    } else {
      tx -= e.deltaX;
      ty -= e.deltaY;
      pose();
    }
  };
}

function pose() {
  workspace.adapt();
  network.labels();
  if ($("#map"))
    $("#map").style.setProperty(
      "--wire",
      Math.min(24, 2.6 / Math.max(0.01, zoom)) + "px",
    );
  if ($("#map"))
    $("#map").style.transform =
      "translate(" + tx + "px," + ty + "px) scale(" + zoom + ")";
}
function fit(print = false) {
  if (!$("#map")) return;
  let W = print ? 1035 : scene.clientWidth,
    H = print ? 590 : scene.clientHeight - 52;
  zoom = Math.min((W - 24) / w, (H - 12) / h, 1.35);
  tx = (W - w * zoom) / 2;
  ty = (H - h * zoom) / 2;

  pose();
}
function changeZoom(
  f,
  x = scene.clientWidth / 2,
  y = (scene.clientHeight - 50) / 2,
) {
  const z = Math.max(0.08, Math.min(3, zoom * f));
  tx = x - ((x - tx) * z) / zoom;
  ty = y - ((y - ty) * z) / zoom;
  zoom = z;
  pose();
}
window.onresize = () => {
  if (!scene || !$("#map")) return;
  if (window.matchMedia("print").matches) return fit(true);
  if (scene.matches(".fan,.network") || scope === "core" || zoom < 0.5)
    return fit();
  // Preserve readable card sizes as the viewport narrows. Fit remains explicit.
  const target = scene.querySelector(".root-node");
  if (!target) return fit();
  const bounds = scene.getBoundingClientRect();
  const card = target.getBoundingClientRect();
  if (
    card.left < bounds.left ||
    card.right > bounds.right ||
    card.top < bounds.top ||
    card.bottom > bounds.bottom
  ) {
    tx += bounds.left + bounds.width / 2 - card.left - card.width / 2;
    ty += bounds.top + (bounds.height - 45) / 2 - card.top - card.height / 2;
    pose();
  }
};
window.onbeforeprint = () => fit(true);
window.onafterprint = () => fit();
function people() {
  main.innerHTML = `<section class="page"><div class="row between wrap"><div><h2>Family directory</h2><p class="muted" id="matches" aria-live="polite"></p></div><input id="filter" type="search" dir="auto" class="search" placeholder="Search any name, spelling or place" aria-label="Search any name, spelling or place"></div><div id="grid" class="grid"></div></section>`;
  const f = $("#filter"),
    search = pairView.directory();
  f.value = filter;
  f.oninput = () => {
    filter = f.value;
    search(filter);
  };
  search(filter);
}

function stories() {
  library.renderPage();
}
function openBox(title, body) {
  FamilyControls.close();
  dialog.innerHTML = `<div class="bar row between"><span class="eyebrow">${esc(title)}</span>${action("close", "", "close", "", "Close")}</div>${body}`;
  pairView.ui(dialog);
  richText.attach(dialog);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dateAction(q) {
  const field = !q.born
    ? "born"
    : !q.died && q.life === "deceased"
      ? "died"
      : "";
  if (!field || start.branch?.mode === "reader") return "";
  const he = pairView.code === "he";
  const label =
    field === "born"
      ? he
        ? "הוספת תאריך לידה"
        : "Add birth date"
      : he
        ? "הוספת תאריך פטירה"
        : "Add death date";
  return `<button type="button" class="date-action" data-copy data-act="edit:${esc(q.id)}" data-date-field="${field}">${ico("calendar")}${label}</button>`;
}
function editProfile(id, field) {
  if (!p(id) || start.branch?.mode === "reader") return;
  form(id, "", true);
  if (field === "born" || field === "died") {
    const input = dialog.querySelector(`[name="${field}"]`);
    input?.focus();
    input?.scrollIntoView({ block: "center" });
  }
}
// Share the same validated profile form and save path in all three Atlas views.
function editFromAtlas(id, field, done) {
  if (!p(id) || dialog.open || start.branch?.mode === "reader") {
    done(false);
    return;
  }
  const prior = g,
    inert = dialog.inert;
  dialog.inert = false;
  dialog.classList.add("atlas-edit");
  dialog.addEventListener(
    "close",
    () => {
      dialog.classList.remove("atlas-edit");
      dialog.inert = inert;
      done(g !== prior);
    },
    { once: true },
  );
  editProfile(id, field);
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-profile]");
  if (!button || !p(button.dataset.profile)) return;
  button.closest("dialog.image-view")?.close();
  profile(button.dataset.profile);
});

function profile(id) {
  if (!p(id)) return;
  lastPerson = id;
  const q = p(id),
    rows = links(id).map((r) => [
      relative(r, id),
      r.former
        ? "Former spouse"
        : r.kind === "guardian"
          ? workspace.careRole(relative(r, id), id)
          : r.kind === "grandparent"
            ? r.to === id
              ? "Grandparent"
              : "Grandchild"
            : label(r, id),
      r.status,
    ]);
  for (const parent of parents(id))
    for (const sibling of children(parent))
      if (sibling !== id && !rows.some((row) => row[0] === sibling))
        rows.push([sibling, "Sibling", "reported"]);
  const written = q.names || [];
  const spellings =
    written.some((n) => n.value === q.name) ||
    q.name === pairView.localName(q) ||
    unnamed(q)
      ? written
      : [{ value: q.name, kind: "Display name" }, ...written];
  const details = spellings
    .map(
      (n) =>
        `<div class="nameRow"><b dir="auto">${esc(n.value)}</b><small>${esc(pairView.translate(n.kind))}</small></div>`,
    )
    .join("");
  const life = [
    q.born ? pairView.translate("Born") + " " + pairView.dateIn(q, "born") : "",
    q.died ? pairView.translate("Died") + " " + pairView.dateIn(q, "died") : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const stories = [...g.events, ...g.notes].filter(
    (e) => !Kin.isGenderEntry(e) && e.people.includes(id),
  );
  const sources = g.sources.filter(
    (s) =>
      q.sources?.includes(s.id) ||
      links(id).some((r) => r.sources?.includes(s.id)) ||
      stories.some((e) => e.sources?.includes(s.id)),
  );
  openBox(
    pairView.translate(roleFor(id)) +
      " · " +
      pairView.translate(q.status || "Family account"),
    `<div class="inner">
 <div><h2 data-copy dir="auto">${esc(pairView.localName(q))}</h2>${life ? "<p data-copy>" + esc(life) + "</p>" : ""}${dateAction(q)}</div>
 ${genderField.markup(q, true)}
 <div class="row profile-actions"><button type="button" class="outline" data-show-tree="${esc(id)}" data-copy>${workspace.icon("vertical")}${workspace.t("show")}</button><button type="button" class="outline" data-center="${esc(id)}" data-copy>${ico("map")}${workspace.t("here")}</button>${action("add:" + id, "Add relative", "plus", "primary")}${action("edit:" + id, unnamed(q) ? "Add name" : "Edit profile", "edit", "outline")}${action("story:" + id, pairView.t("addStory"), "plus", "outline")}${bilingual.button(id, "editTranslations")}</div>
 ${pictures.profileHeader(id)}
 ${library.profileImages(id)}
 ${q.summary ? pairView.narrative(q, "summary") : ""}

 ${branchFiles.loose(id)}
  ${details ? `<section><h3>Names &amp; spellings</h3>${details}</section>` : ""}
 <section><h3>Family</h3>${rows.map(([rid, k, status]) => `<button class="link" data-act="person:${rid}">${showName(rid)}<span>${esc(pairView.translate(k[0].toUpperCase() + k.slice(1)))}${status ? " · " + esc(confidence.level(status)) : ""} ›</span></button>`).join("") || '<p class="muted">No connections recorded.</p>'}</section>
 ${stories.length ? `<section><h3>Stories &amp; events</h3>${stories.map((e) => pairView.narrative(e) + library.strip(pictures.linked(e.id)) + pictures.add(id, e.id)).join("")}</section>` : ""}
 <details open><summary>Sources for this profile &amp; its connections</summary>${sources.map((s) => pairView.source(s, true)).join("")}</details>
 </div>`,
  );
  genderField.mount(q, true);
}
const opts = (entries, id) =>
  entries
    .map(
      ([v, t]) =>
        `<option value="${esc(v)}" ${v === id ? "selected" : ""}>${esc(t)}</option>`,
    )
    .join("");
const personOpts = (sel, skip = "") =>
  opts(
    g.people
      .filter((q) => q.id !== skip)
      .map((q) => [
        q.id,
        pairView.localName(q) + " · " + pairView.translate(roleFor(q.id)),
      ]),
    sel,
  );
const input = (title, k, v = "", placeholder = "", max = 450) =>
  `<label>${esc(title)}<input name="${k}" maxlength="${max}" dir="auto" value="${esc(v)}" placeholder="${esc(placeholder)}"></label>`;
const area = (title, k, v = "", placeholder = "") =>
  `<label>${esc(title)}<textarea name="${k}" rows="2" maxlength="16000" dir="auto" placeholder="${esc(placeholder)}">${esc(v)}</textarea></label>`;
const roles = [
  ["parent", "Parent"],
  ["sibling", "Sibling"],
  ["child", "Child"],
  ["partner", "Spouse or partner"],
  ["uncle_aunt", "Aunt or uncle"],
  ["niece", "Niece or nephew"],
  ["cousin", "Cousin"],
  ["guardian", "Guardian"],
  ["ward", "Child in care"],
];
const uuid = (c) =>
  c +
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");

function form(id, relation = "parent", edit = false, joint = "") {
  const pairBase = id;
  let q = edit ? p(id) : null;
  const birth = g.events.find(
    (e) =>
      e.kind === "Birth" &&
      e.people.length === 1 &&
      e.people[0] === id &&
      e.locations?.some((l) => l.role === "site"),
  );
  const town = g.places.find(
    (a) => a.id === birth?.locations?.find((l) => l.role === "site")?.place,
  )?.name;
  openBox(
    edit ? "Edit profile" : "Add a relative",
    `<form class="inner" autocomplete="off">
 ${
   edit
     ? `<h2>${display(q)}</h2>`
     : `<label>Relative of<select name="base">${personOpts(id)}</select></label>
 <div class="two"><label>Relationship<select name="relation">${opts(roles, relation)}</select></label><label>Person<select name="existing"><option value="">New person</option>${personOpts("", id)}</select></label></div>
 <div id="shared" class="fields"></div>`
 }
 <div id="fields" class="fields">
 ${input("Display name · English or Hebrew", "display", unnamed(q) ? "" : q?.name, "A first name is enough")}
 ${genderField.markup(q)}
 ${confidence.person(q)}
 ${input(edit ? "Additional Hebrew name · optional" : "Hebrew name · optional", "he", "", "שם בעברית")}
 ${input(edit ? "Add a previous name or spelling" : "Previous name or other spelling", "variant", "", "Enter exactly as remembered")}
 ${edit && q?.names?.length ? `<details><summary>Names already preserved</summary>${q.names.map((n) => `<p dir="auto">${esc(n.value)} · ${esc(n.kind)}</p>`).join("")}</details>` : ""}
 <div class="two">${input("Birth date or year", "born", q?.born, "Even an estimate")}${input("Birthplace", "town", edit ? town : "", "City or country")}</div>
 <details ${edit || q?.died || q?.summary ? "open" : ""}><summary>Life story &amp; dates</summary><div class="fields">${input("Death date, if known", "died", q?.died)}${area(edit && pairView.record(q, "summary") !== q.summary && q.summary ? "Profile notes (original wording)" : "Profile notes", "summary", q?.summary, "Stories, languages, places or questions")}</div></details>
 </div>
 ${confidence.relations(q)}
 ${bilingual.hint()}
 ${input("Source · optional", "cite", "", "Who told you, or which record?")}
 <div class="muted">${"After editing, choose Save copy and open that new file next time."}</div>
 <div class="error" role="alert"></div><button id="saveform" class="primary" type="submit">${edit ? "Save profile" : "Add relative"}</button>
 </form>`,
  );
  genderField.mount(q, false);
  confidence.enhance(dialog);
  const f = dialog.querySelector("form"),
    el = (k) => f.elements.namedItem(k),
    val = (k) => el(k)?.value?.trim() || "";
  const initialFields = () =>
    JSON.stringify(
      [...new FormData(f)].filter(
        ([k]) =>
          !["gender", "cite", "confidence"].includes(k) &&
          !k.startsWith("link:"),
      ),
    );
  const originalFields = edit ? initialFields() : null;
  function shared() {
    let id = val("base"),
      kind = val("relation"),
      pp =
        kind === "sibling" ? parents(id) : kind === "child" ? partners(id) : [];
    const auto =
      joint && id === pairBase && kind === "child" && !val("existing");
    if (auto && !pp.includes(joint)) pp = [...pp, joint];
    $("#fields").hidden = !!val("existing");
    $("#shared").innerHTML =
      `<p class="muted">${esc(pairView.t("newRelative", { person: val("existing") ? pairView.localName(p(val("existing"))) : pairView.translate("The new person"), role: pairView.translate(roles.find((r) => r[0] === kind)[1]).toLowerCase(), base: pairView.localName(p(id)) }))}</p>` +
      (pp.length
        ? `<div class="callout">${esc(pairView.t(kind === "sibling" ? "parentOptions" : "secondOptions"))}${pp.map((t) => `<label class="check"><input name="also" type="checkbox" value="${t}" ${auto && t === joint ? "checked" : ""}>${showName(t)}</label>`).join("")}</div>`
        : "") +
      (["uncle_aunt", "cousin"].includes(kind)
        ? '<p class="muted">If you know the connecting parent, add their sibling or that sibling’s child directly to show the full path.</p>'
        : "");
    $("#saveform").textContent = pairView.translate(
      val("existing") ? "Connect people" : "Add relative",
    );
    pairView.ui($("#shared"));
  }

  if (!edit) {
    const finder = {
      clean: pairView.clean,
      placeholder: pairView.t("searchNames"),
      empty: pairView.translate("No matching names."),
      keys: (id) =>
        id
          ? pairView.searchNames(p(id))
          : [pairView.clean(pairView.translate("New person"))],
    };
    const personControl = (name, caption) => {
      const select = el(name);
      select.setAttribute("aria-label", pairView.translate(caption));
      select.parentElement.classList.add("relative-select");
      return FamilyControls.enhance(select, "relative", finder);
    };
    personControl("base", "Relative of");
    const existing = personControl("existing", "Person");
    el("base").onchange = () => {
      el("existing").innerHTML =
        '<option value="">' +
        esc(pairView.translate("New person")) +
        "</option>" +
        personOpts("", val("base"));
      existing.sync();
      shared();
    };
    el("relation").onchange = el("existing").onchange = () => {
      existing.sync();
      shared();
    };
    shared();
  }
  const err = (t) => {
    dialog.querySelector(".error").textContent = pairView.translate(t);
    dialog.querySelector(".error").scrollIntoView({ block: "nearest" });
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const base = val("base"),
        kind = val("relation"),
        old = val("existing"),
        other = edit ? id : old || uuid("p"),
        sid = uuid("s");
      const sources = [sid],
        source = {
          id: sid,
          title:
            val("cite") ||
            "Family entry · " + new Date().toISOString().slice(0, 10),
          kind: "Family testimony",
          citation:
            (val("cite") || "Entered through the family editor") +
            " · " +
            new Date().toISOString(),
        };
      let delta = { sources: [source] };
      const genderChanged =
        !old &&
        (edit
          ? val("gender") !== el("gender").dataset.initial
          : val("gender") !== "non");
      // A confidence decision by itself is not a new piece of testimony.
      const ratingOnly = edit && initialFields() === originalFields;
      const linkChanges = edit
        ? confidence.changes(q, val, val("cite") ? sources : [])
        : [];
      if (ratingOnly) {
        const profileChange =
          val("confidence") && val("confidence") !== q.status;
        if (!val("cite")) delta = {};
        if (profileChange || (val("cite") && !linkChanges.length)) {
          const revised = { ...q };
          if (profileChange) revised.status = val("confidence");
          if (val("cite")) revised.sources = [...(q.sources || []), sid];
          delta.people = [revised];
        }
      }
      if (genderChanged)
        delta.notes = [
          genderField.record(
            other,
            val("gender"),
            delta.sources ? sources : [],
          ),
        ];
      if (!old && !ratingOnly) {
        const value = val("display") || val("he");
        if (!value) throw Error("Enter at least one name.");
        const match = g.people.find(
          (u) => u.id !== other && u.name.toLowerCase() === value.toLowerCase(),
        );
        if (match && !edit && f.dataset.confirmed !== value) {
          f.dataset.confirmed = value;
          throw Error(
            "There is already a " +
              value +
              " in the tree. Choose that person above or save again if this is someone else.",
          );
        }
        const item = q ? structuredClone(q) : { id: other, status: "reported" };
        let names = item.names || [],
          alias = new Set(item.aliases || []);
        const addName = (v, k) => {
          if (!v) return;
          if (v !== value) alias.add(v);
          if (!names.some((n) => n.value === v))
            names.push({
              value: v,
              kind: k,
              script: isHe(v) ? "Hebr" : "Latn",
              sources,
            });
        };
        if (item.name && !unnamed(q) && item.name !== value)
          alias.add(item.name);
        addName(value, "Reported name");
        addName(val("he"), "Hebrew name");
        addName(val("variant"), "Other name");
        alias.delete(value);
        if (val("confidence")) item.status = val("confidence");
        item.name = value;
        item.names = names;
        item.aliases = [...alias];
        item.sources = [...(item.sources || []), sid];
        for (const k of ["born", "died", "summary"])
          if (val(k)) item[k] = val(k);
          else delete item[k];
        delta.people = [item];
        const b = val("town");
        if (b && (!edit || b !== town)) {
          let place = g.places.find((a) =>
            [a.name, ...(a.aliases || [])].some(
              (n) => n.toLowerCase() === b.toLowerCase(),
            ),
          );
          if (!place) {
            place = { id: uuid("l"), name: b };
            delta.places = [place];
          }
          delta.events = [
            {
              ...(edit ? birth : null),
              id: edit && birth ? birth.id : uuid("e"),
              people: [other],
              kind: "Birth",
              locations: [{ place: place.id, role: "site" }],
              text: isHe(b)
                ? "מקום הלידה · " + b
                : value + " was born in " + b + ".",
              status: "reported",
              sources,
            },
          ];
        } else if (edit && town && !b)
          throw Error("Keep the known birthplace or enter a corrected one.");
      }
      if (!edit) {
        const rows = [];
        const add = (from, to, kind) => {
          if (
            g.relationships.some(
              (r) =>
                r.kind === kind &&
                ((r.from === from && r.to === to) ||
                  (["sibling", "cousin", "partner"].includes(kind) &&
                    r.from === to &&
                    r.to === from)),
            )
          )
            return;
          if (from === to)
            throw Error("A person cannot be their own relative.");
          rows.push({
            id: uuid("r"),
            from,
            to,
            kind,
            sources,
            status: val("newLinkConfidence") || "reported",
          });
        };
        if (["child", "niece", "ward"].includes(kind))
          add(
            base,
            other,
            { child: "parent", niece: "uncle_aunt", ward: "guardian" }[kind],
          );
        else add(other, base, kind);
        for (const u of f.querySelectorAll("input[name=also]:checked"))
          add(u.value, other, "parent");
        if (!rows.length) throw Error("This relationship is already recorded.");
        delta.relationships = rows;
        const edges = g.relationships
          .concat(rows)
          .filter((r) => r.kind === "parent");
        for (const r of rows.filter((r) => r.kind === "parent")) {
          const anc = new Set([r.from]);
          for (const x of anc)
            for (const edge of edges) if (edge.to === x) anc.add(edge.from);
          if (anc.has(r.to))
            throw Error("That would make someone their own ancestor.");
        }
      }
      if (linkChanges.length) delta.relationships = linkChanges;
      const overrides = [];
      const person = delta.people?.[0];
      if (person && val("he") && bilingual.language(person.name) === "en")
        overrides.push(bilingual.patch(person, "name", "he", val("he")));
      const missing = await bilingual.waiting(f, () =>
        save(delta, false, overrides),
      );

      lastPerson = other;
      dialog.close();
      if (!edit) filter = "";
      render();
      bilingual.finish(missing);
    } catch (ex) {
      err(ex.message);
      $("#saveform").disabled = false;
    }
  };
}

async function save(changes, isUndo = false, manual = [], photo = null) {
  if (readonly) throw Error("Read-only copy");
  const { edits, missing } =
    isUndo || photo
      ? { edits: [], missing: 0 }
      : await bilingual.prepare(changes, manual);
  {
    if (isUndo) {
      g = previous.g;
      translations = previous.translations;
      album = previous.album;
      start.images = previous.images;
      previous = null;
    } else {
      const plan = photo
        ? FamilyAlbum.plan(g, album, photo.op, photo.blob?.meta)
        : null;
      if (plan) changes = plan.changes;
      const next = structuredClone(g);
      for (const [k, rows] of Object.entries(changes))
        for (const item of rows) {
          let idx = next[k].findIndex((x) => x.id === item.id);
          if (idx < 0) next[k].push(item);
          else next[k][idx] = item;
        }
      previous = { g, translations, album, images: start.images };
      g = next;
      translations = bilingual.apply(edits);
      if (plan) album = plan.album;
      if (photo?.blob)
        start.images = { ...start.images, [photo.op.id]: photo.blob.data };
    }
    dirty = true;
  }
  return missing;
}
function download(label, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = label;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
}

function backup() {
  if (!readonly) branchFiles.backup();
}
function how() {
  const text =
    pairView.code === "he"
      ? "בחרו שני אנשים להשוואת קרבה. לחיצה כפולה פותחת כרטיס. בהגדרות העץ אפשר לבחור אדם, פריסה ומספר דורות. בסרגל העליון אפשר לבחור באטלס למפת המשפחה, בציר הזמן לאירועים או במקורות למסמכים."
      : "Select two people to compare them. Double-tap a person for their profile. Tree settings let you choose a center, layout and generations. Open Atlas for the globe, Timeline for events or Sources for records from the top bar.";
  openBox(
    "Using your family tree",
    '<div class="inner"><p>' + esc(text) + "</p></div>",
  );
}
document.addEventListener(
  "click",
  (e) => {
    const el = e.target.closest("[data-act]");
    if (el?.dataset.act === "return") {
      if (start.branch.mode === "editable") branchFiles.send();
      e.stopImmediatePropagation();
      return;
    }
    if (
      readonly &&
      (e.target.closest(
        "[data-portrait],[data-face-photo],[data-upload],[data-edit-photo]",
      ) ||
        /^(add|story|storyEdit|edit|wording|save|html|json|merge|pairchild|undo)(:|$)/.test(
          el?.dataset.act || "",
        ))
    ) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  true,
);

document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const [a, id, k] = el.dataset.act.split(":");
  switch (a) {
    case "tree":
    case "list":
    case "stories":
      if (a === "stories" && view !== "stories") library.select("stories");

      filter = "";
      render(a);
      break;
    case "route":
      dialog.close();
    case "scope":
      showBranch(id);
      break;
    case "person":
      if (
        unnamed(p(id)) &&
        el.classList.contains("node") &&
        start.branch?.mode !== "reader"
      )
        editProfile(id);
      else profile(id);
      break;
    case "edit":
      editProfile(id, el.dataset.dateField);
      break;
    case "story":
      bilingual.story(id);
      break;
    case "storyEdit":
      bilingual.story(null, id);
      break;
    case "wording":
      bilingual.edit(id);
      break;

    case "pairchild":
      form(id, "child", false, k);
      break;
    case "add":
      form(id || lastPerson, k || "parent");
      break;
    case "undo":
      try {
        await save(null, true);
        lastPerson = g.root;
        render();
        notify("Last change undone.");
      } catch (err) {
        notify(err.message);
      }
      break;
    case "merge":
      dialog.close();
      mergeUI.open();
      break;
    case "atlas":
    case "timeline":
    case "sources": {
      const section = {
        atlas: "Globe",
        timeline: "Timeline",
        sources: "Sources",
      }[a];
      portableAtlas.open(section);
      break;
    }
    case "save":
      backup();
      break;

    case "html":
      branchFiles.saveCopy();
      break;
    case "close":
      dialog.close();
      break;
    case "help":
      how();
      break;
    case "print":
      window.print();
      break;
    case "plus":
      changeZoom(1.2);
      break;
    case "minus":
      changeZoom(1 / 1.2);
      break;
    case "fit":
      fit(true);
      fit();
      if (
        scope !== "core" &&
        !workspace.centered() &&
        scene.clientWidth < 740
      ) {
        zoom = Math.min(
          (scene.clientWidth - 14) / w,
          (scene.clientHeight - 58) / h,
        );
        tx = (scene.clientWidth - w * zoom) / 2;
        ty = (scene.clientHeight - 52 - h * zoom) / 2;
        pose();
      }
      break;
  }
});
function openLinkedProfile() {
  if (portableAtlas.route()) return;
  const section = location.hash.slice(1);
  if (section.startsWith("show/")) {
    const id = section.split("/")[1];
    if (p(id)) {
      const branch = scope === "focus" ? "" : "#" + scope;
      history.replaceState(null, "", location.href.split("#")[0] + branch);
      workspace.showPerson(id);
    }
    return;
  }
  if (section === "merge" && !readonly) {
    mergeUI.open();
    return;
  }
  if (["pictures", "records"].includes(section)) {
    library.select(section);
    render("stories");
    return;
  }
  if (["list", "stories", "backup", "add", "help"].includes(section)) {
    if (section === "list" || section === "stories") render(section);
    else if (section === "backup") backup();
    else if (section === "add" && !readonly) form(lastPerson, "parent");
    else how();

    return;
  }
  const key = location.hash.match(/^#person\/([A-Za-z0-9._-]+)$/)?.[1];
  if (key && p(key)) profile(key);
}

window.addEventListener("hashchange", () => {
  scope = ["core", "focus", "all"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "focus";
  workspace.readLink();
  dual.restore();
  if (dialog.open) dialog.close();
  render("tree");
  openLinkedProfile();
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});

workspace.restore();
dual.restore();
render();
openLinkedProfile();
