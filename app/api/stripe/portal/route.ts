import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { stripe, siteUrl } from "@/lib/stripe";

// Opens Stripe's customer portal so members can update cards or cancel.
export async function POST(req: Request) {
  const u = await getUser();
  if (!u?.stripe_customer_id) return NextResponse.redirect(new URL("/account", req.url), 303);
  const s = await stripe().billingPortal.sessions.create({ customer: u.stripe_customer_id, return_url: `${siteUrl()}/account` });
  return NextResponse.redirect(s.url, 303);
}
