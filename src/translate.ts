import { z } from "zod";
import type { Graph } from "./graph.ts";

// translations/<language>.json maps the exact original wording to its translation.
export const languages = ["he", "en"] as const;
export const translation = z.strictObject({
  strings: z.record(
    z.string().min(1).max(20000),
    z.string().trim().min(1).max(20000),
  ),
});
export type Strings = Record<string, string>;
export type Translations = { [K in (typeof languages)[number]]?: Strings };

// Authored wording only. IDs, URLs, filenames and fixed vocabularies are left alone.
const prose = new Set([
  "title",
  "name",
  "aliases",
  "value",
  "born",
  "died",
  "summary",
  "question",
  "note",
  "country",
  "precision",
  "date",
  "original",
  "text",
  "citation",
  "repository",
  "collection",
  "reference",
  "caption",
  "translation",
  "by",
]);
type Named = { name: string; names?: { value: string; kind: string }[] };

// Unmatched wording stays in its original language, so editing a record never leaves a stale translation.
export function translate(
  graph: Graph,
  strings: Strings,
  used?: Set<string>,
): Graph {
  const match = (s: string) => {
    if (!Object.hasOwn(strings, s)) return;
    used?.add(s);
    return strings[s];
  };
  const text = (s: string) =>
    match(s) ??
    s
      .split("\n")
      .map((line) => match(line) ?? line)
      .join("\n");
  const walk = (value: unknown, authored = false): any => {
    if (typeof value === "string") return authored ? text(value) : value;
    if (Array.isArray(value)) return value.map((v) => walk(v, authored));
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, walk(v, prose.has(k))]),
    );
  };
  // Keep the original name on the profile and in search.
  const named = <T extends Named>(row: T): T => {
    const out: T = walk(row);
    if (out.name === row.name) return out;
    const names = [
      ...(out.names || []),
      { value: row.name, kind: "original name" },
    ];
    return { ...out, names: names.filter((n) => n.value !== out.name) };
  };
  const organizations = graph.study?.organizations;
  return {
    ...walk({ ...graph, study: undefined }),
    people: graph.people.map(named),
    places: graph.places.map(named),
    sources: graph.sources.map((s) => ({
      ...walk(s),
      ...(s.kind && { kind: text(s.kind) }),
    })),
    // A transcription keeps the wording of the document and gains a translation beside it.
    media: graph.media.map((m) => {
      const out = walk(m);
      if (!m.transcription || m.translation) return out;
      const translated = text(m.transcription);
      return translated === m.transcription
        ? out
        : { ...out, translation: translated };
    }),
    study: graph.study && {
      ...graph.study,
      ...(organizations && {
        organizations: organizations.map((o) => ({
          ...walk(o),
          kind: text(o.kind),
        })),
      }),
    },
  };
}

// Select only the wording that appears in this graph, so withheld records stay out.
export function relevant(graph: Graph, translations: Translations) {
  const out: Translations = {};
  for (const language of languages) {
    const strings = translations[language];
    if (!strings) continue;
    const used = new Set<string>();
    translate(graph, strings, used);
    if (used.size)
      out[language] = Object.fromEntries(
        Object.entries(strings).filter(([k]) => used.has(k)),
      );
  }
  return out;
}
