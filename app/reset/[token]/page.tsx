import Link from "next/link";
import { resetPassword } from "@/app/actions";
import { ActionForm } from "@/components/Forms";
import { findReset } from "@/lib/reset";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await findReset(token);
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <h1>Choose a new password</h1>
        {r ? (
          <>
            <p>For <b style={{ overflowWrap: "anywhere" }}>{r.email}</b>. This link works once.</p>
            <ActionForm action={resetPassword.bind(null, token)} submit="Save new password" className="stackf">
              <label>New password<input name="next" type="password" required minLength={10} autoComplete="new-password" /></label>
              <label>New password again<input name="again" type="password" required minLength={10} autoComplete="new-password" /></label>
            </ActionForm>
          </>
        ) : (
          <>
            <p className="msg err" role="alert">This reset link has expired or was already used.</p>
            <p><Link href="/forgot">Ask for a new link</Link> or <Link href="/login">go back to sign in</Link>.</p>
          </>
        )}
      </div>
    </main>
  );
}
