import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, type User } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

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
export async function checkLogin(email: string, password: string): Promise<User | null> {
  await ensureSchema();
  const em = email.trim().toLowerCase();
  const admins = (await sql()`select count(*)::int as n from users where role = 'admin'`) as unknown as { n: number }[];
  if (admins[0].n === 0) {
    const ae = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const ap = process.env.ADMIN_PASSWORD;
    if (ae && ap && em === ae && password === ap) {
      const hash = await hashPassword(ap);
      await sql()`insert into users (email, name, password_hash, role, status, approved_at)
        values (${ae}, ${"Shane Renard"}, ${hash}, 'admin', 'approved', now())
        on conflict (email) do update set role = 'admin', status = 'approved', password_hash = ${hash}`;
    }
  }
  const rows = (await sql()`select * from users where email = ${em}`) as unknown as (User & { password_hash: string })[];
  const u = rows[0];
  if (!u || u.status === "declined" || u.status === "suspended") return null;
  return (await bcrypt.compare(password, u.password_hash)) ? u : null;
}
