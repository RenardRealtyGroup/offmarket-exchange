import Link from "next/link";
import type { Listing } from "@/lib/db";
import { TYPE_COLOR } from "@/lib/config";
import { money, short } from "@/lib/format";
import { capRate, rehabTotal } from "@/lib/listing";
import { Art } from "./Art";
import { FavButton } from "./FavButton";

export function ListingCard({ l, fav, onHover }: { l: Listing; fav: boolean; onHover?: (id: number | null) => void }) {
  const c = capRate(l);
  return (
    <Link
      href={`/listings/${l.id}`}
      className={`lc ${l.featured ? "spons" : ""}`}
      data-id={l.id}
      onMouseEnter={onHover ? () => onHover(l.id) : undefined}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
    >
      <div className="ph">
        {l.photos?.[0] ? <img src={l.photos[0]} alt="" loading="lazy" /> : <Art type={l.type} seed={l.id} />}
        <span className="tag" style={{ background: TYPE_COLOR[l.type], color: "#fff" }}>{l.type}</span>
        <FavButton id={l.id} on={fav} />
      </div>
      <div className="bd">
        {l.featured && <span className="tag acc" style={{ float: "right" }}>Sponsored</span>}
        <div className="pr">{money(l.price)}</div>
        <div style={{ fontWeight: 600 }}>{l.title}</div>
        <div className="mute small">{l.city}, {l.county} County</div>
        <div className="facts">
          {l.units ? <span><b>{l.units}</b> units</span> : null}
          {l.beds && !l.units ? <><span><b>{l.beds}</b> bd</span><span><b>{l.baths ?? "—"}</b> ba</span></> : null}
          {l.sqft ? <span><b>{l.sqft.toLocaleString()}</b> sf</span> : null}
          {l.lot_acres ? <span><b>{l.lot_acres}</b> ac</span> : null}
          {c ? <span><b>{c.toFixed(1)}%</b> cap</span> : null}
          {l.sde ? <span><b>{short(l.sde)}</b> SDE</span> : null}
          {rehabTotal(l) ? <span className="tag acc">Rehab est.</span> : null}
        </div>
      </div>
    </Link>
  );
}
