import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import MovieCard from "../components/MovieCard/MovieCard";
import { GridSkeleton } from "../components/Skeleton/Skeleton";
import Pagination from "../components/Pagination/Pagination";
import ErrorState from "../components/ErrorState/ErrorState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  getPopularTamilTvShows,
  getPopularIndianTvShows,
  getPopularTvShows,
  getTopRatedTvShows,
  getAiringTodayTv,
  getOnTheAirTv,
  getTvGenres,
  discoverTvShows,
  searchTvShows,
} from "../services/api";
import { LANGUAGE_OPTIONS, formatCompactNumber } from "../utils/formatters";

const TV_FEEDS = [
  { id: "tamil", label: "Tamil", icon: "bi-stars" },
  { id: "indian", label: "Indian", icon: "bi-globe-central-south-asia" },
  { id: "popular", label: "Global", icon: "bi-fire" },
  { id: "top_rated", label: "Top Rated", icon: "bi-star-fill" },
  { id: "airing_today", label: "Airing Today", icon: "bi-broadcast" },
  { id: "on_the_air", label: "On The Air", icon: "bi-tv" },
];

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "first_air_date.desc", label: "Newest Premieres" },
  { value: "vote_count.desc", label: "Most Voted" },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 45 }, (_, i) => currentYear - i);

const TvShows = () => {
  const { query } = useParams();
  useDocumentTitle(query ? `TV Search: ${query}` : "TV Shows");

  const [genres, setGenres] = useState([]);
  const [feed, setFeed] = useState("tamil");
  const [activeGenre, setActiveGenre] = useState(null);
  const [sortBy, setSortBy] = useState("popularity.desc");
  const [language, setLanguage] = useState("");
  const [year, setYear] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [page, setPage] = useState(1);

  const [shows, setShows] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getTvGenres()
      .then((list) => setGenres(list))
      .catch(() => setGenres([]));
  }, []);

  const hasCustomFilters =
    Boolean(activeGenre) || sortBy !== "popularity.desc" || Boolean(language) || Boolean(year) || minRating > 0;

  const fetchShows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let data;
      if (query) {
        const list = await searchTvShows(query, page);
        data = { results: list, total_results: list.length, total_pages: 1 };
      } else if (hasCustomFilters) {
        data = await discoverTvShows({
          genres: activeGenre ? [activeGenre] : [],
          sortBy,
          language,
          year,
          minRating,
          page,
        });
      } else {
        if (feed === "tamil") data = await getPopularTamilTvShows(page);
        else if (feed === "indian") data = await getPopularIndianTvShows(page);
        else if (feed === "top_rated") data = await getTopRatedTvShows(page);
        else if (feed === "airing_today") data = await getAiringTodayTv(page);
        else if (feed === "on_the_air") data = await getOnTheAirTv(page);
        else data = await getPopularTvShows(page);
      }

      setShows(data?.results || []);
      setTotalResults(data?.total_results || (data?.results?.length ?? 0));
      setTotalPages(Math.min(data?.total_pages || 1, 500));
    } catch (err) {
      setError(err?.message || "Failed to load TV shows.");
      setShows([]);
    } finally {
      setLoading(false);
    }
  }, [query, feed, activeGenre, sortBy, language, year, minRating, page, hasCustomFilters]);

  useEffect(() => {
    fetchShows();
  }, [fetchShows]);

  const handleReset = () => {
    setFeed("tamil");
    setActiveGenre(null);
    setSortBy("popularity.desc");
    setLanguage("");
    setYear("");
    setMinRating(0);
    setPage(1);
  };

  const activeGenreName = genres.find((g) => g.id === activeGenre)?.name;

  return (
    <div className="ch-page">
      <div className="ch-container">
        <div className="ch-page-header">
          <div>
            <span className="ch-section__eyebrow">Series Directory</span>
            <h1 className="ch-page-header__title">
              {query
                ? `TV Results for "${query}"`
                : activeGenreName
                ? `${activeGenreName} TV Shows`
                : `${TV_FEEDS.find((f) => f.id === feed)?.label || "Popular"} TV Shows`}
            </h1>
            <p className="ch-page-header__desc">
              {loading
                ? "Loading live catalog from TMDB..."
                : `${formatCompactNumber(totalResults)} series available · Page ${page} of ${totalPages}`}
            </p>
          </div>

          <div className="ch-segmented" role="tablist" aria-label="TV show feeds">
            {TV_FEEDS.map((item) => (
              <button
                key={item.id}
                className={`ch-segmented__btn ${!hasCustomFilters && feed === item.id ? "active" : ""}`}
                onClick={() => {
                  setFeed(item.id);
                  setActiveGenre(null);
                  setSortBy("popularity.desc");
                  setLanguage("");
                  setYear("");
                  setMinRating(0);
                  setPage(1);
                }}
              >
                <i className={`bi ${item.icon}`} style={{ marginRight: 5 }}></i>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* FILTER CONTROLS */}
        <div className="ch-filter-panel">
          <div>
            <label className="ch-label" htmlFor="tv-sort">Sort By</label>
            <select
              id="tv-sort"
              className="ch-select"
              style={{ width: "100%" }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ch-label" htmlFor="tv-lang">Language</label>
            <select
              id="tv-lang"
              className="ch-select"
              style={{ width: "100%" }}
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ch-label" htmlFor="tv-year">Premiere Year</label>
            <select
              id="tv-year"
              className="ch-select"
              style={{ width: "100%" }}
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any Year</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ch-label" htmlFor="tv-rating">
              Min Rating: {minRating > 0 ? `${minRating}+` : "Any"}
            </label>
            <input
              id="tv-rating"
              type="range"
              min="0"
              max="9"
              step="0.5"
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setPage(1);
              }}
              style={{ width: "100%", accentColor: "var(--ch-accent)", marginTop: 8 }}
            />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="ch-btn ch-btn--secondary"
              style={{ width: "100%" }}
              onClick={handleReset}
              disabled={!hasCustomFilters && feed === "tamil"}
            >
              <i className="bi bi-arrow-counterclockwise"></i> Reset
            </button>
          </div>
        </div>

        {/* DYNAMIC GENRE CHIPS */}
        {!query && genres.length > 0 && (
          <div className="ch-chip-bar" style={{ marginBottom: 22 }}>
            <button
              className={`ch-chip ${!activeGenre ? "active" : ""}`}
              onClick={() => {
                setActiveGenre(null);
                setPage(1);
              }}
            >
              All Genres
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                className={`ch-chip ${activeGenre === genre.id ? "active" : ""}`}
                onClick={() => {
                  setActiveGenre(genre.id);
                  setPage(1);
                }}
              >
                {genre.name}
              </button>
            ))}
          </div>
        )}

        {/* CONTENT */}
        {loading ? (
          <GridSkeleton count={15} />
        ) : error ? (
          <ErrorState title="Could not load TV shows" message={error} onRetry={fetchShows} />
        ) : shows.length === 0 ? (
          <ErrorState
            icon="bi-tv"
            title="No TV shows match your filters"
            message="Try adjusting or resetting your filters to explore more series."
            onRetry={handleReset}
            actionTo={null}
          />
        ) : (
          <>
            <div className="ch-grid">
              {shows.map((show) => (
                <MovieCard key={show.id} movie={show} isTvShow showTypeBadge />
              ))}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default TvShows;
