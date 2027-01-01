import { dictionaryText, localDate, isUnnamed } from "../src/display";
import { translate } from "../src/wording";
import type { Translations } from "../src/translate";
import type { Graph } from "../src/graph";
import { isHebrew } from "./language";
import { Icon } from "./icons";
import { sprigUrl } from "../src/sprig";

export type Wording = Record<string, { source: string; text: string }>;
const kin = (globalThis as any).FamilyKinship;
const lang = () => (isHebrew() ? "he" : "en");
const label = (text: string) => kin?.locale(lang()).ui[text] || text;

// Build a display copy from the editor's exact-source translations. Never
// change raw research material or treat a translated name as a new record.
export function displayGraph(
  g: Graph,
  wording: Wording = {},
  dictionary: Translations = {},
): Graph {
  if (!kin) return g;
  const base = dictionary[lang()] ? translate(g, dictionary[lang()]!) : g;
  function show(item: any, field: string, code = lang()) {
    const src = item[field],
      locale = kin.locale(code);
    const edited = wording[[item.id, field, code].join(":")];
    if (edited && edited.source === src) return edited.text;
    const translated = dictionaryText(src, dictionary[code as "he" | "en"]);
    if (translated !== src) return translated;
    if (field === "name" && isUnnamed(item))
      return code === "he" ? "אדם לא ידוע" : "Unknown person";
    const pair = locale.records?.[item.id]?.[field];
    if (pair && pair[0] === src) return pair[1];
    if (field !== "name" || !src) return src;
    if (code === "he" && !/^[^a-z]*[א-ת][^a-z]*$/i.test(src)) {
      const names = (item.names || []).filter(
        (n: any) =>
          (n.language === "he" || n.script === "Hebr") &&
          !/possible|former|before marriage|tentative/i.test(n.kind),
      );
      const match =
        names.find((n: any) =>
          ["Full name", "Married name"].includes(n.kind),
        ) ||
        names.find((n: any) => n.kind === "Hebrew name") ||
        names[0];
      if (match) return match.value;
      const alias = item.aliases?.find(
        (a: string) =>
          /[א-ת]/.test(a) &&
          !item.names?.some(
            (n: any) =>
              n.value === a && /former|before marriage|possible/i.test(n.kind),
          ),
      );
      if (alias) return alias;
    }
    return (
      locale.names?.[src] ||
      (item.names?.length ? src : locale.ui?.[src]) ||
      src
    );
  }
  return {
    ...base,
    media: base.media.map((m, i) =>
      isHebrew() &&
      m.translation &&
      !m.transcription &&
      m.caption === g.media[i].caption &&
      !wording[[m.id, "caption", lang()].join(":")]
        ? { ...m, caption: m.translation, translation: m.caption }
        : { ...m, caption: show(g.media[i], "caption") },
    ),
    places: g.places.map((p) => ({
      ...p,
      name: show(p, "name"),
      country: show(p, "country"),
      precision: show(p, "precision"),
      aliases: [...new Set([p.name, ...(p.aliases || [])])],
    })),
    people: g.people.map((p) => {
      const name = show(p, "name");
      const alt = show(p, "name", isHebrew() ? "en" : "he");
      const aliases = [...new Set([alt, p.name, ...(p.aliases || [])])];
      return {
        ...p,
        name,
        alternate: alt === name ? "" : alt,
        aliases: aliases.filter((v) => v && v !== name),
        born: p.born && localDate(show(p, "born"), isHebrew()),
        died: p.died && localDate(show(p, "died"), isHebrew()),
        question: show(p, "question"),
        summary: show(p, "summary"),
      };
    }),
    events: g.events.map((e, i) => ({
      ...base.events[i],
      text: show(e, "text"),
    })),
    notes: g.notes
      .filter((n) => !kin.isGenderEntry(n))
      .map((n) => ({ ...n, text: show(n, "text") })),
    sources: g.sources.map((s, i) => ({
      ...base.sources[i],
      title: show(s, "title"),
      citation: show(s, "citation"),
    })),
  };
}

export const sections = [
  ["Globe", "Atlas", "globe"],
  ["Timeline", "Timeline", "calendar"],
  ["Sources", "Sources", "sources"],
] as const;

export function Header({
  count,
  language,
  title,
  onProfile,
  view,
  onView,
  children,
}: {
  view: string;
  onView: (view: string) => void;
  children: React.ReactNode;
  count: number;
  language: React.ReactNode;
  title: string;
  onProfile?: () => void;
}) {
  return (
    <div className="archive-head" role="banner">
      <div className="archive-brand">
        <a href="/edit" aria-label={label("Tree")}>
          <img src={sprigUrl} alt="" />
        </a>
        <div>
          <div className="archive-kicker">{label("Family tree")}</div>
          <h1 title={title} dir="auto">
            {onProfile ? (
              <button
                className="profileMention"
                type="button"
                onClick={onProfile}
              >
                {title}
              </button>
            ) : (
              title
            )}
          </h1>
        </div>
      </div>
      <div
        role="navigation"
        aria-label={label("Sections")}
        className="archive-tabs"
      >
        <a href="/edit">
          <Icon name="map" />
          {label("Tree")}
        </a>
        <a href="/edit#list">
          <Icon name="people" />
          {label("People")} · {count}
        </a>
        <a href="/edit#stories">
          <Icon name="book" />
          {label("Stories")}
        </a>
        {sections
          .filter(([id]) => count || id === "Sources")
          .map(([id, name, icon]) => (
            <button
              type="button"
              key={id}
              onClick={() => onView(id)}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon name={icon} />
              {label(name)}
            </button>
          ))}
      </div>
      <div className="archive-actions">
        <div className="archive-tools">{children}</div>
        <a
          className="archive-backup"
          href="/edit#backup"
          aria-label={label(window.sessionAtlas ? "Save copy" : "Backup")}
          title={label(window.sessionAtlas ? "Save copy" : "Backup")}
        >
          <Icon name="save" />
          <span>{label(window.sessionAtlas ? "Save copy" : "Backup")}</span>
        </a>
        <a
          className="archive-add"
          href="/edit#add"
          aria-label={label("Add relative")}
          title={label("Add relative")}
        >
          <Icon name="plus" />
          <span>{label("Add relative")}</span>
        </a>
        {language}
      </div>
    </div>
  );
}

export function Footer({ count }: { count: number }) {
  return (
    <div className="archive-foot" role="contentinfo">
      <div>
        <Icon name="lock" />
        <span>
          {label("Private")} ·{" "}
          {label(
            window.sessionAtlas ? "Offline copy" : "Saves to your archive",
          )}
        </span>
        <span className="archive-meta">
          {" "}
          · &nbsp;{count} {isHebrew() ? "אנשים" : "people"} &nbsp;·&nbsp;{" "}
          {label("Family accounts & records")}
        </span>
      </div>
      <div>
        <a href="/edit#help">{label("Help")}</a>
        <button onClick={() => window.print()}>
          <Icon name="print" />
          {label("Print")}
        </button>
      </div>
    </div>
  );
}
