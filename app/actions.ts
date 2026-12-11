"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminSetupHint, checkLogin, hashPassword, getUser, requireAdmin, requireMember } from "@/lib/auth";
import { sql, ensureSchema, type User } from "@/lib/db";
import { SESSION_COOKIE, cookieOptions, signSession } from "@/lib/session";
import { AD_SLOTS, BRAND, COUNTIES, PARTNER_CATS, PLANS, TYPES } from "@/lib/config";
import { num } from "@/lib/format";
import { ADMIN_LINK_HOURS, EMAIL_LINK_MINUTES, createResetLink, emailOn, findReset, recentlyRequested, sendResetEmail } from "@/lib/reset";

export type FormState = { error?: string; ok?: string; values?: Record<string, string> } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const keep = (f: FormData, ...names: string[]) => Object.fromEntries(names.map((n) => [n, String(f.get(n) ?? "")]));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function startSession(u: Pick<User, "id" | "role" | "name">) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession({ uid: u.id, role: u.role, name: u.name }), cookieOptions);
}

// ---------- Accounts ----------

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email");
  const password = String(form.get("password") || "");
  if (!email || !password) return { error: "Enter your email and password.", values: keep(form, "email") };
  const u = await checkLogin(email, password);
  if (!u) return { error: (await adminSetupHint(email)) ?? "That email and password don't match an active membership.", values: keep(form, "email") };
  await startSession(u);
  redirect("/search");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/");
}

export async function apply(_: FormState, form: FormData): Promise<FormState> {
  const fields = ["name", "email", "phone", "member_type", "counties", "buying_power", "goal", "plan"];
  const v = keep(form, ...fields);
  const name = str(form, "name");
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") || "");
  const plan = PLANS.some((p) => p.id === v.plan) ? v.plan : "pro";
  if (!name || !EMAIL.test(email)) return { error: "Enter your name and a valid email.", values: v };
  if (password.length < 10) return { error: "Choose a password of at least 10 characters.", values: v };
  if (!form.get("confidential")) return { error: "Please agree to keep listing details confidential.", values: v };
  await ensureSchema();
  const exists = await sql()`select 1 from users where email = ${email}`;
  if (exists.length) return { error: "That email already has an application. Sign in instead.", values: v };
  const rows = (await sql()`insert into users (email, name, phone, password_hash, member_type, plan, counties, buying_power, goal)
    values (${email}, ${name}, ${str(form, "phone") || null}, ${await hashPassword(password)}, ${str(form, "member_type")}, ${plan},
            ${str(form, "counties") || null}, ${str(form, "buying_power") || null}, ${str(form, "goal") || null})
    returning id, role, name`) as unknown as Pick<User, "id" | "role" | "name">[];
  await startSession(rows[0]);
  redirect("/pending");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) redirect("/login");
  const cur = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  if (next.length < 10) return { error: "New password needs at least 10 characters." };
  const ok = await checkLogin(u.email, cur);
  if (!ok) return { error: "Your current password is not right." };
  await sql()`update users set password_hash = ${await hashPassword(next)} where id = ${u.id}`;
  return { ok: "Password changed." };
}

/** "Forgot password" on the sign-in page. Answers the same way whether or not the email has an account. */
export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  if (!EMAIL.test(email)) return { error: "Enter the email you signed up with.", values: keep(form, "email") };
  await ensureSchema();
  const rows = (await sql()`select id, name, email from users where email = ${email} and status not in ('declined', 'suspended')`) as unknown as Pick<User, "id" | "name" | "email">[];
  const u = rows[0];
  if (emailOn()) {
    if (u && !(await recentlyRequested(u.id))) {
      const sent = await sendResetEmail(u.email, u.name, await createResetLink(u.id, EMAIL_LINK_MINUTES, "member"));
      if (!sent) await sql()`update users set reset_requested_at = now() where id = ${u.id}`;
    }
    return { ok: `If that email has a membership, a reset link is on its way. It expires in ${EMAIL_LINK_MINUTES} minutes. Nothing in your inbox? Check spam, or call ${BRAND.phone}.` };
  }
  if (u) await sql()`update users set reset_requested_at = now() where id = ${u.id}`;
  return { ok: `If that email has a membership, your request is in. We will send your reset link personally, usually the same business day. Need it sooner? Call ${BRAND.phone}.` };
}

/** The page a reset link opens. Sets the new password, retires every open link for the account, and signs the person in. */
export async function resetPassword(token: string, _: FormState, form: FormData): Promise<FormState> {
  const next = String(form.get("next") || "");
  const again = String(form.get("again") || "");
  if (next.length < 10) return { error: "Choose a password of at least 10 characters." };
  if (next !== again) return { error: "The two passwords don't match." };
  const r = await findReset(token);
  if (!r) return { error: "This reset link has expired or was already used. Ask for a new one from the sign-in page." };
  const used = await sql()`update password_resets set used_at = now() where id = ${r.id} and used_at is null returning id`;
  if (!used.length) return { error: "This reset link was already used. Ask for a new one from the sign-in page." };
  await sql()`update users set password_hash = ${await hashPassword(next)}, reset_requested_at = null where id = ${r.user_id}`;
  await sql()`update password_resets set used_at = now() where user_id = ${r.user_id} and used_at is null`;
  await startSession({ id: r.user_id, role: r.role, name: r.name });
  redirect("/search");
}

