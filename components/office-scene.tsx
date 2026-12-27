"use client";

// مبني على أدوات الرسم الأيزومتري من مشروع المكتب (iso-kit)
import { Box, Chair, Desk, Glass, PAL, Plant, poly, proj, sceneBounds } from "./iso-kit";
import { DEPTS, type Member } from "@/lib/types";

const CW = 7, RD = 6.6, GAP = 1, WALL = 2.6;
export const AGENT_COLORS: Record<string, string> = {
  ideator: "color-mix(in srgb, var(--a2) 85%, var(--p))", researcher: "color-mix(in srgb, var(--a2) 55%, var(--p))", writer: "var(--p)",
  linguist: "color-mix(in srgb, var(--p) 65%, var(--ink))", designer: "color-mix(in srgb, var(--p) 45%, var(--a))", publisher: "var(--ink)",
};
const HUMAN_COLORS = ["#6b5b7e", "#4a5578", "#9a6f78", "#565a86", "#7d6a72"];

function Figure({ m, ax, ay, color }: { m: Member; ax: number; ay: number; color: string }) {
  return m.kind === "agent" ? (
    <g>
      <rect x={ax - 11} y={ay - 2} width={22} height={24} rx={9} fill={color} />
      <line x1={ax} y1={ay - 22} x2={ax} y2={ay - 30} stroke={color} strokeWidth={3} />
      <circle cx={ax} cy={ay - 32} r={4} fill={color} />
      <rect x={ax - 15} y={ay - 24} width={30} height={23} rx={9} fill={color} stroke="#fff" strokeWidth={2} />
      <rect x={ax - 8} y={ay - 17} width={5} height={8} rx={2.5} fill="#fff" />
      <rect x={ax + 3} y={ay - 17} width={5} height={8} rx={2.5} fill="#fff" />
    </g>
  ) : (
    <g>
      <path d={`M${ax - 13} ${ay + 22} q0 -26 13 -26 q13 0 13 26 z`} fill={color} />
      <circle cx={ax} cy={ay - 13} r={11} fill="#e9b48f" stroke="#fff" strokeWidth={2} />
      <path d={`M${ax - 11} ${ay - 14} q1 -12 11 -12 q10 0 11 12 q-11 -7 -22 0z`} fill="#2a2247" />
      {m.photo && (
        <>
          <clipPath id={`face-${m.id}`}><circle cx={ax} cy={ay - 14} r={15} /></clipPath>
          <image href={m.photo} x={ax - 15} y={ay - 29} width={30} height={30} preserveAspectRatio="xMidYMid slice" clipPath={`url(#face-${m.id})`} />
          <circle cx={ax} cy={ay - 14} r={15} fill="none" stroke="#fff" strokeWidth={2} />
        </>
      )}
    </g>
  );
}

