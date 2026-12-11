import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

type Row = { id: number; listing_id: number; title: string; kind: string; message: string; pof: boolean; created_at: Date; name: string; email: string; phone: string | null; mine: boolean };

export default async function Messages() {
  const u = await requireMember();
  const admin = u.role === "admin";
  const rows = (await sql()`
    select i.id, i.listing_id, l.title, i.kind, i.message, i.pof, i.created_at, f.name, f.email, f.phone, (i.from_id = ${u.id}) as mine
    from inquiries i join listings l on l.id = i.listing_id join users f on f.id = i.from_id
    where ${admin} or i.from_id = ${u.id} or (l.owner_id = ${u.id} and i.kind = 'lister')
    order by i.created_at desc limit 500`) as unknown as Row[];
  const received = rows.filter((r) => !r.mine);
  const sent = rows.filter((r) => r.mine);
  const table = (list: Row[], showFrom: boolean) => (
    <table className="stack">
      <thead><tr><th>Date</th>{showFrom && <th>From</th>}<th>Listing</th><th>Type</th><th>Message</th></tr></thead>
      <tbody>
        {list.map((r) => (
          <tr key={r.id}>
            <td data-l="Date">{new Date(r.created_at).toLocaleDateString("en-US", { timeZone: "America/Chicago" })}</td>
            {showFrom && <td data-l="From"><b>{r.name}</b><br /><a href={`mailto:${r.email}`}>{r.email}</a>{r.phone && <><br />{r.phone}</>}</td>}
            <td data-l="Listing"><Link href={`/listings/${r.listing_id}`}>{r.title}</Link></td>
            <td data-l="Type">{r.kind === "rehab" ? <span className="tag acc">InvestPro estimate</span> : "Seller inquiry"}{r.pof && <> <span className="tag ok">Proof of funds</span></>}</td>
            <td data-l="Message" style={{ whiteSpace: "pre-wrap" }}>{r.message}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <main className="band">
      <div className="wrap">
        <h1>Messages</h1>
        <h2>{admin ? "All inquiries" : "Inquiries on your listings"}</h2>
        {received.length ? table(received, true) : <p className="mute">No inquiries yet.</p>}
        <h2 style={{ marginTop: 32 }}>Messages you sent</h2>
        {sent.length ? table(sent, false) : <p className="mute">Contact a seller from any listing page.</p>}
      </div>
    </main>
  );
}
