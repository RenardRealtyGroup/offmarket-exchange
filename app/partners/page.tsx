import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { sql } from "@/lib/db";
import { PARTNER_CATS } from "@/lib/config";

export const dynamic = "force-dynamic";

type P = { id: number; category: string; name: string; description: string | null; url: string | null; phone: string | null; featured: boolean };

export default async function Partners() {
  await requireMember();
  const ps = (await sql()`select * from partners order by featured desc, name`) as unknown as P[];
  const cats = PARTNER_CATS.filter((c) => ps.some((p) => p.category === c));
  return (
    <main className="band">
      <div className="wrap">
        <h1>Partner directory</h1>
        <p className="mute">Vendors who help members close: lenders, contractors, title, management and more. Directory spots are paid placements.</p>
        {cats.map((c) => (
          <section key={c} style={{ marginTop: 24 }}>
            <h2>{c}</h2>
            <div className="cards">
              {ps.filter((p) => p.category === c).map((p) => (
                <div key={p.id} className="panel" style={p.featured ? { borderColor: "var(--acc)", borderWidth: 2 } : undefined}>
                  {p.featured && <span className="tag acc">Featured partner</span>}
                  <h3 style={{ marginTop: 6 }}>{p.name}</h3>
                  {p.description && <p className="mute" style={{ margin: "0 0 10px" }}>{p.description}</p>}
                  <div className="row">
                    {p.url && <a className="b sm" href={p.url} target="_blank" rel="noopener sponsored">Website</a>}
                    {p.phone && <span className="small">{p.phone}</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
        <div className="panel row" style={{ marginTop: 32, justifyContent: "space-between" }}>
          <div><h3>Want your company here?</h3><p className="mute" style={{ margin: 0 }}>Reach active Wisconsin investors and business owners.</p></div>
          <Link className="b p" href="/advertise">See ad options</Link>
        </div>
      </div>
    </main>
  );
}
