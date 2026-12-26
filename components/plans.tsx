import Link from "next/link";
import { PLANS, type PlanId } from "@/lib/types";

export function Plans({ current, onPick }: { current?: PlanId; onPick?: (id: PlanId) => void }) {
  return (
    <div className="plans">
      {PLANS.map((p) => (
        <article key={p.id} className={`glass pad plan${current === p.id ? " on" : ""}`}>
          <h3>{p.name}</h3>
          <div className="price">{p.price}</div>
          <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
          {onPick
            ? <button className={`btn${current === p.id ? "" : " primary"}`} disabled={current === p.id} onClick={() => onPick(p.id)}>{current === p.id ? "باقتك الحالية" : `انتقل إلى ${p.name}`}</button>
            : <Link className="btn" href={`/dashboard?plan=${p.id}`}>{p.id === "solo" ? "ابدأ ككاتب مجاناً" : `جرّب باقة ${p.name}`}</Link>}
        </article>
      ))}
    </div>
  );
}
