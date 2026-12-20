const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = import.meta.env.VITE_TMDB_BASE_URL || "https://api.themoviedb.org/3";

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const cache = new Map();
const inFlight = new Map();

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const buildUrl = (endpoint, params = {}) => {
  if (!API_KEY) {
    throw new ApiError(
      "Missing TMDB API key. Set VITE_TMDB_API_KEY in your frontend/.env file.",
      401
    );
  }
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set("api_key", API_KEY);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
};

const fetchJson = async (endpoint, params = {}, options = {}) => {
  const { ttl = CACHE_TTL_MS, signal, skipCache = false } = options;
  const url = buildUrl(endpoint, params);
  const cacheKey = url;

  if (!skipCache) {
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }
    if (!signal && inFlight.has(cacheKey)) {
      return inFlight.get(cacheKey);
    }
  }

  const requestPromise = (async () => {
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) {
        let errorMessage = `Request failed (${response.status})`;
        try {
          const errBody = await response.json();
          if (errBody?.status_message) errorMessage = errBody.status_message;
        } catch {
          // ignore JSON parse failure on error body
        }
        throw new ApiError(errorMessage, response.status);
      }

      const data = await response.json();
      if (!skipCache) {
        cache.set(cacheKey, { data, timestamp: Date.now() });
      }
      return data;
    } catch (err) {
      if (err.name === "AbortError") throw err;
      if (err instanceof ApiError) throw err;
      throw new ApiError(
        err?.message || "Network error. Please check your internet connection.",
        0
      );
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  if (!signal && !skipCache) {
    inFlight.set(cacheKey, requestPromise);
  }

  return requestPromise;
};

export const clearApiCache = () => {
  cache.clear();
};

/* ---------------- TRENDING ---------------- */
export const getTrending = async (mediaType = "all", timeWindow = "week", page = 1) => {
  const data = await fetchJson(`/trending/${mediaType}/${timeWindow}`, {
    language: "en-US",
    page,
  });
  return data;
};

export const getTrendingPeople = async (page = 1) => {
  const data = await fetchJson("/trending/person/week", { language: "en-US", page });
  return data;
};

/* ---------------- MOVIES ---------------- */
export const getPopularMovie = async (page = 1) => {
  const data = await fetchJson("/movie/popular", { language: "en-US", page });
  return data.results || [];
};

export const getPopularMoviesPage = async (page = 1) =>
  fetchJson("/movie/popular", { language: "en-US", page });

export const getNowPlayingMovies = async (page = 1) =>
  fetchJson("/movie/now_playing", { language: "en-US", page });

export const getUpcomingMovies = async (page = 1) =>
  fetchJson("/movie/upcoming", { language: "en-US", page });

export const getTopRatedMovies = async (page = 1) => {
  const data = await fetchJson("/movie/top_rated", { language: "en-US", page });
  return data.results || [];
};

export const getTopRatedMoviesPage = async (page = 1) =>
  fetchJson("/movie/top_rated", { language: "en-US", page });

const getIsoDateOffset = (daysOffset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split("T")[0];
};

export const INDIAN_LANGUAGES = "ta|hi|te|ml|kn|bn|mr|pa";

/* ---------------- TAMIL & INDIAN CINEMA ---------------- */
export const getPopularTamilMovies = async (page = 1) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: "ta",
    region: "IN",
    sort_by: "popularity.desc",
    "primary_release_date.lte": getIsoDateOffset(0),
    page,
  });

export const getNowPlayingTamilMovies = async (page = 1) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: "ta",
    region: "IN",
    sort_by: "popularity.desc",
    "primary_release_date.gte": getIsoDateOffset(-120),
    "primary_release_date.lte": getIsoDateOffset(0),
    page,
  });

export const getUpcomingTamilMovies = async (page = 1) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: "ta",
    region: "IN",
    sort_by: "primary_release_date.asc",
    "primary_release_date.gte": getIsoDateOffset(1),
    page,
  });

