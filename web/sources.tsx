import { PersonFilter } from "./history";
import { ui, sourceType, isHebrew } from "./language";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  Search,
  LayoutGrid,
  List,
  BookOpen,
  FileText,
  AudioLines,
  Film,
  Files,
  ImageOff,
  ArrowUpDown,
  SlidersHorizontal,
  ChevronRight,
  X,
} from "lucide-react";
import { file, type Props, type Selection, tentative } from "./common";
import {
  catalog,
  sortedRows,
  normalize,
  isImage,
  type CatalogRow,
} from "./catalog";
import { Scan } from "./loading";

function Exhibit({ row, ctx }: { row: CatalogRow; ctx: Props }) {
  const { media: m, source: s, type, title, id, year, available } = row;
  const Icon = s
    ? BookOpen
    : !available
      ? ImageOff
      : type === "Audio"
        ? AudioLines
        : type === "Video"
          ? Film
          : FileText;
  const image = m && available && isImage(m);
  return (
    <button
      type="button"
      className="exhibit"
      onClick={() => ctx.pick(m ? "media" : "source", id)}
    >
      <span className={"mount" + (s ? " manuscript" : "")}>
        {image ? (
          <Scan src={file(ctx.fid, id, true)} />
        ) : (
          <>
            <Icon />
            <span dir="auto">
              {s?.kind
                ? sourceType(s.kind)
                : ui(!available && m ? "No preview" : type)}
            </span>
          </>
        )}
      </span>
      <span className="exhibitInfo">
        <span className="catalogLine">
          {ui(type)}
          {m && !available ? " · " + ui("Unavailable") : ""}
          {m && tentative(m) ? " · " + ui(m.status || "") : ""}
          {year !== undefined && (
            <span title={ui("Earliest linked event year")}>
              {" "}
              · <bdi>{year}</bdi>
            </span>
          )}
        </span>
        <strong dir="auto">{title}</strong>
        <small dir="auto">{row.byline}</small>
      </span>
      <ChevronRight />
    </button>
  );
}
const batch = 36;
export function Sources(ctx: Props & { onRows: (rows: Selection[]) => void }) {
  const { g, attached } = ctx;
  const data = useMemo(() => catalog(g, attached), [g, attached]);
  const [section, sectionSet] = useState<"files" | "citations">(
      data.citations.length ? "citations" : "files",
    ),
    [expanded, expand] = useState(false),
    [query, setQuery] = useState(""),
    [person, setPerson] = useState(""),
    [types, setTypes] = useState<string[]>([]),
    [without, setWithout] = useState(false),
    [availability, setAvailability] = useState(""),
    [typeQuery, setTypeQuery] = useState(""),
    [sort, setSort] = useState("new"),
    [view, switchView] = useState("grid"),
    [limit, setLimit] = useState(batch);
  const top = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDetailsElement>(null);
  const titleOf = (r: CatalogRow) => r.source?.kind || r.type;
  const typeLabel = (t: string) =>
    section === "citations" ? sourceType(t) : ui(t);
  const options = [...new Set(data[section].map(titleOf))].sort((a, b) =>
    typeLabel(a).localeCompare(typeLabel(b), isHebrew() ? "he" : "en"),
  );
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (picker.current && !picker.current.contains(e.target as Node))
        picker.current.open = false;
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  const all = useMemo(
    () => [...data.files, ...data.citations.filter((s) => !s.linked)],
    [data],
  );
  const locale = isHebrew() ? "he" : "en";
  const persons = useMemo(() => {
    const ids = new Set([...all, ...data.citations].flatMap((r) => r.ids));
    return g.people
      .filter((p) => ids.has(p.id))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [data, all, g, locale]);
  const rows = useMemo(() => {
    const terms = normalize(query.trim()).split(/\s+/);
    return sortedRows(
      data[section].filter(
        (r) =>
          (!person || r.ids.includes(person)) &&
          (!types.length || types.includes(titleOf(r))) &&
          (!without || !r.linked) &&
          (!availability || r.available === (availability === "available")) &&
          terms.every((t) => r.search.includes(t)),
      ),
      sort,
      locale,
    );
  }, [
    section,
    types,
    without,
    availability,
    query,
    person,
    sort,
    data,
    all,
    locale,
  ]);
  useEffect(() => {
    ctx.onRows(
      rows.map((r) => ({ kind: r.media ? "media" : "source", id: r.id })),
    );
  }, [ctx.onRows, rows]);
  const reset = () => {
    setLimit(batch);
    top.current?.scrollTo(0, 0);
  };
  const clear = () => {
    setQuery("");
    setSort("new");
    setTypes([]);
    setTypeQuery("");
    setWithout(false);
    setAvailability("");
    setPerson("");
    if (!data[section].length)
      sectionSet(data.files.length ? "files" : "citations");
    reset();
  };
  const category = types.length || without || availability;
  const filters = query || category || person || sort !== "new";
  return (
    <div className="sourcesPage" ref={top}>
      <section className="collection">
        <div className="shelfTitle">
          <h1>{ui("Sources")}</h1>
          <div className="layoutSwitch">
            {[LayoutGrid, List].map((Icon, i) => (
              <button
                key={i}
                aria-label={ui(i ? "List view" : "Grid view")}
                aria-pressed={view === (i ? "list" : "grid")}
                onClick={() => switchView(i ? "list" : "grid")}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        <div className="shelfBar" data-open={expanded}>
          <label className="catalogSearch">
            <Search />
            <input
              type="search"
              aria-label={ui("Search sources")}
              dir="auto"
              placeholder={ui("Search sources")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
            />
          </label>
          <button
            className="filterToggle"
            aria-expanded={expanded}
            onClick={() => expand((v) => !v)}
          >
            <SlidersHorizontal />
            {ui("Filters")}
            {(category || person || sort !== "new") && (
              <span>
                {" "}
                ·{" "}
                {types.length +
                  [without, availability, person, sort !== "new"].filter(
                    Boolean,
                  ).length}
              </span>
            )}
          </button>
          <PersonFilter
            ctx={ctx}
            people={persons}
            value={person}
            caption="All people"
            onSelect={(id) => {
              setPerson(id);
              reset();
            }}
          />
          <details
            className="sourceTypes"
            ref={picker}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.open = false;
            }}
          >
            <summary>
              {types.length
                ? ui("Type") + " · " + types.length
                : ui("All types")}{" "}
              ▾
            </summary>
            <div className="typeMenu">
              <input
                type="search"
                dir="auto"
                value={typeQuery}
                aria-label={ui("Search types")}
                placeholder={ui("Search types")}
                onChange={(e) => setTypeQuery(e.target.value)}
              />
              <div>
                {options
                  .filter((t) =>
                    normalize(t + " " + typeLabel(t)).includes(
                      normalize(typeQuery),
                    ),
                  )
                  .map((t) => (
                    <label key={t}>
                      <input
                        type="checkbox"
                        checked={types.includes(t)}
                        onChange={() => {
                          setTypes(
                            types.includes(t)
                              ? types.filter((x) => x !== t)
                              : [...types, t],
                          );
                          reset();
                        }}
                      />
                      <span>{typeLabel(t)}</span>
                      <small>
                        {data[section].filter((r) => titleOf(r) === t).length}
                      </small>
                    </label>
                  ))}
              </div>
              <button
                onClick={() => {
                  setTypeQuery("");
                  if (picker.current) picker.current.open = false;
                }}
              >
                {ui("Done")}
              </button>
            </div>
          </details>
          <label className="sortBy">
            <ArrowUpDown />
            <select
              title={ui("Sort by the earliest linked event, title or type")}
              aria-label={ui("Sort sources")}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                reset();
              }}
            >
              <option value="new">{ui("Newest event")}</option>
              <option value="old">{ui("Oldest event")}</option>
              <option value="title">{ui("Title A–Z")}</option>
              <option value="type">{ui("Type")}</option>
            </select>
          </label>
        </div>
        <div className="subbar">
          <div className="scope">
            {(["files", "citations"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={section === k}
                onClick={() => {
                  sectionSet(k);
                  setTypes([]);
                  setTypeQuery("");
                  setWithout(false);
                  setAvailability("");
                  reset();
                }}
              >
                {k === "files" ? ui("Files") : ui("Citations")}
                <span>{data[k].length}</span>
              </button>
            ))}
          </div>
          {section === "citations" ? (
            <button
              type="button"
              className="noFiles"
              role="switch"
              aria-checked={without}
              onClick={() => {
                setWithout(!without);
                reset();
              }}
            >
              <i />
              {ui("Citations without files")}
            </button>
          ) : (
            <select
              className="availability"
              value={availability}
              aria-label={ui("Filter by type or availability")}
              onChange={(e) => {
                setAvailability(e.target.value);
                reset();
              }}
            >
              <option value="">{ui("All files")}</option>
              <option value="available">{ui("Files on hand")}</option>
              <option value="missing">{ui("Unavailable files")}</option>
            </select>
          )}
          {filters && (
            <button onClick={clear}>
              <X />
              {ui("Clear filters")}
            </button>
          )}
        </div>
        {!!types.length && (
          <div className="activeTypes">
            {types.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTypes(types.filter((x) => x !== t));
                  reset();
                }}
              >
                {typeLabel(t)} <X />
              </button>
            ))}
          </div>
        )}
        <div
          className={"catalogCount" + (filters ? " activeCount" : "")}
          role="status"
        >
          {rows.length} {ui(rows.length === 1 ? "result" : "results")}
        </div>
        {rows.length ? (
          <div className={"exhibits " + view}>
            {rows.slice(0, limit).map((row) => (
              <Exhibit key={row.type + ":" + row.id} row={row} ctx={ctx} />
            ))}
          </div>
        ) : (
          <div className="emptyShelf">
            <Files />
            <h2>
              {ui(
                all.length
                  ? data[section].length
                    ? "No matching sources"
                    : section === "files"
                      ? "No files yet"
                      : "No citations yet"
                  : "No sources yet",
              )}
            </h2>
            {all.length ? (
              <button className="soft" onClick={clear}>
                {ui(
                  data[section].length
                    ? "Clear filters"
                    : section === "files"
                      ? "Citations"
                      : "Files",
                )}
              </button>
            ) : (
              <p>
                {ctx.mode === "host"
                  ? ui("This edition has no shared sources.")
                  : ui(
                      "Add a citation in sources/ or a file record in media/ with its original in documents/.",
                    )}
              </p>
            )}
          </div>
        )}
        {limit < rows.length && (
          <button
            className="moreRecords soft"
            onClick={() => setLimit(limit + batch)}
          >
            {ui("Show more")} · {rows.length - limit} {ui("remaining")}
          </button>
        )}
      </section>
    </div>
  );
}
