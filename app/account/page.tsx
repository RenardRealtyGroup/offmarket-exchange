import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { changePassword } from "@/app/actions";
import { ActionForm } from "@/components/Forms";
import { planName } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function Account() {
  const u = await getUser();
  if (!u) redirect("/login");
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 640 }}>
        <h1>Account</h1>
        <div className="kv">
          <div><span>Name</span><b>{u.name}</b></div>
          <div><span>Email</span><b style={{ fontSize: 16, overflowWrap: "anywhere" }}>{u.email}</b></div>
          <div><span>Plan</span><b>{u.role === "admin" ? "Admin" : planName(u.plan)}</b></div>
          <div><span>Billing</span><b>{u.comped ? "Complimentary" : u.sub_status || "Not started"}</b></div>
        </div>
        {u.stripe_customer_id && (
          <form action="/api/stripe/portal" method="post" style={{ marginTop: 16 }}><button className="b">Manage billing</button></form>
        )}
        <h2 style={{ marginTop: 32 }}>Change password</h2>
        <ActionForm action={changePassword} submit="Change password" className="stackf">
          <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
          <label>New password<input name="next" type="password" required minLength={10} autoComplete="new-password" /></label>
        </ActionForm>
      </div>
    </main>
  );
}
