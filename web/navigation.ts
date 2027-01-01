export type Camera = { lng: number; lat: number; k: number };
const degrees = 180 / Math.PI;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const wrap = (n: number) => n - 360 * Math.floor((n + 180) / 360);
export const globeRadius = (width: number, height: number, k: number) =>
  Math.min(width, height) * 0.425 * k;

// Pixel deltas describe the motion of the surface under the user's fingers.
export function rotateGlobe(
  camera: Camera,
  radius: number,
  dx: number,
  dy: number,
): Camera {
  if (radius <= 0) return camera;
  const latitudeScale = Math.max(0.16, Math.cos(camera.lat / degrees));
  return {
    ...camera,
    lng: wrap(camera.lng - (dx * degrees) / (radius * latitudeScale)),
    lat: clamp(camera.lat + (dy * degrees) / radius, -90, 90),
  };
}

// Invert the orthographic projection at the pointer. Solve for the new
// center that puts that same geographic point under the pointer at scale k.
export function zoomGlobe(
  camera: Camera,
  radius: number,
  factor: number,
  dx = 0,
  dy = 0,
): Camera {
  const k = clamp(camera.k * factor, 0.8, 65);
  const next = { ...camera, k };
  if (k === camera.k || !radius || (!dx && !dy)) return next;
  const x = dx / radius,
    y = -dy / radius,
    r = Math.hypot(x, y);
  if (r >= 1) return next;
  const lat = camera.lat / degrees,
    z = Math.sqrt(1 - r * r);
  const sinPhi = y * Math.cos(lat) + z * Math.sin(lat);
  const longitude = Math.atan2(x, z * Math.cos(lat) - y * Math.sin(lat));
  // On zoom-out the anchor may reach the limb of the visible hemisphere.
  const ratio = Math.min(camera.k / k, 0.999999 / r);
  const u = x * ratio,
    v = y * ratio,
    w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  const tilt = Math.atan2(v, w);
  const angle = Math.asin(clamp(sinPhi / Math.hypot(v, w), -1, 1));
  // Choose the solution continuous with the previous orientation near the poles.
  const candidates = [angle, Math.PI - angle, -Math.PI - angle].map(
    (a) => a - tilt,
  );
  const center = clamp(
    candidates.sort((a, b) => Math.abs(a - lat) - Math.abs(b - lat))[0],
    -Math.PI / 2,
    Math.PI / 2,
  );
  const offset = Math.atan2(u, w * Math.cos(center) - v * Math.sin(center));
  return {
    lng: wrap(camera.lng + (longitude - offset) * degrees),
    lat: center * degrees,
    k,
  };
}

export function wheelAction({
  deltaX: x,
  deltaY: y,
  deltaMode,
  ctrlKey,
  metaKey,
}: Pick<
  WheelEvent,
  "deltaX" | "deltaY" | "deltaMode" | "ctrlKey" | "metaKey"
>) {
  // Pinches arrive as control-wheel in Chromium. Discrete mouse wheels
  // typically send lines, pages, or integral 100/120-pixel ticks.
  if (
    ctrlKey ||
    metaKey ||
    (!x &&
      (deltaMode || (Math.abs(y) >= 100 && (y % 100 === 0 || y % 120 === 0))))
  ) {
    const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? 160 : 1;
    return {
      factor: Math.exp(
        clamp(-y * unit * (ctrlKey || metaKey ? 0.01 : 0.0018), -0.7, 0.7),
      ),
    };
  }
  return { dx: -x, dy: -y };
}

type Point = [number, number];
type TreePose = { x: number; y: number; k: number };

export function treeScale(scale: number, fan: boolean, minimum = 0.18) {
  return fan ? clamp(scale, 0.08, 8) : clamp(scale, minimum, 3);
}

// Keep the same tree point under the moving midpoint. Pointer moves arrive
// one finger at a time, so measure from a fixed start even at zoom limits.
export function beginTreePinch(
  pose: TreePose,
  a: Point,
  b: Point,
  { left, top }: Pick<DOMRect, "left" | "top">,
  fan: boolean,
  minimum = 0.18,
) {
  const distance = (p: Point, q: Point) =>
    Math.max(1, Math.hypot(p[0] - q[0], p[1] - q[1]));
  const start = distance(a, b);
  const { x, y, k: scale } = pose;
  const anchorX = ((a[0] + b[0]) / 2 - left - x) / scale;
  const anchorY = ((a[1] + b[1]) / 2 - top - y) / scale;
  return (p: Point, q: Point): TreePose => {
    const k = treeScale((scale * distance(p, q)) / start, fan, minimum);
    return {
      x: (p[0] + q[0]) / 2 - left - anchorX * k,
      y: (p[1] + q[1]) / 2 - top - anchorY * k,
      k,
    };
  };
}

export type GraphNode = {
  id: string;
  name: string;
  living: boolean;
  degree: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
};
export type GraphLink = { a: GraphNode; b: GraphNode; partner: boolean };

// A spring layout settled before the first paint. Parents sit a step away
// from their children, partners stay close, and everything else pushes apart.
export function settleGraph(
  nodes: GraphNode[],
  links: GraphLink[],
  steps: number,
) {
  const n = nodes.length;
  if (!n) return;
  // Bound repulsion work on large imports. Stride through different
  // neighbours on each pass while retaining every recorded spring.
  const stride = Math.max(1, Math.ceil(n / 500));
  steps = Math.min(steps, Math.max(18, Math.floor(95000 / n)));
  const spread = 46 * Math.sqrt(n);
  for (let step = 0; step < steps; step++) {
    const cool = 1 - step / steps;
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      for (let j = i + 1 + (step % stride); j < n; j += stride) {
        const b = nodes[j];
        let dx = b.x - a.x,
          dy = b.y - a.y,
          d2 = dx * dx + dy * dy;
        if (d2 < 1e-4) {
          dx = (i % 7) - 3 || 1;
          dy = (j % 5) - 2 || 1;
          d2 = dx * dx + dy * dy;
        }
        if (d2 > spread * spread) continue;
        const push = (spread * spread) / d2 / 62;
        const d = Math.sqrt(d2);
        a.vx -= (dx / d) * push;
        a.vy -= (dy / d) * push;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
    }
    for (const l of links) {
      const rest = l.partner ? 42 : 104;
      const dx = l.b.x - l.a.x,
        dy = l.b.y - l.a.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = ((d - rest) / d) * (l.partner ? 0.09 : 0.055);
      // Many springs pulling on one hub must not amplify its motion.
      const a = pull / Math.max(1, l.a.degree / 12);
      const b = pull / Math.max(1, l.b.degree / 12);
      l.a.vx += dx * a;
      l.a.vy += dy * a;
      l.b.vx -= dx * b;
      l.b.vy -= dy * b;
    }
    for (const p of nodes) {
      p.vx -= p.x * 0.0022;
      p.vy -= p.y * 0.0022;
      const scale = cool * Math.min(1, 40 / (Math.hypot(p.vx, p.vy) || 1));
      p.x += p.vx * scale;
      p.y += p.vy * scale;
      p.vx *= 0.82;
      p.vy *= 0.82;
    }
  }
}
