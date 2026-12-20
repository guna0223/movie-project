import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import HeroSpotlight from "../components/HeroSpotlight/HeroSpotlight";
import MovieRow from "../components/MovieCard/MovieRow";
import MovieCard from "../components/MovieCard/MovieCard";
import { StatCard } from "../components/Charts/Charts";
import { GridSkeleton } from "../components/Skeleton/Skeleton";
import ErrorState from "../components/ErrorState/ErrorState";
import { useMovieContext } from "../contexts/MovieContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  getPopularTamilMovies,
  getNowPlayingTamilMovies,
  getUpcomingTamilMovies,
  getTopRatedTamilMovies,
  getPopularIndianMovies,
  getTopRatedIndianMovies,
  getPopularTamilTvShows,
  getTopRatedHollywoodMovies,
  getTrending,
  getTrendingPeople,
  getMovieGenres,
  getTvGenres,
  discoverMovies,
  INDIAN_LANGUAGES,
} from "../services/api";
import { getProfileUrl, PROFILE_FALLBACK, formatCompactNumber, formatNumber } from "../utils/formatters";

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "primary_release_date.desc", label: "Newest Releases" },
  { value: "vote_count.desc", label: "Most Voted" },
];

const INDIAN_INDUSTRY_TABS = [
  { id: "", label: "All India" },
  { id: "hi", label: "Hindi" },
  { id: "te", label: "Telugu" },
  { id: "ml", label: "Malayalam" },
  { id: "kn", label: "Kannada" },
];

const EXPLORER_LANG_PILLS = [
  { code: "ta", label: "Tamil (Kollywood)" },
  { code: INDIAN_LANGUAGES, label: "All Indian" },
  { code: "hi", label: "Hindi" },
  { code: "te", label: "Telugu" },
  { code: "ml", label: "Malayalam" },
  { code: "kn", label: "Kannada" },
  { code: "en", label: "Hollywood" },
  { code: "", label: "Global" },
];

