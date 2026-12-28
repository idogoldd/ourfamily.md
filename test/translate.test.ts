import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { create, filtered, load, write } from "../src/files.ts";
import { empty, merge } from "../src/graph.ts";
import { application } from "../src/server.ts";
import { buildSite } from "../src/static.ts";
import { relevant, translate } from "../src/translate.ts";

const family = merge(empty("משפחת מרין"), {
  people: [
    {
      id: "rosa",
      name: "רוזה מרין",
      summary: "שורה ראשונה\nשורה שנייה",
      published: true,
    },
    { id: "hidden", name: "שם פרטי" },
  ],
  places: [{ id: "port", name: "נמל", published: true }],
  events: [
    {
      id: "arrival",
      people: ["rosa"],
      kind: "immigration",
      text: "הגיעה לנמל",
      when: { original: "סביב 1948" },
      locations: [{ place: "port", role: "destination" }],
      published: true,
    },
  ],
  media: [
    {
      id: "letter",
      caption: "מכתב",
      transcription: "שלום",
      people: ["rosa"],
      published: true,
    },
  ],
});
const strings = {
  "משפחת מרין": "The Marin family",
  "רוזה מרין": "Rosa Marin",
  "שורה ראשונה": "First line",
  "הגיעה לנמל": "Reached the port",
  "סביב 1948": "About 1948",
  שלום: "Hello",
  "שם פרטי": "Private name",
  rosa: "WRONG",
  immigration: "WRONG",
  destination: "WRONG",
};
function archive(t: TestContext) {
  const tmp = mkdtempSync(join(tmpdir(), "translations-"));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const root = join(tmp, "family");
  create(root, family);
  write(join(root, "translations", "en.json"), { strings });
  return { tmp, root };
}

test("translate authored wording, keep originals, IDs and fixed vocabulary", () => {
  const before = structuredClone(family);
  const g = translate(family, strings);
  assert.deepEqual(family, before);
  assert.equal(g.title, "The Marin family");
  assert.equal(g.people[0].id, "rosa");
  assert.equal(g.people[0].name, "Rosa Marin");
  assert.deepEqual(
    g.people[0].names?.map((n) => n.value),
    ["רוזה מרין"],
  );
  // Lines without an entry stay in the original language.
  assert.equal(g.people[0].summary, "First line\nשורה שנייה");
  assert.equal(g.places[0].name, "נמל");
  assert.equal(g.places[0].names, undefined);
  assert.equal(g.events[0].kind, "immigration");
  assert.equal(g.events[0].when?.original, "About 1948");
  assert.equal(g.events[0].locations?.[0].role, "destination");
  assert.equal(g.media[0].transcription, "שלום");
  assert.equal(g.media[0].translation, "Hello");
  assert.deepEqual(Object.keys(relevant(family, { en: { unused: "x" } })), []);
});
test("editions, hosted and static sites omit translations of private records", async (t) => {
  const { tmp, root } = archive(t);
  const a = load(root);
  assert.equal(a.translations.en?.["שם פרטי"], "Private name");
  const edition = join(tmp, "edition"),
    site = join(tmp, "site");
  create(edition, filtered(a), { edition: a });
  await buildSite(root, site);
  const copy = readFileSync(join(edition, "translations/en.json"), "utf8"),
    page = readFileSync(join(site, "tree.json"), "utf8");
  const host = "127.0.0.1:8820",
    origin = "http://" + host,
    password = "a fictional passphrase";
  // Host the full archive to check that the server filters it as well.
  const app = application(root, "host", origin, undefined, {
    FAMILY_PASSWORD: password,
  });
  const headers = {
    host,
    origin,
    "X-Family": "1",
    "Content-Type": "application/json",
  };
  const login = await app.request("/api/login", {
    method: "POST",
    headers,
    body: JSON.stringify({ password }),
  });
  const tree = await app.request("/api/tree", {
    headers: {
      ...headers,
      cookie: login.headers.get("set-cookie")!.split(";")[0],
    },
  });
  for (const output of [copy, page, await tree.text()]) {
    assert.match(output, /Rosa Marin/);
    assert.doesNotMatch(output, /Private name|שם פרטי|WRONG/);
  }
});
test("translations are optional, and invalid files are rejected", (t) => {
  const { tmp, root } = archive(t);
  const plain = join(tmp, "plain");
  create(plain, family);
  assert.equal(existsSync(join(plain, "translations")), false);
  assert.deepEqual(load(plain).translations, {});
  write(join(plain, "translations", "fr.json"), { strings: {} });
  assert.throws(() => load(plain), /Name translation files/);
  write(join(root, "translations", "he.json"), { strings: { a: 1 } });
  assert.throws(() => load(root), /translations\/he\.json strings\.a/);
});
