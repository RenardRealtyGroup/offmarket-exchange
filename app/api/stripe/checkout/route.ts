import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { sql } from "@/lib/db";
import { PLANS } from "@/lib/config";
import { stripe, siteUrl } from "@/lib/stripe";

// Starts a Stripe Checkout subscription for the signed-in applicant's plan.
export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.redirect(new URL("/login", req.url), 303);
  const form = await req.formData();
  const plan = PLANS.find((p) => p.id === (form.get("plan") || u.plan)) ?? PLANS[1];
  const price = process.env[plan.env];
  if (!process.env.STRIPE_SECRET_KEY || !price) return NextResponse.json({ error: `Billing is not set up yet (missing ${plan.env}).` }, { status: 503 });
  let customer = u.stripe_customer_id;
  if (!customer) {
    customer = (await stripe().customers.create({ email: u.email, name: u.name, metadata: { uid: String(u.id) } })).id;
    await sql()`update users set stripe_customer_id = ${customer}, plan = ${plan.id} where id = ${u.id}`;
  } else if (u.plan !== plan.id) {
    await sql()`update users set plan = ${plan.id} where id = ${u.id}`;
  }
  const s = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: String(u.id),
    line_items: [{ price, quantity: 1 }],
    subscription_data: { metadata: { uid: String(u.id), plan: plan.id } },
    success_url: `${siteUrl()}/pending?paid=1`,
    cancel_url: `${siteUrl()}/pending`,
    allow_promotion_codes: true,
  });
  return NextResponse.redirect(s.url!, 303);
}
