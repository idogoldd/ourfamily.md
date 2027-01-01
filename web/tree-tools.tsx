import { useMemo, useState } from "react";
import { ChevronDown, Filter, Network } from "lucide-react";
import { ui } from "./language";
import type { Graph } from "../src/graph";

export function useConfidence(g: Graph) {
  const [level, set] = useState("");
  const ids = useMemo(() => {
    if (!level) return;
    const hits = new Set(
      g.people
        .filter((p) => (p.status || "Unrated") === level)
        .map((p) => p.id),
    );
    for (const r of g.relationships)
      if ((r.status || "Unrated") === level) {
        hits.add(r.from);
        hits.add(r.to);
      }
    return hits;
  }, [g, level]);
  const levels = [
    "documented",
    "reported",
    "likely",
    "possible",
    "disputed",
    "Unrated",
  ];
  const label = level ? ui(level) : ui("Confidence");
  const control = (
    <label className="layoutChoice evidenceChoice" title={label}>
      <Filter />
      <span>{label}</span>
      <ChevronDown />
      <select
        aria-label={ui("Confidence")}
        value={level}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{ui("All levels")}</option>
        {levels.map((k) => (
          <option key={k} value={k}>
            {ui(k)}
          </option>
        ))}
      </select>
    </label>
  );
  return { level, ids, control };
}

export function LayoutChoice({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="layoutChoice">
      <Network />
      <span>
        {ui(
          value === "Graph"
            ? "Connections"
            : value === "Fan"
              ? "Fan chart"
              : "Classic tree",
        )}
      </span>
      <ChevronDown />
      <select
        aria-label={ui("Tree layout")}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="Tree">
          {ui("Classic tree")} · {ui("All relatives and generations")}
        </option>
        <option value="Fan">
          {ui("Fan chart")} · {ui("Parents and their ancestors")}
        </option>
        <option value="Graph">
          {ui("Connections")} ·{" "}
          {ui("Every person, and every link between them.")}
        </option>
      </select>
    </label>
  );
}
