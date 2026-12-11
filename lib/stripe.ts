import "server-only";
import Stripe from "stripe";

let _s: Stripe | null = null;
export function stripe() {
  if (!_s) {
    const k = process.env.STRIPE_SECRET_KEY;
    if (!k) throw new Error("STRIPE_SECRET_KEY is not set");
    _s = new Stripe(k);
  }
  return _s;
}

export const siteUrl = () =>
  process.env.SITE_URL?.replace(/\/$/, "") ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