export const getTopRatedTamilMovies = async (page = 1) => {
  const data = await fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: "ta",
    region: "IN",
    sort_by: "vote_average.desc",
    "vote_count.gte": 100,
    page,
  });
  return data.results || [];
};

export const getPopularIndianMovies = async (lang = "", page = 1) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: lang || INDIAN_LANGUAGES,
    region: "IN",
    sort_by: "popularity.desc",
    "primary_release_date.lte": getIsoDateOffset(0),
    page,
  });

export const getTopRatedIndianMovies = async (page = 1) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    include_adult: false,
    with_original_language: INDIAN_LANGUAGES,
    region: "IN",
    sort_by: "vote_average.desc",
    "vote_count.gte": 150,
    page,
  });

export const getPopularTamilTvShows = async (page = 1) =>
  fetchJson("/discover/tv", {
    language: "en-US",
    include_adult: false,
    with_original_language: "ta",
    sort_by: "popularity.desc",
    page,
  });

export const getPopularIndianTvShows = async (page = 1) =>
  fetchJson("/discover/tv", {
    language: "en-US",
    include_adult: false,
    with_original_language: INDIAN_LANGUAGES,
    sort_by: "popularity.desc",
    page,
  });

export const getTopRatedHollywoodMovies = async (page = 1) => {
  const data = await fetchJson("/discover/movie", {
    with_original_language: "en",
    region: "US",
    sort_by: "vote_average.desc",
    "vote_count.gte": 100,
    page,
  });
  return data.results || [];
};

export const getTopRatedByLanguage = async (lang, region = "", page = 1, minVotes = 100) =>
  fetchJson("/discover/movie", {
    with_original_language: lang,
    region: region || undefined,
    sort_by: "vote_average.desc",
    "vote_count.gte": minVotes,
    page,
  });

export const getMoviesByGenre = async (genreId, page = 1) => {
  const data = await fetchJson("/discover/movie", {
    with_genres: genreId,
    sort_by: "popularity.desc",
    page,
  });
  return data.results || [];
};

export const discoverMovies = async (filters = {}) =>
  fetchJson("/discover/movie", {
    language: "en-US",
    region: filters.region || "IN",
    include_adult: false,
    sort_by: filters.sortBy || "popularity.desc",
    with_genres: filters.genres?.length ? filters.genres.join(",") : undefined,
    with_original_language: filters.language || undefined,
    primary_release_year: filters.year || undefined,
    "primary_release_date.gte": filters.yearFrom ? `${filters.yearFrom}-01-01` : undefined,
    "primary_release_date.lte": filters.yearTo ? `${filters.yearTo}-12-31` : undefined,
    "vote_average.gte": filters.minRating > 0 ? filters.minRating : undefined,
    "vote_count.gte":
      filters.sortBy === "vote_average.desc" ? filters.minVotes || 50 : filters.minVotes || undefined,
    page: filters.page || 1,
  });

export const getMovieDetails = async (movieId, signal) =>
  fetchJson(
    `/movie/${movieId}`,
    {
      language: "en-US",
      append_to_response: "credits,videos,watch/providers,similar,recommendations,reviews",
    },
    { signal }
  );

export const getMovieVideos = async (movieId) => {
  const data = await fetchJson(`/movie/${movieId}/videos`, { language: "en-US" });
  return data.results || [];
};

export const getRelatedMoviesByLanguage = async (movieId, language) => {
  const data = await fetchJson(`/movie/${movieId}/similar`, {
    language: "en-US",
    page: 1,
  });
  const results = data.results || [];
  if (language && language !== "en") {
    const filtered = results.filter((m) => m.original_language === language);
    return (filtered.length > 0 ? filtered : results).slice(0, 15);
  }
  return results.slice(0, 15);
};

export const getCollectionDetails = async (collectionId, signal) =>
  fetchJson(`/collection/${collectionId}`, { language: "en-US" }, { signal });