// ---------- Member actions ----------

export async function contactLister(listingId: number, _: FormState, form: FormData): Promise<FormState> {
  const u = await requireMember();
  const message = str(form, "message");
  if (message.length < 5) return { error: "Write a short message to the seller." };
  await sql()`insert into inquiries (listing_id, from_id, kind, message, pof) values (${listingId}, ${u.id}, 'lister', ${message}, ${!!form.get("pof")})`;
  revalidatePath("/messages");
  return { ok: "Sent. The seller will reply to your email or phone." };
}

export async function requestRehab(listingId: number, _: FormState, form: FormData): Promise<FormState> {
  const u = await requireMember();
  const note = str(form, "note");
  await sql()`insert into inquiries (listing_id, from_id, kind, message) values (${listingId}, ${u.id}, 'rehab', ${note || "Walkthrough and rehab estimate requested."})`;
  revalidatePath("/messages");
  return { ok: "Requested. InvestPro Construction will reach out to schedule a walkthrough." };
}

export async function toggleFavorite(listingId: number): Promise<boolean> {
  const u = await requireMember();
  const del = await sql()`delete from favorites where user_id = ${u.id} and listing_id = ${listingId} returning 1`;
  if (del.length) return false;
  await sql()`insert into favorites (user_id, listing_id) values (${u.id}, ${listingId}) on conflict do nothing`;
  revalidatePath("/saved");
  return true;
}

export async function saveSearch(name: string, filters: Record<string, unknown>) {
  const u = await requireMember();
  const n = name.trim().slice(0, 80) || "My search";
  await sql()`insert into saved_searches (user_id, name, filters) values (${u.id}, ${n}, ${sql().json(filters as never)})`;
  revalidatePath("/saved");
}

export async function deleteSearch(id: number) {
  const u = await requireMember();
  await sql()`delete from saved_searches where id = ${id} and user_id = ${u.id}`;
  revalidatePath("/saved");
}

export async function postListing(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireMember();
  const fields = ["title", "type", "address", "city", "county", "price", "sqft", "lot_acres", "units", "beds", "baths", "year_built", "gross", "noi", "occupancy", "revenue", "sde", "arv", "motivation", "description", "lat", "lng", "seller_type"];
  const v = keep(form, ...fields);
  const title = str(form, "title");
  const type = str(form, "type");
  const county = str(form, "county");
  const price = num(form.get("price"));
  if (!title || !str(form, "city") || !price) return { error: "Add a headline, city and asking price.", values: v };
  if (!TYPES.includes(type as never)) return { error: "Pick an asset type.", values: v };
  if (!COUNTIES.includes(county)) return { error: "Pick the county.", values: v };
  let photos: string[] = [];
  try {
    photos = (JSON.parse(String(form.get("photos") || "[]")) as unknown[]).filter((x): x is string => typeof x === "string" && x.startsWith("https://")).slice(0, 20);
  } catch {}
  const row = {
    owner_id: u.id,
    title,
    type,
    address: str(form, "address") || null,
    city: str(form, "city"),
    county,
    lat: num(form.get("lat")),
    lng: num(form.get("lng")),
    price,
    sqft: num(form.get("sqft")),
    lot_acres: num(form.get("lot_acres")),
    units: num(form.get("units")),
    beds: num(form.get("beds")),
    baths: num(form.get("baths")),
    year_built: num(form.get("year_built")),
    gross: num(form.get("gross")),
    noi: num(form.get("noi")),
    occupancy: num(form.get("occupancy")),
    revenue: num(form.get("revenue")),
    sde: num(form.get("sde")),
    arv: num(form.get("arv")),
    seller_type: str(form, "seller_type") || "Owner",
    motivation: str(form, "motivation") || null,
    description: str(form, "description") || null,
    photos: sql().json(photos),
    want_rehab: !!form.get("want_rehab"),
    status: u.role === "admin" ? "active" : "pending",
    published_at: u.role === "admin" ? new Date() : null,
  };
  const r = (await sql()`insert into listings ${sql()(row as never)} returning id`) as unknown as { id: number }[];
  revalidatePath("/search");
  revalidatePath("/admin");
  if (u.role === "admin") redirect(`/listings/${r[0].id}`);
  return { ok: "Submitted. Our team reviews every listing before members see it, usually within one business day." };
}

// ---------- Public ----------

