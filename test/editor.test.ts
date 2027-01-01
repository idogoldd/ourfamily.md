import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  readFileSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { createContext, runInContext } from "node:vm";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { create, home, load } from "../src/files.ts";
import { empty, merge } from "../src/graph.ts";
import { editorHtml, saveEditor } from "../src/editor.ts";
import { application } from "../src/server.ts";
import { sprig } from "../src/sprig.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "editor-"));
function records() {
  return merge(empty("Demo"), {
    people: [
      {
        id: "first",
        name: "Example One",
        published: true,
        summary: "</script><script>unexpected()</script> $&",
      },
      { id: "second", name: "Example Two", private: true },
    ],
    media: [
      {
        id: "photo",
        caption: "A solid color",
        people: ["first"],
        filename: "color.png",
        kind: "portrait",
      },
    ],
  });
}
function state(html: string) {
  const marker =
    /<script type="application\/json" id="tree-data">([^<]+)<\/script>/g;
  const matches = [...html.matchAll(marker)];
  assert.equal(matches.length, 1);
  return JSON.parse(matches[0][1]);
}

test("editor snapshots escape script text, omit research, and never replace files", async (t) => {
  const dir = tmp();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, "input");
  create(root, records());
  const folder = join(root, "documents", "photo");
  mkdirSync(folder, { recursive: true });
  const pixels = await sharp({
    create: { width: 3, height: 2, channels: 3, background: "#256365" },
  })
    .png()
    .toBuffer();
  writeFileSync(join(folder, "color.png"), pixels);
  const a = load(root);
  const output = join(dir, "archive.html");
  saveEditor(a, output, false);
  const html = readFileSync(output, "utf8");
  const first = state(html);
  assert.equal(first.branch.mode, "owner");
  assert.equal(first.g.root, "first");
  assert.equal(first.g.people.length, 2);
  assert.equal(first.g.people[0].summary, a.graph.people[0].summary);
  assert.ok(!("study" in first.g));
  assert.deepEqual(first.images, {});
  assert.ok(!html.includes("<script>unexpected()"));
  assert.ok(!html.includes(root));
  assert.match(html, /id="atlas-package"/);
  assert.doesNotMatch(html, /<script[^>]+src=/);
  assert.throws(() => saveEditor(a, output, true), /EEXIST/);
  assert.equal(readFileSync(output, "utf8"), html);
  const second = state(editorHtml(a, true));
  assert.notEqual(first.archive, second.archive);
  assert.equal(
    second.images.photo,
    "data:image/png;base64," + pixels.toString("base64"),
  );
  assert.equal(load(root).graph.media[0].sha256, undefined);
});

