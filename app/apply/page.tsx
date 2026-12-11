import Link from "next/link";
import { apply } from "@/app/actions";
import { ActionForm } from "@/components/Forms";
import { Plans } from "@/components/Plans";

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  const typeform = process.env.NEXT_PUBLIC_TYPEFORM_URL;
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 940 }}>
        <h1>Apply for membership</h1>
        <p className="mute">The Off-Market Exchange is limited to verified investors and business owners. Renard Realty Group reviews every application before any listing is visible to you.</p>
        {typeform && <p><a className="b d" href={typeform} target="_blank" rel="noopener">Prefer a guided form? Apply with Typeform</a></p>}
        <ActionForm action={apply} submit="Submit application" className="stackf">
          <div className="fields">
            <label>Full name<input name="name" required autoComplete="name" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <label>Phone<input name="phone" type="tel" autoComplete="tel" /></label>
            <label>Create a password<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
            <label>I am a<select name="member_type"><option>Investor</option><option>Business owner</option><option>Investor and seller</option><option>Licensed agent or broker</option></select></label>
            <label>Buying power<select name="buying_power" defaultValue="$250k–$1M"><option>Under $250k</option><option>$250k–$1M</option><option>$1M–$5M</option><option>$5M+</option><option>Seller only</option></select></label>
            <label className="wide">Counties of interest<input name="counties" placeholder="e.g. Brown, Outagamie, Dane" /></label>
            <label className="wide">What are you looking for?<textarea name="goal" rows={3} placeholder="Asset types, deal size, timeline" /></label>
          </div>
          <h2 style={{ marginTop: 10 }}>Membership plan</h2>
          <Plans pick current={plan} />
          <label className="check"><input type="checkbox" name="confidential" required /> I agree to keep listing details confidential and not post them on public sites.</label>
        </ActionForm>
        <p>Already applied? <Link href="/login">Sign in</Link>.</p>
      </div>
    </main>
  );
}
