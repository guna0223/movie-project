import { createContext, useState, useContext, useEffect, useCallback, useMemo } from "react";
import { getMediaType } from "../utils/formatters";

const MovieContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useMovieContext = () => useContext(MovieContext);

const STORAGE_KEYS = {
  favorites: "favorites",
  recentlyViewed: "cinehub_recently_viewed",
  region: "cinehub_region",
};

const MAX_RECENT = 20;

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const normalizeItem = (item, fallbackType = "movie") => {
  const mediaType = getMediaType(item, fallbackType);
  return {
    id: item.id,
    title: item.title || item.name || "Untitled",
    name: item.name || item.title || "Untitled",
    poster_path: item.poster_path || null,
    backdrop_path: item.backdrop_path || null,
    overview: item.overview || "",
    vote_average: item.vote_average ?? 0,
    vote_count: item.vote_count ?? 0,
    popularity: item.popularity ?? 0,
    release_date: item.release_date || item.first_air_date || "",
    first_air_date: item.first_air_date || item.release_date || "",
    genre_ids:
      item.genre_ids ||
      (Array.isArray(item.genres) ? item.genres.map((g) => g.id) : []),
    genres: Array.isArray(item.genres) ? item.genres : [],
    original_language: item.original_language || "en",
    runtime: item.runtime || (Array.isArray(item.episode_run_time) ? item.episode_run_time[0] : 0) || 0,
    media_type: mediaType,
  };
};

export const MovieProvider = ({ children }) => {
  const [favorites, setFavorites] = useState(() => {
    const stored = readStorage(STORAGE_KEYS.favorites, []);
    return Array.isArray(stored)
      ? stored.map((item) => ({
          ...normalizeItem(item),
          watchStatus: item.watchStatus || "plan",
          addedAt: item.addedAt || Date.now(),
        }))
      : [];
  });

  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    const stored = readStorage(STORAGE_KEYS.recentlyViewed, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [region, setRegion] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.region) || "IN";
    } catch {
      return "IN";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    } catch {
      // ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recentlyViewed, JSON.stringify(recentlyViewed));
    } catch {
      // ignore storage quota errors
    }
  }, [recentlyViewed]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.region, region);
    } catch {
      // ignore storage errors
    }
  }, [region]);

  const addToFavorites = useCallback((movie, mediaType) => {
    if (!movie?.id) return;
    const normalized = normalizeItem(movie, mediaType || "movie");
    setFavorites((prev) => {
      const exists = prev.some(
        (item) => item.id === normalized.id && item.media_type === normalized.media_type
      );
      if (exists) return prev;
      return [{ ...normalized, watchStatus: "plan", addedAt: Date.now() }, ...prev];
    });
  }, []);

  const removeFavorites = useCallback((movieId, mediaType) => {
    setFavorites((prev) =>
      prev.filter((item) => {
        if (mediaType) {
          return !(item.id === movieId && item.media_type === mediaType);
        }
        return item.id !== movieId;
      })
    );
  }, []);

  const isFavorite = useCallback(
    (movieId, mediaType) =>
      favorites.some((item) =>
        mediaType
          ? item.id === movieId && item.media_type === mediaType
          : item.id === movieId
      ),
    [favorites]
  );

  const toggleFavorite = useCallback(
    (movie, mediaType) => {
      const resolvedType = getMediaType(movie, mediaType || "movie");
      const exists = favorites.some(
        (item) => item.id === movie.id && item.media_type === resolvedType
      );
      if (exists) {
        removeFavorites(movie.id, resolvedType);
        return false;
      }
      addToFavorites(movie, resolvedType);
      return true;
    },
    [favorites, addToFavorites, removeFavorites]
  );

  const updateWatchStatus = useCallback((movieId, mediaType, status) => {
    setFavorites((prev) =>
      prev.map((item) =>
        item.id === movieId && (!mediaType || item.media_type === mediaType)
          ? { ...item, watchStatus: status }
          : item
      )
    );
  }, []);

  const clearFavorites = useCallback(() => {
    setFavorites([]);
  }, []);

  const addToRecentlyViewed = useCallback((item, mediaType = "movie") => {
    if (!item?.id) return;
    const normalized = normalizeItem(item, mediaType);
    setRecentlyViewed((prev) => {
      const filtered = prev.filter(
        (entry) => !(entry.id === normalized.id && entry.media_type === normalized.media_type)
      );
      return [{ ...normalized, viewedAt: Date.now() }, ...filtered].slice(0, MAX_RECENT);
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewed([]);
  }, []);

  const value = useMemo(
    () => ({
      favorites,
      addToFavorites,
      removeFavorites,
      isFavorite,
      toggleFavorite,
      updateWatchStatus,
      clearFavorites,
      recentlyViewed,
      addToRecentlyViewed,
      clearRecentlyViewed,
      region,
      setRegion,
    }),
    [
      favorites,
      addToFavorites,
      removeFavorites,
      isFavorite,
      toggleFavorite,
      updateWatchStatus,
      clearFavorites,
      recentlyViewed,
      addToRecentlyViewed,
      clearRecentlyViewed,
      region,
    ]
  );

  return <MovieContext.Provider value={value}>{children}</MovieContext.Provider>;
};