test("editor and embedded views carry the same self-contained header", (t) => {
  const dir = tmp();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, "input");
  create(root, records());
  const html = editorHtml(load(root), false);
  assert.ok(html.includes(sprig));
  const embedded = html.match(
    /<script id="atlas-package"[^>]*>([^<]+)<\/script>/,
  );
  assert.ok(embedded);
  const frame = Buffer.from(embedded[1], "base64").toString("utf8");
  assert.ok(frame.includes(sprig) || frame.includes(encodeURIComponent(sprig)));
  assert.match(frame, /\.archive-head\b/);
  assert.doesNotMatch(frame, /<(?:script|img)\b[^>]*\bsrc=["'](?:https?:|\/)/i);
  assert.doesNotMatch(frame, /<link\b[^>]*\brel=["']stylesheet/i);
});

test("only private local previews offer the editor", async (t) => {
  const dir = tmp();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = join(dir, "input");
  const g = records();
  create(root, g);
  const host = "127.0.0.1:8820",
    origin = "http://" + host;
  const local = application(root, "serve", origin);
  const page = await local.request("/editor", { headers: { host } });
  assert.equal(page.status, 200);
  assert.match(
    page.headers.get("content-security-policy") || "",
    /default-src 'none'/,
  );
  assert.equal(state(await page.text()).g.people.length, 2);
  assert.equal(
    (await local.request("/editor", { headers: { host: "other" } })).status,
    403,
  );
  for (const site of [
    application(root, "demo", origin, g),
    application(root, "host", origin, undefined, {
      FAMILY_PASSWORD: "test only password",
    }),
  ]) {
    const res = await site.request("/editor", { headers: { host } });
    assert.equal(res.status, 404);
    assert.ok(!(await res.text()).includes("Example Two"));
  }
});

// Exercise the same classic scripts embedded in the offline document.
function runtime() {
  const context = createContext({
    start: { archive: randomUUID() },
    crypto,
    TextEncoder,
    structuredClone,
    atob,
  });
  for (const file of ["branches", "kinship", "album", "exchange"]) {
    runInContext(
      readFileSync(join(home, "src/editor", file + ".js"), "utf8"),
      context,
    );
  }
  return context;
}
test("a second route preserves a shared relative and their tagged content", () => {
  const { FamilyCuts: cuts } = runtime();
  const edges = [
    ["a", "center"],
    ["b", "center"],
    ["a", "shared"],
    ["b", "shared"],
    ["a", "exclusive"],
  ];
  const model = cuts.graph(
    ["a", "b", "center", "shared", "exclusive", "isolated"],
    "center",
    edges.map(([from, to]) => ({ kind: "parent", from, to })),
  );
  const one = model.partition([["a", "side"]]);
  assert.deepEqual([...one.gone].sort(), ["a", "exclusive"]);
  assert.equal(one.remaining.length, 2);
  const tags = cuts.tags(["exclusive", "shared"], one.keep);
  assert.deepEqual([...tags.ids], ["shared"]);
  assert.equal(tags.mixed, true);
  assert.equal(cuts.tags(["exclusive"], one.keep).orphan, true);
  const both = model.partition([
    ["a", "side"],
    ["b", "side"],
  ]);
  assert.deepEqual([...both.keep].sort(), ["center", "isolated"]);
});
test("returned contributions are archive-specific, reviewed and idempotent", async () => {
  const { FamilyExchange: x, FamilyAlbum } = runtime();
  const id = (prefix: string) => prefix + "1".repeat(24);
  const graph = records();
  const ref = await x.ref("first");
  const packet = {
    format: x.version,
    archive: x.archive,
    people: [
      {
        id: id("p"),
        name: "Someone New",
        he: "",
        born: "",
        died: "",
        summary: "",
      },
    ],
    updates: [],
    links: [{ id: id("r"), from: ref, to: id("p"), kind: "parent" }],
    stories: [{ id: id("n"), text: "A shared story", people: [ref, id("p")] }],
    photos: [],
  };
  assert.throws(
    () => runtime().FamilyExchange.validate(packet),
    /different archive/,
  );
  assert.throws(() =>
    x.validate({
      ...packet,
      photos: [
        {
          id: id("m"),
          people: [ref],
          data: "data:text/html;base64,QQ==",
          caption: "",
        },
      ],
    }),
  );
  const plan = await x.prepare(graph, FamilyAlbum.blank(), packet);
  assert.equal(plan.warnings.length, 0);
  assert.equal(graph.people.length, 2);
  assert.equal(plan.changes.people.length, 1);
  assert.equal(plan.changes.notes.length, 1);
  const after = merge(graph, plan.changes);
  assert.equal(after.people.length, 3);
  assert.equal((await x.prepare(after, plan.album, packet)).changed, false);
});

test("owner files include only matched archive translations", (t) => {
  const root = tmp();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const archive = join(root, "tree");
  create(archive, records());
  mkdirSync(join(archive, "translations"));
  writeFileSync(
    join(archive, "translations", "he.json"),
    JSON.stringify({
      strings: { "Example One": "דוגמה אחת", "not included": "unused wording" },
    }),
  );
  const data = state(editorHtml(load(archive)));
  assert.deepEqual(data.dictionary.he, { "Example One": "דוגמה אחת" });
  assert.equal(
    data.g.people.find((q: any) => q.id === "first").name,
    "Example One",
  );
});

test("confidence suggestions require review, preserve people and never duplicate a link", async () => {
  const { FamilyExchange: x, FamilyAlbum } = runtime();
  const graph = merge(records(), {
    relationships: [
      {
        id: "edge",
        kind: "parent",
        from: "first",
        to: "second",
        status: "reported",
      },
    ],
  });
  const from = await x.ref("first"),
    to = await x.ref("second"),
    key = "r" + "4".repeat(24);
  const packet = {
    format: x.version,
    archive: x.archive,
    people: [],
    stories: [],
    photos: [],
    updates: [
      {
        id: from,
        original: "Example One",
        name: "Example One",
        he: "",
        other: "",
        born: "",
        died: "",
        summary: "",
        status: "likely",
      },
    ],
    links: [{ id: key, from, to, kind: "parent", status: "disputed" }],
  };
  const album = FamilyAlbum.blank();
  const initial = await x.prepare(graph, album, packet);
  assert.equal(initial.warnings.length, 2);
  assert.equal(graph.relationships[0].status, "reported");
  const choices = { edits: { [from]: "theirs", [key]: "theirs" } };
  const plan = await x.prepare(graph, album, packet, choices);
  assert.equal(plan.changes.people[0].status, "likely");
  assert.equal(plan.changes.relationships[0].status, "disputed");
  assert.equal(plan.changes.relationships[0].id, "edge");
  assert.equal(plan.changes.people[0].summary, graph.people[0].summary);
  const next = {
    ...graph,
    people: [plan.changes.people[0], graph.people[1]],
    relationships: plan.changes.relationships,
  };
  assert.equal((await x.prepare(next, plan.album, packet)).changed, false);
  assert.throws(() =>
    x.validate({ ...packet, links: [{ ...packet.links[0], status: "fake" }] }),
  );
});
