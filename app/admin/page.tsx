import Link from "next/link";
import { requireAdmin, hasAccess } from "@/lib/auth";
import { sql, type User } from "@/lib/db";
import { PLANS, AD_SLOTS, PARTNER_CATS, planName } from "@/lib/config";
import { money } from "@/lib/format";
import { addAd, addPartner, adminResetLink, deletePartner, markAdRequest, removeSamples, setComped, setListingStatus, setUserStatus, toggleAd, toggleFeatured } from "@/app/actions";
import { ActionForm } from "@/components/Forms";

export const dynamic = "force-dynamic";

const TABS = [["applications", "Applications"], ["listings", "Listings"], ["members", "Members"], ["ads", "Ads"], ["partners", "Partners"]] as const;
const d = (x: Date | string) => new Date(x).toLocaleDateString("en-US", { timeZone: "America/Chicago" });

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireAdmin();
  const tab = (await searchParams).tab || "applications";
  const users = (await sql()`select * from users order by created_at desc`) as unknown as User[];
  const listings = (await sql()`select l.id, l.title, l.type, l.city, l.county, l.price, l.status, l.featured, l.want_rehab, l.sample, l.created_at, u.name as owner, u.email as owner_email
    from listings l left join users u on u.id = l.owner_id order by (l.status = 'pending') desc, l.created_at desc`) as unknown as { id: number; title: string; type: string; city: string; county: string; price: string; status: string; featured: boolean; want_rehab: boolean; sample: boolean; created_at: Date; owner: string | null; owner_email: string | null }[];
  const adReqs = (await sql()`select * from ad_requests order by created_at desc`) as unknown as { id: number; company: string; contact: string; email: string; phone: string | null; slot: string; industry: string; notes: string | null; status: string; created_at: Date }[];
  const ads = (await sql()`select * from ads order by created_at desc`) as unknown as { id: number; slot: string; advertiser: string; headline: string; active: boolean }[];
  const partners = (await sql()`select * from partners order by category, name`) as unknown as { id: number; category: string; name: string; featured: boolean; sample: boolean }[];
  const [{ n: inq }] = (await sql()`select count(*)::int as n from inquiries where created_at > now() - interval '30 days'`) as unknown as { n: number }[];

  const pending = users.filter((u) => u.status === "pending");
  const active = users.filter((u) => u.role !== "admin" && hasAccess(u));
  const paying = active.filter((u) => !u.comped && (u.sub_status === "active" || u.sub_status === "trialing"));
  const mrr = paying.reduce((a, u) => a + (PLANS.find((p) => p.id === u.plan)?.price ?? 0), 0);
  const pendingL = listings.filter((l) => l.status === "pending");
  const newAds = adReqs.filter((a) => a.status === "new");
  const count: Record<string, number> = { applications: pending.length, listings: pendingL.length, ads: newAds.length };

  return (
    <main className="band">
      <div className="wrap">
        <h1>Admin console</h1>
        <div className="kv">
          <div><span>Active members</span><b>{active.length}</b></div>
          <div><span>Applications waiting</span><b>{pending.length}</b></div>
          <div><span>Live listings</span><b>{listings.filter((l) => l.status === "active").length}</b></div>
          <div><span>Listings to review</span><b>{pendingL.length}</b></div>
          <div><span>Membership revenue / mo</span><b>{money(mrr)}</b></div>
          <div><span>Inquiries, last 30 days</span><b>{inq}</b></div>
        </div>
        <nav className="tabs">
          {TABS.map(([k, t]) => (
            <Link key={k} href={`/admin?tab=${k}`} className={`chip ${tab === k ? "on" : ""}`}>{t}{count[k] ? ` (${count[k]})` : ""}</Link>
          ))}
        </nav>

        {tab === "applications" && (
          pending.length ? (
            <table className="stack">
              <thead><tr><th>Applicant</th><th>Type</th><th>Plan</th><th>Counties</th><th>Buying power</th><th>Looking for</th><th>Applied</th><th></th></tr></thead>
              <tbody>
                {pending.map((u) => (
                  <tr key={u.id}>
                    <td data-l="Applicant"><b>{u.name}</b><br /><span className="small">{u.email}</span>{u.phone && <><br /><span className="small">{u.phone}</span></>}</td>
                    <td data-l="Type">{u.member_type}</td>
                    <td data-l="Plan">{planName(u.plan)}</td>
                    <td data-l="Counties">{u.counties}</td>
                    <td data-l="Buying power">{u.buying_power}</td>
                    <td data-l="Looking for">{u.goal}</td>
                    <td data-l="Applied">{d(u.created_at)}</td>
                    <td data-l="Action"><div className="row">
                      <form action={setUserStatus.bind(null, u.id, "approved")}><button className="b p sm">Approve</button></form>
                      <form action={setUserStatus.bind(null, u.id, "declined")}><button className="b sm">Decline</button></form>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mute">No applications waiting.</p>
        )}

        {tab === "listings" && (
          <>
            <div className="row" style={{ marginBottom: 10 }}>
              <Link className="b d sm" href="/post">Add a listing</Link>
              {listings.some((l) => l.sample) && <form action={removeSamples}><button className="b sm">Remove all sample listings</button></form>}
            </div>
            <table className="stack">
              <thead><tr><th>Listing</th><th>Price</th><th>Submitted by</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {listings.map((l) => (
                  <tr key={l.id}>
                    <td data-l="Listing"><Link href={`/listings/${l.id}`}><b>{l.title}</b></Link><br /><span className="small mute">{l.type} · {l.city}, {l.county}</span>
                      {l.want_rehab && <><br /><span className="tag acc">Wants InvestPro estimate</span></>}{l.sample && <> <span className="tag">Sample</span></>}</td>
                    <td data-l="Price">{money(Number(l.price))}</td>
                    <td data-l="Submitted by">{l.owner ? <>{l.owner}<br /><span className="small">{l.owner_email}</span></> : "—"}</td>
                    <td data-l="Status"><span className={`tag ${l.status === "active" ? "ok" : l.status === "pending" ? "warn" : ""}`}>{l.status}</span>{l.featured && <> <span className="tag acc">Sponsored</span></>}</td>
                    <td data-l="Action"><div className="row">
                      {l.status !== "active" && <form action={setListingStatus.bind(null, l.id, "active")}><button className="b p sm">Publish</button></form>}
                      {l.status === "pending" && <form action={setListingStatus.bind(null, l.id, "rejected")}><button className="b sm">Reject</button></form>}
                      {l.status === "active" && <form action={toggleFeatured.bind(null, l.id)}><button className="b sm">{l.featured ? "Unsponsor" : "Sponsor"}</button></form>}
                      {l.status === "active" && <form action={setListingStatus.bind(null, l.id, "sold")}><button className="b sm">Sold</button></form>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === "members" && (
          <table className="stack">
            <thead><tr><th>Member</th><th>Type</th><th>Plan</th><th>Status</th><th>Billing</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td data-l="Member"><b>{u.name}</b><br /><span className="small">{u.email}</span></td>
                  <td data-l="Type">{u.role === "admin" ? "Admin" : u.member_type}</td>
                  <td data-l="Plan">{planName(u.plan)}</td>
                  <td data-l="Status"><span className={`tag ${u.status === "approved" ? "ok" : u.status === "pending" ? "warn" : "bad"}`}>{u.status}</span>{u.reset_requested_at && <><br /><span className="tag warn">Asked for password reset {d(u.reset_requested_at)}</span></>}</td>
                  <td data-l="Billing">{u.comped ? "Complimentary" : u.sub_status || "—"}</td>
                  <td data-l="Action">{u.role !== "admin" && (
                    <div className="row">
                      <form action={setComped.bind(null, u.id, !u.comped)}><button className="b sm">{u.comped ? "End free access" : "Give free access"}</button></form>
                      {u.status === "approved" ? <form action={setUserStatus.bind(null, u.id, "suspended")}><button className="b sm">Suspend</button></form>
                        : <form action={setUserStatus.bind(null, u.id, "approved")}><button className="b sm">Approve</button></form>}
                    </div>
                  )}
                  {u.id !== me.id && u.status !== "declined" && u.status !== "suspended" && (
                    <ActionForm action={adminResetLink.bind(null, u.id)} submit="Create password reset link" primary={false} />
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "ads" && (
          <>
            <h2>Advertiser requests</h2>
            {adReqs.length ? (
              <table className="stack">
                <thead><tr><th>Company</th><th>Contact</th><th>Placement</th><th>Notes</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {adReqs.map((a) => (
                    <tr key={a.id}>
                      <td data-l="Company"><b>{a.company}</b><br /><span className="small mute">{a.industry} · {d(a.created_at)}</span></td>
                      <td data-l="Contact">{a.contact}<br /><a className="small" href={`mailto:${a.email}`}>{a.email}</a>{a.phone && <><br /><span className="small">{a.phone}</span></>}</td>
                      <td data-l="Placement">{AD_SLOTS.find((s) => s.id === a.slot)?.name ?? "—"}</td>
                      <td data-l="Notes">{a.notes}</td>
                      <td data-l="Status"><span className={`tag ${a.status === "new" ? "warn" : a.status === "sold" ? "ok" : ""}`}>{a.status}</span></td>
                      <td data-l="Action"><div className="row">
                        <form action={markAdRequest.bind(null, a.id, "contacted")}><button className="b sm">Contacted</button></form>
                        <form action={markAdRequest.bind(null, a.id, "sold")}><button className="b sm">Sold</button></form>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="mute">No requests yet. Advertisers apply on the public Advertise page.</p>}
            <h2 style={{ marginTop: 28 }}>Running ads</h2>
            {ads.length ? (
              <table className="stack"><thead><tr><th>Slot</th><th>Advertiser</th><th>Headline</th><th>Status</th><th></th></tr></thead>
                <tbody>{ads.map((a) => (
                  <tr key={a.id}><td data-l="Slot">{a.slot}</td><td data-l="Advertiser">{a.advertiser}</td><td data-l="Headline">{a.headline}</td>
                    <td data-l="Status"><span className={`tag ${a.active ? "ok" : ""}`}>{a.active ? "live" : "paused"}</span></td>
                    <td data-l="Action"><form action={toggleAd.bind(null, a.id)}><button className="b sm">{a.active ? "Pause" : "Resume"}</button></form></td></tr>
                ))}</tbody></table>
            ) : <p className="mute">No paid ads yet. Until you add one, the slots show house ads for InvestPro Construction and for selling ad space.</p>}
            <h3 style={{ marginTop: 20 }}>Add an ad</h3>
            <ActionForm action={addAd} submit="Publish ad" className="stackf">
              <div className="fields">
                <label>Slot<select name="slot"><option value="banner">Search banner</option><option value="sidebar">Listing sidebar</option></select></label>
                <label>Advertiser<input name="advertiser" required /></label>
                <label className="wide">Headline<input name="headline" required /></label>
                <label className="wide">Body<input name="body" /></label>
                <label>Button label<input name="cta_label" placeholder="Learn more" /></label>
                <label>Button link<input name="cta_url" type="url" placeholder="https://" /></label>
              </div>
            </ActionForm>
          </>
        )}

        {tab === "partners" && (
          <>
            <table className="stack"><thead><tr><th>Company</th><th>Category</th><th></th></tr></thead>
              <tbody>{partners.map((p) => (
                <tr key={p.id}><td data-l="Company"><b>{p.name}</b>{p.featured && <> <span className="tag acc">Featured</span></>}{p.sample && <> <span className="tag">Sample</span></>}</td><td data-l="Category">{p.category}</td>
                  <td data-l="Action"><form action={deletePartner.bind(null, p.id)}><button className="b sm">Remove</button></form></td></tr>
              ))}</tbody></table>
            <h3 style={{ marginTop: 20 }}>Add a partner</h3>
            <ActionForm action={addPartner} submit="Add to directory" className="stackf">
              <div className="fields">
                <label>Company<input name="name" required /></label>
                <label>Category<select name="category">{PARTNER_CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label className="wide">Description<input name="description" /></label>
                <label>Website<input name="url" type="url" placeholder="https://" /></label>
                <label>Phone<input name="phone" type="tel" /></label>
              </div>
              <label className="check"><input type="checkbox" name="featured" /> Featured partner (top of category, highlighted)</label>
            </ActionForm>
          </>
        )}
      </div>
    </main>
  );
}
