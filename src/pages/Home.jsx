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
  getTrending,
  getTrendingPeople,
  getPopularMoviesPage,
  getNowPlayingMovies,
  getUpcomingMovies,
  getTopRatedMovies,
  getTopRatedTamilMovies,
  getTopRatedHollywoodMovies,
  getMovieGenres,
  getTvGenres,
  discoverMovies,
} from "../services/api";
import { getProfileUrl, PROFILE_FALLBACK, formatCompactNumber } from "../utils/formatters";

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "primary_release_date.desc", label: "Newest Releases" },
  { value: "vote_count.desc", label: "Most Voted" },
];

const Home = () => {
  useDocumentTitle("Home");
  const { favorites, recentlyViewed } = useMovieContext();

  const [trendingWindow, setTrendingWindow] = useState("week");
  const [trendingType, setTrendingType] = useState("all");
  const [trending, setTrending] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);

  const [nowPlaying, setNowPlaying] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [topRatedTamil, setTopRatedTamil] = useState([]);
  const [topRatedHollywood, setTopRatedHollywood] = useState([]);
  const [people, setPeople] = useState([]);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [globalError, setGlobalError] = useState(null);

  const [genres, setGenres] = useState([]);
  const [genreMap, setGenreMap] = useState({});

  // Interactive Catalog Explorer state (lazy fetched — NO 20-request waterfall!)
  const [activeGenre, setActiveGenre] = useState("popular");
  const [sortBy, setSortBy] = useState("popularity.desc");
  const [langFilter, setLangFilter] = useState("");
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
        nowPlayingRes,
        upcomingRes,
        topRatedRes,
        tamilRes,
        hollywoodRes,
        peopleRes,
      ] = await Promise.allSettled([
        getMovieGenres(),
        getTvGenres(),
        getNowPlayingMovies(1),
        getUpcomingMovies(1),
        getTopRatedMovies(1),
        getTopRatedTamilMovies(1),
        getTopRatedHollywoodMovies(1),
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

      if (nowPlayingRes.status === "fulfilled") setNowPlaying(nowPlayingRes.value.results || []);
      if (upcomingRes.status === "fulfilled") setUpcoming(upcomingRes.value.results || []);
      if (topRatedRes.status === "fulfilled") setTopRated(topRatedRes.value || []);
      if (tamilRes.status === "fulfilled") setTopRatedTamil(tamilRes.value || []);
      if (hollywoodRes.status === "fulfilled") setTopRatedHollywood(hollywoodRes.value || []);
      if (peopleRes.status === "fulfilled") setPeople(peopleRes.value.results || []);

      const allFailed = [
        nowPlayingRes,
        upcomingRes,
        topRatedRes,
        tamilRes,
        hollywoodRes,
      ].every((r) => r.status === "rejected");

      if (allFailed) {
        const firstErr = nowPlayingRes.reason;
        setGlobalError(firstErr?.message || "Failed to connect to TMDB API.");
      }
    } finally {
      setRowsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  // Trending spotlight & row (supports Day/Week & All/Movie/TV toggle)
  useEffect(() => {
    let active = true;
    setTrendingLoading(true);
    getTrending(trendingType, trendingWindow, 1)
      .then((data) => {
        if (active) setTrending(data?.results || []);
      })
      .catch(() => {
        if (active) setTrending([]);
      })
      .finally(() => {
        if (active) setTrendingLoading(false);
      });
    return () => {
      active = false;
    };
  }, [trendingType, trendingWindow]);

  // Catalog Explorer (on-demand fetching with pagination)
  const fetchCatalog = useCallback(
    async (page = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setCatalogLoading(true);

      try {
        let data;
        if (activeGenre === "popular" && sortBy === "popularity.desc" && !langFilter) {
          data = await getPopularMoviesPage(page);
        } else {
          data = await discoverMovies({
            genres: activeGenre !== "popular" ? [activeGenre] : [],
            sortBy,
            language: langFilter,
            page,
            minVotes: sortBy === "vote_average.desc" ? 150 : 0,
          });
        }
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

  // Live computed KPI metrics from real TMDB data
  const stats = useMemo(() => {
    const rated = trending.filter((i) => i.vote_average > 0);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((sum, i) => sum + i.vote_average, 0) / rated.length).toFixed(1)
        : "—";
    const peakItem = [...topRated].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))[0];
    const totalVotes = trending.reduce((sum, i) => sum + (i.vote_count || 0), 0);

    return {
      trendingCount: trending.length,
      avgRating,
      peakScore: peakItem?.vote_average ? peakItem.vote_average.toFixed(1) : "—",
      peakTitle: peakItem?.title || "Loading...",
      totalVotes: formatCompactNumber(totalVotes),
    };
  }, [trending, topRated]);

  const activeGenreName = useMemo(() => {
    if (activeGenre === "popular") return "Popular Movies";
    const found = genres.find((g) => g.id === activeGenre);
    return found ? `${found.name} Movies` : "Movies";
  }, [activeGenre, genres]);

  if (globalError) {
    return (
      <div className="ch-page">
        <div className="ch-container">
          <ErrorState
            title="Unable to Load CineHub"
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
      {/* HERO SPOTLIGHT CAROUSEL */}
      <HeroSpotlight items={trending} loading={trendingLoading} genreMap={genreMap} />

      {/* LIVE STATS RIBBON */}
      <section className="ch-container ch-home-stats" aria-label="Live catalog statistics">
        <div className="ch-stats-grid">
          <StatCard
            icon="bi-fire"
            label="Trending Avg Score"
            value={stats.avgRating === "—" ? "—" : `${stats.avgRating} / 10`}
            hint={`${stats.totalVotes} community votes`}
            color="var(--ch-accent)"
          />
          <StatCard
            icon="bi-trophy-fill"
            label="Top Rated Peak"
            value={stats.peakScore === "—" ? "—" : `${stats.peakScore} / 10`}
            hint={stats.peakTitle}
            color="var(--ch-amber)"
          />
          <StatCard
            icon="bi-bookmark-heart-fill"
            label="Your Watchlist"
            value={favorites.length}
            hint={favorites.length > 0 ? "Saved locally" : "Click ♥ on any title"}
            color="var(--ch-emerald)"
          />
          <StatCard
            icon="bi-clock-history"
            label="Recently Viewed"
            value={recentlyViewed.length}
            hint={recentlyViewed.length > 0 ? "Jump back in anytime" : "Start browsing titles"}
            color="var(--ch-sky)"
          />
        </div>
      </section>

      {/* TRENDING NOW */}
      <MovieRow
        eyebrow="Live Charts"
        title="Trending Now"
        subtitle={`Top ${trendingType === "all" ? "movies & TV shows" : trendingType === "tv" ? "TV series" : "movies"} ${trendingWindow === "day" ? "today" : "this week"}`}
        movies={trending}
        loading={trendingLoading}
        showRank
        showTypeBadge
        seeAllTo="/analytics"
        seeAllLabel="Full Insights"
        headerActions={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div className="ch-segmented" role="group" aria-label="Trending media type">
              {[
                { id: "all", label: "All" },
                { id: "movie", label: "Movies" },
                { id: "tv", label: "TV" },
              ].map((t) => (
                <button
                  key={t.id}
                  className={`ch-segmented__btn ${trendingType === t.id ? "active" : ""}`}
                  onClick={() => setTrendingType(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="ch-segmented" role="group" aria-label="Trending time window">
              <button
                className={`ch-segmented__btn ${trendingWindow === "day" ? "active" : ""}`}
                onClick={() => setTrendingWindow("day")}
              >
                Today
              </button>
              <button
                className={`ch-segmented__btn ${trendingWindow === "week" ? "active" : ""}`}
                onClick={() => setTrendingWindow("week")}
              >
                Week
              </button>
            </div>
          </div>
        }
      />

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

      {/* NOW PLAYING */}
      <MovieRow
        eyebrow="In Theatres"
        title="Now Playing"
        movies={nowPlaying}
        loading={rowsLoading}
        seeAllTo="/discover?sort=primary_release_date.desc"
      />

      {/* TOP RATED MOVIES */}
      <MovieRow
        eyebrow="Critically Acclaimed"
        title="Top Rated Movies"
        movies={topRated}
        loading={rowsLoading}
        seeAllTo="/discover?sort=vote_average.desc"
      />

      {/* TOP RATED TAMIL MOVIES */}
      <MovieRow
        eyebrow="Regional Spotlight"
        title="Top Rated Tamil Movies"
        movies={topRatedTamil}
        loading={rowsLoading}
        seeAllTo="/discover?lang=ta&sort=vote_average.desc"
      />

      {/* TOP RATED HOLLYWOOD MOVIES */}
      <MovieRow
        eyebrow="Hollywood Classics & Hits"
        title="Top Rated Hollywood Movies"
        movies={topRatedHollywood}
        loading={rowsLoading}
        seeAllTo="/discover?lang=en&sort=vote_average.desc"
      />

      {/* UPCOMING */}
      <MovieRow
        eyebrow="Coming Soon"
        title="Upcoming Releases"
        movies={upcoming}
        loading={rowsLoading}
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

      {/* INTERACTIVE CATEGORY & GENRE EXPLORER */}
      <section className="ch-section" style={{ paddingBottom: 48 }}>
        <div className="ch-container">
          <div className="ch-section__header">
            <div className="ch-section__title-group">
              <span className="ch-section__eyebrow">Explore Catalog</span>
              <h2 className="ch-section__title">{activeGenreName}</h2>
              <p className="ch-section__subtitle">
                Filter dynamically by genre, language, and sort order
              </p>
            </div>
            <div className="ch-section__actions">
              <select
                className="ch-select"
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                aria-label="Filter by language"
              >
                <option value="">All Languages</option>
                <option value="hi">Hindi</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="ml">Malayalam</option>
                <option value="kn">Kannada</option>
                <option value="en">English</option>
                <option value="ko">Korean</option>
                <option value="ja">Japanese</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
              </select>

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

              <Link to="/discover" className="ch-btn ch-btn--secondary ch-btn--sm">
                <i className="bi bi-sliders"></i> Advanced Filters
              </Link>
            </div>
          </div>

          {/* DYNAMIC TMDB GENRE TABS */}
          <div className="ch-chip-bar" role="tablist" aria-label="Movie genres" style={{ marginBottom: 20 }}>
            <button
              className={`ch-chip ${activeGenre === "popular" ? "active" : ""}`}
              onClick={() => setActiveGenre("popular")}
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
              message="Try switching the genre, language, or sort filter."
              actionTo={null}
              onRetry={() => {
                setActiveGenre("popular");
                setSortBy("popularity.desc");
                setLangFilter("");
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
