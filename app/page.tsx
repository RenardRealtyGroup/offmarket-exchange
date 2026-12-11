import Link from "next/link";
import { redirect } from "next/navigation";
import { sql, ensureSchema } from "@/lib/db";
import { getUser, hasAccess } from "@/lib/auth";
import { Plans } from "@/components/Plans";
import { HeroMap } from "@/components/HeroMap";

export const dynamic = "force-dynamic";

export default async function Home() {
  let pts: { lat: number; lng: number; type: string }[] = [];
  let n = 0;
  try {
    if (hasAccess(await getUser())) redirect("/search");
    await ensureSchema();
    // Only rough locations on the public page; details stay members-only.
    pts = (await sql()`select round(lat::numeric, 1)::float as lat, round(lng::numeric, 1)::float as lng, type from listings where status = 'active' and lat is not null`) as unknown as typeof pts;
    n = pts.length;
  } catch (e) {
    if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  }
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <div>
            <span className="tag acc">Members only · Wisconsin</span>
            <h1 style={{ marginTop: 14 }}>Off-market deals for Wisconsin investors and business owners.</h1>
            <p>{n ? `${n} private listings are live right now. ` : ""}Every member is verified, every deal is off the public market, and value-add listings come with an InvestPro Construction rehab estimate.</p>
            <div className="row">
              <Link className="b p" href="/apply">Apply for membership</Link>
              <Link className="b" href="/login">Member sign in</Link>
            </div>
          </div>
          <HeroMap points={pts.map((p) => ({ ...p, id: -1, title: "Off-market listing", price: 0 }))} />
        </div>
      </section>
      <section className="band" id="how">
        <div className="wrap">
          <h2>How membership works</h2>
          <div className="cards">
            {[
              ["Apply", "Tell us whether you buy, sell or both, your target counties and your buying power."],
              ["Get verified", "Renard Realty Group reviews every application, usually within one business day."],
              ["See the deals", "Search on the map, filter by cap rate or county, and save searches."],
              ["Close quietly", "Message sellers directly and get a rehab bid from InvestPro Construction."],
            ].map(([t, d], i) => (
              <div className="panel" key={t}><h3>{i + 1}. {t}</h3><p className="mute" style={{ margin: 0 }}>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
      <section className="band" id="plans" style={{ background: "var(--panel)" }}>
        <div className="wrap"><h2>Choose a membership</h2><Plans /></div>
      </section>
      <section className="band">
        <div className="wrap row" style={{ justifyContent: "space-between", gap: 18 }}>
          <div>
            <h2>Lenders, contractors and title companies</h2>
            <p className="mute" style={{ margin: 0 }}>Reach verified Wisconsin buyers with banner, sidebar, sponsored listing and directory placements.</p>
          </div>
          <Link className="b d" href="/advertise">Advertise with us</Link>
        </div>
      </section>
    </main>
  );
}
