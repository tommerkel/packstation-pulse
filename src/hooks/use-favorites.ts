import { useCallback, useEffect, useState } from "react";
import { z } from "zod";

const STORAGE = "packstation-favorites";

export interface Favorites {
  favorites: Array<string>;
  toggle: (key: string) => void;
  isFav: (key: string) => boolean;
}

export function useFavorites(): Favorites {
  const [favorites, setFavorites] = useState<Array<string>>([]);
  useEffect(() => {
    const parsed = z.array(z.string()).safeParse(JSON.parse(localStorage.getItem(STORAGE) ?? "[]"));
    if (parsed.success) {
      setFavorites(parsed.data);
    }
  }, []);
  const toggle = useCallback((key: string) => {
    setFavorites((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      localStorage.setItem(STORAGE, JSON.stringify(next));
      return next;
    });
  }, []);
  const isFav = useCallback((key: string) => favorites.includes(key), [favorites]);
  return { favorites, toggle, isFav };
}
