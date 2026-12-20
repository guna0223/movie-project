import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import MovieCard from "../components/MovieCard/MovieCard";
import { GridSkeleton } from "../components/Skeleton/Skeleton";
import Pagination from "../components/Pagination/Pagination";
import ErrorState from "../components/ErrorState/ErrorState";
import { RatingRing } from "../components/Charts/Charts";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useMovieContext } from "../contexts/MovieContext";
import { useToast } from "../contexts/ToastContext";
import {
  discoverMovies,
  discoverTvShows,
  getMovieGenres,
  getTvGenres,
} from "../services/api";
import {
  LANGUAGE_OPTIONS,
  formatCompactNumber,
  getPosterUrl,
  getItemTitle,
  getItemDate,
  getYear,
  getLanguageName,
  POSTER_FALLBACK,
} from "../utils/formatters";

const SORT_MOVIE = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "primary_release_date.desc", label: "Newest Releases" },
  { value: "revenue.desc", label: "Highest Revenue" },
  { value: "vote_count.desc", label: "Most Voted" },
];

const SORT_TV = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "first_air_date.desc", label: "Newest Premieres" },
  { value: "vote_count.desc", label: "Most Voted" },
];

const currentYear = new Date().getFullYear();

const Discover = () => {
  useDocumentTitle("Discover & Filter");
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFavorite, toggleFavorite } = useMovieContext();
  const { showToast } = useToast();

  const [mediaType, setMediaType] = useState(searchParams.get("type") === "tv" ? "tv" : "movie");
  const [selectedGenres, setSelectedGenres] = useState(() => {
    const g = searchParams.get("genre");
    return g ? g.split(",").map(Number).filter(Boolean) : [];
  });
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "popularity.desc");
  const [language, setLanguage] = useState(
    searchParams.has("lang") ? searchParams.get("lang") || "" : "ta"
  );
  const [yearFrom, setYearFrom] = useState(searchParams.get("from") || "");
  const [yearTo, setYearTo] = useState(searchParams.get("to") || "");
  const [minRating, setMinRating] = useState(Number(searchParams.get("rating")) || 0);
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);
  const [viewMode, setViewMode] = useState("grid");

  const [genres, setGenres] = useState([]);
  const [results, setResults] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loader = mediaType === "tv" ? getTvGenres : getMovieGenres;
    loader()
      .then((list) => setGenres(list))
      .catch(() => setGenres([]));
  }, [mediaType]);

  // Keep URL search params synced
  useEffect(() => {
    const next = {};
    if (mediaType !== "movie") next.type = mediaType;
    if (selectedGenres.length > 0) next.genre = selectedGenres.join(",");
    if (sortBy !== "popularity.desc") next.sort = sortBy;
    if (language) next.lang = language;
    if (yearFrom) next.from = yearFrom;
    if (yearTo) next.to = yearTo;
    if (minRating > 0) next.rating = String(minRating);
    if (page > 1) next.page = String(page);
    setSearchParams(next, { replace: true });
  }, [mediaType, selectedGenres, sortBy, language, yearFrom, yearTo, minRating, page, setSearchParams]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters = {
        genres: selectedGenres,
        sortBy,
        language,
        yearFrom,
        yearTo,
        minRating,
        page,
      };
      const data =
        mediaType === "tv" ? await discoverTvShows(filters) : await discoverMovies(filters);
      setResults(data?.results || []);
      setTotalResults(data?.total_results || 0);
      setTotalPages(Math.min(data?.total_pages || 1, 500));
    } catch (err) {
      setError(err?.message || "Failed to fetch catalog.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [mediaType, selectedGenres, sortBy, language, yearFrom, yearTo, minRating, page]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const toggleGenre = (id) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
    setPage(1);
  };

  const resetAll = () => {
    setSelectedGenres([]);
    setSortBy("popularity.desc");
    setLanguage("");
    setYearFrom("");
    setYearTo("");
    setMinRating(0);
    setPage(1);
  };

  const sortOptions = mediaType === "tv" ? SORT_TV : SORT_MOVIE;
  const hasFilters =
    selectedGenres.length > 0 ||
    sortBy !== "popularity.desc" ||
    Boolean(language) ||
    Boolean(yearFrom) ||
    Boolean(yearTo) ||
    minRating > 0;

  return (
    <div className="ch-page">
      <div className="ch-container">
        <div className="ch-page-header">
          <div>
            <span className="ch-section__eyebrow">Advanced Catalog</span>
            <h1 className="ch-page-header__title">
              Discover {mediaType === "tv" ? "TV Series" : "Movies"}
            </h1>
            <p className="ch-page-header__desc">
              {loading
                ? "Querying TMDB catalog..."
                : `${formatCompactNumber(totalResults)} titles found · Page ${page} of ${totalPages}`}
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div className="ch-segmented">
              <button
                className={`ch-segmented__btn ${mediaType === "movie" ? "active" : ""}`}
                onClick={() => {
                  setMediaType("movie");
                  setSelectedGenres([]);
                  setSortBy("popularity.desc");
                  setPage(1);
                }}
              >
                <i className="bi bi-film" style={{ marginRight: 6 }}></i>Movies
              </button>
              <button
                className={`ch-segmented__btn ${mediaType === "tv" ? "active" : ""}`}
                onClick={() => {
                  setMediaType("tv");
                  setSelectedGenres([]);
                  setSortBy("popularity.desc");
                  setPage(1);
                }}
              >
                <i className="bi bi-tv" style={{ marginRight: 6 }}></i>TV Shows
              </button>
            </div>

            <div className="ch-segmented" role="group" aria-label="View mode">
              <button
                className={`ch-segmented__btn ${viewMode === "grid" ? "active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid view"
                aria-label="Grid view"
              >
                <i className="bi bi-grid-3x3-gap-fill"></i>
              </button>
              <button
                className={`ch-segmented__btn ${viewMode === "list" ? "active" : ""}`}
                onClick={() => setViewMode("list")}
                title="List view"
                aria-label="List view"
              >
                <i className="bi bi-list-ul"></i>
              </button>
            </div>
          </div>
        </div>

        {/* INDUSTRY QUICK PILLS */}
        <div className="ch-chip-bar" style={{ marginBottom: 14 }}>
          {[
            { code: "ta", label: "Tamil · Kollywood" },
            { code: "ta|hi|te|ml|kn|bn|mr|pa", label: "All Indian Cinema" },
            { code: "hi", label: "Hindi · Bollywood" },
            { code: "te", label: "Telugu · Tollywood" },
            { code: "ml", label: "Malayalam · Mollywood" },
            { code: "kn", label: "Kannada · Sandalwood" },
            { code: "en", label: "English · Hollywood" },
            { code: "", label: "Global" },
          ].map((ind) => (
            <button
              key={ind.label}
              className={`ch-chip ${language === ind.code ? "active" : ""}`}
              onClick={() => {
                setLanguage(ind.code);
                setPage(1);
              }}
            >
              {ind.label}
            </button>
          ))}
        </div>

        {/* FILTER CONSOLE */}
        <div className="ch-filter-panel">
          <div>
            <label className="ch-label" htmlFor="disc-sort">Sort Order</label>
            <select
              id="disc-sort"
              className="ch-select"
              style={{ width: "100%" }}
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ch-label" htmlFor="disc-lang">Original Language</label>
            <select
              id="disc-lang"
              className="ch-select"
              style={{ width: "100%" }}
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
            >
              {LANGUAGE_OPTIONS.map((o) => (
                <option key={o.code} value={o.code}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="ch-label" htmlFor="disc-from">From Year</label>
            <input
              id="disc-from"
              type="number"
              className="ch-input"
              style={{ width: "100%" }}
              placeholder="e.g. 2010"
              min="1900"
              max={currentYear + 2}
              value={yearFrom}
              onChange={(e) => {
                setYearFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="ch-label" htmlFor="disc-to">To Year</label>
            <input
              id="disc-to"
              type="number"
              className="ch-input"
              style={{ width: "100%" }}
              placeholder={`e.g. ${currentYear}`}
              min="1900"
              max={currentYear + 2}
              value={yearTo}
              onChange={(e) => {
                setYearTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className="ch-label" htmlFor="disc-rating">
              Min Score: {minRating > 0 ? `${minRating}+ / 10` : "Any"}
            </label>
            <input
              id="disc-rating"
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

          <div>
            <button
              className="ch-btn ch-btn--secondary"
              style={{ width: "100%" }}
              onClick={resetAll}
              disabled={!hasFilters}
            >
              <i className="bi bi-arrow-counterclockwise"></i> Clear All
            </button>
          </div>
        </div>

        {/* MULTI-GENRE CHIPS */}
        {genres.length > 0 && (
          <div style={{ marginBottom: 18 }}>
            <span className="ch-label">Genres (multi-select)</span>
            <div className="ch-chip-bar">
              {genres.map((g) => (
                <button
                  key={g.id}
                  className={`ch-chip ${selectedGenres.includes(g.id) ? "active" : ""}`}
                  onClick={() => toggleGenre(g.id)}
                >
                  {selectedGenres.includes(g.id) && <i className="bi bi-check-lg"></i>}
                  {g.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ACTIVE FILTER CHIPS */}
        {hasFilters && (
          <div className="ch-active-filters">
            {selectedGenres.map((id) => {
              const name = genres.find((g) => g.id === id)?.name || id;
              return (
                <span key={id} className="ch-filter-tag">
                  {name}
                  <button onClick={() => toggleGenre(id)} aria-label={`Remove ${name} filter`}>
                    <i className="bi bi-x"></i>
                  </button>
                </span>
              );
            })}
            {language && (
              <span className="ch-filter-tag">
                Language:{" "}
                {language.includes("|") ? "All Indian Cinema" : getLanguageName(language)}
                <button onClick={() => setLanguage("")} aria-label="Remove language filter">
                  <i className="bi bi-x"></i>
                </button>
              </span>
            )}
            {(yearFrom || yearTo) && (
              <span className="ch-filter-tag">
                Years: {yearFrom || "Any"} – {yearTo || "Any"}
                <button
                  onClick={() => {
                    setYearFrom("");
                    setYearTo("");
                  }}
                  aria-label="Remove year filter"
                >
                  <i className="bi bi-x"></i>
                </button>
              </span>
            )}
            {minRating > 0 && (
              <span className="ch-filter-tag">
                Score ≥ {minRating}
                <button onClick={() => setMinRating(0)} aria-label="Remove score filter">
                  <i className="bi bi-x"></i>
                </button>
              </span>
            )}
          </div>
        )}

        {/* RESULTS */}
        {loading ? (
          <GridSkeleton count={15} />
        ) : error ? (
          <ErrorState title="Could not load catalog" message={error} onRetry={fetchResults} />
        ) : results.length === 0 ? (
          <ErrorState
            icon="bi-sliders"
            title="No titles match these filters"
            message="Try removing one or more genre, year, or rating filters."
            onRetry={resetAll}
            actionTo={null}
          />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="ch-grid">
                {results.map((item) => (
                  <MovieCard
                    key={item.id}
                    movie={item}
                    isTvShow={mediaType === "tv"}
                    showTypeBadge
                  />
                ))}
              </div>
            ) : (
              <div className="ch-list">
                {results.map((item) => {
                  const title = getItemTitle(item);
                  const saved = isFavorite(item.id, mediaType);
                  const detailUrl = mediaType === "tv" ? `/tv/${item.id}` : `/movie/${item.id}`;
                  return (
                    <article key={item.id} className="ch-list-card">
                      <Link to={detailUrl}>
                        <img
                          src={getPosterUrl(item.poster_path, "w185")}
                          alt={title}
                          className="ch-list-card__poster"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = POSTER_FALLBACK;
                          }}
                        />
                      </Link>
                      <div className="ch-list-card__body">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                          <div>
                            <Link to={detailUrl}>
                              <h3 className="ch-list-card__title">{title}</h3>
                            </Link>
                            <div style={{ fontSize: "0.78rem", color: "var(--ch-text-muted)", marginTop: 2 }}>
                              {getYear(getItemDate(item))} · {getLanguageName(item.original_language)} ·{" "}
                              {formatCompactNumber(item.vote_count)} votes
                            </div>
                          </div>
                          <RatingRing value={item.vote_average} size={40} stroke={3.2} />
                        </div>
                        <p className="ch-list-card__overview">
                          {item.overview || "No overview available."}
                        </p>
                        <div className="ch-list-card__actions">
                          <Link to={detailUrl} className="ch-btn ch-btn--primary ch-btn--sm">
                            View Details
                          </Link>
                          <button
                            className="ch-btn ch-btn--secondary ch-btn--sm"
                            onClick={() => {
                              const added = toggleFavorite(item, mediaType);
                              showToast(
                                added ? `Added "${title}" to watchlist` : `Removed "${title}" from watchlist`,
                                { type: added ? "success" : "info", duration: 2000 }
                              );
                            }}
                          >
                            <i className={`bi ${saved ? "bi-bookmark-check-fill" : "bi-bookmark-plus"}`}></i>
                            {saved ? "Saved" : "Watchlist"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default Discover;
