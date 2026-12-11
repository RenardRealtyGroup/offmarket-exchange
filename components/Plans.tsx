import Link from "next/link";
import { PLANS } from "@/lib/config";

export function Plans({ pick, current }: { pick?: boolean; current?: string }) {
  return (
    <>
      <div className="plans">
        {PLANS.map((p) => (
          <div key={p.id} className={`plan ${p.best ? "best" : ""}`}>
            {p.best && <span className="tag acc" style={{ alignSelf: "start" }}>Most popular</span>}
            <h3>{p.name}</h3>
            <div className="price">${p.price}<span className="small mute" style={{ fontWeight: 400 }}>/mo</span></div>
            <ul>{p.pts.map((x) => <li key={x}>{x}</li>)}</ul>
            {pick ? (
              <label className="chip" style={{ justifyContent: "center" }}>
                <input type="radio" name="plan" value={p.id} defaultChecked={current ? current === p.id : p.best} /> Choose {p.name}
              </label>
            ) : (
              <Link className={`b ${p.best ? "p" : "d"}`} href={`/apply?plan=${p.id}`}>Apply for {p.name}</Link>
            )}
          </div>
        ))}
      </div>
      <p className="small mute">Billed monthly through Stripe after your application is approved. Cancel anytime.</p>
    </>
  );
}
