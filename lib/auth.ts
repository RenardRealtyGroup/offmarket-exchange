import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, type User } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

/** Env values pasted from chat can carry spaces, quotes or backticks around them. */
const clean = (v: string | undefined) => v?.trim().replace(/^[`'"]+|[`'"]+$/g, "").trim();

export const stripeOn = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** Approved and paid (or comped, or billing not switched on yet). Admins always. */
export function hasAccess(u: User | null): boolean {
  if (!u) return false;
  if (u.role === "admin") return true;
  if (u.status !== "approved") return false;
  return u.comped || !stripeOn() || u.sub_status === "active" || u.sub_status === "trialing";
}

export async function getUser(): Promise<User | null> {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  await ensureSchema();
  const rows = (await sql()`select * from users where id = ${s.uid}`) as unknown as User[];
  const u = rows[0];
  if (!u || u.status === "declined" || u.status === "suspended") return null;
  return u;
}

/** Signed in, approved and paid. Otherwise sends the person to the right step. */
export async function requireMember(): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (!hasAccess(u)) redirect("/pending");
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireMember();
  if (u.role !== "admin") redirect("/search");
  return u;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

/** Verifies credentials. While no admin exists, ADMIN_EMAIL / ADMIN_PASSWORD creates Shane's admin account. */
export async function checkLogin(email: string, pw: string): Promise<User | null> {
  await ensureSchema();
  let password = pw;
  const em = email.trim().toLowerCase();
  const admins = (await sql()`select count(*)::int as n from users where role = 'admin'`) as unknown as { n: number }[];
  if (admins[0].n === 0) {
    const ae = clean(process.env.ADMIN_EMAIL)?.toLowerCase();
    const ap = clean(process.env.ADMIN_PASSWORD);
    if (ae && ap && em === ae && clean(password) === ap) {
      const hash = await hashPassword(ap);
      await sql()`insert into users (email, name, password_hash, role, status, approved_at)
        values (${ae}, ${"Shane Renard"}, ${hash}, 'admin', 'approved', now())
        on conflict (email) do update set role = 'admin', status = 'approved', password_hash = ${hash}`;
      password = ap;
    }
  }
  const rows = (await sql()`select * from users where email = ${em}`) as unknown as (User & { password_hash: string })[];
  const u = rows[0];
  if (!u || u.status === "declined" || u.status === "suspended") return null;
  return (await bcrypt.compare(password, u.password_hash)) ? u : null;
}

/** While no admin exists yet, explains why the first admin sign-in failed. Returns null once an admin exists. */
export async function adminSetupHint(email: string): Promise<string | null> {
  const admins = (await sql()`select count(*)::int as n from users where role = 'admin'`) as unknown as { n: number }[];
  if (admins[0].n > 0) return null;
  const ae = clean(process.env.ADMIN_EMAIL)?.toLowerCase();
  const ap = clean(process.env.ADMIN_PASSWORD);
  if (!ae || !ap) return "Setup isn't finished: ADMIN_EMAIL and ADMIN_PASSWORD aren't in this deployment. Add them in Vercel (Settings > Environment Variables, tick Production and Preview), then redeploy.";
  if (email.trim().toLowerCase() !== ae) return `The first admin sign-in must use the ADMIN_EMAIL set in Vercel, which starts with "${ae.slice(0, 3)}".`;
  return "The email is right but the password doesn't match ADMIN_PASSWORD in Vercel. Check for a typo or extra space there, then redeploy.";
}
