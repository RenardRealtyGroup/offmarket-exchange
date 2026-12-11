import Link from "next/link";
import { sql } from "@/lib/db";

type Ad = { id: number; advertiser: string; headline: string; body: string | null; cta_label: string | null; cta_url: string | null };

/** Paid placement. Shows a live ad for the slot, or a house ad selling the space. */
export async function AdBox({ slot }: { slot: "banner" | "sidebar" }) {
  const ads = (await sql()`select * from ads where slot = ${slot} and active = true order by random() limit 1`) as unknown as Ad[];
  const a = ads[0];
  if (a)
    return (
      <aside className="ad" aria-label="Advertisement">
        <span className="k">Sponsored · {a.advertiser}</span>
        <h3 style={{ margin: 0 }}>{a.headline}</h3>
        {a.body && <p className="mute" style={{ margin: 0 }}>{a.body}</p>}
        {a.cta_url && <a className="b d sm" href={a.cta_url} target="_blank" rel="noopener sponsored" style={{ alignSelf: "start" }}>{a.cta_label || "Learn more"}</a>}
      </aside>
    );
  if (slot === "banner")
    return (
      <aside className="ad" aria-label="Advertisement">
        <span className="k">Sponsored · InvestPro Construction</span>
        <h3 style={{ margin: 0 }}>Closing on a value-add deal? Get a rehab bid in 48 hours.</h3>
        <p className="mute" style={{ margin: 0 }}>InvestPro Construction walks the property, prices the work and can start right after closing.</p>
        <Link className="b d sm" href="/partners" style={{ alignSelf: "start" }}>See partner details</Link>
      </aside>
    );
  return (
    <aside className="ad" aria-label="Advertisement">
      <span className="k">Ad space available</span>
      <b>Lenders, title and insurance: put your company here.</b>
      <span className="small mute">This box appears beside every listing, seen by verified Wisconsin buyers.</span>
      <Link className="b sm" href="/advertise" style={{ alignSelf: "start" }}>Advertise here</Link>
    </aside>
  );
}
