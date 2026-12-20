import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  getPopularTamilMovies,
  getPopularIndianMovies,
  getTrending,
  getTopRatedMoviesPage,
  getPopularTvShows,
  getMovieGenres,
  getTvGenres,
  getMovieDetails,
} from "../services/api";
import { useCurrency } from "../contexts/CurrencyContext";
import {
  StatCard,
  HorizontalBarChart,
  VerticalBarChart,
  RatingRing,
  INDIAN_CHART_PALETTE,
} from "../components/Charts/Charts";
import ErrorState from "../components/ErrorState/ErrorState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  getPosterUrl,
  getItemTitle,
  getItemDate,
  getLanguageName,
  getMediaType,
  getItemRoute,
  formatCompactNumber,
  formatNumber,
  formatDate,
  POSTER_FALLBACK,
} from "../utils/formatters";

const Analytics = () => {
  useDocumentTitle("India Box Office & Insights");
  const navigate = useNavigate();
  const { toInr, formatINR, formatINRCompact } = useCurrency();

  const [dataset, setDataset] = useState("tamil");
  const [rawData, setRawData] = useState({
    tamil: [],
    indian: [],
    trending: [],
    topRated: [],
    popularTv: [],
  });
  const [boxOffice, setBoxOffice] = useState([]);
  const [financialMap, setFinancialMap] = useState({});
  const [boxOfficeLoading, setBoxOfficeLoading] = useState(false);
  const [genreMap, setGenreMap] = useState({});
  const [sortCol, setSortCol] = useState("popularity");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ta, ind, tr, top, tv, mg, tg] = await Promise.all([
        getPopularTamilMovies(1),
        getPopularIndianMovies("", 1),
        getTrending("all", "week", 1),
        getTopRatedMoviesPage(1),
        getPopularTvShows(1),
        getMovieGenres(),
        getTvGenres(),
      ]);

      const map = {};
      (mg || []).forEach((g) => (map[g.id] = g.name));
      (tg || []).forEach((g) => (map[g.id] = g.name));
      setGenreMap(map);

      setRawData({
        tamil: ta?.results || [],
        indian: ind?.results || [],
        trending: tr?.results || [],
        topRated: top?.results || [],
        popularTv: tv?.results || [],
      });
    } catch (err) {
      setError(err?.message || "Failed to load live TMDB analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const activeItems = useMemo(() => rawData[dataset] || [], [rawData, dataset]);

  // Fetch real budget & box office from TMDB details for top 12 movies in the current snapshot
  useEffect(() => {
    const movieCandidates = activeItems
      .filter((i) => getMediaType(i, dataset === "popularTv" ? "tv" : "movie") === "movie")
      .slice(0, 12);

    if (movieCandidates.length === 0) {
      setBoxOffice([]);
      setFinancialMap({});
      return;
    }

    const controller = new AbortController();
    setBoxOfficeLoading(true);

    Promise.allSettled(
      movieCandidates.map((m) => getMovieDetails(m.id, controller.signal))
    )
      .then((results) => {
        if (controller.signal.aborted) return;
        const map = {};
        const rows = [];
        results.forEach((r) => {
          if (r.status !== "fulfilled" || !r.value) return;
          const budgetUsd = r.value.budget || 0;
          const revenueUsd = r.value.revenue || 0;
          map[r.value.id] = { budgetUsd, revenueUsd };
          if (revenueUsd > 0 || budgetUsd > 0) {
            rows.push({
              id: r.value.id,
              title: r.value.title,
              budgetUsd,
              revenueUsd,
            });
          }
        });
        rows.sort((a, b) => (b.revenueUsd || b.budgetUsd) - (a.revenueUsd || a.budgetUsd));
        setFinancialMap(map);
        setBoxOffice(rows);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBoxOfficeLoading(false);
      });

    return () => controller.abort();
  }, [activeItems, dataset]);

  const metrics = useMemo(() => {
    const rated = activeItems.filter((i) => i.vote_average > 0);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((s, i) => s + i.vote_average, 0) / rated.length).toFixed(2)
        : "0.0";
    const avgPopularity =
      activeItems.length > 0
        ? Math.round(activeItems.reduce((s, i) => s + (i.popularity || 0), 0) / activeItems.length)
        : 0;
    const totalVotes = activeItems.reduce((s, i) => s + (i.vote_count || 0), 0);
    const topItem = [...rated].sort((a, b) => b.vote_average - a.vote_average)[0];

    // Genre breakdown
    const genreCounts = {};
    const genreScoreSum = {};
    activeItems.forEach((item) => {
      (item.genre_ids || []).forEach((id) => {
        const name = genreMap[id];
        if (!name) return;
        genreCounts[name] = (genreCounts[name] || 0) + 1;
        genreScoreSum[name] = (genreScoreSum[name] || 0) + (item.vote_average || 0);
      });
    });
    const genreBars = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([label, value], idx) => ({
        label,
        value,
        color: INDIAN_CHART_PALETTE[idx % INDIAN_CHART_PALETTE.length],
        extra: `avg ${(genreScoreSum[label] / value).toFixed(1)}`,
      }));

    // Language breakdown
    const langCounts = {};
    activeItems.forEach((item) => {
      const lang = getLanguageName(item.original_language);
      langCounts[lang] = (langCounts[lang] || 0) + 1;
    });
    const langBars = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value], idx) => ({
        label,
        value,
        color: idx === 0 ? "#172554" : idx === 1 ? "#0F766E" : "#4338CA",
      }));

    // Rating histogram using semantic Indian palette
    const ratingBuckets = [
      { label: "< 5.0", value: 0, color: "#881337" },
      { label: "5-5.9", value: 0, color: "#F59E0B" },
      { label: "6-6.9", value: 0, color: "#F59E0B" },
      { label: "7-7.9", value: 0, color: "#0F766E" },
      { label: "8-8.9", value: 0, color: "#15803D" },
      { label: "9+", value: 0, color: "#172554" },
    ];
    rated.forEach((item) => {
      const v = item.vote_average;
      if (v < 5) ratingBuckets[0].value += 1;
      else if (v < 6) ratingBuckets[1].value += 1;
      else if (v < 7) ratingBuckets[2].value += 1;
      else if (v < 8) ratingBuckets[3].value += 1;
      else if (v < 9) ratingBuckets[4].value += 1;
      else ratingBuckets[5].value += 1;
    });

    // Release decade distribution
    const decadeMap = {};
    activeItems.forEach((item) => {
      const y = Number((getItemDate(item) || "").slice(0, 4));
      if (!y || Number.isNaN(y)) return;
      const decade = `${Math.floor(y / 10) * 10}s`;
      decadeMap[decade] = (decadeMap[decade] || 0) + 1;
    });
    const decadeBars = Object.entries(decadeMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, value]) => ({ label, value, color: "#4338CA" }));

    return {
      avgRating,
      avgPopularity,
      totalVotes,
      topItem,
      genreBars,
      langBars,
      ratingBuckets,
      decadeBars,
    };
  }, [activeItems, genreMap]);

  const boxOfficeBars = useMemo(
    () =>
      boxOffice.map((m) => {
        const revInr = toInr(m.revenueUsd);
        const budInr = toInr(m.budgetUsd);
        return {
          label: m.title,
          value: revInr > 0 ? revInr : budInr,
          color: revInr >= budInr && revInr > 0 ? "#15803D" : revInr > 0 ? "#881337" : "#0F766E",
          extra: budInr > 0 ? `Budget ${formatINRCompact(budInr)}` : undefined,
          tooltip: `${m.title}\nBox Office: ${revInr > 0 ? formatINR(revInr) : "N/A"}\nBudget: ${budInr > 0 ? formatINR(budInr) : "N/A"}`,
        };
      }),
    [boxOffice, toInr, formatINR, formatINRCompact]
  );

  const totalBoxOfficeInr = useMemo(
    () => boxOffice.reduce((sum, m) => sum + toInr(m.revenueUsd), 0),
    [boxOffice, toInr]
  );

  const sortedRows = useMemo(() => {
    const list = [...activeItems];
    if (sortCol === "rating") list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    else if (sortCol === "votes") list.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
    else if (sortCol === "date") list.sort((a, b) => (getItemDate(b) || "").localeCompare(getItemDate(a) || ""));
    else list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    return list;
  }, [activeItems, sortCol]);

  return (
    <div className="ch-page">
      <div className="ch-container">
        <div className="ch-page-header">
          <div>
            <span className="ch-section__eyebrow">Tamil Nadu & India · Live Insights</span>
            <h1 className="ch-page-header__title">Box Office & Insights Dashboard</h1>
            <p className="ch-page-header__desc">
              Real-time budgets, box office collections, genre distributions, and audience metrics.
            </p>
          </div>

          <div className="ch-segmented" role="tablist" aria-label="Analytics dataset">
            {[
              { id: "tamil", label: "Tamil (Kollywood)" },
              { id: "indian", label: "Indian Cinema" },
              { id: "trending", label: "Global Trending" },
              { id: "topRated", label: "Top Rated" },
              { id: "popularTv", label: "Popular TV" },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`ch-segmented__btn ${dataset === tab.id ? "active" : ""}`}
                onClick={() => setDataset(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="ch-stats-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ch-skeleton" style={{ height: 108, borderRadius: 7 }} />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="Unable to Load Analytics" message={error} onRetry={loadAnalytics} />
        ) : (
          <>
            {/* KPI CARDS */}
            <div className="ch-stats-grid">
              <StatCard
                icon="bi-currency-rupee"
                label="Top Movies Box Office"
                value={totalBoxOfficeInr > 0 ? formatINRCompact(totalBoxOfficeInr) : "—"}
                hint={boxOffice.length > 0 ? `Combined across ${boxOffice.length} movies` : "Select a movie dataset"}
                color="#15803D"
              />
              <StatCard
                icon="bi-star-half"
                label="Average Rating"
                value={`${metrics.avgRating} / 10`}
                hint={`Across ${formatNumber(activeItems.length)} titles`}
                color="#F59E0B"
              />
              <StatCard
                icon="bi-people-fill"
                label="Total Votes"
                value={formatCompactNumber(metrics.totalVotes)}
                hint={`${formatNumber(metrics.totalVotes)} audience ratings`}
                color="#0F766E"
              />
              <StatCard
                icon="bi-trophy-fill"
                label="Highest Rated Title"
                value={metrics.topItem ? `${metrics.topItem.vote_average.toFixed(1)}` : "—"}
                hint={metrics.topItem ? getItemTitle(metrics.topItem) : ""}
                color="#172554"
              />
            </div>

            {/* INR BOX OFFICE CHART */}
            {dataset !== "popularTv" && (boxOfficeLoading || boxOfficeBars.length > 0) && (
              <div style={{ marginTop: 20 }}>
                {boxOfficeLoading ? (
                  <div className="ch-skeleton" style={{ height: 220, borderRadius: 7 }} />
                ) : (
                  <HorizontalBarChart
                    title="Box Office Collections"
                    subtitle="Hover any bar to view exact collection and budget totals."
                    items={boxOfficeBars.slice(0, 8)}
                    formatValue={(v) => formatINRCompact(v)}
                    legend={[
                      { label: "Gross ≥ Budget (Profitable)", color: "#15803D" },
                      { label: "Gross < Budget", color: "#881337" },
                      { label: "Budget Only Reported", color: "#0F766E" },
                    ]}
                  />
                )}
              </div>
            )}

            {/* CHARTS GRID */}
            <div className="ch-charts-grid">
              <HorizontalBarChart
                title="Top Genres & Average Score"
                subtitle="Most represented genres in this live snapshot"
                items={metrics.genreBars}
                barColor="palette"
                formatValue={(v) => `${formatNumber(v)} titles`}
              />
              <VerticalBarChart
                title="Audience Score Distribution"
                subtitle="Title counts across TMDB rating bands"
                items={metrics.ratingBuckets}
                legend={[
                  { label: "Low (< 5)", color: "#881337" },
                  { label: "Mid (5–6.9)", color: "#F59E0B" },
                  { label: "Strong (7–7.9)", color: "#0F766E" },
                  { label: "Acclaimed (8+)", color: "#15803D" },
                ]}
              />
              <HorizontalBarChart
                title="Original Language Share"
                subtitle="Language mix across current snapshot"
                items={metrics.langBars}
                formatValue={(v) =>
                  `${formatNumber(v)} (${Math.round((v / Math.max(activeItems.length, 1)) * 100)}%)`
                }
              />
              <VerticalBarChart
                title="Release Decade Breakdown"
                subtitle="Distribution by release / premiere decade"
                items={metrics.decadeBars}
                color="#4338CA"
              />
            </div>

            {/* SORTABLE LEADERBOARD */}
            <section className="ch-section" style={{ marginTop: 32 }}>
              <div className="ch-section__header">
                <div className="ch-section__title-group">
                  <span className="ch-section__eyebrow">Leaderboard</span>
                  <h2 className="ch-section__title">Title Breakdown Table</h2>
                </div>
                <select
                  className="ch-select"
                  value={sortCol}
                  onChange={(e) => setSortCol(e.target.value)}
                  aria-label="Sort leaderboard"
                >
                  <option value="popularity">Sort by Popularity</option>
                  <option value="rating">Sort by Score</option>
                  <option value="votes">Sort by Votes</option>
                  <option value="date">Sort by Release Date</option>
                </select>
              </div>

              <div className="ch-table-wrap">
                <table className="ch-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Title</th>
                      <th>Type</th>
                      <th>Language</th>
                      <th>Release</th>
                      {dataset !== "popularTv" && <th>Budget</th>}
                      {dataset !== "popularTv" && <th>Box Office</th>}
                      <th>Votes</th>
                      <th>Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRows.map((item, idx) => {
                      const type = getMediaType(item, dataset === "popularTv" ? "tv" : "movie");
                      const fin = financialMap[item.id];
                      const budgetInr = fin?.budgetUsd > 0 ? toInr(fin.budgetUsd) : 0;
                      const revenueInr = fin?.revenueUsd > 0 ? toInr(fin.revenueUsd) : 0;
                      return (
                        <tr
                          key={`${type}-${item.id}`}
                          onClick={() => navigate(getItemRoute(item, type))}
                        >
                          <td className="tabular-nums" style={{ fontWeight: 700, color: "var(--ch-text-muted)" }}>
                            {idx + 1}
                          </td>
                          <td>
                            <div className="ch-table__media">
                              <img
                                src={getPosterUrl(item.poster_path, "w92")}
                                alt={getItemTitle(item)}
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.src = POSTER_FALLBACK;
                                }}
                              />
                              <div>
                                <div className="ch-table__title">{getItemTitle(item)}</div>
                                <div className="ch-table__sub">
                                  {(item.genre_ids || [])
                                    .slice(0, 2)
                                    .map((g) => genreMap[g])
                                    .filter(Boolean)
                                    .join(" · ") || "General"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`ch-badge ${type === "tv" ? "ch-badge--sky" : "ch-badge--indigo"}`}>
                              {type === "tv" ? "TV" : "Movie"}
                            </span>
                          </td>
                          <td>{getLanguageName(item.original_language)}</td>
                          <td className="tabular-nums">{formatDate(getItemDate(item))}</td>
                          {dataset !== "popularTv" && (
                            <td className="tabular-nums" title={budgetInr > 0 ? formatINR(budgetInr) : undefined}>
                              {budgetInr > 0 ? formatINRCompact(budgetInr) : "—"}
                            </td>
                          )}
                          {dataset !== "popularTv" && (
                            <td className="tabular-nums" title={revenueInr > 0 ? formatINR(revenueInr) : undefined}>
                              {revenueInr > 0 ? formatINRCompact(revenueInr) : "—"}
                            </td>
                          )}
                          <td className="tabular-nums" title={`${formatNumber(item.vote_count)} votes`}>
                            {formatCompactNumber(item.vote_count)}
                          </td>
                          <td>
                            <RatingRing value={item.vote_average} size={34} stroke={3} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default Analytics;
