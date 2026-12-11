"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { money } from "@/lib/format";
import type { Pt } from "./MapView";

const MapView = dynamic(() => import("./MapView").then((m) => m.MapView), { ssr: false });

export function Gallery({ children }: { children: React.ReactNode }) {
  const g = useRef<HTMLDivElement>(null);
  const step = (d: number) => g.current?.scrollBy({ left: d * g.current.clientWidth, behavior: "smooth" });
  return (
    <>
      <div className="gallery" ref={g} tabIndex={0} onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }} aria-label="Photos">
        {children}
      </div>
      <div className="row" style={{ margin: "8px 0 16px" }}>
        <button className="b sm" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
        <button className="b sm" onClick={() => step(1)} aria-label="Next photo">›</button>
      </div>
    </>
  );
}

export function Calculator({ price, noi }: { price: number; noi: number }) {
  const [down, setDown] = useState(25);
  const [rate, setRate] = useState(7);
  const [yrs, setYrs] = useState(25);
  const loan = price * (1 - down / 100);
  const r = rate / 1200, n = yrs * 12;
  const pm = r ? (loan * r) / (1 - (1 + r) ** -n) : loan / n;
  const ds = pm * 12, cf = noi - ds, eq = price * (down / 100);
  const out: [string, string][] = [
    ["Loan amount", money(loan)],
    ["Monthly payment", money(pm)],
    ["Annual debt service", money(ds)],
    ["Annual cash flow", money(cf)],
    ["Cash-on-cash", eq ? ((cf / eq) * 100).toFixed(1) + "%" : "—"],
    ["DSCR", ds ? (noi / ds).toFixed(2) + "x" : "—"],
  ];
  return (
    <>
      <div className="fields">
        <label>Down payment %<input type="number" value={down} onChange={(e) => setDown(+e.target.value)} /></label>
        <label>Interest rate %<input type="number" step="0.125" value={rate} onChange={(e) => setRate(+e.target.value)} /></label>
        <label>Amortization (years)<input type="number" value={yrs} onChange={(e) => setYrs(+e.target.value || 1)} /></label>
      </div>
      <div className="kv" style={{ marginTop: 12 }}>{out.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
    </>
  );
}

export function MiniMap({ pt }: { pt: Pt }) {
  return <div style={{ height: 240, borderRadius: 8, overflow: "hidden" }}><MapView points={[pt]} zoom={10} /></div>;
}
