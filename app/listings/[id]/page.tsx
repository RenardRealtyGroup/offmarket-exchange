import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { sql, normListing } from "@/lib/db";
import { TYPE_COLOR } from "@/lib/config";
import { money } from "@/lib/format";
import { capRate, rehabTotal } from "@/lib/listing";
import { contactLister, requestRehab, saveRehab, setListingStatus, toggleFeatured } from "@/app/actions";
import { ActionForm } from "@/components/Forms";
import { Art } from "@/components/Art";
import { FavButton } from "@/components/FavButton";
import { AdBox } from "@/components/AdBox";
import { Calculator, Gallery, MiniMap } from "@/components/ListingParts";

export const dynamic = "force-dynamic";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireMember();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const rows = (await sql()`select * from listings where id = ${id}`) as unknown as Record<string, unknown>[];
  if (!rows[0]) notFound();
  const l = normListing(rows[0]);
  const admin = u.role === "admin";
  if (l.status !== "active" && !admin && l.owner_id !== u.id) notFound();
  const fav = (await sql()`select 1 from favorites where user_id = ${u.id} and listing_id = ${id}`).length > 0;
  const c = capRate(l), rt = rehabTotal(l);
  const facts = [
    ["Asset type", l.type],
    ["Location", `${l.city}, ${l.county} Co.`],
    l.address && ["Address", l.address],
    l.units && ["Units", l.units],
    l.beds && ["Beds / baths", `${l.beds} / ${l.baths ?? "—"}`],
    l.sqft && ["Building size", l.sqft.toLocaleString() + " sf"],
    l.lot_acres && ["Land", l.lot_acres + " acres"],
    l.year_built && ["Year built", l.year_built],
    l.sqft && ["Price / sf", money(l.price / l.sqft)],
    l.units && ["Price / unit", money(l.price / l.units)],
    l.seller_type && ["Seller", l.seller_type],
  ].filter(Boolean) as [string, string | number][];
  const fin = [
    l.gross && ["Gross income", money(l.gross)],
    l.noi && ["Net operating income", money(l.noi)],
    c && ["Cap rate", c.toFixed(2) + "%"],
    l.occupancy != null && ["Occupancy", l.occupancy + "%"],
    l.gross && ["Gross rent multiplier", (l.price / l.gross).toFixed(1) + "x"],
    l.revenue && ["Annual revenue", money(l.revenue)],
    l.sde && ["Seller's discretionary earnings", money(l.sde)],
    l.sde && ["Price / SDE", (l.price / l.sde).toFixed(1) + "x"],
  ].filter(Boolean) as [string, string][];
  const maxR = Math.max(1, ...l.rehab.map((x) => Number(x[1])));
  return (
    <main className="band" style={{ paddingTop: 18 }}>
      <div className="wrap">
        <p><Link href="/search">← Back to search</Link></p>
        {l.status !== "active" && <p className="msg">This listing is <b>{l.status}</b> and not visible to members.</p>}
        <div className="detail">
          <div>
            <Gallery>
              {l.photos.length ? l.photos.map((p) => <div key={p}><img src={p} alt={l.title} /></div>) : [0, 1, 2].map((v) => <div key={v}><Art type={l.type} seed={l.id} v={v} /></div>)}
            </Gallery>
            <div className="row">
              <span className="tag" style={{ background: TYPE_COLOR[l.type], color: "#fff" }}>{l.type}</span>
              {l.featured && <span className="tag acc">Sponsored</span>}
              {l.sample && <span className="tag">Sample listing</span>}
            </div>
            <h1 style={{ marginTop: 10 }}>{l.title}</h1>
            <div style={{ fontSize: 34, fontWeight: 700 }}>{money(l.price)}</div>
            <p className="mute">{l.city}, {l.county} County, Wisconsin</p>
            {l.description && <p style={{ whiteSpace: "pre-wrap" }}>{l.description}</p>}
            {l.motivation && <div className="notice"><b>Seller motivation:</b> {l.motivation}</div>}

            <h2 style={{ marginTop: 28 }}>Property facts</h2>
            <div className="kv">{facts.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>

            {fin.length > 0 && (
              <>
                <h2 style={{ marginTop: 28 }}>Financials</h2>
                <div className="kv">{fin.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
                <p className="small mute">Seller-provided figures. Verify during due diligence.</p>
              </>
            )}

            {rt > 0 ? (
              <>
                <h2 style={{ marginTop: 28 }}>InvestPro Construction rehab estimate: {money(rt)}</h2>
                <div className="bars">
                  {l.rehab.map(([k, v]) => (
                    <div className="r" key={k}><span>{k}</span><div className="bar" style={{ width: `${((Number(v) / maxR) * 100).toFixed(0)}%` }} /><span>{money(Number(v))}</span></div>
                  ))}
                </div>
                {l.arv && (
                  <div className="kv" style={{ marginTop: 14 }}>
                    <div><span>Purchase + rehab</span><b>{money(l.price + rt)}</b></div>
                    <div><span>After-repair value</span><b>{money(l.arv)}</b></div>
                    <div><span>Equity spread</span><b style={{ color: "var(--good)" }}>{money(l.arv - l.price - rt)}</b></div>
                    <div><span>All-in vs. ARV</span><b>{(((l.price + rt) / l.arv) * 100).toFixed(0)}%</b></div>
                  </div>
                )}
                <p className="small mute">Preliminary estimate before a walkthrough. Final pricing after InvestPro inspects the property.</p>
              </>
            ) : null}
            <div className="panel" style={{ marginTop: 20 }}>
              <h3>{rt ? "Want a firm number?" : "Need a rehab number?"}</h3>
              <p className="mute" style={{ marginTop: 0 }}>InvestPro Construction can walk this property and price the work before you make an offer.</p>
              <ActionForm action={requestRehab.bind(null, l.id)} submit="Request a walkthrough" primary={false}>
                <label>Anything we should know? (optional)<input name="note" /></label>
              </ActionForm>
            </div>

            {l.noi ? (
              <>
                <h2 style={{ marginTop: 28 }}>Financing calculator</h2>
                <Calculator price={l.price} noi={l.noi} />
              </>
            ) : null}

            {admin && (
              <div className="panel" style={{ marginTop: 28 }}>
                <h2>Admin</h2>
                <div className="row" style={{ marginBottom: 12 }}>
                  <form action={toggleFeatured.bind(null, l.id)}><button className="b sm">{l.featured ? "Remove sponsored" : "Make sponsored"}</button></form>
                  {l.status !== "active" && <form action={setListingStatus.bind(null, l.id, "active")}><button className="b p sm">Publish</button></form>}
                  {l.status === "active" && <form action={setListingStatus.bind(null, l.id, "sold")}><button className="b sm">Mark sold</button></form>}
                  {l.status === "active" && <form action={setListingStatus.bind(null, l.id, "withdrawn")}><button className="b sm">Withdraw</button></form>}
                </div>
                <h3>InvestPro rehab estimate</h3>
                <ActionForm action={saveRehab.bind(null, l.id)} submit="Save estimate" primary={false} className="stackf">
                  <label>One line item per line: description, amount<textarea name="rehab" rows={5} defaultValue={l.rehab.map(([k, v]) => `${k}, ${v}`).join("\n")} /></label>
                  <label>After-repair value<input name="arv" type="number" defaultValue={l.arv ?? ""} /></label>
                </ActionForm>
              </div>
            )}
          </div>
          <aside className="side">
            <div className="panel">
              <h3>Contact the seller</h3>
              <ActionForm action={contactLister.bind(null, l.id)} submit="Send message" className="stackf">
                <label>Message<textarea name="message" rows={4} required defaultValue={`I'm interested in "${l.title}". Is it still available, and can we set up a showing?`} /></label>
                <label className="check"><input type="checkbox" name="pof" /> I can provide proof of funds</label>
              </ActionForm>
              <p className="small mute">Your name, email and phone go to the seller with your message.</p>
            </div>
            <FavButton id={l.id} on={fav} big />
            <AdBox slot="sidebar" />
            {l.lat && l.lng ? <MiniMap pt={{ id: -1, lat: l.lat, lng: l.lng, type: l.type, title: l.title, price: l.price }} /> : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
