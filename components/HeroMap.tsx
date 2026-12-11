"use client";
import dynamic from "next/dynamic";
import type { Pt } from "./MapView";
const MapView = dynamic(() => import("./MapView").then((m) => m.MapView), { ssr: false });
export function HeroMap({ points }: { points: Pt[] }) {
  return <div style={{ height: 420, borderRadius: 10, overflow: "hidden" }}><MapView points={points} /></div>;
}
