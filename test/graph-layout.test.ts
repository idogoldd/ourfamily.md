import test from "node:test";
import assert from "node:assert/strict";
import {
  settleGraph,
  type GraphNode,
  type GraphLink,
} from "../web/navigation.ts";

const person = (id: string, x: number, y: number): GraphNode => ({
  id,
  name: id,
  living: false,
  degree: 0,
  x,
  y,
  vx: 0,
  vy: 0,
});

const join = (a: GraphNode, b: GraphNode, partner = false): GraphLink => {
  a.degree++;
  b.degree++;
  return { a, b, partner };
};

const gap = (a: GraphNode, b: GraphNode) => Math.hypot(a.x - b.x, a.y - b.y);

test("the connections layout settles without losing anyone", () => {
  const nodes = Array.from({ length: 40 }, (_, i) =>
    person("p" + i, (i % 8) * 4, Math.floor(i / 8) * 4),
  );
  const links: GraphLink[] = [];
  for (let i = 1; i < nodes.length; i++)
    links.push(join(nodes[Math.floor((i - 1) / 2)], nodes[i]));
  settleGraph(nodes, links, 120);
  for (const p of nodes) {
    assert(Number.isFinite(p.x) && Number.isFinite(p.y), p.id + " drifted");
    assert(Math.abs(p.x) < 1e4 && Math.abs(p.y) < 1e4, p.id + " flew off");
  }
  // Two people who start on the same spot are pushed apart.
  const twins = [person("a", 0, 0), person("b", 0, 0)];
  settleGraph(twins, [], 60);
  assert(gap(twins[0], twins[1]) > 1);
});

test("partners settle closer together than parent and child", () => {
  const [mother, father, child] = [
    person("mother", -20, 0),
    person("father", 20, 0),
    person("child", 0, 20),
  ];
  const nodes = [mother, father, child];
  const links = [join(mother, father, true), join(mother, child)];
  settleGraph(nodes, links, 600);
  assert(
    gap(mother, father) < gap(mother, child),
    "a couple should sit nearer each other than a parent sits to a child",
  );
});

test("an empty family is left alone", () => {
  assert.doesNotThrow(() => settleGraph([], [], 10));
});

test("a hub with many relatives stays within a usable viewport", () => {
  const nodes = Array.from({ length: 135 }, (_, i) =>
    person("n" + i, Math.cos(i) * 20, Math.sin(i) * 20),
  );
  const links = nodes.slice(1).map((node) => join(nodes[0], node));
  settleGraph(nodes, links, 420);
  for (const node of nodes) assert(Math.hypot(node.x, node.y) < 2000);
});
