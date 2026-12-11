import postgres from "postgres";
import { SCHEMA_SQL } from "./schema";
import { seedIfEmpty } from "./seed";

// Works with any Postgres: Neon / Vercel Postgres (use the pooled URL) or a local server.
let _sql: postgres.Sql | null = null;
export function sql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /localhost|127\.0\.0\.1/.test(url);
    _sql = postgres(url, { max: 3, ssl: local ? false : "require", prepare: false, idle_timeout: 20, onnotice: () => {} });
  }
  return _sql;
}

let ready: Promise<void> | null = null;
/** Creates tables and sample data on first use (idempotent). */
export function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      for (const stmt of SCHEMA_SQL.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) await sql().unsafe(stmt);
      await seedIfEmpty(sql());
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

export type User = {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  role: "admin" | "member";
  status: "pending" | "approved" | "declined" | "suspended";
  member_type: string | null;
  plan: string | null;
  counties: string | null;
  buying_power: string | null;
  goal: string | null;
  comped: boolean;
  stripe_customer_id: string | null;
  sub_status: string | null;
  reset_requested_at: string | null;
  created_at: string;
};

export type Listing = {
  id: number;
  owner_id: number | null;
  title: string;
  type: string;
  address: string | null;
  city: string;
  county: string;
  lat: number | null;
  lng: number | null;
  price: number;
  sqft: number | null;
  lot_acres: number | null;
  units: number | null;
  beds: number | null;
  baths: number | null;
  year_built: number | null;
  gross: number | null;
  noi: number | null;
  occupancy: number | null;
  revenue: number | null;
  sde: number | null;
  arv: number | null;
  rehab: [string, number][];
  seller_type: string | null;
  motivation: string | null;
  description: string | null;
  photos: string[];
  status: string;
  featured: boolean;
  want_rehab: boolean;
  sample: boolean;
  created_at: string;
  published_at: string | null;
};

const NUMS = ["price", "lot_acres", "baths", "gross", "noi", "occupancy", "revenue", "sde", "arv"] as const;
/** postgres returns numeric columns as strings; convert them. */
export function normListing(r: Record<string, unknown>): Listing {
  const l = { ...r } as Record<string, unknown>;
  for (const k of NUMS) if (l[k] != null) l[k] = Number(l[k]);
  l.created_at = String(l.created_at instanceof Date ? l.created_at.toISOString() : l.created_at);
  l.published_at = l.published_at ? String(l.published_at instanceof Date ? l.published_at.toISOString() : l.published_at) : null;
  return l as unknown as Listing;
}
