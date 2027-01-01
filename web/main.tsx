import { portraitIndex, isImage } from "./catalog";
import {
  ui,
  chooseLanguage,
  initialLanguage,
  isHebrew,
  type LanguageSetting,
} from "./language";
import { createRoot } from "react-dom/client";
import { useState, useMemo, useEffect, lazy, Suspense } from "react";
import {
  Pencil,
  Search,
  Plus,
  LogOut,
  MessageCircle,
  ArrowRight,
  Send,
} from "lucide-react";
import {
  Brand,
  Sheet,
  CopyText,
  setStaticFiles,
  type Selection,
} from "./common";
import type { Graph } from "../src/graph";
import { isUnnamed, localDate, dictionaryText } from "../src/display";
import { translate, type Translations } from "../src/translate";
import { Tree } from "./tree";
import { Timeline, Find, Detail } from "./history";
import { Sources } from "./sources";
import { Loading } from "./loading";
import "./style.css";
import "./sources.css";
import "./reader.css";
import "./filters.css";
import "./family.css";
import { sprigUrl } from "../src/sprig";
import { Icon } from "./icons";
const Globe = lazy(() => import("./globe").then((m) => ({ default: m.Globe })));
const Graph = lazy(() => import("./graph").then((m) => ({ default: m.Graph })));
const sectionIcons = {
  Tree: "map",
  Globe: "globe",
  Timeline: "calendar",
  Sources: "sources",
} as const;
const sections = Object.keys(sectionIcons) as (keyof typeof sectionIcons)[];
const views: string[] = [...sections, "Graph"];
const staticPage = document.querySelector<HTMLMetaElement>(
  'meta[name="family-static"]',
);
const siteRoot = new URL("./", document.baseURI);
type Data = {
  graph: Graph;
  translations?: Translations;
  attached: string[];
  mode: "serve" | "host" | "demo" | "static";
  site: {
    language?: LanguageSetting;
    start: string;
    accent: string;
    contributions: boolean;
  };
  ai: boolean;
  web: boolean;
};
type Chunk = { label: string; url?: string };
type Turn = { role: "user" | "assistant"; text: string; chunks?: Chunk[] };
const migrationPrompt = () =>
  isHebrew()
    ? "קראו את AGENTS.md ואת schema/FORMAT.md. ארגנו בתיקייה הזו את החומרים המשפחתיים שבחרתי, כולל הקבצים המקוריים, הפניות למקורות, סתירות, חיפושים קודמים והצעד הבא לכל שאלה פתוחה. שמרו על קובצי המקור, בדקו את תקינות הארכיון ותעדו מה חסר בקובץ MIGRATION.md. שמרו על פרטיות החומרים."
    : "Read AGENTS.md and schema/FORMAT.md. Organize the family materials I selected in this folder, including original files, citations, contradictions, previous searches and the next step for each open question. Preserve originals. Validate the files and document any gaps in MIGRATION.md. Keep it private.";
