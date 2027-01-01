import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement } from "react";
import { emphasis } from "../web/common";

// Describes the result as a flat list so a test can state what a reader sees:
// "plain" for text left alone, "strong" and "em" for rendered emphasis.
function shape(value: string | (string | ReactElement)[]) {
  if (typeof value === "string") return [["plain", value]];
  return value.map((part) =>
    typeof part === "string"
      ? ["plain", part]
      : [part.type as string, (part.props as { children: string }).children],
  );
}

test("text without emphasis is returned unchanged", () => {
  const plain = "Rosa sailed from Trieste in 1948.";
  assert.equal(emphasis(plain), plain);
  assert.equal(emphasis(""), "");
});

test("asterisks around a phrase become emphasis, not literal text", () => {
  assert.deepEqual(shape(emphasis("**Four records** name him.")), [
    ["strong", "Four records"],
    ["plain", " name him."],
  ]);
  assert.deepEqual(shape(emphasis("the register says *propinator*")), [
    ["plain", "the register says "],
    ["em", "propinator"],
  ]);
  assert.deepEqual(shape(emphasis("**שרה** נולדה בסמבור")), [
    ["strong", "שרה"],
    ["plain", " נולדה בסמבור"],
  ]);
});

test("several marks in one paragraph each stand on their own", () => {
  assert.deepEqual(
    shape(emphasis("Ada packed **three music books**, or *so she wrote*.")),
    [
      ["plain", "Ada packed "],
      ["strong", "three music books"],
      ["plain", ", or "],
      ["em", "so she wrote"],
      ["plain", "."],
    ],
  );
});

test("an asterisk that is not emphasis stays on the page", () => {
  for (const text of [
    "scan 17 * 2 pages",
    "an unclosed **mark",
    "a lone * star",
    "** **",
  ]) {
    assert.equal(emphasis(text), text, text);
  }
});

test("emphasis does not run across a line break", () => {
  const text = "first line *opens\nsecond line closes*";
  assert.equal(emphasis(text), text);
});