export function OfficeScene({ members, selected, onSelect }: { members: Member[]; selected: string; onSelect: (id: string) => void }) {
  const rooms = DEPTS.map((d) => ({ ...d, people: members.filter((m) => m.dept === d.id) }));
  const rows = Math.max(2, ...rooms.map((r) => Math.ceil(r.people.length / 2)));
  const depth = Math.max(RD, 1.8 + rows * 2.4);
  // توزيع 2×2: التحرير والاستوديو في الخلف، الإدارة والاستراحة في الأمام
  const spots = [[0, 0], [1, 0], [0, 1]];
  const origin = (col: number, row: number) => [0.5 + col * (CW + GAP), 0.5 + row * (depth + GAP)];
  const [loungeX, loungeY] = origin(1, 1);
  const W = 2 * CW + GAP + 1;
  const D = 2 * depth + GAP + 1;
  const vb = sceneBounds(W, D, WALL);

  const tags: React.ReactNode[] = [];
  return (
    <div className="office-scene">
      <svg viewBox={`${vb.minX} ${vb.minY} ${vb.w} ${vb.h}`} role="group" aria-label="مكتب المدونة">
        <Box x={0} y={0} z={-0.3} w={W} d={D} h={0.3} c={PAL.slab} />
        {rooms.map((r, ri) => {
          const [x, y] = origin(spots[ri][0], spots[ri][1]);
          const [lx, ly] = proj(x + CW - 1.1, y + depth - 0.9, 0);
          tags.push(
            <g key={`l-${r.id}`}>
              <rect x={lx - 82} y={ly - 2} width={164} height={24} rx={12} fill="#fff" opacity={0.94} />
              <text x={lx} y={ly + 14} textAnchor="middle" direction="rtl" fontSize={12} fontWeight={700} fill="#14123a">{r.name}</text>
            </g>,
          );
          return (
            <g key={r.id}>
              <polygon points={poly([[x, y, 0], [x + CW, y, 0], [x + CW, y + depth, 0], [x, y + depth, 0]])} fill={r.color} fillOpacity={0.2} stroke={r.color} strokeWidth={1.5} />
              <Glass axis="x" x={x} y={y} len={CW} h={1.7} />
              <Glass axis="y" x={x} y={y} len={depth} h={1.7} />
              <Plant x={x + CW - 0.7} y={y + 0.35} />
              {r.people.map((m, i) => {
                const dx = x + 0.6 + (i % 2) * 3.4, dy = y + 0.9 + Math.floor(i / 2) * 2.4;
                const color = m.agent ? AGENT_COLORS[m.agent] : HUMAN_COLORS[members.indexOf(m) % HUMAN_COLORS.length];
                const [ax, ay] = proj(dx + 0.95, dy + 1.2, 0.95);
                const [tx, ty] = proj(dx + 0.95, dy + 0.3, 2.15);
                tags.push(
                  <g key={m.id} className="person" role="button" tabIndex={0} aria-pressed={selected === m.id}
                    aria-label={`${m.name}، ${m.present ? "حاضر" : "غير موجود"}`}
                    onClick={() => onSelect(m.id)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(m.id); } }}>
                    {m.present && <Figure m={m} ax={ax} ay={ay} color={color} />}
                    <rect className="tag" x={tx - 36} y={ty - 13} width={72} height={23} rx={11.5} fill="#fff" opacity={m.present ? 1 : 0.72} />
                    <circle cx={tx + 25} cy={ty - 1.5} r={4} fill={m.present ? "#2e7d5b" : "#b9bacb"} />
                    <text x={tx - 5} y={ty + 2.5} textAnchor="middle" direction="rtl" fontSize={11.5} fontWeight={700} fill={m.present ? "#14123a" : "#77769a"}>{m.name.slice(0, 9)}</text>
                  </g>,
                );
                return (
                  <g key={m.id}>
                    <Desk x={dx} y={dy} online={m.present} />
                    <Chair x={dx + 0.65} y={dy + (m.present ? 1 : 1.2)} online={m.present} />
                  </g>
                );
              })}
            </g>
          );
        })}
        <g>
          <polygon points={poly([[loungeX, loungeY, 0], [loungeX + CW, loungeY, 0], [loungeX + CW, loungeY + depth, 0], [loungeX, loungeY + depth, 0]])} fill="#ffab00" fillOpacity={0.14} stroke="#ffab00" strokeWidth={1.5} />
          <Box x={loungeX + 1.6} y={loungeY + 1.2} w={3.2} d={0.3} h={1} c={PAL.amber} />
          <Box x={loungeX + 1.6} y={loungeY + 1.5} w={3.2} d={0.9} h={0.45} c={PAL.amber} />
          <Box x={loungeX + 2.4} y={loungeY + 3.3} w={1.6} d={1.1} h={0.4} c={PAL.wood} />
          <Plant x={loungeX + 5.8} y={loungeY + 1} />
          <Plant x={loungeX + 0.6} y={loungeY + 4.8} />
        </g>
        {tags}
      </svg>
    </div>
  );
}
