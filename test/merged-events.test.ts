import assert from "node:assert/strict";
import { test } from "node:test";
import { empty, merge, project } from "../src/graph.ts";
import { activeEvents } from "../web/event-display.ts";

function archive() {
  return merge(empty("Fictional family"), {
    people: [{ id: "person", name: "Example", published: true }],
    events: [
      {
        id: "current",
        people: ["person"],
        kind: "birth",
        text: "Retained account",
        published: true,
      },
      {
        id: "older",
        people: ["person"],
        kind: "birth",
        text: "Earlier account",
        mergedInto: "current",
        published: true,
      },
      {
        id: "oldest",
        people: ["person"],
        kind: "birth",
        text: "First account",
        mergedInto: "older",
        published: true,
      },
    ],
    media: [
      {
        id: "scan",
        caption: "Fictional earlier source",
        people: ["person"],
        events: ["older"],
        published: true,
      },
    ],
  });
}

test("merged events preserve private evidence and display only the retained account", () => {
  const g = archive();
  assert.equal(g.events.length, 3);
  assert.deepEqual(
    activeEvents(g.events).map((e) => e.id),
    ["current"],
  );
  assert.equal(g.events[1].text, "Earlier account");
  assert.deepEqual(merge(empty(g.title), g), g);
});

test("missing targets, self merges and cycles are rejected", () => {
  for (const mergedInto of ["missing", "current", "oldest"])
    assert.throws(
      () =>
        merge(archive(), { events: [{ ...archive().events[0], mergedInto }] }),
      /Missing merged event|Event merge cycle/,
    );
});

test("shared editions omit superseded events and dependent media", () => {
  const safe = project(archive());
  assert.deepEqual(
    safe.events.map((e) => e.id),
    ["current"],
  );
  assert.equal(safe.media.length, 0);
  assert.deepEqual(merge(empty(safe.title), safe), safe);
});

test("a published superseded event cannot reveal a private target", () => {
  const g = merge(archive(), {
    events: [{ ...archive().events[0], private: true }],
  });
  const safe = project(g);
  assert.equal(safe.events.length, 0);
  assert.doesNotMatch(
    JSON.stringify(safe),
    /current|Retained account|Earlier account/,
  );
  assert.deepEqual(merge(empty(safe.title), safe), safe);
});
