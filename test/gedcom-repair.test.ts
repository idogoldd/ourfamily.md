import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gedcomRepairs, importGedcom } from "../src/gedcom.ts";
import { isUnnamed, localDate } from "../src/display.ts";
import { create, home, load } from "../src/files.ts";
import { editorHtml } from "../src/editor.ts";

function imported() {
  return importGedcom(
    Buffer.from(`0 HEAD
1 GEDC
2 VERS 5.5.1
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Alex /Example/
1 BIRT
2 PLAC Trieste
1 BIRT
2 DATE ABT 1910
1 DEAT
2 DATE AFT 22 APR 1980
0 @I2@ INDI
1 NAME  //
1 BIRT
2 DATE 1872
0 @I3@ INDI
1 NAME //
1 NAME Ada /Example/
0 @I4@ INDI
0 @F1@ FAM
1 WIFE @I2@
1 CHIL @I1@
0 TRLR
`),
  ).graph;
}

test("GEDCOM finds the first dated event, keeps identifiers and localizes unnamed people", () => {
  const g = imported();
  const [child, unknown, ada, empty] = g.people;
  assert.equal(child.born, "about 1910");
  assert.equal(child.died, "after 1980-04-22");
  assert.equal(localDate(child.born!, true), "בערך 1910");
  assert.equal(localDate(child.died!, true), "אחרי 1980-04-22");
  assert.equal(localDate("before 1980", true), "לפני 1980");
  assert.equal(ada.name, "Ada Example");
  assert.equal(unknown.name, "Unknown person");
  assert.equal(isUnnamed(empty), true);
  assert.equal(unknown.names?.length, 0);
  assert.equal(g.relationships[0].from, unknown.id);
  assert.ok(
    g.study?.identifiers?.some(
      (i) => i.value === "@I2@" && i.subject === "people:" + unknown.id,
    ),
  );
});

test("repair leaves manual dates, conflicting years and published dates alone", () => {
  const g = imported();
  g.people[0].born = "1911";
  delete g.people[0].died;
  const death = g.events.find((e) => e.kind === "death")!;
  g.events.push({ ...death, id: death.id + "2", when: { original: "1986" } });
  delete g.people[1].born;
  g.people[1].published = true;
  assert.deepEqual(gedcomRepairs(g), []);
});

test("old GEDCOM archives get a dry run, an offline fix and a reversible file repair", (t) => {
  const tmp = mkdtempSync(join(tmpdir(), "repair-example-"));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const root = join(tmp, "archive");
  const g = imported();
  const p = g.people[1];
  p.name = "@I2@";
  p.names = [{ value: "//", kind: "original" }];
  delete p.born;
  create(root, g);
  const file = join(root, "people", p.id + ".json");
  const before = readFileSync(file, "utf8");
  const repair = (...args: string[]) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [join(home, "bin.mjs"), "repair-gedcom", root, ...args],
        { encoding: "utf8" },
      ),
    );
  assert.equal(repair().applied, 0);
  const html = editorHtml(load(root));
  const data = JSON.parse(html.match(/id="tree-data">([^<]+)<\/script>/)![1]);
  const row = data.g.people.find((q: { id: string }) => q.id === p.id);
  assert.equal(row.name, "Unknown person");
  assert.equal(row.born, "1872");
  assert.equal(readFileSync(file, "utf8"), before);
  const report = repair("--apply");
  assert.equal(report.applied, 1);
  assert.equal(
    readFileSync(join(report.backup, p.id + ".json"), "utf8"),
    before,
  );
  assert.equal(JSON.parse(readFileSync(file, "utf8")).born, "1872");
  assert.equal(repair("--apply").applied, 0);
});
