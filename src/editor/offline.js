// An isolated document keeps the React Atlas stylesheet independent of the
// editor. Both views use the same in-memory graph, even before a file is saved.
const portableAtlas = (() => {
  function decode(code) {
    const raw = atob(code.trim()),
      bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  let frame, back, prior, focusBefore;
  function close() {
    if (!frame) return;
    frame.remove();
    frame = null;
    delete window.familyAtlasSession;
    document.documentElement.classList.remove("in-atlas");
    for (const node of prior) node.inert = false;
    focusBefore?.focus({ preventScroll: true });
  }
  function setHash(route) {
    history.replaceState(
      null,
      "",
      location.href.split("#")[0] + (route ? "#" + route : ""),
    );
  }
  function leave(where) {
    close();
    const show = where.startsWith("show/") && p(where.slice(5));
    setHash((where === "tree" || show) && back ? back : "");
    if (show) {
      render("tree");
      workspace.showPerson(show.id);
      return;
    }
    if (where === "tree" || !where) {
      render("tree");
      return;
    }
    if (where === "list" || where === "stories") {
      filter = "";
      if (where === "stories") library.select("stories");
      render(where);
    } else if (where === "backup") backup();
    else if (where === "add" && !readonly) form(lastPerson, "parent");
    else if (where === "help") how();
  }
  function open(route) {
    close();
    if (dialog.open) dialog.close();
    const focus =
      scope === "core" && dual.ready() ? dual.first() : workspace.root();
    const allowed = ["Timeline", "Globe", "Sources"];
    let [view, id, kind, item] = String(route || "").split("/");
    if (!allowed.includes(view)) view = "Globe";
    if (!p(id)) id = focus;
    const collection = {
      person: "people",
      source: "sources",
      event: "events",
      media: "media",
      place: "places",
      organization: "organizations",
    }[kind];
    const detail =
      Array.isArray(g[collection]) && g[collection].some((q) => q.id === item)
        ? [kind, item]
        : [];
    const path = [view, id, ...detail].join("/");
    back = /^#(Globe|Timeline|Sources|stories|list|pictures|records)\b/.test(
      location.hash,
    )
      ? ""
      : location.hash.slice(1);
    const host = (window.familyAtlasSession = {
      route: path,
      language: pairView.code,
      kin: Kin,
      focus,
      readonly: start.branch?.mode === "reader",
      images: start.images || {},
      data: {
        graph: g,
        dictionary: start.dictionary,
        translations,
        album,
        attached: g.media.filter((m) => library.has(m)).map((m) => m.id),
        mode: "static",
        site: { accent: "pine" },
      },
      editPerson(id, field, refresh) {
        if (host.readonly || !frame) return;
        editFromAtlas(id, field, (changed) => {
          if (changed) {
            host.data = { ...host.data, graph: g, album, translations };
            refresh();
          }
          frame?.focus();
        });
      },
      navigate(next) {
        host.route = next;
        const section = next.split("/")[0];
        frame.title = pairView.translate(
          section === "Globe" ? "Atlas" : section,
        );
        setHash(next);
      },
      fragment: () => location.href,
      translate(code) {
        if (pairView.code !== code) pairView.changeLanguage();
        host.language = code;
        host.navigate(host.route);
      },
      leave,
    });
    focusBefore = document.activeElement;
    prior = [...document.body.children].filter(
      (e) => !e.inert && !e.matches("script,style"),
    );
    frame = document.createElement("iframe");
    frame.className = "local-atlas";
    frame.srcdoc = decode(document.getElementById("atlas-package").textContent);
    document.documentElement.classList.add("in-atlas");
    document.body.append(frame);
    for (const node of prior) node.inert = true;
    host.navigate(path);
    frame.focus();
  }
  function route() {
    if (/^#(Globe|Timeline|Sources)(\/|$)/.test(location.hash)) {
      open(location.hash.slice(1));
      return true;
    }
    close();
    return false;
  }
  return { open, route, decode };
})();
