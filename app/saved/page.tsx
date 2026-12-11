import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { sql, normListing } from "@/lib/db";
import { deleteSearch } from "@/app/actions";
import { ListingCard } from "@/components/ListingCard";
import { short } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Saved() {
  const u = await requireMember();
  const ss = (await sql()`select * from saved_searches where user_id = ${u.id} order by created_at desc`) as unknown as { id: number; name: string; filters: Record<string, string & string[]> }[];
  const favs = ((await sql()`select l.* from listings l join favorites f on f.listing_id = l.id where f.user_id = ${u.id} and l.status = 'active' order by l.published_at desc`) as unknown as Record<string, unknown>[]).map(normListing);
  return (
    <main className="band">
      <div className="wrap">
        <h1>Saved</h1>
        <h2>Saved searches</h2>
        {ss.length ? (
          <div className="stackf">
            {ss.map((s) => (
              <div className="panel row" key={s.id}>
                <b style={{ flex: 1 }}>{s.name}</b>
                <span className="small mute">{[s.filters.types?.join(", ") || "All types", s.filters.county || "All counties", s.filters.max ? "under " + short(+s.filters.max) : ""].filter(Boolean).join(" · ")}</span>
                <Link className="b d sm" href={`/search?f=${encodeURIComponent(JSON.stringify(s.filters))}`}>Run</Link>
                <form action={deleteSearch.bind(null, s.id)}><button className="b sm">Delete</button></form>
              </div>
            ))}
          </div>
        ) : (
          <p className="mute">No saved searches yet. Set filters on the Search page and save them.</p>
        )}
        <h2 style={{ marginTop: 32 }}>Favorite listings</h2>
        {favs.length ? <div className="results">{favs.map((l) => <ListingCard key={l.id} l={l} fav />)}</div> : <p className="mute">Tap the heart on any listing to save it here.</p>}
      </div>
    </main>
  );
}
