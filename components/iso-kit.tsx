// أدوات رسم أيزومترية بسيطة (SVG) — بدون مكتبات خارجية.
// المحور x ينزل لليمين، والمحور y ينزل لليسار، والمحور z للأعلى.

export const TILE = 30;
const COS30 = Math.cos(Math.PI / 6);

export function proj(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * COS30 * TILE, (x + y) * 0.5 * TILE - z * TILE];
}

type P3 = [number, number, number];

export function poly(points: P3[]): string {
  return points
    .map(([x, y, z]) => {
      const [px, py] = proj(x, y, z);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

/** مصفوفة تحويل لرسم نص ملتصق بجدار (wall "x" = جدار يمتد على محور x، "y" = جدار يمتد على محور y) */
export function wallTextTransform(wall: "x" | "y", u: number, v: number, wallPos = 0): string {
  // نقطة الأصل المحلية عند (u, wallPos, v) للجدار x، أو (wallPos, u, v) للجدار y. المحور المحلي y يتجه للأسفل.
  const [e, f] = wall === "x" ? proj(u, wallPos, v) : proj(wallPos, u, v);
  const a = COS30 * TILE;
  const b = wall === "x" ? 0.5 * TILE : -0.5 * TILE;
  return `matrix(${a.toFixed(3)} ${b.toFixed(3)} 0 ${TILE} ${e.toFixed(2)} ${f.toFixed(2)})`;
}

export type Palette = { top: string; left: string; right: string };

export const PAL = {
  wall: { top: "#f7f8f9", left: "#dde1e4", right: "#cdd2d6" },
  slab: { top: "#eeeae3", left: "#d3d6d9", right: "#c0c5c9" },
  wood: { top: "#e2d6c0", left: "#cfc1a6", right: "#bdae91" },
  white: { top: "#ffffff", left: "#eef0f2", right: "#dfe3e6" },
  ink: { top: "#50535a", left: "#383b41", right: "#2a2c31" },
  screenOn: { top: "#bfe3f7", left: "#8fcdf0", right: "#79bde3" },
  amber: { top: "#f8c65c", left: "#ecac33", right: "#d8951f" },
  mist: { top: "#d5dade", left: "#c3c9ce", right: "#b4bbc1" },
  glass: { top: "rgba(226,240,246,.55)", left: "rgba(196,218,229,.26)", right: "rgba(176,202,216,.32)" },
} satisfies Record<string, Palette>;

export function Box({
  x, y, z = 0, w, d, h, c, stroke, sw = 0.6,
}: {
  x: number; y: number; z?: number; w: number; d: number; h: number; c: Palette; stroke?: string; sw?: number;
}) {
  const common = { stroke, strokeWidth: stroke ? sw : 0, strokeLinejoin: "round" as const };
  return (
    <g>
      <polygon points={poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]])} fill={c.left} {...common} />
      <polygon points={poly([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]])} fill={c.right} {...common} />
      <polygon points={poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={c.top} {...common} />
    </g>
  );
}

/** قاطع زجاجي رفيع بإطار أبيض. axis "x" يمتد على محور x عند y ثابت، و"y" يمتد على محور y عند x ثابت. */
export function Glass({ axis, x, y, len, h }: { axis: "x" | "y"; x: number; y: number; len: number; h: number }) {
  const t = 0.07;
  const w = axis === "x" ? len : t;
  const d = axis === "x" ? t : len;
  return (
    <g>
      <Box x={x} y={y} w={w} d={d} h={h} c={PAL.glass} stroke="rgba(255,255,255,.85)" sw={0.8} />
      <Box x={x} y={y} z={h} w={w} d={d} h={0.07} c={PAL.white} />
    </g>
  );
}

export function Plant({ x, y }: { x: number; y: number }) {
  const [cx, cy] = proj(x + 0.2, y + 0.2, 0.75);
  return (
    <g>
      <Box x={x} y={y} w={0.4} d={0.4} h={0.38} c={PAL.white} />
      <ellipse cx={cx} cy={cy - 4} rx={9} ry={11} fill="#6f9b80" />
      <ellipse cx={cx + 5} cy={cy - 9} rx={6} ry={8} fill="#86b196" />
      <ellipse cx={cx - 5} cy={cy - 6} rx={5} ry={7} fill="#5d8a6f" />
    </g>
  );
}

/** حدود الـ viewBox لمشهد أرضيته W×D وجداره بارتفاع H */
export function sceneBounds(W: number, D: number, H: number, pad = 24) {
  const xs = [proj(0, D, -0.3)[0], proj(W, 0, -0.3)[0], proj(-0.25, 0, 0)[0]];
  const ys = [proj(-0.25, -0.25, H)[1], proj(W, D, -0.3)[1]];
  const minX = Math.min(...xs) - pad;
  const maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad;
  const maxY = Math.max(...ys) + pad + 14;
  return { minX, minY, w: maxX - minX, h: maxY - minY };
}

export function Desk({ x, y, online }: { x: number; y: number; online: boolean }) {
  return (
    <g>
      <Box x={x + 0.05} y={y + 0.05} w={0.07} d={0.8} h={0.5} c={PAL.white} />
      <Box x={x + 1.78} y={y + 0.05} w={0.07} d={0.8} h={0.5} c={PAL.white} />
      <Box x={x} y={y} z={0.5} w={1.9} d={0.9} h={0.07} c={PAL.wood} />
      <Box x={x + 0.7} y={y + 0.3} z={0.57} w={0.55} d={0.05} h={0.42} c={online ? PAL.screenOn : PAL.ink} />
    </g>
  );
}

export function Chair({ x, y, online }: { x: number; y: number; online: boolean }) {
  const seat = online ? PAL.amber : PAL.mist;
  return (
    <g>
      <Box x={x + 0.25} y={y + 0.25} w={0.1} d={0.1} h={0.28} c={PAL.ink} />
      <Box x={x} y={y} z={0.28} w={0.6} d={0.6} h={0.1} c={seat} />
      <Box x={x} y={y + 0.52} z={0.38} w={0.6} d={0.08} h={0.5} c={seat} />
    </g>
  );
}

export function Cabinet({ x, y }: { x: number; y: number }) {
  return <Box x={x} y={y} w={0.65} d={1.3} h={1.25} c={PAL.ink} />;
}
