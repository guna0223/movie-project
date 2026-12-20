import React, { useState, useEffect, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { searchMulti } from "../../services/api";
import MovieCard from "../MovieCard/MovieCard";
import { GridSkeleton } from "../Skeleton/Skeleton";
import Pagination from "../Pagination/Pagination";
import ErrorState from "../ErrorState/ErrorState";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import {
  getProfileUrl,
  getMediaType,
  getItemTitle,
  getItemDate,
  PROFILE_FALLBACK,
  formatCompactNumber,
} from "../../utils/formatters";

const SearchResult = () => {
  const { query = "" } = useParams();
  const navigate = useNavigate();
  const decodedQuery = decodeURIComponent(query);
  useDocumentTitle(`Search: ${decodedQuery}`);

  const [inputVal, setInputVal] = useState(decodedQuery);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [typeFilter, setTypeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");

  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    setInputVal(decodedQuery);
    setPage(1);
    setTypeFilter("all");
  }, [decodedQuery]);

  useEffect(() => {
    if (!decodedQuery.trim()) {
      setLoading(false);
      setResults([]);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    searchMulti(decodedQuery, page, controller.signal)
      .then((data) => {
        setResults(data?.results || []);
        setTotalPages(Math.min(data?.total_pages || 1, 500));
        setTotalResults(data?.total_results || 0);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err?.message || "Failed to fetch search results.");
          setResults([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [decodedQuery, page, retryTick]);

  const counts = useMemo(() => {
    const c = { all: results.length, movie: 0, tv: 0, person: 0 };
    results.forEach((item) => {
      const t = getMediaType(item);
      if (c[t] !== undefined) c[t] += 1;
    });
    return c;
  }, [results]);

  const visibleResults = useMemo(() => {
    let list =
      typeFilter === "all"
        ? [...results]
        : results.filter((item) => getMediaType(item) === typeFilter);

    if (sortBy === "rating") list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    else if (sortBy === "newest") list.sort((a, b) => (getItemDate(b) || "").localeCompare(getItemDate(a) || ""));
    else if (sortBy === "title") list.sort((a, b) => getItemTitle(a).localeCompare(getItemTitle(b)));
    return list;
  }, [results, typeFilter, sortBy]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    if (!trimmed) return;
    navigate(`/search/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="ch-page">
      <div className="ch-container">
        <div className="ch-page-header">
          <div>
            <span className="ch-section__eyebrow">Multi-Search</span>
            <h1 className="ch-page-header__title">Results for “{decodedQuery}”</h1>
            <p className="ch-page-header__desc">
              {loading
                ? "Searching movies, TV series, and people..."
                : `${formatCompactNumber(totalResults)} total matches found on TMDB`}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="ch-search-form" style={{ minWidth: 280 }}>
            <i className="bi bi-search"></i>
            <input
              type="text"
              className="ch-search-input"
              placeholder="Refine your search..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
            <button type="submit" className="ch-btn ch-btn--primary ch-btn--sm">
              Search
            </button>
          </form>
        </div>

        {/* FILTER & SORT BAR */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 22 }}>
          <div className="ch-segmented">
            {[
              { id: "all", label: `All (${counts.all})` },
              { id: "movie", label: `Movies (${counts.movie})` },
              { id: "tv", label: `TV (${counts.tv})` },
              { id: "person", label: `People (${counts.person})` },
            ].map((t) => (
              <button
                key={t.id}
                className={`ch-segmented__btn ${typeFilter === t.id ? "active" : ""}`}
                onClick={() => setTypeFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            className="ch-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort search results"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Newest</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
        </div>

        {loading ? (
          <GridSkeleton count={12} />
        ) : error ? (
          <ErrorState title="Search Failed" message={error} onRetry={() => setRetryTick((n) => n + 1)} />
        ) : visibleResults.length === 0 ? (
          <ErrorState
            icon="bi-search"
            title="No matching results"
            message={`Try a different keyword or switch the media filter tab above.`}
            actionLabel="Explore Catalog"
            actionTo="/discover"
          />
        ) : (
          <>
            <div className="ch-grid">
              {visibleResults.map((item) => {
                const type = getMediaType(item);
                if (type === "person") {
                  return (
                    <Link
                      key={`person-${item.id}`}
                      to={`/person/${item.id}`}
                      className="ch-person-card"
                      style={{ justifyContent: "center", padding: "22px 14px" }}
                    >
                      <img
                        src={getProfileUrl(item.profile_path, "w185")}
                        alt={item.name}
                        className="ch-person-card__avatar"
                        style={{ width: 112, height: 112 }}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = PROFILE_FALLBACK;
                        }}
                      />
                      <span className="ch-badge ch-badge--sky" style={{ marginBottom: 8 }}>
                        Person
                      </span>
                      <h3 className="ch-person-card__name">{item.name}</h3>
                      <p className="ch-person-card__role">
                        {item.known_for_department || "Talent"}
                      </p>
                    </Link>
                  );
                }
                return (
                  <MovieCard
                    key={`${type}-${item.id}`}
                    movie={item}
                    isTvShow={type === "tv"}
                    showTypeBadge
                  />
                );
              })}
            </div>

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default SearchResult;
