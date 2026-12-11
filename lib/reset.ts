import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { sql, ensureSchema } from "./db";
import { BRAND } from "./config";

export const EMAIL_LINK_MINUTES = 60; // links a member asks for by email
export const ADMIN_LINK_HOURS = 24; // links Shane creates in Admin and sends himself

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Reset emails go out through Resend once both variables are set. Until then requests wait in Admin > Members. */
export const emailOn = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

async function siteUrl() {
  const fixed = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (fixed) return fixed;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
  return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "localhost:3000"}`;
}

/** Makes a one-time link. Only a hash of the token is stored, so the link can't be rebuilt from the database. */
export async function createResetLink(userId: number, minutes: number, source: "member" | "admin") {
  await ensureSchema();
  const token = randomBytes(32).toString("base64url");
  await sql()`insert into password_resets (user_id, token_hash, source, expires_at)
    values (${userId}, ${hash(token)}, ${source}, now() + make_interval(mins => ${minutes}))`;
  return `${await siteUrl()}/reset/${token}`;
}

/** The account a link belongs to, or null if the link is unknown, used or expired. */
export async function findReset(token: string) {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  await ensureSchema();
  const rows = (await sql()`select r.id, r.user_id, u.email, u.name, u.role
    from password_resets r join users u on u.id = r.user_id
    where r.token_hash = ${hash(token)} and r.used_at is null and r.expires_at > now()
      and u.status not in ('declined', 'suspended')`) as unknown as { id: number; user_id: number; email: string; name: string; role: "admin" | "member" }[];
  return rows[0] ?? null;
}

/** True when this account already got a link in the last two minutes (stops repeat clicks from flooding an inbox). */
export async function recentlyRequested(userId: number) {
  const rows = await sql()`select 1 from password_resets where user_id = ${userId} and source = 'member' and created_at > now() - interval '2 minutes' limit 1`;
  return rows.length > 0;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function sendResetEmail(to: string, name: string, link: string): Promise<boolean> {
  const first = name.trim().split(/\s+/)[0] || "there";
  const text = `Hi ${first},\n\nUse this link to choose a new password for ${BRAND.name}. It works once and expires in ${EMAIL_LINK_MINUTES} minutes.\n\n${link}\n\nIf you didn't ask for this, ignore this email and your password stays the same.\n\n${BRAND.owners}\n${BRAND.phone}`;
  const html = `<p>Hi ${esc(first)},</p><p>Use this link to choose a new password for ${esc(BRAND.name)}. It works once and expires in ${EMAIL_LINK_MINUTES} minutes.</p><p><a href="${esc(link)}">Choose a new password</a></p><p>If you didn't ask for this, ignore this email and your password stays the same.</p><p>${esc(BRAND.owners)}<br>${esc(BRAND.phone)}</p>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject: `Reset your ${BRAND.name} password`, text, html }),
    });
    if (!res.ok) console.error("Reset email failed", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Reset email failed", e);
    return false;
  }
}
