import { gedcomRepairs } from "./gedcom.ts";
import { relevant } from "./translate.ts";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { type Archive, home, types, verifyFiles } from "./files.ts";
import { check } from "./graph.ts";
import { resolveLanguage } from "../web/language.ts";

export const editorTemplate = join(home, "build", "editor.html");

// Start a new independent working copy. A unique namespace ties returned
// changes to its descendants without including the source folder or path.
export function editorHtml(archive: Archive, media = false) {
  const { study, ...g } = archive.graph;
  check(g.people.length, "Add at least one person before opening the editor.");
  const repaired = new Map(gedcomRepairs(g).map((p) => [p.id, p]));
  g.people = g.people.map((p) => repaired.get(p.id) || p);
  g.root ||= g.people[0].id;
  const images: Record<string, string> = Object.create(null);
  if (media) {
    verifyFiles(archive);
    for (const [id, file] of archive.files) {
      const type = types[extname(file).toLowerCase()];
      if (type?.startsWith("image/")) {
        images[id] =
          `data:${type};base64,${readFileSync(file).toString("base64")}`;
      }
    }
  }
  const lang = resolveLanguage(null, archive.config.site.language, g.title);
  const data = JSON.stringify({
    g,
    archive: randomUUID(),
    dictionary: relevant(g, archive.translations || {}),
    images,
    branch: { mode: "owner", lang, unlinked: [] },
  }).replaceAll("<", "\\u003c");
  return readFileSync(editorTemplate, "utf8").replace(
    "<!--DATA-->",
    () => `<script type="application/json" id="tree-data">${data}</script>`,
  );
}

export function saveEditor(
  archive: Archive,
  destination: string,
  media: boolean,
) {
  check(/\.html?$/i.test(destination), "Choose a new .html file.");
  writeFileSync(destination, editorHtml(archive, media), {
    flag: "wx",
    mode: 0o600,
  });
}
