import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { sql, ensureSchema } from "@/lib/db";
import { stripe } from "@/lib/stripe";

// Stripe -> keeps users.sub_status in step with the member's subscription.
// In Stripe: Developers > Webhooks > add endpoint https://<site>/api/stripe/webhook with events
// checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET not set" }, { status: 503 });
  const body = await req.text();
  let ev: Stripe.Event;
  try {
    ev = stripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  await ensureSchema();
  if (ev.type === "checkout.session.completed") {
    const s = ev.data.object as Stripe.Checkout.Session;
    const uid = Number(s.client_reference_id);
    if (uid && typeof s.customer === "string") {
      await sql()`update users set stripe_customer_id = ${s.customer}, sub_status = 'active' where id = ${uid}`;
    }
  } else if (ev.type.startsWith("customer.subscription.")) {
    const sub = ev.data.object as Stripe.Subscription;
    const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const status = ev.type === "customer.subscription.deleted" ? "canceled" : sub.status;
    const plan = sub.metadata?.plan || null;
    await sql()`update users set sub_status = ${status}, plan = coalesce(${plan}, plan) where stripe_customer_id = ${customer}`;
  }
  return NextResponse.json({ received: true });
}
