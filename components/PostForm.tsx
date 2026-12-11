"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { postListing } from "@/app/actions";
import { ActionForm } from "./Forms";
import { COUNTIES, TYPES } from "@/lib/config";

const MapView = dynamic(() => import("./MapView").then((m) => m.MapView), { ssr: false });

export function PostForm({ uploads }: { uploads: boolean }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [pin, setPin] = useState<[number, number] | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const out: string[] = [];
    for (const [i, f] of [...files].slice(0, 20 - photos.length).entries()) {
      setBusy(`Uploading photo ${i + 1} of ${files.length}…`);
      try {
        const b = await upload(`listings/${f.name}`, f, { access: "public", handleUploadUrl: "/api/upload" });
        out.push(b.url);
      } catch (e) {
        setBusy(`Couldn't upload ${f.name}: ${(e as Error).message}`);
        return;
      }
    }
    setPhotos((p) => [...p, ...out]);
    setBusy("");
  }

  return (
    <ActionForm action={postListing} submit="Submit for review" className="stackf">
      <div className="fields">
        <label className="wide">Headline<input name="title" required placeholder="e.g. Brick duplex, both units rented" /></label>
        <label>Asset type<select name="type">{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Seller is<select name="seller_type"><option>Owner</option><option>Investor</option><option>Wholesaler</option><option>Agent</option></select></label>
        <label>Asking price<input name="price" type="number" required inputMode="numeric" /></label>
        <label className="wide">Street address (members only)<input name="address" /></label>
        <label>City<input name="city" required /></label>
        <label>County<select name="county" required defaultValue=""><option value="" disabled>Choose…</option>{COUNTIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Building sf<input name="sqft" type="number" /></label>
        <label>Land (acres)<input name="lot_acres" type="number" step="0.01" /></label>
        <label>Units<input name="units" type="number" /></label>
        <label>Beds<input name="beds" type="number" /></label>
        <label>Baths<input name="baths" type="number" step="0.5" /></label>
        <label>Year built<input name="year_built" type="number" /></label>
      </div>
      <h3 style={{ marginTop: 8 }}>Income (leave blank if not applicable)</h3>
      <div className="fields">
        <label>Gross income / yr<input name="gross" type="number" /></label>
        <label>NOI / yr<input name="noi" type="number" /></label>
        <label>Occupancy %<input name="occupancy" type="number" /></label>
        <label>Business revenue / yr<input name="revenue" type="number" /></label>
        <label>Seller's discretionary earnings<input name="sde" type="number" /></label>
        <label>After-repair value (if known)<input name="arv" type="number" /></label>
      </div>
      <label>Why is it off-market? (seller motivation)<input name="motivation" placeholder="Timeline, reason for selling" /></label>
      <label>Description<textarea name="description" rows={5} /></label>
      <div>
        <h3>Photos</h3>
        {uploads ? (
          <>
            <input type="file" accept="image/*" multiple onChange={(e) => onFiles(e.target.files)} aria-label="Add photos" />
            {busy && <p className="small mute">{busy}</p>}
            {photos.length > 0 && (
              <div className="row" style={{ marginTop: 8 }}>
                {photos.map((p) => (
                  <div key={p} style={{ position: "relative" }}>
                    <img src={p} alt="" style={{ width: 120, height: 80, objectFit: "cover", borderRadius: 6 }} />
                    <button type="button" className="fav" style={{ width: 28, height: 28, fontSize: 14, top: 4, right: 4 }} onClick={() => setPhotos(photos.filter((x) => x !== p))} aria-label="Remove photo">✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="small mute">Photo uploads switch on once Vercel Blob storage is connected. Send photos to the team and we'll add them.</p>
        )}
        <input type="hidden" name="photos" value={JSON.stringify(photos)} />
      </div>
      <div>
        <h3>Map pin</h3>
        <p className="small mute" style={{ marginTop: 0 }}>Click the map where the property is.{pin ? ` Pinned at ${pin[0]}, ${pin[1]}.` : ""}</p>
        <div style={{ height: 320, borderRadius: 8, overflow: "hidden" }}><MapView points={[]} picked={pin} onPick={(a, b) => setPin([a, b])} /></div>
        <input type="hidden" name="lat" value={pin?.[0] ?? ""} />
        <input type="hidden" name="lng" value={pin?.[1] ?? ""} />
      </div>
      <label className="check"><input type="checkbox" name="want_rehab" /> Ask InvestPro Construction to add a rehab estimate before it goes live</label>
    </ActionForm>
  );
}
