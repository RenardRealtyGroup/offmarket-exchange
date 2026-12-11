import type { Listing } from "./db";
export const capRate = (l: Pick<Listing, "noi" | "price">) => (l.noi && l.price ? (l.noi / l.price) * 100 : null);
export const rehabTotal = (l: Pick<Listing, "rehab">) => (l.rehab || []).reduce((a, b) => a + (Number(b[1]) || 0), 0);
