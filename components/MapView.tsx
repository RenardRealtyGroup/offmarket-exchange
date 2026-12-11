"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type * as Leaflet from "leaflet";
import { TYPE_COLOR } from "@/lib/config";

export type Pt = { id: number; lat: number; lng: number; type: string; title: string; price: number };

const WI_CENTER: [number, number] = [44.6, -89.7];
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** OpenStreetMap map of Wisconsin with listing pins. Pass onPick to let the person drop a pin. */
export function MapView({ points, highlight, onPick, picked, zoom }: { points: Pt[]; highlight?: number | null; onPick?: (lat: number, lng: number) => void; picked?: [number, number] | null; zoom?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const markers = useRef(new Map<number, Leaflet.Marker>());
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    let dead = false;
    import("leaflet").then((mod) => {
      if (dead || !el.current || map.current) return;
      const Lf = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      L.current = Lf;
      const m = Lf.map(el.current, { scrollWheelZoom: false }).setView(WI_CENTER, zoom ?? 6);
      Lf.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(m);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => pickRef.current?.(+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)));
      layer.current = Lf.layerGroup().addTo(m);
      map.current = m;
      draw();
    });
    return () => {
      dead = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const Lf = L.current, m = map.current, g = layer.current;
    if (!Lf || !m || !g) return;
    g.clearLayers();
    markers.current.clear();
    const pts = [...points.filter((p) => p.lat && p.lng)];
    for (const p of pts) {
      const icon = Lf.divIcon({ className: "", html: `<div class="pin" style="background:${TYPE_COLOR[p.type] || "#555"}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
      const mk = Lf.marker([p.lat, p.lng], { icon, title: p.title }).addTo(g);
      if (p.id > 0) mk.bindPopup(`<b>${esc(p.title)}</b><br>$${Math.round(p.price).toLocaleString()}<br><a href="/listings/${p.id}">View deal</a>`);
      markers.current.set(p.id, mk);
    }
    if (picked) {
      const icon = Lf.divIcon({ className: "", html: `<div class="pin" style="background:#ff4f00"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
      Lf.marker(picked, { icon }).addTo(g);
    }
    if (pts.length === 1 && !onPick) m.setView([pts[0].lat, pts[0].lng], zoom ?? 11);
  }

  useEffect(draw, [points, picked]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    markers.current.forEach((mk, id) => mk.getElement()?.querySelector(".pin")?.classList.toggle("hl", id === highlight));
  }, [highlight]);

  return <div ref={el} style={{ height: "100%", width: "100%" }} role="region" aria-label="Map of listings" />;
}
