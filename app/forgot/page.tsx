import Link from "next/link";
import { requestReset } from "@/app/actions";
import { ActionForm } from "@/components/Forms";

export const metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <h1>Reset your password</h1>
        <p>Enter the email on your membership and we will get you a one-time link to choose a new password.</p>
        <ActionForm action={requestReset} submit="Send reset link" className="stackf">
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        </ActionForm>
        <p><Link href="/login">Back to sign in</Link></p>
      </div>
    </main>
  );
}
