import { adRequest } from "@/app/actions";
import { ActionForm } from "@/components/Forms";
import { AD_SLOTS } from "@/lib/config";

export default function Advertise() {
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 980 }}>
        <h1>Advertise to Wisconsin's active investors</h1>
        <p className="mute" style={{ fontSize: 18 }}>Every member is a verified buyer or business owner, so your message reaches people who are closing deals.</p>
        <div className="plans" style={{ marginTop: 18 }}>
          {AD_SLOTS.map((a) => (
            <div className="plan" key={a.id}><h3>{a.name}</h3><div className="price" style={{ fontSize: 28 }}>{a.price}</div><p className="mute" style={{ flex: 1, margin: 0 }}>{a.d}</p></div>
          ))}
        </div>
        <h2 style={{ marginTop: 32 }}>Request ad space</h2>
        <ActionForm action={adRequest} submit="Send request" className="stackf">
          <div className="fields">
            <label>Company<input name="company" required /></label>
            <label>Your name<input name="contact" required /></label>
            <label>Email<input name="email" type="email" required /></label>
            <label>Phone<input name="phone" type="tel" /></label>
            <label>Placement<select name="slot">{AD_SLOTS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
            <label>Industry<select name="industry"><option>Lender</option><option>Contractor</option><option>Title / closing</option><option>Property management</option><option>Attorney</option><option>Insurance</option><option>Other</option></select></label>
            <label className="wide">Notes<textarea name="notes" rows={3} /></label>
          </div>
        </ActionForm>
      </div>
    </main>
  );
}
