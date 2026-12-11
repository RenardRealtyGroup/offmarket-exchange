import { redirect } from "next/navigation";
import { getUser, hasAccess, stripeOn } from "@/lib/auth";
import { PLANS, BRAND } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Pending({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const u = await getUser();
  if (!u) redirect("/login");
  if (hasAccess(u)) redirect("/search");
  const { paid } = await searchParams;
  const plan = PLANS.find((p) => p.id === u.plan) ?? PLANS[1];
  const approved = u.status === "approved";
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 680 }}>
        {approved ? <span className="tag ok">Approved</span> : <span className="tag warn">Under review</span>}
        {approved ? (
          <>
            <h1 style={{ marginTop: 12 }}>You're approved, {u.name.split(" ")[0]}.</h1>
            {paid ? (
              <p>Thanks for your payment. Stripe is confirming it now; refresh this page in a few seconds to get in.</p>
            ) : (
              <p>Start your membership to unlock every off-market listing.</p>
            )}
            <form action="/api/stripe/checkout" method="post" className="panel stackf">
              <label>Plan
                <select name="plan" defaultValue={plan.id}>{PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} · ${p.price}/mo</option>)}</select>
              </label>
              {stripeOn() ? <button className="b p">Continue to secure payment</button> : <p className="mute" style={{ margin: 0 }}>Online payment isn't switched on yet. We'll activate your account directly.</p>}
            </form>
          </>
        ) : (
          <>
            <h1 style={{ marginTop: 12 }}>Thanks, {u.name.split(" ")[0]}. Your application is in.</h1>
            <p>Renard Realty Group reviews every member by hand, usually within one business day. Sign back in after you hear from us at <b>{u.email}</b> to start your <b>{plan.name}</b> membership (${plan.price}/mo).</p>
            <p className="mute">Questions? Call {BRAND.phone}.</p>
          </>
        )}
      </div>
    </main>
  );
}
