import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useMovieContext } from "../contexts/MovieContext";
import { useToast } from "../contexts/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import MovieCard from "../components/MovieCard/MovieCard";
import { StatCard, HorizontalBarChart, VerticalBarChart } from "../components/Charts/Charts";
import ErrorState from "../components/ErrorState/ErrorState";
import { getMovieGenres, getTvGenres } from "../services/api";
import { getItemTitle, getItemDate } from "../utils/formatters";

const Favorite = () => {
  useDocumentTitle("My Watchlist");
  const {
    favorites,
    recentlyViewed,
    updateWatchStatus,
    clearFavorites,
    clearRecentlyViewed,
  } = useMovieContext();
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "recent" ? "recent" : "watchlist";

  const [tab, setTab] = useState(initialTab);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("added");
  const [localSearch, setLocalSearch] = useState("");
  const [genreMap, setGenreMap] = useState({});

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "recent" || t === "watchlist") setTab(t);
  }, [searchParams]);

  useEffect(() => {
    Promise.allSettled([getMovieGenres(), getTvGenres()]).then(([mg, tg]) => {
      const map = {};
      if (mg.status === "fulfilled") mg.value.forEach((g) => (map[g.id] = g.name));
      if (tg.status === "fulfilled") tg.value.forEach((g) => (map[g.id] = g.name));
      setGenreMap(map);
    });
  }, []);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setSearchParams(nextTab === "recent" ? { tab: "recent" } : {});
  };

  // Compute personal library stats & charts from real saved items
  const insights = useMemo(() => {
    const movieCount = favorites.filter((f) => f.media_type === "movie").length;
    const tvCount = favorites.filter((f) => f.media_type === "tv").length;
    const completedCount = favorites.filter((f) => f.watchStatus === "completed").length;
    const watchingCount = favorites.filter((f) => f.watchStatus === "watching").length;
    const rated = favorites.filter((f) => f.vote_average > 0);
    const avgScore =
      rated.length > 0
        ? (rated.reduce((s, f) => s + f.vote_average, 0) / rated.length).toFixed(1)
        : "—";

    const genreCounts = {};
    favorites.forEach((item) => {
      const ids = item.genre_ids?.length
        ? item.genre_ids
        : (item.genres || []).map((g) => g.id);
      ids.forEach((id) => {
        const name = genreMap[id];
        if (name) genreCounts[name] = (genreCounts[name] || 0) + 1;
      });
    });
    const topGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));

    const buckets = [
      { label: "< 5", value: 0, color: "#881337" },
      { label: "5-6", value: 0, color: "#F59E0B" },
      { label: "6-7", value: 0, color: "#0F766E" },
      { label: "7-8", value: 0, color: "#15803D" },
      { label: "8+", value: 0, color: "#172554" },
    ];
    favorites.forEach((item) => {
      const v = item.vote_average || 0;
      if (v <= 0) return;
      if (v < 5) buckets[0].value += 1;
      else if (v < 6) buckets[1].value += 1;
      else if (v < 7) buckets[2].value += 1;
      else if (v < 8) buckets[3].value += 1;
      else buckets[4].value += 1;
    });

    return { movieCount, tvCount, completedCount, watchingCount, avgScore, topGenres, buckets };
  }, [favorites, genreMap]);

  const filteredWatchlist = useMemo(() => {
    let list = [...favorites];
    if (typeFilter !== "all") list = list.filter((i) => i.media_type === typeFilter);
    if (statusFilter !== "all") list = list.filter((i) => (i.watchStatus || "plan") === statusFilter);
    if (localSearch.trim()) {
      const q = localSearch.trim().toLowerCase();
      list = list.filter((i) => getItemTitle(i).toLowerCase().includes(q));
    }
    if (sortBy === "rating") list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    else if (sortBy === "newest") list.sort((a, b) => (getItemDate(b) || "").localeCompare(getItemDate(a) || ""));
    else if (sortBy === "title") list.sort((a, b) => getItemTitle(a).localeCompare(getItemTitle(b)));
    else list.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    return list;
  }, [favorites, typeFilter, statusFilter, localSearch, sortBy]);

  const handleStatusChange = (id, mediaType, status) => {
    updateWatchStatus(id, mediaType, status);
    const label = status === "completed" ? "Completed" : status === "watching" ? "Watching" : "Plan to Watch";
    showToast(`Marked as "${label}"`, { type: "info", duration: 1800 });
  };

  return (
    <div className="ch-page">
      <div className="ch-container">
        <div className="ch-page-header">
          <div>
            <span className="ch-section__eyebrow">Personal Library</span>
            <h1 className="ch-page-header__title">
              {tab === "watchlist" ? "My Watchlist" : "Recently Viewed"}
            </h1>
            <p className="ch-page-header__desc">
              {tab === "watchlist"
                ? `${favorites.length} saved titles · Track your watching progress and taste analytics`
                : `${recentlyViewed.length} recently explored movies & TV series`}
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div className="ch-segmented">
              <button
                className={`ch-segmented__btn ${tab === "watchlist" ? "active" : ""}`}
                onClick={() => handleTabChange("watchlist")}
              >
                <i className="bi bi-bookmark-heart" style={{ marginRight: 6 }}></i>
                Watchlist ({favorites.length})
              </button>
              <button
                className={`ch-segmented__btn ${tab === "recent" ? "active" : ""}`}
                onClick={() => handleTabChange("recent")}
              >
                <i className="bi bi-clock-history" style={{ marginRight: 6 }}></i>
                Recent ({recentlyViewed.length})
              </button>
            </div>

            {tab === "watchlist" && favorites.length > 0 && (
              <button
                className="ch-btn ch-btn--danger ch-btn--sm"
                onClick={() => {
                  if (window.confirm("Remove all items from your watchlist?")) {
                    clearFavorites();
                    showToast("Watchlist cleared", { type: "info" });
                  }
                }}
              >
                <i className="bi bi-trash3"></i> Clear All
              </button>
            )}

            {tab === "recent" && recentlyViewed.length > 0 && (
              <button
                className="ch-btn ch-btn--danger ch-btn--sm"
                onClick={() => {
                  clearRecentlyViewed();
                  showToast("Viewing history cleared", { type: "info" });
                }}
              >
                <i className="bi bi-trash3"></i> Clear History
              </button>
            )}
          </div>
        </div>

        {tab === "watchlist" ? (
          favorites.length === 0 ? (
            <ErrorState
              icon="bi-bookmark-heart"
              title="Your Watchlist is Empty"
              message="Start exploring trending movies and TV shows. Click the heart button on any card to save it here."
              actionLabel="Discover Titles"
              actionTo="/discover"
            />
          ) : (
            <>
              {/* PERSONAL DASHBOARD STATS */}
              <div className="ch-stats-grid" style={{ marginBottom: 22 }}>
                <StatCard
                  icon="bi-collection-play-fill"
                  label="Total Saved"
                  value={favorites.length}
                  hint={`${insights.movieCount} Movies · ${insights.tvCount} TV`}
                  color="var(--ch-accent)"
                />
                <StatCard
                  icon="bi-star-fill"
                  label="Average Score"
                  value={insights.avgScore === "—" ? "—" : `${insights.avgScore} / 10`}
                  hint="Across rated items"
                  color="var(--ch-amber)"
                />
                <StatCard
                  icon="bi-play-circle-fill"
                  label="Currently Watching"
                  value={insights.watchingCount}
                  hint="Active titles"
                  color="var(--ch-sky)"
                />
                <StatCard
                  icon="bi-check2-circle"
                  label="Completed"
                  value={insights.completedCount}
                  hint={`${favorites.length > 0 ? Math.round((insights.completedCount / favorites.length) * 100) : 0}% finished`}
                  color="var(--ch-emerald)"
                />
              </div>

              {/* PERSONAL CHARTS */}
              {(insights.topGenres.length > 0 || favorites.length >= 2) && (
                <div className="ch-charts-grid" style={{ marginBottom: 26 }}>
                  <HorizontalBarChart
                    title="Your Top Genres"
                    subtitle="Breakdown of genres saved in your watchlist"
                    items={insights.topGenres}
                    formatValue={(v) => `${v} ${v === 1 ? "title" : "titles"}`}
                  />
                  <VerticalBarChart
                    title="Rating Distribution"
                    subtitle="TMDB score buckets across your saved titles"
                    items={insights.buckets}
                  />
                </div>
              )}

              {/* FILTER BAR */}
              <div className="ch-filter-panel">
                <div>
                  <label className="ch-label" htmlFor="wl-search">Search Watchlist</label>
                  <input
                    id="wl-search"
                    type="text"
                    className="ch-input"
                    style={{ width: "100%" }}
                    placeholder="Filter by title..."
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.target.value)}
                  />
                </div>

                <div>
                  <label className="ch-label" htmlFor="wl-type">Type</label>
                  <select
                    id="wl-type"
                    className="ch-select"
                    style={{ width: "100%" }}
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                  >
                    <option value="all">All Types</option>
                    <option value="movie">Movies ({insights.movieCount})</option>
                    <option value="tv">TV Shows ({insights.tvCount})</option>
                  </select>
                </div>

                <div>
                  <label className="ch-label" htmlFor="wl-status">Status</label>
                  <select
                    id="wl-status"
                    className="ch-select"
                    style={{ width: "100%" }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="plan">Plan to Watch</option>
                    <option value="watching">Watching</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="ch-label" htmlFor="wl-sort">Sort By</label>
                  <select
                    id="wl-sort"
                    className="ch-select"
                    style={{ width: "100%" }}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="added">Recently Added</option>
                    <option value="rating">Highest Rated</option>
                    <option value="newest">Newest Release</option>
                    <option value="title">Title (A–Z)</option>
                  </select>
                </div>
              </div>

              {filteredWatchlist.length === 0 ? (
                <ErrorState
                  icon="bi-funnel"
                  title="No matching saved titles"
                  message="Try clearing your search or status filter."
                  onRetry={() => {
                    setLocalSearch("");
                    setTypeFilter("all");
                    setStatusFilter("all");
                  }}
                  actionTo={null}
                />
              ) : (
                <div className="ch-grid">
                  {filteredWatchlist.map((item) => (
                    <MovieCard
                      key={`${item.media_type}-${item.id}`}
                      movie={item}
                      isTvShow={item.media_type === "tv"}
                      showTypeBadge
                      watchStatus={item.watchStatus || "plan"}
                      onWatchStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              )}
            </>
          )
        ) : recentlyViewed.length === 0 ? (
          <ErrorState
            icon="bi-clock-history"
            title="No Recently Viewed Titles"
            message="Movies and TV shows you visit will automatically appear here for quick access."
            actionLabel="Browse Home"
            actionTo="/"
          />
        ) : (
          <div className="ch-grid">
            {recentlyViewed.map((item) => (
              <MovieCard
                key={`${item.media_type}-${item.id}`}
                movie={item}
                isTvShow={item.media_type === "tv"}
                showTypeBadge
              />
            ))}
          </div>
        )}

        {tab === "watchlist" && favorites.length > 0 && (
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <Link to="/discover" className="ch-btn ch-btn--secondary">
              <i className="bi bi-plus-lg"></i> Discover More Titles
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorite;
