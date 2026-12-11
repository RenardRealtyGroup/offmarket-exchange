import { Suspense } from "react";
import { requireMember } from "@/lib/auth";
import { sql, normListing } from "@/lib/db";
import { SearchClient } from "@/components/SearchClient";
import { AdBox } from "@/components/AdBox";

export const dynamic = "force-dynamic";

export default async function Search() {
  const u = await requireMember();
  const rows = (await sql()`select * from listings where status = 'active' order by published_at desc nulls last`) as unknown as Record<string, unknown>[];
  const favs = (await sql()`select listing_id from favorites where user_id = ${u.id}`) as unknown as { listing_id: number }[];
  return (
    <main>
      <Suspense>
        <SearchClient listings={rows.map(normListing)} favs={favs.map((f) => f.listing_id)} banner={<AdBox slot="banner" />} />
      </Suspense>
    </main>
  );
}