async function request(path: string, body?: object) {
  const r = await fetch(
    staticPage && path === "tree" ? "./tree.json" : "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Family": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (r.status === 401 && path !== "login") {
    const lang = r.headers.get("X-Family-Language");
    if (lang === "he" || lang === "en") initialLanguage("", lang);
    throw Error("locked");
  }
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Please try again.");
  return data;
}
initialLanguage();
function App() {
  const [, refresh] = useState(0);
  const language = (
    <button
      className="language"
      lang={isHebrew() ? "en" : "he"}
      dir={isHebrew() ? "ltr" : "rtl"}
      title={isHebrew() ? "Switch to English" : "מעבר לעברית"}
      onClick={() => {
        const next = isHebrew() ? "en" : "he";
        chooseLanguage(next);
        try {
          localStorage.setItem("family.language", next);
        } catch {}
        refresh((v) => v + 1);
      }}
    >
      <Icon name="language" />
      <span className="languageFull">{isHebrew() ? "English" : "עברית"}</span>
      <span className="languageShort">{isHebrew() ? "EN" : "עב"}</span>
    </button>
  );
  const [data, set] = useState<Data>(),
    [error, err] = useState("");
  useEffect(() => {
    request("tree")
      .then((d) => {
        initialLanguage(d.graph.title, d.site.language);
        if (staticPage) setStaticFiles(d.graph);
        set(d);
      })
      .catch((e) => err(e.message));
  }, []);
  const strings = data?.translations?.[isHebrew() ? "he" : "en"];
  const hebrew = isHebrew();
  const shown = useMemo(() => {
    if (!data) return data;
    const graph = strings ? translate(data.graph, strings) : { ...data.graph };
    graph.people = graph.people.map((p, i) => ({
      ...p,
      aliases: [
        ...new Set([
          ...(p.aliases || []),
          dictionaryText(
            data.graph.people[i].name,
            data.translations?.[hebrew ? "en" : "he"],
          ),
        ]),
      ].filter((s) => s !== p.name && !isUnnamed({ ...p, name: s })),
      name: isUnnamed(p) ? ui("Unknown person") : p.name,
      born: p.born && localDate(p.born, hebrew),
      died: p.died && localDate(p.died, hebrew),
    }));
    return { ...data, graph };
  }, [data, strings, hebrew]);
  if (shown) return <Explorer data={shown} language={language} />;
  const route = location.hash.slice(1).split("/")[0];
  if (!error)
    return <Loading header view={views.includes(route) ? route : "Tree"} />;
  return (
    <main className="front entrance">
      <header>
        <Brand />
        {language}
      </header>
      {error !== "locked" ? (
        <div className="paper">
          <p role="alert">{ui(error)}</p>
          <button className="solid" onClick={() => location.reload()}>
            {ui("Try again")}
          </button>
        </div>
      ) : (
        <Unlock />
      )}
    </main>
  );
}
function Unlock() {
  const [error, err] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="paper"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          await request("login", {
            password: new FormData(e.currentTarget).get("password"),
          });
          location.reload();
        } catch (e: any) {
          err(e.message);
          wait(false);
        }
      }}
    >
      <h2>{ui("Our family archive")}</h2>
      <label>
        {ui("Family password")}
        <input
          autoComplete="current-password"
          name="password"
          type="password"
          required
        />
      </label>
      <button disabled={busy} className="solid">
        {ui("Open archive")} <ArrowRight />
      </button>
      {error && <small role="alert">{ui(error)}</small>}
    </form>
  );
}
const layoutKey = "family.treeLayout:" + siteRoot.pathname;
function savedLayout() {
  try {
    const saved = localStorage.getItem(layoutKey);
    if (saved === "Tree" || saved === "Graph") return saved;
  } catch {}
  return "Fan";
}
function Explorer({
  data,
  language,
}: {
  data: Data;
  language: React.ReactNode;
}) {
  const { graph: g, site, mode } = data;
  const [panel, open] = useState(""),
    [target, person] = useState(""),
    [draft, write] = useState(""),
    [turns, chat] = useState<Turn[]>([]);
  const read = () => {
    const [v, f, hashKind, hashId] = location.hash.slice(1).split("/");
    const [kind, id] = hashKind
      ? [hashKind, hashId]
      : staticPage
        ? location.pathname.slice(siteRoot.pathname.length).split("/")
        : [];
    const page = views.includes(v) || v === "Fan" ? v : site.start;
    // Tree is the section. A saved #Tree/<person> link requests the classic layout.
    const classic = v === "Tree" && !!f;
    return {
      view: !g.people.length
        ? "Sources"
        : page === "Tree" && !classic
          ? savedLayout()
          : page,
      focus: g.people.some((p) => p.id === f) ? f : g.root || "",
      history: kind && id ? [{ kind, id } as Selection] : [],
    };
  };
  const [shelf, setShelf] = useState<Selection[]>([]);
  const [nav, update] = useState(read);
  const { history, focus, view } = nav;
  const [layout, setLayout] = useState(savedLayout);
  const inTree = view === "Tree" || view === "Fan" || view === "Graph";
  const switchLayout = (choice: string) => {
    try {
      localStorage.setItem(layoutKey, choice);
    } catch {}
    go(choice);
  };
  useEffect(() => {
    if (inTree) setLayout(view);
  }, [view, inTree]);
  const selected = history.at(-1);
  const index =
    selected && view === "Sources" && history.length === 1
      ? shelf.findIndex((r) => r.kind === selected.kind && r.id === selected.id)
      : -1;
  const go = (v: string, f = focus, h: Selection[] = []) => {
    const last = h.at(-1);
    window.history.replaceState(
      null,
      "",
      staticPage
        ? new URL(
            (last ? last.kind + "/" + last.id + "/" : "") + "#" + v + "/" + f,
            siteRoot,
          ).href
        : "#" + [v, f, ...(last ? [last.kind, last.id] : [])].join("/"),
    );
    update({ view: v, focus: f, history: h });
    open("");
  };
  useEffect(() => {
    document.title = g.title;
  }, [g.title]);
  useEffect(() => {
    const hash = () => update(read());
    window.addEventListener("hashchange", hash);
    return () => window.removeEventListener("hashchange", hash);
  }, []);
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
  const contribute = (id = "", text = "") => {
    person(id);
    write(text);
    open("Add a memory");
  };
  const portraits = useMemo(
    () => portraitIndex(g, data.attached),
    [g, data.attached],
  );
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
  const ctx = {
    g,
    portraits,
    sources,
    sourceImages,
    fid: "",
    pick: (kind: Selection["kind"], id: string) =>
      go(view, focus, [...history, { kind, id }]),
    focus,
    attached: data.attached,
    mode,
    layout: inTree ? view : undefined,
    onFocus: (id: string) => go(inTree ? view : layout, id),
  };
  if (!g.people.length && !g.media.length && !g.sources.length)
    return (
      <main className="front">
        <header>
          <Brand />
          {language}
        </header>
        <div className="paper begin">
          <small>{ui("Private workspace")}</small>
          <h2>{ui("Your archive is ready.")}</h2>
          <p>
            {ui(
              "Open your family folder in Codex or Claude Code. Add your notes or a few names and give your agent this prompt.",
            )}
          </p>
          <CopyText text={migrationPrompt()} label="Copy migration prompt" />
          <details>
            <summary>{ui("Read the prompt")}</summary>
            <p>{migrationPrompt()}</p>
          </details>
          <button className="solid" onClick={() => location.reload()}>
            {ui("Load my tree")} <ArrowRight />
          </button>
        </div>
      </main>
    );
  return (
    <main className="explorer" data-accent={site.accent} data-view={view}>
      <header className="archive-head">
        <a className="archive-brand" href="./" aria-label={ui("Home")}>
          <img src={sprigUrl} alt="" />
          <div>
            <div className="archive-kicker">
              {ui(
                mode === "demo"
                  ? "Fictional example"
                  : mode === "host" || mode === "static"
                    ? "Family edition"
                    : "Private preview",
              )}
            </div>
            <h1 dir="auto" title={g.title}>
              {g.title}
            </h1>
          </div>
        </a>
        <div className="archive-tabs" role="navigation" aria-label={ui("View")}>
          {sections
            .filter((v) => g.people.length || v === "Sources")
            .map((v) => (
              <button
                key={v}
                aria-current={
                  (inTree ? "Tree" : view) === v ? "page" : undefined
                }
                onClick={() => go(v === "Tree" ? layout : v)}
              >
                <Icon name={sectionIcons[v]} />
                {ui(v === "Globe" ? "Atlas" : v)}
              </button>
            ))}
        </div>
        <div className="archive-actions site-actions">
          {mode === "serve" && g.people.length > 0 && (
            <button
              type="button"
              className="archive-backup"
              aria-label={ui("Open editor")}
              title={ui("Open editor")}
              onClick={() =>
                window.open("./editor", "_blank", "noopener,noreferrer")
              }
            >
              <Pencil /> <span>{ui("Open editor")}</span>
            </button>
          )}
          <button
            aria-label={ui("Search")}
            title={ui("Search")}
            onClick={() => open("Search")}
          >
            <Search />
            <span>{ui("Search")}</span>
            <kbd>/</kbd>
          </button>
          {data.ai && (
            <button
              className="archive-backup"
              aria-label={ui("Ask the archive")}
              onClick={() => open("Ask the archive")}
            >
              <MessageCircle />
              <span>{ui("Ask")}</span>
            </button>
          )}
          {site.contributions && (
            <button
              className="archive-add"
              aria-label={ui("Add a memory")}
              onClick={() => contribute()}
            >
              <Plus />
              <span>{ui("Add a memory")}</span>
            </button>
          )}
          {mode === "host" && (
            <button
              title={ui("Sign out")}
              aria-label={ui("Sign out")}
              onClick={async () => {
                await request("logout");
                location.replace("/");
              }}
            >
              <LogOut />
            </button>
          )}
          {language}
        </div>
      </header>
      <div className="stage" key={view}>
        {view === "Tree" || view === "Fan" ? (
          <Tree
            {...ctx}
            findPerson={() => open("Search")}
            fan={view === "Fan"}
            switchView={switchLayout}
          />
        ) : view === "Timeline" ? (
          <Timeline {...ctx} />
        ) : view === "Graph" ? (
          <Suspense fallback={<Loading view="Graph" />}>
            <Graph {...ctx} switchView={switchLayout} />
          </Suspense>
        ) : view === "Sources" ? (
          <Sources {...ctx} onRows={setShelf} />
        ) : (
          <Suspense fallback={<Loading view="Globe" />}>
            <Globe {...ctx} />
          </Suspense>
        )}
      </div>
      {panel ? (
        <Sheet title={ui(panel)} close={() => open("")}>
          {panel === "Search" ? (
            <Find {...ctx} />
          ) : panel === "Add a memory" ? (
            <Memory g={g} id={target} draft={draft} />
          ) : (
            <Chat
              data={data}
              turns={turns}
              chat={chat}
              propose={(text) => contribute("", text)}
            />
          )}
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
            add={
              site.contributions && selected.kind === "person"
                ? () => contribute(selected.id)
                : undefined
            }
          />
        )
      )}
    </main>
  );
}
function Memory({ g, id, draft }: { g: Graph; id: string; draft: string }) {
  const [done, set] = useState(false),
    [error, err] = useState(""),
    [sending, busy] = useState(false);
  if (done)
    return (
      <div className="content">
        <h2>{ui("Thank you.")}</h2>
        <p>{ui("Your note is in the family inbox for review.")}</p>
      </div>
    );
  return (
    <form
      className="content"
      onSubmit={async (e) => {
        e.preventDefault();
        busy(true);
        const values = Object.fromEntries(new FormData(e.currentTarget));
        if (!values.person) delete values.person;
        try {
          await request("propose", values);
          set(true);
        } catch (e: any) {
          err(e.message);
        } finally {
          busy(false);
        }
      }}
    >
      <p>
        {ui(
          "The archive owner reviews every suggestion before it goes into the tree.",
        )}
      </p>
      <label>
        {ui("Your name")}
        <input dir="auto" name="name" maxLength={90} required />
      </label>
      <label>
        {ui("Who is it about?")}
        <select name="person" defaultValue={id}>
          <option value="">{ui("The family")}</option>
          {g.people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ui("Memory or correction")}
        <textarea
          dir="auto"
          name="text"
          rows={6}
          defaultValue={draft}
          maxLength={6000}
          required
        />
      </label>
      {error && <small role="alert">{ui(error)}</small>}
      <button className="solid" disabled={sending}>
        {ui("Send for review")} <Send />
      </button>
    </form>
  );
}
function Chat({
  data,
  turns,
  chat,
  propose,
}: {
  data: Data;
  turns: Turn[];
  chat: (t: Turn[]) => void;
  propose: (text: string) => void;
}) {
  const [question, ask] = useState(""),
    [web, search] = useState(false),
    [busy, wait] = useState(false),
    [error, err] = useState("");
  return (
    <div className="content">
      {turns.map((t, i) => (
        <article key={i}>
          <small>{ui(t.role === "user" ? "You" : "Archive assistant")}</small>
          <p dir="auto">
            {t.chunks
              ? t.chunks.map((c, j) =>
                  c.url ? (
                    <a
                      className="cite"
                      key={j}
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {c.label}
                    </a>
                  ) : (
                    c.label
                  ),
                )
              : t.text}
          </p>
          {t.chunks && data.site.contributions && (
            <button
              className="soft"
              onClick={() =>
                propose(
                  (
                    ui("AI suggestion for review") +
                    "\n" +
                    t
                      .chunks!.map((c) =>
                        c.url ? c.label + " " + c.url : c.label,
                      )
                      .join("")
                  ).slice(0, 6000),
                )
              }
            >
              {ui("Review as a suggestion")}
            </button>
          )}
        </article>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          err("");
          try {
            const { chunks }: { chunks: Chunk[] } = await request("chat", {
              question,
              web,
              history: web
                ? []
                : turns.slice(-6).map(({ role, text }) => ({
                    role,
                    text: text.slice(0, 4000),
                  })),
            });
            chat([
              ...turns,
              { role: "user", text: question },
              {
                role: "assistant",
                text: chunks.map((c) => c.label).join(""),
                chunks,
              },
            ]);
            ask("");
            search(false);
          } catch (e: any) {
            err(e.message);
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          {ui("Your question")}
          <textarea
            dir="auto"
            rows={3}
            required
            maxLength={1000}
            placeholder={ui("What do we know about…")}
            value={question}
            onChange={(e) => ask(e.target.value)}
          />
        </label>
        {data.web && (
          <label>
            <input
              type="checkbox"
              checked={web}
              onChange={(e) => search(e.target.checked)}
            />
            {ui("Search the public web for this question")}
          </label>
        )}
        <small>
          {ui(
            web
              ? "This sends only the current question to OpenAI for web search. Leave out private details."
              : "This sends your question, recent chat and excerpts from the family edition to OpenAI. Answers can be wrong.",
          )}{" "}
          {ui("The owner pays for requests.")}
        </small>
        {error && <small role="alert">{ui(error)}</small>}
        <button disabled={busy} className="solid">
          {ui(busy ? "Checking…" : web ? "Search the web" : "Ask the archive")}
        </button>
      </form>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
