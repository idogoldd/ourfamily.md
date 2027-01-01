import { portraitIndex, isImage } from "./catalog";
import { ui, isHebrew } from "./language";
import { useState, useMemo, useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Sheet, type Selection } from "./common";
import type { Graph } from "../src/graph";
import { Globe } from "./globe";
import { Timeline, Find, Detail } from "./history";
import { Sources } from "./sources";
import "./style.css";
import "./sources.css";
import "./reader.css";
import "./filters.css";
import "./family.css";
import { Header, Footer, displayGraph, sections, type Wording } from "./family";
const views: string[] = sections.map(([id]) => id);
const embedded = window.sessionAtlas!;
type Data = {
  album?: {
    portraits: Record<string, string | null>;
    stories: Record<string, string[]>;
    faces?: Record<string, Record<string, number[]>>;
  };
  graph: Graph;
  translations?: Wording;
  dictionary?: import("../src/translate").Translations;
  attached: string[];
  mode: "static";
  site: { accent: string };
};
export function Explorer({
  data,
  language,
  editPerson,
}: {
  data: Data;
  editPerson?: (id: string, field?: string) => void;
  language: React.ReactNode;
}) {
  const { site, mode } = data;
  const hebrew = isHebrew();
  const g = useMemo(
    () => displayGraph(data.graph, data.translations, data.dictionary),
    [data, hebrew],
  );

  const [panel, open] = useState("");
  const read = () => {
    const [v, f, kind, id] = embedded.route.split("/");
    const page = views.includes(v)
      ? v
      : kind === "source" || kind === "media"
        ? "Sources"
        : "Globe";
    const center = f || embedded.focus;
    return {
      view: !g.people.length ? "Sources" : page,
      focus:
        center && g.people.some((p) => p.id === center) ? center : g.root || "",
      history: kind && id ? [{ kind, id } as Selection] : [],
    };
  };
  const [shelf, setShelf] = useState<Selection[]>([]);
  const timeline = useRef<((id: string) => void) | null>(null);
  const [nav, update] = useState(read);
  const { history, focus, view } = nav;
  const title = g.people.find((p) => p.id === focus)?.name || g.title;
  useEffect(() => {
    document.title = title;
  }, [title]);
  const selected = history.at(-1);
  const index =
    selected && view === "Sources" && history.length === 1
      ? shelf.findIndex((r) => r.kind === selected.kind && r.id === selected.id)
      : -1;
  const go = (v: string, f = focus, h: Selection[] = []) => {
    const last = h.at(-1);
    embedded.navigate([v, f, ...(last ? [last.kind, last.id] : [])].join("/"));
    update({ view: v, focus: f, history: h });
    open("");
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        (e.key === "/" ||
          ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) &&
        !panel &&
        !selected &&
        !(
          e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]")
        )
      ) {
        e.preventDefault();
        open("Search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [panel, selected]);
  const portraitIds = useMemo(() => {
    const picks = portraitIndex(g, data.attached);
    for (const [person, id] of Object.entries(data.album?.portraits ?? {})) {
      if (id === null) picks.delete(person);
      else if (
        data.attached.includes(id) &&
        g.media.some(
          (m) => m.id === id && m.people.includes(person) && isImage(m),
        )
      )
        picks.set(person, id);
    }
    return picks;
  }, [g, data.attached, data.album]);
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let active = true;
    const pending = new Map<string, HTMLImageElement>();
    for (const [person, mid] of portraitIds) {
      const box = data.album?.faces?.[mid]?.[person];
      if (!box) continue;
      let img = pending.get(mid);
      if (!img) {
        img = new Image();
        img.src = embedded.images[mid];
        pending.set(mid, img);
      }
      const original = img,
        key = JSON.stringify([person, mid, box]);
      original
        .decode()
        .then(() => {
          if (!active) return;
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 192;
          const [x, y, w, h] = box;
          const a = original.naturalWidth,
            b = original.naturalHeight;
          canvas
            .getContext("2d")
            ?.drawImage(original, x * a, y * b, w * a, h * b, 0, 0, 192, 192);
          const thumb = canvas.toDataURL("image/jpeg", 0.91);
          setThumbs((prev) => new Map(prev).set(key, thumb));
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [portraitIds, data.album]);
  const portraits = useMemo(() => {
    const result = new Map(portraitIds);
    for (const [person, id] of result) {
      const box = data.album?.faces?.[id]?.[person];
      if (!box) continue;
      const thumb = thumbs.get(JSON.stringify([person, id, box]));
      if (thumb) result.set(person, thumb);
      else result.delete(person);
    }
    return result;
  }, [portraitIds, data.album, thumbs]);
  const sources = useMemo(() => new Map(g.sources.map((s) => [s.id, s])), [g]);
  const sourceImages = useMemo(() => {
    const images = new Map<string, string>(),
      attached = new Set(data.attached);
    for (const m of g.media)
      if (attached.has(m.id) && isImage(m))
        for (const ref of m.sources || [])
          if (!images.has(ref)) images.set(ref, m.id);
    return images;
  }, [g, data.attached]);
  const mentions = useMemo(() => {
    const names = new Map(
      data.graph.people.map((person) => [person.id, person.name]),
    );
    return (globalThis as any).FamilyKinship?.mentions?.(
      g.people,
      (person: Graph["people"][number]) => [names.get(person.id)],
    );
  }, [g, data.graph]);
  const ctx = {
    g,
    editPerson,
    showTimeline:
      view === "Timeline"
        ? (id: string) => {
            go(view);
            timeline.current?.(id);
          }
        : undefined,
    mentions,
    portraits,
    sources,
    sourceImages,
    fid: "",
    pick: (kind: Selection["kind"], id: string) =>
      go(view, focus, [...history, { kind, id }]),
    focus,
    attached: data.attached,
    noteImages: data.album?.stories,
    mode,

    // A profile lookup is independent of the tree's chosen center.
    onFocus: (id: string) => {
      embedded.leave("show/" + id);
    },
  };
  return (
    <main className="explorer" data-accent={site.accent} data-view={view}>
      <Header
        count={g.people.length}
        title={title}
        onProfile={focus ? () => ctx.pick("person", focus) : undefined}
        language={language}
        view={view}
        onView={go}
      >
        <button
          aria-label={ui("Search")}
          title={ui("Search") + " (/)"}
          onClick={() => open("Search")}
        >
          <Search />
        </button>
      </Header>
      <div className="stage" key={view}>
        {view === "Timeline" ? (
          <Timeline {...ctx} centerRef={timeline} />
        ) : view === "Sources" ? (
          <Sources {...ctx} onRows={setShelf} />
        ) : (
          <Globe {...ctx} />
        )}
      </div>
      <Footer count={g.people.length} />
      {panel ? (
        <Sheet title={ui(panel)} close={() => open("")}>
          <Find {...ctx} />
        </Sheet>
      ) : (
        selected && (
          <Detail
            ctx={ctx}
            selected={selected}
            browse={
              index >= 0 && shelf.length > 1
                ? {
                    index,
                    count: shelf.length,
                    jump: (i: number) => go(view, focus, [shelf[i]]),
                  }
                : undefined
            }
            close={() => go(view)}
            back={
              history.length > 1
                ? () => go(view, focus, history.slice(0, -1))
                : undefined
            }
          />
        )
      )}
    </main>
  );
}