const Home = () => {
  useDocumentTitle("Tamil & Indian Cinema");
  const { favorites, recentlyViewed } = useMovieContext();

  // Spotlight scope: Tamil (default) | Indian | Global
  const [spotlightScope, setSpotlightScope] = useState("tamil");
  const [popularTamil, setPopularTamil] = useState([]);
  const [nowPlayingTamil, setNowPlayingTamil] = useState([]);
  const [upcomingTamil, setUpcomingTamil] = useState([]);
  const [topRatedTamil, setTopRatedTamil] = useState([]);
  const [topRatedIndian, setTopRatedIndian] = useState([]);
  const [tamilTv, setTamilTv] = useState([]);
  const [topRatedHollywood, setTopRatedHollywood] = useState([]);
  const [globalTrending, setGlobalTrending] = useState([]);
  const [people, setPeople] = useState([]);

  // Interactive Indian cinema row switcher
  const [indianIndustry, setIndianIndustry] = useState("");
  const [indianMovies, setIndianMovies] = useState([]);
  const [indianLoading, setIndianLoading] = useState(true);

  const [rowsLoading, setRowsLoading] = useState(true);
  const [globalError, setGlobalError] = useState(null);

  const [genres, setGenres] = useState([]);
  const [genreMap, setGenreMap] = useState({});

  // Interactive Catalog Explorer — defaults to Tamil (ta) movies!
  const [activeGenre, setActiveGenre] = useState("all");
  const [sortBy, setSortBy] = useState("popularity.desc");
  const [langFilter, setLangFilter] = useState("ta");
  const [catalog, setCatalog] = useState([]);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotalPages, setCatalogTotalPages] = useState(1);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadCoreData = useCallback(async () => {
    setRowsLoading(true);
    setGlobalError(null);

    try {
      const [
        movieGenresRes,
        tvGenresRes,
        popularTamilRes,
        nowPlayingTamilRes,
        upcomingTamilRes,
        topRatedTamilRes,
        topRatedIndianRes,
        tamilTvRes,
        hollywoodRes,
        globalTrendingRes,
        peopleRes,
      ] = await Promise.allSettled([
        getMovieGenres(),
        getTvGenres(),
        getPopularTamilMovies(1),
        getNowPlayingTamilMovies(1),
        getUpcomingTamilMovies(1),
        getTopRatedTamilMovies(1),
        getTopRatedIndianMovies(1),
        getPopularTamilTvShows(1),
        getTopRatedHollywoodMovies(1),
        getTrending("movie", "week", 1),
        getTrendingPeople(1),
      ]);

      const map = {};
      if (movieGenresRes.status === "fulfilled") {
        setGenres(movieGenresRes.value);
        movieGenresRes.value.forEach((g) => (map[g.id] = g.name));
      }
      if (tvGenresRes.status === "fulfilled") {
        tvGenresRes.value.forEach((g) => (map[g.id] = g.name));
      }
      setGenreMap(map);

      if (popularTamilRes.status === "fulfilled") setPopularTamil(popularTamilRes.value.results || []);
      if (nowPlayingTamilRes.status === "fulfilled") setNowPlayingTamil(nowPlayingTamilRes.value.results || []);
      if (upcomingTamilRes.status === "fulfilled") setUpcomingTamil(upcomingTamilRes.value.results || []);
      if (topRatedTamilRes.status === "fulfilled") setTopRatedTamil(topRatedTamilRes.value || []);
      if (topRatedIndianRes.status === "fulfilled") setTopRatedIndian(topRatedIndianRes.value.results || []);
      if (tamilTvRes.status === "fulfilled") setTamilTv(tamilTvRes.value.results || []);
      if (hollywoodRes.status === "fulfilled") setTopRatedHollywood(hollywoodRes.value || []);
      if (globalTrendingRes.status === "fulfilled") setGlobalTrending(globalTrendingRes.value.results || []);
      if (peopleRes.status === "fulfilled") setPeople(peopleRes.value.results || []);

      const coreFailed = [
        popularTamilRes,
        nowPlayingTamilRes,
        topRatedTamilRes,
        topRatedIndianRes,
      ].every((r) => r.status === "rejected");

      if (coreFailed) {
        const firstErr = popularTamilRes.reason;
        setGlobalError(firstErr?.message || "Failed to connect to TMDB API.");
      }
    } finally {
      setRowsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  // Dynamic Indian Cinema row by industry (All India / Hindi / Telugu / Malayalam / Kannada)
  useEffect(() => {
    let active = true;
    setIndianLoading(true);
    getPopularIndianMovies(indianIndustry, 1)
      .then((data) => {
        if (active) setIndianMovies(data?.results || []);
      })
      .catch(() => {
        if (active) setIndianMovies([]);
      })
      .finally(() => {
        if (active) setIndianLoading(false);
      });
    return () => {
      active = false;
    };
  }, [indianIndustry]);

  // Catalog Explorer (defaults to Tamil movies, lazy fetched with pagination)
  const fetchCatalog = useCallback(
    async (page = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setCatalogLoading(true);

      try {
        const data = await discoverMovies({
          genres: activeGenre !== "all" ? [activeGenre] : [],
          sortBy,
          language: langFilter || undefined,
          region: "IN",
          page,
          minVotes: sortBy === "vote_average.desc" ? (langFilter === "ta" ? 30 : 100) : 0,
        });
        const results = data?.results || [];
        setCatalog((prev) => {
          if (!append) return results;
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...results.filter((m) => !seen.has(m.id))];
        });
        setCatalogPage(page);
        setCatalogTotalPages(Math.min(data?.total_pages || 1, 500));
      } catch (err) {
        if (!append) setCatalog([]);
        console.error("Catalog fetch error:", err);
      } finally {
        setCatalogLoading(false);
        setLoadingMore(false);
      }
    },
    [activeGenre, sortBy, langFilter]
  );

  useEffect(() => {
    fetchCatalog(1, false);
  }, [fetchCatalog]);

  // Hero Spotlight items based on selected scope
  const spotlightItems = useMemo(() => {
    if (spotlightScope === "indian") return topRatedIndian;
    if (spotlightScope === "global") return globalTrending;
    const merged = [...nowPlayingTamil, ...popularTamil, ...topRatedTamil];
    const seen = new Set();
    return merged.filter((m) => {
      if (!m?.backdrop_path || seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
  }, [spotlightScope, nowPlayingTamil, popularTamil, topRatedTamil, topRatedIndian, globalTrending]);

  const spotlightBadge =
    spotlightScope === "indian"
      ? "Indian Cinema"
      : spotlightScope === "global"
      ? "Global Trending"
      : "Kollywood · Tamil";

  // Live computed KPI metrics from real Tamil TMDB data
  const stats = useMemo(() => {
    const rated = popularTamil.filter((i) => i.vote_average > 0);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, i) => sum + i.vote_average, 0) / rated.length).toFixed(1)
        : "—";
    const peakItem = [...topRatedTamil].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))[0];
    const totalVotes = topRatedTamil.reduce((sum, i) => sum + (i.vote_count || 0), 0);

    return {
      avgRating,
      peakScore: peakItem?.vote_average ? peakItem.vote_average.toFixed(1) : "—",
      peakTitle: peakItem?.title || "Loading...",
      totalVotes: formatCompactNumber(totalVotes),
    };
  }, [popularTamil, topRatedTamil]);

  const explorerTitle = useMemo(() => {
    const langObj = EXPLORER_LANG_PILLS.find((l) => l.code === langFilter);
    const langName = langObj ? (langObj.code === "ta" ? "Tamil" : langObj.code === INDIAN_LANGUAGES ? "Indian" : langObj.code === "" ? "All" : langObj.label) : "";
    const genreName = activeGenre === "all" ? "" : genres.find((g) => g.id === activeGenre)?.name || "";
    if (genreName && langName) return `${langName} ${genreName} Movies`;
    if (langName) return `${langName} Movies`;
    if (genreName) return `${genreName} Movies`;
    return "Movies";
  }, [activeGenre, langFilter, genres]);

  if (globalError) {
    return (
      <div className="ch-page">
        <div className="ch-container">
          <ErrorState
            title="Unable to Load CineHub Tamil"
            message={globalError}
            onRetry={loadCoreData}
            actionTo={null}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* HERO SPOTLIGHT — TAMIL NADU & KOLLYWOOD FIRST */}
      <HeroSpotlight
        items={spotlightItems}
        loading={rowsLoading}
        genreMap={genreMap}
        badgeLabel={spotlightBadge}
      />

      {/* LIVE STATS RIBBON */}
      <section className="ch-container ch-home-stats" aria-label="Tamil cinema live statistics">
        <div className="ch-stats-grid">
          <StatCard
            icon="bi-film"
            label="Tamil Avg Score"
            value={stats.avgRating === "—" ? "—" : `${stats.avgRating} / 10`}
            hint={`${stats.totalVotes} TMDB votes on top Tamil hits`}
            color="#172554"
          />
          <StatCard
            icon="bi-trophy-fill"
            label="Top Tamil Peak"
            value={stats.peakScore === "—" ? "—" : `${stats.peakScore} / 10`}
            hint={stats.peakTitle}
            color="#F59E0B"
          />
          <StatCard
            icon="bi-bookmark-heart-fill"
            label="Your Watchlist"
            value={formatNumber(favorites.length)}
            hint={favorites.length > 0 ? "Saved locally" : "Click ♥ on any title"}
            color="#881337"
          />
          <StatCard
            icon="bi-clock-history"
            label="Recently Viewed"
            value={formatNumber(recentlyViewed.length)}
            hint={recentlyViewed.length > 0 ? "Jump back in anytime" : "Start browsing Tamil hits"}
            color="#0F766E"
          />
        </div>
      </section>

      {/* POPULAR IN TAMIL NADU (KOLLYWOOD) */}
      <MovieRow
        eyebrow="Kollywood Spotlight · Tamil Nadu"
        title="Popular Tamil Movies"
        subtitle="Trending Tamil releases and fan favourites across India"
        movies={popularTamil}
        loading={rowsLoading}
        showRank
        seeAllTo="/discover?lang=ta"
        seeAllLabel="All Tamil Movies"
        headerActions={
          <div className="ch-segmented" role="group" aria-label="Hero spotlight region">
            {[
              { id: "tamil", label: "Tamil" },
              { id: "indian", label: "Indian" },
              { id: "global", label: "Global" },
            ].map((s) => (
              <button
                key={s.id}
                className={`ch-segmented__btn ${spotlightScope === s.id ? "active" : ""}`}
                onClick={() => setSpotlightScope(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        }
      />

      {/* NOW PLAYING IN TAMIL NADU */}
      <MovieRow
        eyebrow="In Theatres · Tamil Nadu"
        title="Now Playing in Tamil"
        subtitle="Latest Tamil theatrical releases in India"
        movies={nowPlayingTamil}
        loading={rowsLoading}
        seeAllTo="/discover?lang=ta&sort=primary_release_date.desc"
      />

      {/* TOP RATED TAMIL MOVIES */}
      <MovieRow
        eyebrow="All-Time Kollywood Classics"
        title="Top Rated Tamil Movies"
        movies={topRatedTamil}
        loading={rowsLoading}
        seeAllTo="/discover?lang=ta&sort=vote_average.desc"
      />

      {/* UPCOMING TAMIL RELEASES */}
      <MovieRow
        eyebrow="Coming Soon · Tamil Nadu"
        title="Upcoming Tamil Releases"
        movies={upcomingTamil}
        loading={rowsLoading}
      />

      {/* INDIAN CINEMA SWITCHER ROW */}
      <MovieRow
        eyebrow="Pan-India Cinema"
        title={
          indianIndustry
            ? `Popular ${INDIAN_INDUSTRY_TABS.find((t) => t.id === indianIndustry)?.label} Movies`
            : "Popular Indian Cinema"
        }
        subtitle="Browse Tamil, Hindi, Telugu, Malayalam & Kannada hits"
        movies={indianMovies}
        loading={indianLoading}
        seeAllTo={`/discover?lang=${encodeURIComponent(indianIndustry || INDIAN_LANGUAGES)}`}
        headerActions={
          <div className="ch-segmented" role="tablist" aria-label="Indian film industry">
            {INDIAN_INDUSTRY_TABS.map((tab) => (
              <button
                key={tab.id || "all"}
                className={`ch-segmented__btn ${indianIndustry === tab.id ? "active" : ""}`}
                onClick={() => setIndianIndustry(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {/* TOP RATED INDIAN MOVIES */}
      <MovieRow
        eyebrow="Critically Acclaimed Across India"
        title="Top Rated Indian Movies"
        movies={topRatedIndian}
        loading={rowsLoading}
        seeAllTo={`/discover?lang=${encodeURIComponent(INDIAN_LANGUAGES)}&sort=vote_average.desc`}
      />

      {/* TAMIL WEB SERIES & TV */}
      {tamilTv.length > 0 && (
        <MovieRow
          eyebrow="OTT & Television"
          title="Popular Tamil Series & Shows"
          movies={tamilTv}
          loading={rowsLoading}
          isTvShow
          showTypeBadge
          seeAllTo="/discover?type=tv&lang=ta"
        />
      )}

      {/* RECENTLY VIEWED */}
      {recentlyViewed.length > 0 && (
        <MovieRow
          eyebrow="Continue Exploring"
          title="Recently Viewed"
          movies={recentlyViewed}
          showTypeBadge
          seeAllTo="/favourite?tab=recent"
          seeAllLabel="Manage History"
        />
      )}

      {/* TOP RATED HOLLYWOOD MOVIES */}
      <MovieRow
        eyebrow="Global Cinema"
        title="Top Rated Hollywood Movies"
        movies={topRatedHollywood}
        loading={rowsLoading}
        seeAllTo="/discover?lang=en&sort=vote_average.desc"
      />

      {/* TRENDING PEOPLE */}
      {people.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Creators & Cast</span>
                <h2 className="ch-section__title">Trending People This Week</h2>
              </div>
            </div>
            <div className="ch-row-track" style={{ gridAutoColumns: "152px" }}>
              {people.slice(0, 14).map((person) => (
                <Link key={person.id} to={`/person/${person.id}`} className="ch-person-card">
                  <img
                    src={getProfileUrl(person.profile_path, "w185")}
                    alt={person.name}
                    className="ch-person-card__avatar"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = PROFILE_FALLBACK;
                    }}
                  />
                  <h3 className="ch-person-card__name">{person.name}</h3>
                  <p className="ch-person-card__role">
                    {person.known_for_department || "Talent"}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* INTERACTIVE TAMIL & INDIAN CATALOG EXPLORER */}
      <section className="ch-section" style={{ paddingBottom: 48 }}>
        <div className="ch-container">
          <div className="ch-section__header">
            <div className="ch-section__title-group">
              <span className="ch-section__eyebrow">Explore Catalog · India</span>
              <h2 className="ch-section__title">{explorerTitle}</h2>
              <p className="ch-section__subtitle">
                Switch between Tamil (Kollywood), Indian industries, and global cinema
              </p>
            </div>
            <div className="ch-section__actions">
              <select
                className="ch-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort movies"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <Link
                to={`/discover${langFilter ? `?lang=${encodeURIComponent(langFilter)}` : ""}`}
                className="ch-btn ch-btn--secondary ch-btn--sm"
              >
                <i className="bi bi-sliders"></i> Advanced Filters
              </Link>
            </div>
          </div>

          {/* INDUSTRY / LANGUAGE QUICK PILLS */}
          <div className="ch-chip-bar" role="tablist" aria-label="Cinema industry" style={{ marginBottom: 10 }}>
            {EXPLORER_LANG_PILLS.map((pill) => (
              <button
                key={pill.label}
                className={`ch-chip ${langFilter === pill.code ? "active" : ""}`}
                onClick={() => setLangFilter(pill.code)}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* DYNAMIC TMDB GENRE TABS */}
          <div className="ch-chip-bar" role="tablist" aria-label="Movie genres" style={{ marginBottom: 20 }}>
            <button
              className={`ch-chip ${activeGenre === "all" ? "active" : ""}`}
              onClick={() => setActiveGenre("all")}
            >
              All Genres
            </button>
            {genres.map((genre) => (
              <button
                key={genre.id}
                className={`ch-chip ${activeGenre === genre.id ? "active" : ""}`}
                onClick={() => setActiveGenre(genre.id)}
              >
                {genre.name}
              </button>
            ))}
          </div>

          {catalogLoading ? (
            <GridSkeleton count={12} />
          ) : catalog.length === 0 ? (
            <ErrorState
              icon="bi-film"
              title="No matching movies found"
              message="Try switching the genre, industry, or sort filter."
              actionTo={null}
              onRetry={() => {
                setActiveGenre("all");
                setSortBy("popularity.desc");
                setLangFilter("ta");
              }}
            />
          ) : (
            <>
              <div className="ch-grid">
                {catalog.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
                ))}
              </div>

              {catalogPage < catalogTotalPages && (
                <div style={{ display: "flex", justifyContent: "center", marginTop: 32 }}>
                  <button
                    className="ch-btn ch-btn--secondary ch-btn--lg"
                    onClick={() => fetchCatalog(catalogPage + 1, true)}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status"></span>
                        Loading more...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-plus-circle"></i> Load More Movies
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;
