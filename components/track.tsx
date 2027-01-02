"use client";

// المسار: تسحب البطاقة وتفلتها في مرحلتها، بالفأرة أو باللمس من المقبض
import { useRef, useState } from "react";
import { STAGES } from "@/components/tools";
import { short, tone, TONES } from "@/components/hub";
import { draftOf, move, ORDER } from "@/lib/flow";
import type { Draft, Planned } from "@/lib/rowad-state";

type Drag = { id: string; x: number; y: number; dx: number; dy: number; w: number; over: Planned["status"] | null };

export function Track({ plan, change, manager, drafts, open, write }: { write: (card: Planned) => void; plan: Planned[]; change: (next: Planned[]) => void; manager: boolean; drafts: Draft[]; open: (draft: string) => void }) {
  const [title, setTitle] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null);
  const [msg, setMsg] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const start = useRef<{ id: string; x: number; y: number; dx: number; dy: number; w: number } | null>(null);
  const live = useRef<Drag | null>(null);

  function drop(id: string, status: Planned["status"]) {
    const p = plan.find((x) => x.id === id);
    if (!p || p.status === status) return;
    if (status === "ready" && !manager) return setMsg("الاعتماد عند مدير الحساب.");
    change(move(plan, id, status, manager));
    setMsg(`«${p.title}» صارت في: ${STAGES[status]}`);
  }
  function down(e: React.PointerEvent, id: string) {
    const target = e.target as HTMLElement;
    if (e.button !== 0 || target.closest("button:not(.grip)")) return;
    // باللمس السحب من المقبض فقط حتى يبقى تمرير الصفحة
    if (e.pointerType !== "mouse" && !target.closest(".grip")) return;
    const card = e.currentTarget as HTMLElement, r = card.getBoundingClientRect();
    start.current = { id, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
    card.setPointerCapture(e.pointerId);
  }
  function moving(e: React.PointerEvent) {
    const s = start.current;
    if (!s || (!live.current && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6)) return;
    e.preventDefault();
    const box = board.current!.getBoundingClientRect();
    // الإصبع عند حافة الشاشة يُحسب على العمود الظاهر عند حافة المسار
    const x = Math.min(box.right - 4, Math.max(box.left + 4, e.clientX));
    const over = (document.elementFromPoint(x, e.clientY)?.closest("[data-column]")?.getAttribute("data-column") ?? null) as Planned["status"] | null;
    if (e.clientX < box.left + 40) board.current!.scrollBy({ left: -14 });
    if (e.clientX > box.right - 40) board.current!.scrollBy({ left: 14 });
    live.current = { id: s.id, x: e.clientX, y: e.clientY, dx: s.dx, dy: s.dy, w: s.w, over };
    setDrag(live.current);
  }
  function up() {
    const d = live.current;
    start.current = null; live.current = null; setDrag(null);
    if (d?.over) drop(d.id, d.over);
  }
  const cancel = () => { start.current = null; live.current = null; setDrag(null); };
  function keys(e: React.KeyboardEvent, p: Planned) {
    // الواجهة من اليمين: السهم الأيسر يقدّم البطاقة
    const by = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
    const to = ORDER[ORDER.indexOf(p.status) + by];
    if (by && to) { e.preventDefault(); drop(p.id, to); }
  }
  const ghost = drag && plan.find((p) => p.id === drag.id);

  return (
    <>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; change([...plan, { id: `t${Date.now().toString(36)}`, title: title.trim(), date: "", status: "idea" }]); setTitle(""); }}>
        <label className="field grow">مادة جديدة<input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} /></label>
        <button className="btn primary" style={{ alignSelf: "end" }}>أضف للمسار</button>
      </form>
      <p className="muted">اسحب البطاقة وأفلتها في مرحلتها.</p>
      <div className="board" ref={board}>
        {ORDER.map((stage) => {
          const items = plan.filter((p) => p.status === stage);
          return (
            <div key={stage} data-column={stage} data-over={drag?.over === stage || undefined} style={tone(TONES[stage])}>
              <h3>{STAGES[stage]}<span>{items.length}</span></h3>
              {items.map((p) => (
                <article key={p.id} className="note card-drag" data-lifted={drag?.id === p.id || undefined} onPointerDown={(e) => down(e, p.id)} onPointerMove={moving} onPointerUp={up} onPointerCancel={cancel}>
                  <button type="button" className="grip" aria-label={`انقل «${p.title}»: اسحبها أو استخدم السهمين`} onKeyDown={(e) => keys(e, p)}>⠿</button>
                  <strong>{p.title}</strong>
                  <span className="muted">{short(p.date)}{p.assignee ? `، ${p.assignee}` : ""}</span>
                  <span className="row">
                    <button type="button" className="btn small" onClick={() => { const d = draftOf(p, drafts); if (d) open(d.id); else write(p); }}>{draftOf(p, drafts) ? "النص" : "اكتبها"}</button>
                    <button type="button" className="btn small" onClick={() => confirm(`حذف «${p.title}» من المسار؟`) && change(plan.filter((x) => x.id !== p.id))}>احذف</button>
                  </span>
                </article>
              ))}
              {!items.length && <span className="empty">أفلت هنا</span>}
            </div>
          );
        })}
      </div>
      <p role="status">{msg}</p>
      {drag && ghost && <div className="note ghost" aria-hidden="true" style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w }}><strong>{ghost.title}</strong></div>}
    </>
  );
}
