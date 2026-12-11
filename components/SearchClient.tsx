"use client";
import { useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import type { Listing } from "@/lib/db";
import { COUNTIES, TYPES, TYPE_COLOR } from "@/lib/config";
import { capRate, rehabTotal } from "@/lib/listing";
import { saveSearch } from "@/app/actions";
import { ListingCard } from "./ListingCard";
import { MapView } from "./MapView";

export type Filters = { types: string[]; county: string; min: string; max: string; cap: string; beds: string; q: string; va: boolean; sort: string };
export const BLANK: Filters = { types: [], county: "", min: "", max: "", cap: "", beds: "", q: "", va: false, sort: "new" };

export function SearchClient({ listings, favs, banner }: { listings: Listing[]; favs: number[]; banner: React.ReactNode }) {
  const sp = useSearchParams();
  const initial = useMemo<Filters>(() => {
    try {
      return { ...BLANK, ...(JSON.parse(sp.get("f") || "{}") as Partial<Filters>) };
    } catch {
      return BLANK;
    }
  }, [sp]);
  const [F, setF] = useState<Filters>(initial);
  const [hl, setHl] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const set = (p: Partial<Filters>) => {
    setF({ ...F, ...p });
    setSaved(false);
  };
  const favSet = new Set(favs);

  const r = useMemo(() => {
    const q = F.q.trim().toLowerCase();
    const out = listings.filter(
      (l) =>
        (!F.types.length || F.types.includes(l.type)) &&
        (!F.county || l.county === F.county) &&
        (!F.min || l.price >= +F.min) &&
        (!F.max || l.price <= +F.max) &&
        (!F.cap || (capRate(l) || 0) >= +F.cap) &&
        (!F.beds || (l.beds || 0) >= +F.beds) &&
        (!F.va || rehabTotal(l) > 0) &&
        (!q || [l.title, l.city, l.county, l.description, l.motivation].join(" ").toLowerCase().includes(q)),
    );
    const sorts: Record<string, (a: Listing, b: Listing) => number> = {
      new: (a, b) => String(b.published_at).localeCompare(String(a.published_at)),
      lo: (a, b) => a.price - b.price,
      hi: (a, b) => b.price - a.price,
      cap: (a, b) => (capRate(b) || 0) - (capRate(a) || 0),
    };
    out.sort(sorts[F.sort] || sorts.new);
    return [...out.filter((l) => l.featured), ...out.filter((l) => !l.featured)];
  }, [F, listings]);

  const counties = [...new Set(listings.map((l) => l.county))].sort();
  const pts = useMemo(() => r.map((l) => ({ id: l.id, lat: l.lat!, lng: l.lng!, type: l.type, title: l.title, price: l.price })), [r]);

  return (
    <div className="wrap">
      <div className="filters">
        <label>Search<input value={F.q} onChange={(e) => set({ q: e.target.value })} placeholder="City, keyword, motivation" /></label>
        <label>County<select value={F.county} onChange={(e) => set({ county: e.target.value })}><option value="">All Wisconsin</option>{(counties.length ? counties : COUNTIES).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Min price<input type="number" inputMode="numeric" value={F.min} onChange={(e) => set({ min: e.target.value })} placeholder="$0" /></label>
        <label>Max price<input type="number" inputMode="numeric" value={F.max} onChange={(e) => set({ max: e.target.value })} placeholder="Any" /></label>
        <label>Min cap rate<select value={F.cap} onChange={(e) => set({ cap: e.target.value })}><option value="">Any</option>{[5, 6, 7, 8, 9].map((x) => <option key={x} value={x}>{x}%+</option>)}</select></label>
        <label>Beds<select value={F.beds} onChange={(e) => set({ beds: e.target.value })}><option value="">Any</option>{[1, 2, 3, 4].map((x) => <option key={x} value={x}>{x}+</option>)}</select></label>
        <label>Sort<select value={F.sort} onChange={(e) => set({ sort: e.target.value })}><option value="new">Newest</option><option value="lo">Price, low to high</option><option value="hi">Price, high to low</option><option value="cap">Highest cap rate</option></select></label>
      </div>
      <div className="chips">
        {TYPES.map((t) => (
          <button key={t} className={`chip ${F.types.includes(t) ? "on" : ""}`} onClick={() => set({ types: F.types.includes(t) ? F.types.filter((x) => x !== t) : [...F.types, t] })} aria-pressed={F.types.includes(t)}>
            <i className="dot" style={{ background: TYPE_COLOR[t] }} />{t}
          </button>
        ))}
        <button className={`chip ${F.va ? "on" : ""}`} onClick={() => set({ va: !F.va })} aria-pressed={F.va}>Value-add with InvestPro estimate</button>
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <b>{r.length} off-market {r.length === 1 ? "deal" : "deals"}</b>
        <button className="b sm" onClick={() => setF(BLANK)}>Clear filters</button>
        <form
          className="row"
          style={{ marginLeft: "auto" }}
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              await saveSearch(name, F);
              setSaved(true);
              setName("");
            });
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this search" required style={{ width: 200, marginTop: 0, minHeight: 36 }} aria-label="Search name" />
          <button className="b d sm" disabled={pending}>{saved ? "Saved ✓" : "Save search"}</button>
        </form>
      </div>
      <div className="split">
        <div className="results">
          {r.map((l, i) => (
            <FragmentWithAd key={l.id} ad={i === 3 ? banner : null}>
              <ListingCard l={l} fav={favSet.has(l.id)} onHover={setHl} />
            </FragmentWithAd>
          ))}
          {!r.length && <div className="empty">No deals match these filters. Try widening price or county.</div>}
          {r.length > 0 && r.length <= 3 && banner}
        </div>
        <div className="mapbox"><MapView points={pts} highlight={hl} /></div>
      </div>
    </div>
  );
}

function FragmentWithAd({ children, ad }: { children: React.ReactNode; ad: React.ReactNode }) {
  return (<>{children}{ad}</>);
}
