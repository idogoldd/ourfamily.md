import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Minus, Scan, Search } from "lucide-react";
import {
  wheelAction,
  settleGraph,
  type GraphNode as Node,
  type GraphLink as Link,
} from "./navigation";
import { ui } from "./language";
import { Props, years, file } from "./common";

export function Graph({ g, pick, focus, portraits, fid }: Props) {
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
    const links: Link[] = [];
    for (const r of g.relationships) {
      const a = index.get(r.from),
        b = index.get(r.to);
      if (!a || !b) continue;
      a.degree++;
      b.degree++;
      links.push({ a, b, partner: r.kind === "partner" });
    }
    settleGraph(nodes, links, 420);
    return { nodes, links, index };
  }, [g]);

  const match = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      nodes.filter((p) => p.name.toLowerCase().includes(q)).map((p) => p.id),
    );
  }, [query, nodes]);

  // Fit the whole graph the first time, and whenever the family changes.
  useEffect(() => {
    const box = surface.current?.getBoundingClientRect();
    if (!box || !nodes.length) return;
    const xs = nodes.map((p) => p.x),
      ys = nodes.map((p) => p.y);
    const w = Math.max(1, Math.max(...xs) - Math.min(...xs)),
      h = Math.max(1, Math.max(...ys) - Math.min(...ys));
    pose.current = {
      x: box.width / 2,
      y: box.height / 2,
      k: Math.min(2, Math.min((box.width - 90) / w, (box.height - 90) / h)),
    };
    redraw((n) => n + 1);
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
      const ink = getComputedStyle(box).getPropertyValue("--ink") || "#1d2a26";
      const accent =
        getComputedStyle(box).getPropertyValue("--foil") || "#8a5a3b";
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, rect.width, rect.height);
      const { x, y, k } = pose.current;
      c.translate(x, y);
      c.scale(k, k);
      c.lineWidth = 1 / k;
      for (const l of links) {
        c.strokeStyle = l.partner ? accent + "88" : ink + "33";
        if (l.partner) c.lineWidth = 1.8 / k;
        c.beginPath();
        c.moveTo(l.a.x, l.a.y);
        c.lineTo(l.b.x, l.b.y);
        c.stroke();
        if (l.partner) c.lineWidth = 1 / k;
      }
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
          const d = (here ? r + 2.4 : r) - 0.9 / k;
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
          (match ? (match.has(b.id) ? 1e3 : 0) - (match.has(a.id) ? 1e3 : 0) : 0) +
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
          top = p.y + radius(p) + 3 / k;
        if (!free(p.x - w / 2 - 2 / k, top, p.x + w / 2 + 2 / k, top + size))
          continue;
        c.fillStyle = here ? accent : ink;
        c.globalAlpha = here ? 1 : 0.88;
        c.fillText(p.name, p.x, top);
        c.globalAlpha = 1;
      }
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(box);
    return () => ro.disconnect();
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
          (e.target as Element).setPointerCapture?.(e.pointerId);
          moved.current = false;
          held.current = near(e);
        }}
        onPointerMove={(e) => {
          if (!e.buttons) return;
          moved.current = true;
          if (held.current) {
            const [px, py] = at(e);
            held.current.x = px;
            held.current.y = py;
          } else {
            pose.current = {
              ...pose.current,
              x: pose.current.x + e.movementX,
              y: pose.current.y + e.movementY,
            };
          }
          redraw((n) => n + 1);
        }}
        onPointerUp={(e) => {
          const hit = held.current;
          held.current = null;
          if (hit && !moved.current) pick("person", hit.id);
          else if (!hit && !moved.current) setQ("");
          void e;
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
            onClick={() => {
              const box = surface.current!.getBoundingClientRect();
              const xs = nodes.map((p) => p.x),
                ys = nodes.map((p) => p.y);
              const w = Math.max(1, Math.max(...xs) - Math.min(...xs)),
                h = Math.max(1, Math.max(...ys) - Math.min(...ys));
              pose.current = {
                x: box.width / 2,
                y: box.height / 2,
                k: Math.min(
                  2,
                  Math.min((box.width - 90) / w, (box.height - 90) / h),
                ),
              };
              redraw((n) => n + 1);
            }}
          >
            <Scan />
          </button>
        </div>
      </div>
      <div className="index">
        <div className="indexHead">
          <h2>{ui("Connections")}</h2>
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
            .slice(0, 60)
            .map((p) => {
              const person = g.people.find((q) => q.id === p.id)!;
              return (
                <button
                  type="button"
                  className="row"
                  key={p.id}
                  onClick={() => pick("person", p.id)}
                >
                  <span>
                    <strong dir="auto">{p.name}</strong>
                    <small>{years(person)}</small>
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