/* ---------------- TV SHOWS ---------------- */
export const getPopularTvShows = async (page = 1) =>
  fetchJson("/tv/popular", { language: "en-US", page });

export const getTopRatedTvShows = async (page = 1) =>
  fetchJson("/tv/top_rated", { language: "en-US", page });

export const getAiringTodayTv = async (page = 1) =>
  fetchJson("/tv/airing_today", { language: "en-US", page });

export const getOnTheAirTv = async (page = 1) =>
  fetchJson("/tv/on_the_air", { language: "en-US", page });

export const discoverTvShows = async (filters = {}) =>
  fetchJson("/discover/tv", {
    language: "en-US",
    include_adult: false,
    sort_by: filters.sortBy || "popularity.desc",
    with_genres: filters.genres?.length ? filters.genres.join(",") : undefined,
    with_original_language: filters.language || undefined,
    first_air_date_year: filters.year || undefined,
    "first_air_date.gte": filters.yearFrom ? `${filters.yearFrom}-01-01` : undefined,
    "first_air_date.lte": filters.yearTo ? `${filters.yearTo}-12-31` : undefined,
    "vote_average.gte": filters.minRating > 0 ? filters.minRating : undefined,
    "vote_count.gte":
      filters.sortBy === "vote_average.desc" ? filters.minVotes || 80 : filters.minVotes || undefined,
    page: filters.page || 1,
  });

export const getTvDetails = async (tvId, signal) =>
  fetchJson(
    `/tv/${tvId}`,
    {
      language: "en-US",
      append_to_response: "credits,videos,watch/providers,similar,recommendations,reviews",
    },
    { signal }
  );

export const getTvVideos = async (tvId) => {
  const data = await fetchJson(`/tv/${tvId}/videos`, { language: "en-US" });
  return data.results || [];
};

export const getTvSeasonDetails = async (tvId, seasonNumber, signal) =>
  fetchJson(`/tv/${tvId}/season/${seasonNumber}`, { language: "en-US" }, { signal });

/* ---------------- GENRES ---------------- */
export const getMovieGenres = async () => {
  const data = await fetchJson("/genre/movie/list", { language: "en-US" }, { ttl: 60 * 60 * 1000 });
  return data.genres || [];
};

export const getTvGenres = async () => {
  const data = await fetchJson("/genre/tv/list", { language: "en-US" }, { ttl: 60 * 60 * 1000 });
  return data.genres || [];
};

/* ---------------- PEOPLE ---------------- */
export const getPersonDetails = async (personId, signal) =>
  fetchJson(
    `/person/${personId}`,
    {
      language: "en-US",
      append_to_response: "combined_credits,external_ids",
    },
    { signal }
  );

/* ---------------- SEARCH ---------------- */
export const searchMulti = async (query, page = 1, signal) =>
  fetchJson(
    "/search/multi",
    {
      query,
      include_adult: false,
      language: "en-US",
      page,
    },
    { signal }
  );

export const searchMovies = async (query, page = 1) => {
  const data = await fetchJson("/search/movie", {
    query,
    include_adult: false,
    language: "en-US",
    page,
  });
  return data.results || [];
};

export const searchTvShows = async (query, page = 1) => {
  const data = await fetchJson("/search/tv", {
    query,
    include_adult: false,
    language: "en-US",
    page,
  });
  return data.results || [];
};

export const searchPeople = async (query, page = 1) => {
  const data = await fetchJson("/search/person", {
    query,
    include_adult: false,
    language: "en-US",
    page,
  });
  return data.results || [];
};

/* ---------------- HELPERS ---------------- */
export const pickBestTrailer = (videos = []) => {
  if (!Array.isArray(videos) || videos.length === 0) return null;
  const yt = videos.filter((v) => v.site === "YouTube");
  return (
    yt.find((v) => v.type === "Trailer" && v.official) ||
    yt.find((v) => v.type === "Trailer") ||
    yt.find((v) => v.type === "Teaser") ||
    yt[0] ||
    null
  );
};
