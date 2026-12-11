"use client";
import { useState, useTransition } from "react";
import { toggleFavorite } from "@/app/actions";

export function FavButton({ id, on, big }: { id: number; on: boolean; big?: boolean }) {
  const [fav, setFav] = useState(on);
  const [pending, start] = useTransition();
  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFav(!fav);
    start(async () => setFav(await toggleFavorite(id)));
  };
  if (big)
    return (
      <button className="b" onClick={click} disabled={pending} aria-pressed={fav}>
        {fav ? "♥ Saved" : "♡ Save listing"}
      </button>
    );
  return (
    <button className="fav" onClick={click} aria-label={fav ? "Remove from favorites" : "Save to favorites"} aria-pressed={fav}>
      {fav ? "♥" : "♡"}
    </button>
  );
}
