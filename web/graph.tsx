import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Minus, Scan, Search } from "lucide-react";
import {
  wheelAction,
  settleGraph,
  type GraphNode as Node,
  type GraphLink as Link,
} from "./navigation";
import { ui } from "./language";
import { LayoutChoice, useConfidence } from "./tree-tools";
import { Props, years, file } from "./common";

export function Graph({
  g,
  pick,
  focus,
  portraits,
  fid,
  switchView,
}: Props & { switchView: (v: string) => void }) {
  const evidence = useConfidence(g);
  const pointers = useRef(new Map<number, [number, number]>());
  const press = useRef<[number, number]>([0, 0]);
  const surface = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [query, setQ] = useState("");
  const pose = useRef({ x: 0, y: 0, k: 1 });
  const held = useRef<Node | null>(null);
  const moved = useRef(false);
  const [, redraw] = useState(0);
  const faces = useRef(new Map<string, HTMLImageElement>());

  // Faces load in the background; each one redraws the canvas when it lands.
  useEffect(() => {
    let live = true;
    for (const [person, media] of portraits) {
      if (faces.current.has(person)) continue;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!live) return;
        faces.current.set(person, img);
        redraw((n) => n + 1);
      };
      img.src = file(fid, media, true);
    }
    return () => {
      live = false;
    };
  }, [portraits, fid]);

  const { nodes, links, index } = useMemo(() => {
    const index = new Map<string, Node>();
    const nodes: Node[] = g.people.map((p, i) => {
      const angle = i * 2.399963,
        r = 12 * Math.sqrt(i + 1);
      const node: Node = {
        id: p.id,
        name: p.name,
        living: p.life === "living",
        degree: 0,
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        vx: 0,
        vy: 0,
      };
      index.set(p.id, node);
      return node;
    });
    const links: (Link & { status?: string })[] = [];
    for (const r of g.relationships) {
      const a = index.get(r.from),
        b = index.get(r.to);
      if (!a || !b) continue;
      a.degree++;
      b.degree++;
      links.push({ a, b, partner: r.kind === "partner", status: r.status });
    }
    settleGraph(nodes, links, 420);
    return { nodes, links, index: new Map(g.people.map((p) => [p.id, p])) };
  }, [g]);

  const match = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return evidence.ids;
    return new Set(
      g.people
        .filter(
          (p) =>
            (!evidence.ids || evidence.ids.has(p.id)) &&
            [
              p.name,
              ...(p.aliases || []),
              ...(p.names || []).map((n) => n.value),
            ].some((name) => name.toLowerCase().includes(q)),
        )
        .map((p) => p.id),
    );
  }, [query, g, evidence.ids]);

  const fit = () => {
    const box = surface.current?.getBoundingClientRect();
    if (!box || !nodes.length) return;
    const xs = nodes.map((p) => p.x),
      ys = nodes.map((p) => p.y);
    const left = Math.min(...xs),
      top = Math.min(...ys);
    const w = Math.max(...xs) - left,
      h = Math.max(...ys) - top;
    const k = Math.max(
      0.02,
      Math.min(2, (box.width - 110) / (w || 1), (box.height - 96) / (h || 1)),
    );
    pose.current = {
      x: box.width / 2 - (left + w / 2) * k,
      y: box.height / 2 - (top + h / 2) * k,
      k,
    };
    redraw((n) => n + 1);
  };
  useEffect(() => {
    const box = surface.current;
    if (!box) return;
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [nodes]);

  useEffect(() => {
    const el = canvas.current,
      box = surface.current;
    if (!el || !box) return;
    const paint = () => {
      const rect = box.getBoundingClientRect(),
        dpr = Math.min(2, devicePixelRatio || 1);
      el.width = rect.width * dpr;
      el.height = rect.height * dpr;
      el.style.width = rect.width + "px";
      el.style.height = rect.height + "px";
      const c = el.getContext("2d");
      if (!c) return;
      const paper =
        getComputedStyle(box).getPropertyValue("--paper") || "#fcfaf4";
      const ink =
        getComputedStyle(box).getPropertyValue("--ink").trim() || "#1d2a26";
      const accent =
        getComputedStyle(box).getPropertyValue("--foil").trim() || "#8a5a3b";
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, rect.width, rect.height);
      const { x, y, k } = pose.current;
      c.translate(x, y);
      c.scale(k, k);
      c.lineWidth = 1 / k;
      for (const l of links) {
        c.globalAlpha =
          evidence.level && (l.status || "Unrated") !== evidence.level
            ? 0.13
            : l.partner
              ? 0.86
              : 0.38;
        c.setLineDash(
          (l.status === "likely"
            ? [1, 4]
            : l.status === "possible" || l.status === "disputed"
              ? [5, 4]
              : []
          ).map((x) => x / k),
        );
        c.strokeStyle = l.partner ? accent : ink;
        if (l.partner) c.lineWidth = 1.8 / k;
        c.beginPath();
        c.moveTo(l.a.x, l.a.y);
        c.lineTo(l.b.x, l.b.y);
        c.stroke();
        if (l.partner) c.lineWidth = 1 / k;
      }
      c.setLineDash([]);
      c.globalAlpha = 1;
      const boxes: number[][] = [];
      const free = (x1: number, y1: number, x2: number, y2: number) => {
        for (const b of boxes)
          if (x1 < b[2] && x2 > b[0] && y1 < b[3] && y2 > b[1]) return false;
        boxes.push([x1, y1, x2, y2]);
        return true;
      };
      const radius = (p: Node) =>
        (faces.current.has(p.id) ? 9 : 3.4) + Math.min(5, p.degree * 0.7);
      for (const p of nodes) {
        const r = radius(p),
          on = !match || match.has(p.id),
          here = p.id === focus;
        const face = faces.current.get(p.id);
        c.globalAlpha = on ? 1 : 0.16;
        c.beginPath();
        c.arc(p.x, p.y, here ? r + 2.4 : r, 0, 6.2832);
        c.fillStyle = here ? accent : p.living ? ink + "55" : ink + "cc";
        c.fill();
        if (face && face.naturalWidth) {
          const d = Math.max(0.25, (here ? r + 2.4 : r) - 0.9 / k);
          const side = Math.min(face.naturalWidth, face.naturalHeight);
          c.save();
          c.beginPath();
          c.arc(p.x, p.y, d, 0, 6.2832);
          c.clip();
          c.drawImage(
            face,
            (face.naturalWidth - side) / 2,
            (face.naturalHeight - side) / 2,
            side,
            side,
            p.x - d,
            p.y - d,
            d * 2,
            d * 2,
          );
          c.restore();
          c.lineWidth = 1.4 / k;
          c.strokeStyle = here ? accent : ink + "44";
          c.beginPath();
          c.arc(p.x, p.y, d, 0, 6.2832);
          c.stroke();
          c.lineWidth = 1 / k;
        }
        if (index.get(p.id)?.status === "likely") {
          c.save();
          c.beginPath();
          c.arc(p.x, p.y, r + 3, 0, Math.PI * 2);
          c.strokeStyle = accent;
          c.setLineDash([1 / k, 3 / k]);
          c.lineWidth = 2 / k;
          c.stroke();
          c.restore();
        }
        if (here) {
          c.lineWidth = 2.4 / k;
          c.strokeStyle = accent;
          c.beginPath();
          c.arc(p.x, p.y, r + 7, 0, 6.2832);
          c.stroke();
          c.lineWidth = 1 / k;
        }
        c.globalAlpha = 1;
      }
      // Names are placed from the most connected outward, and only where
      // they do not cover a name already drawn.
      const size = 12 / k;
      c.textAlign = "center";
      c.textBaseline = "top";
      const order = [...nodes].sort(
        (a, b) =>
          (b.id === focus ? 1e6 : 0) -
          (a.id === focus ? 1e6 : 0) +
          (match
            ? (match.has(b.id) ? 1e3 : 0) - (match.has(a.id) ? 1e3 : 0)
            : 0) +
          b.degree -
          a.degree,
      );
      for (const p of order) {
        const on = !match || match.has(p.id),
          here = p.id === focus;
        if (!on && !here) continue;
        if (k < 0.4 && !here && p.degree < 6) continue;
        c.font = `${here ? 600 : 420} ${size}px Inter, system-ui, sans-serif`;
        const w = c.measureText(p.name).width,
          top = p.y + radius(p) + (here ? 10 : 1) + 4 / k;
        if (!free(p.x - w / 2 - 2 / k, top, p.x + w / 2 + 2 / k, top + size))
          continue;
        c.fillStyle = paper;
        c.globalAlpha = 0.92;
        c.fillRect(p.x - w / 2 - 2 / k, top - 1 / k, w + 4 / k, size + 3 / k);
        c.fillStyle = here ? accent : ink;
        c.globalAlpha = 1;
        c.fillText(p.name, p.x, top);
        c.globalAlpha = 1;
      }
    };
    paint();
  });

  const at = (e: { clientX: number; clientY: number }) => {
    const box = surface.current!.getBoundingClientRect();
    const { x, y, k } = pose.current;
    return [(e.clientX - box.left - x) / k, (e.clientY - box.top - y) / k];
  };
  const near = (e: { clientX: number; clientY: number }) => {
    const [px, py] = at(e);
    let best: Node | null = null,
      bd = 16 / pose.current.k;
    for (const p of nodes) {
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  };
  const zoom = (factor: number, cx?: number, cy?: number) => {
    const box = surface.current!.getBoundingClientRect();
    const px = cx ?? box.width / 2,
      py = cy ?? box.height / 2;
    const { x, y, k } = pose.current;
    const next = Math.max(0.12, Math.min(6, k * factor));
    pose.current = {
      k: next,
      x: px - ((px - x) / k) * next,
      y: py - ((py - y) / k) * next,
    };
    redraw((n) => n + 1);
  };

  return (
    <div className="graph">
      <div
        className="surface"
        ref={surface}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("button") || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const active = pointers.current;
          active.set(e.pointerId, [e.clientX, e.clientY]);
          press.current = [e.clientX, e.clientY];
          moved.current = active.size > 1;
          held.current = moved.current ? null : near(e);
        }}
        onPointerMove={(e) => {
          const active = pointers.current,
            prev = active.get(e.pointerId);
          if (!prev) return;
          const [x, y] = [e.clientX, e.clientY];
          if (
            !moved.current &&
            Math.hypot(x - press.current[0], y - press.current[1]) < 5
          )
            return;
          moved.current = true;
          active.set(e.pointerId, [x, y]);
          const other = [...active].find(([id]) => id !== e.pointerId)?.[1];
          if (other) {
            const rect = e.currentTarget.getBoundingClientRect();
            const distance = (a: number, b: number) =>
              Math.hypot(a - other[0], b - other[1]) || 1;
            zoom(
              distance(x, y) / distance(...prev),
              (x + other[0]) / 2 - rect.left,
              (y + other[1]) / 2 - rect.top,
            );
          } else if (held.current) {
            [held.current.x, held.current.y] = at(e);
          } else {
            pose.current.x += x - prev[0];
            pose.current.y += y - prev[1];
          }
          redraw((n) => n + 1);
        }}
        onPointerUp={(e) => {
          if (!pointers.current.delete(e.pointerId)) return;
          if (!moved.current) {
            if (held.current) pick("person", held.current.id);
            else setQ("");
          }
          held.current = null;
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId);
          held.current = null;
        }}
        onWheel={(e) => {
          const box = surface.current!.getBoundingClientRect();
          const a = wheelAction(e.nativeEvent);
          if (a.factor)
            zoom(a.factor, e.clientX - box.left, e.clientY - box.top);
          else {
            pose.current = {
              ...pose.current,
              x: pose.current.x + (a.dx || 0),
              y: pose.current.y + (a.dy || 0),
            };
            redraw((n) => n + 1);
          }
        }}
      >
        <canvas ref={canvas} />
        <div className="toolbar">
          <button
            type="button"
            aria-label={ui("Zoom out")}
            onClick={() => zoom(0.75)}
          >
            <Minus />
          </button>
          <button
            type="button"
            aria-label={ui("Zoom in")}
            onClick={() => zoom(1.5)}
          >
            <Plus />
          </button>
          <button
            type="button"
            aria-label={ui("Fit the whole family")}
            onClick={fit}
          >
            <Scan />
          </button>
        </div>
      </div>
      <div className="index">
        <div className="indexHead">
          <div className="network-settings">
            <LayoutChoice value="Graph" onChange={switchView} />
            {evidence.control}
          </div>
          <label className="search">
            <Search />
            <input
              name="person"
              value={query}
              placeholder={ui("Search for a person")}
              onChange={(e) => setQ(e.target.value)}
              dir="auto"
            />
          </label>
          <p className="muted">
            {ui("Every person, and every link between them.")}
          </p>
        </div>
        <div className="find">
          {nodes
            .filter((p) => !match || match.has(p.id))
            .sort((a, b) => b.degree - a.degree)

            .map((p) => {
              const person = index.get(p.id)!;
              return (
                <button
                  type="button"
                  className="row"
                  key={p.id}
                  onClick={() => pick("person", p.id)}
                >
                  <span>
                    <strong dir="auto">{p.name}</strong>
                    <small dir="ltr">{years(person)}</small>
                  </span>
                  <small>
                    {p.degree} {ui("links")}
                  </small>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