export async function adRequest(_: FormState, form: FormData): Promise<FormState> {
  const v = keep(form, "company", "contact", "email", "phone", "slot", "industry", "notes");
  if (!v.company.trim() || !v.contact.trim() || !EMAIL.test(v.email.trim())) return { error: "Add your company, name and a valid email.", values: v };
  await ensureSchema();
  const slot = AD_SLOTS.some((a) => a.id === v.slot) ? v.slot : null;
  await sql()`insert into ad_requests (company, contact, email, phone, slot, industry, notes)
    values (${v.company.trim()}, ${v.contact.trim()}, ${v.email.trim()}, ${v.phone.trim() || null}, ${slot}, ${v.industry || null}, ${v.notes.trim() || null})`;
  return { ok: "Thanks. We'll send you our media kit and available dates within one business day." };
}

// ---------- Admin ----------

export async function setUserStatus(id: number, status: "approved" | "declined" | "suspended" | "pending") {
  await requireAdmin();
  await sql()`update users set status = ${status}, approved_at = case when ${status} = 'approved' then now() else approved_at end where id = ${id} and role <> 'admin'`;
  revalidatePath("/admin");
}

/** Admin > Members: makes a one-time reset link for Shane to text or email to the member. */
export async function adminResetLink(id: number, _: FormState, __: FormData): Promise<FormState> {
  await requireAdmin();
  const rows = (await sql()`select id, name, status from users where id = ${id}`) as unknown as Pick<User, "id" | "name" | "status">[];
  const u = rows[0];
  if (!u) return { error: "That member no longer exists." };
  if (u.status === "declined" || u.status === "suspended") return { error: "Approve this member first. Suspended and declined accounts can't sign in." };
  const link = await createResetLink(u.id, ADMIN_LINK_HOURS * 60, "admin");
  await sql()`update users set reset_requested_at = null where id = ${u.id}`;
  revalidatePath("/admin");
  return { ok: `Send this link to ${u.name}. It works once and expires in ${ADMIN_LINK_HOURS} hours:\n${link}` };
}

export async function setComped(id: number, comped: boolean) {
  await requireAdmin();
  await sql()`update users set comped = ${comped} where id = ${id}`;
  revalidatePath("/admin");
}

export async function setListingStatus(id: number, status: "active" | "rejected" | "sold" | "withdrawn" | "pending") {
  await requireAdmin();
  await sql()`update listings set status = ${status}, published_at = case when ${status} = 'active' and published_at is null then now() else published_at end where id = ${id}`;
  revalidatePath("/admin");
  revalidatePath("/search");
}

export async function toggleFeatured(id: number) {
  await requireAdmin();
  await sql()`update listings set featured = not featured where id = ${id}`;
  revalidatePath("/admin");
  revalidatePath("/search");
}

export async function saveRehab(id: number, _: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const lines = str(form, "rehab")
    .split("\n")
    .map((l) => l.split(/[,|\t]/))
    .filter((p) => p.length >= 2 && num(p[p.length - 1]) != null)
    .map((p) => [p.slice(0, -1).join(",").trim(), num(p[p.length - 1])!] as [string, number]);
  await sql()`update listings set rehab = ${sql().json(lines)}, arv = ${num(form.get("arv"))}, want_rehab = false where id = ${id}`;
  revalidatePath(`/listings/${id}`);
  revalidatePath("/admin");
  return { ok: `Saved ${lines.length} line items.` };
}

export async function removeSamples() {
  await requireAdmin();
  await sql()`delete from listings where sample = true`;
  await sql()`delete from partners where sample = true`;
  revalidatePath("/", "layout");
}

export async function addPartner(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = str(form, "name");
  const category = PARTNER_CATS.includes(str(form, "category")) ? str(form, "category") : "Other";
  if (!name) return { error: "Add the company name." };
  const url = str(form, "url");
  await sql()`insert into partners (category, name, description, url, phone, featured)
    values (${category}, ${name}, ${str(form, "description") || null}, ${/^https?:\/\//.test(url) ? url : null}, ${str(form, "phone") || null}, ${!!form.get("featured")})`;
  revalidatePath("/partners");
  revalidatePath("/admin");
  return { ok: `${name} added to the directory.` };
}

export async function deletePartner(id: number) {
  await requireAdmin();
  await sql()`delete from partners where id = ${id}`;
  revalidatePath("/partners");
  revalidatePath("/admin");
}

export async function addAd(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const slot = str(form, "slot") === "sidebar" ? "sidebar" : "banner";
  const advertiser = str(form, "advertiser");
  const headline = str(form, "headline");
  if (!advertiser || !headline) return { error: "Add the advertiser and a headline." };
  const url = str(form, "cta_url");
  await sql()`insert into ads (slot, advertiser, headline, body, cta_label, cta_url)
    values (${slot}, ${advertiser}, ${headline}, ${str(form, "body") || null}, ${str(form, "cta_label") || "Learn more"}, ${/^https?:\/\//.test(url) ? url : null})`;
  revalidatePath("/", "layout");
  return { ok: "Ad is live." };
}

export async function toggleAd(id: number) {
  await requireAdmin();
  await sql()`update ads set active = not active where id = ${id}`;
  revalidatePath("/", "layout");
}

export async function markAdRequest(id: number, status: string) {
  await requireAdmin();
  await sql()`update ad_requests set status = ${status} where id = ${id}`;
  revalidatePath("/admin");
}
