import Link from "next/link";
import { login } from "@/app/actions";
import { ActionForm } from "@/components/Forms";

export default function LoginPage() {
  return (
    <main className="band">
      <div className="wrap" style={{ maxWidth: 460 }}>
        <h1>Member sign in</h1>
        <ActionForm action={login} submit="Sign in" className="stackf">
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        </ActionForm>
        <p>Not a member yet? <Link href="/apply">Apply for membership</Link>.</p>
        <p><Link href="/forgot">Forgot your password?</Link></p>
      </div>
    </main>
  );
}
