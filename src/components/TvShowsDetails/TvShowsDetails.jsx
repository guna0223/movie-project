import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useMovieContext } from "../../contexts/MovieContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { getTvDetails, getTvSeasonDetails, pickBestTrailer } from "../../services/api";
import MovieRow from "../MovieCard/MovieRow";
import TrailerModal from "../TrailerModal/TrailerModal";
import { RatingRing } from "../Charts/Charts";
import { DetailsSkeleton } from "../Skeleton/Skeleton";
import ErrorState from "../ErrorState/ErrorState";
import {
  getPosterUrl,
  getBackdropUrl,
  getProfileUrl,
  getLogoUrl,
  getStillUrl,
  formatDate,
  formatRuntime,
  formatCompactNumber,
  getYear,
  getLanguageName,
  POSTER_FALLBACK,
  PROFILE_FALLBACK,
  STILL_FALLBACK,
} from "../../utils/formatters";

const TvShowsDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite, addToRecentlyViewed, region } = useMovieContext();
  const { showToast } = useToast();

  const [show, setShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [seasonData, setSeasonData] = useState(null);
  const [seasonLoading, setSeasonLoading] = useState(false);

  const [providerTab, setProviderTab] = useState("flatrate");
  const [relatedTab, setRelatedTab] = useState("recommendations");
  const [modalVideo, setModalVideo] = useState(null);

  useDocumentTitle(show?.name || "TV Show Details");

  const loadShow = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);

      try {
        const data = await getTvDetails(id, signal);
        if (signal?.aborted) return;
        setShow(data);
        addToRecentlyViewed(data, "tv");

        const firstRegularSeason =
          (data?.seasons || []).find((s) => s.season_number >= 1)?.season_number || 1;
        setSelectedSeason(firstRegularSeason);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err?.message || "Failed to load TV show details.");
          setShow(null);
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [id, addToRecentlyViewed]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadShow(controller.signal);
    return () => controller.abort();
  }, [loadShow]);

  // Dynamically load episodes when user switches season
  useEffect(() => {
    if (!show?.id || !selectedSeason) return;
    const controller = new AbortController();
    setSeasonLoading(true);

    getTvSeasonDetails(show.id, selectedSeason, controller.signal)
      .then((data) => setSeasonData(data))
      .catch((err) => {
        if (err.name !== "AbortError") setSeasonData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSeasonLoading(false);
      });

    return () => controller.abort();
  }, [show?.id, selectedSeason]);

  const videos = useMemo(
    () => (show?.videos?.results || []).filter((v) => v.site === "YouTube"),
    [show]
  );

  const bestTrailer = useMemo(() => pickBestTrailer(videos), [videos]);

  const regionProviders = useMemo(() => {
    const results = show?.["watch/providers"]?.results || {};
    return results[region] || results.IN || results.US || null;
  }, [show, region]);

  const availableTabs = useMemo(() => {
    if (!regionProviders) return [];
    const tabs = [];
    if (regionProviders.flatrate?.length) tabs.push({ id: "flatrate", label: "Stream" });
    if (regionProviders.rent?.length) tabs.push({ id: "rent", label: "Rent" });
    if (regionProviders.buy?.length) tabs.push({ id: "buy", label: "Buy" });
    return tabs;
  }, [regionProviders]);

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === providerTab)) {
      setProviderTab(availableTabs[0].id);
    }
  }, [availableTabs, providerTab]);

  if (loading) return <DetailsSkeleton />;
  if (error || !show) {
    return (
      <div className="ch-page">
        <div className="ch-container">
          <ErrorState
            icon="bi-tv"
            title="TV Show Not Found"
            message={error || "We couldn't find this TV show on TMDB."}
            onRetry={() => loadShow()}
            actionLabel="Browse TV Shows"
            actionTo="/TvShows"
          />
        </div>
      </div>
    );
  }

  const saved = isFavorite(show.id, "tv");
  const cast = show.credits?.cast || [];
  const seasons = (show.seasons || []).filter((s) => s.season_number >= 1);
  const episodes = seasonData?.episodes || [];
  const recommendations = show.recommendations?.results || [];
  const similar = show.similar?.results || [];
  const relatedList =
    relatedTab === "recommendations"
      ? recommendations.length > 0
        ? recommendations
        : similar
      : similar;

  const currentProviders = regionProviders?.[providerTab] || [];

  const handleToggleFav = () => {
    const added = toggleFavorite(show, "tv");
    showToast(
      added ? `Added "${show.name}" to your watchlist` : `Removed "${show.name}" from your watchlist`,
      { type: added ? "success" : "info" }
    );
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard!", { type: "success", duration: 2000 });
    } catch {
      showToast("Could not copy link.", { type: "error", duration: 2000 });
    }
  };

  return (
    <div>
      {/* HERO */}
      <section className="ch-details-hero">
        {show.backdrop_path && (
          <img
            src={getBackdropUrl(show.backdrop_path, "original")}
            alt=""
            className="ch-details-hero__bg"
          />
        )}
        <div className="ch-details-hero__scrim" />

        <div className="ch-container" style={{ position: "relative", zIndex: 2 }}>
          <button className="ch-details-back" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left"></i> Back
          </button>

          <div className="ch-details-hero__inner">
            {/* POSTER COLUMN */}
            <div className="ch-details-poster-col">
              <img
                src={getPosterUrl(show.poster_path, "w500")}
                alt={show.name}
                className="ch-details-poster"
                onError={(e) => {
                  e.currentTarget.src = POSTER_FALLBACK;
                }}
              />

              <div className="ch-providers-box">
                <div className="ch-providers-box__header">
                  <h3 className="ch-providers-box__title">
                    <i className="bi bi-broadcast" style={{ color: "var(--ch-accent)", marginRight: 6 }}></i>
                    Where to Watch ({region})
                  </h3>
                </div>
                {availableTabs.length > 0 ? (
                  <>
                    <div className="ch-segmented" style={{ marginBottom: 12, width: "100%" }}>
                      {availableTabs.map((t) => (
                        <button
                          key={t.id}
                          className={`ch-segmented__btn ${providerTab === t.id ? "active" : ""}`}
                          onClick={() => setProviderTab(t.id)}
                          style={{ flex: 1 }}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <div className="ch-provider-grid">
                      {currentProviders.slice(0, 8).map((p) => (
                        <div key={p.provider_id} className="ch-provider-chip">
                          <img src={getLogoUrl(p.logo_path, "w92")} alt={p.provider_name} />
                          <span>{p.provider_name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ch-text-muted)" }}>
                    Streaming availability not listed for {region}.
                  </p>
                )}
              </div>
            </div>

            {/* INFO COLUMN */}
            <div className="ch-details-info">
              <h1 className="ch-details-title">
                {show.name} <span>({getYear(show.first_air_date)})</span>
              </h1>
              {show.tagline && <p className="ch-details-tagline">“{show.tagline}”</p>}

              {show.genres?.length > 0 && (
                <div className="ch-details-genres">
                  {show.genres.map((g) => (
                    <Link
                      key={g.id}
                      to={`/discover?type=tv&genre=${g.id}`}
                      className="ch-details-genre-chip"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              <div className="ch-details-score-bar">
                <RatingRing value={show.vote_average} size={58} stroke={4.5} />
                <div className="ch-details-score-meta">
                  <strong>TMDB User Score</strong>
                  <span>{formatCompactNumber(show.vote_count)} votes</span>
                </div>

                <div style={{ width: 1, height: 34, background: "rgba(255,255,255,0.14)" }} />

                <div className="ch-details-score-meta">
                  <strong>{show.number_of_seasons || 0} Seasons</strong>
                  <span>{show.number_of_episodes || 0} Episodes</span>
                </div>

                <div style={{ width: 1, height: 34, background: "rgba(255,255,255,0.14)" }} />

                <div className="ch-details-score-meta">
                  <strong>{getLanguageName(show.original_language)}</strong>
                  <span>Original Language</span>
                </div>
              </div>

              <h2 style={{ fontSize: "1rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(244,244,245,0.7)", marginBottom: 8 }}>
                Overview
              </h2>
              <p className="ch-details-overview">
                {show.overview || "No synopsis available for this series."}
              </p>

              <div className="ch-details-actions">
                {bestTrailer && (
                  <button
                    className="ch-btn ch-btn--primary ch-btn--lg"
                    onClick={() => setModalVideo(bestTrailer)}
                  >
                    <i className="bi bi-play-fill" style={{ fontSize: "1.15rem" }}></i>
                    Watch Trailer
                  </button>
                )}

                <button
                  className={`ch-btn ${saved ? "ch-btn--secondary" : "ch-btn--glass"} ch-btn--lg`}
                  onClick={handleToggleFav}
                >
                  <i className={`bi ${saved ? "bi-bookmark-check-fill" : "bi-bookmark-plus"}`}></i>
                  {saved ? "In Watchlist" : "Add to Watchlist"}
                </button>

                <button className="ch-btn ch-btn--glass ch-btn--lg" onClick={handleShare}>
                  <i className="bi bi-share"></i> Share
                </button>
              </div>

              <div className="ch-details-facts">
                <div className="ch-fact-tile">
                  <div className="ch-fact-tile__label">First Aired</div>
                  <div className="ch-fact-tile__value">{formatDate(show.first_air_date)}</div>
                </div>
                <div className="ch-fact-tile">
                  <div className="ch-fact-tile__label">Status</div>
                  <div className="ch-fact-tile__value">{show.status || "Unknown"}</div>
                </div>
                {show.created_by?.length > 0 && (
                  <div className="ch-fact-tile">
                    <div className="ch-fact-tile__label">Created By</div>
                    <div className="ch-fact-tile__value">
                      {show.created_by.slice(0, 2).map((c) => c.name).join(", ")}
                    </div>
                  </div>
                )}
                {show.networks?.length > 0 && (
                  <div className="ch-fact-tile">
                    <div className="ch-fact-tile__label">Network</div>
                    <div className="ch-fact-tile__value">{show.networks[0].name}</div>
                  </div>
                )}
                {show.episode_run_time?.length > 0 && (
                  <div className="ch-fact-tile">
                    <div className="ch-fact-tile__label">Episode Length</div>
                    <div className="ch-fact-tile__value">{formatRuntime(show.episode_run_time[0])}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE SEASONS & EPISODES */}
      {seasons.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Episode Guide</span>
                <h2 className="ch-section__title">
                  {seasonData?.name || `Season ${selectedSeason}`}
                </h2>
                <p className="ch-section__subtitle">
                  {seasonLoading
                    ? "Loading episodes..."
                    : `${episodes.length} episodes${seasonData?.air_date ? ` · Premiered ${formatDate(seasonData.air_date)}` : ""}`}
                </p>
              </div>
            </div>

            <div className="ch-chip-bar" style={{ marginBottom: 20 }}>
              {seasons.map((season) => (
                <button
                  key={season.id}
                  className={`ch-chip ${selectedSeason === season.season_number ? "active" : ""}`}
                  onClick={() => setSelectedSeason(season.season_number)}
                >
                  Season {season.season_number}
                  <span style={{ opacity: 0.72, fontSize: "0.75rem" }}>
                    ({season.episode_count})
                  </span>
                </button>
              ))}
            </div>

            {seasonLoading ? (
              <div className="ch-episodes-grid">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="ch-skeleton-card">
                    <div className="ch-skeleton" style={{ aspectRatio: "16/9", borderRadius: 0 }} />
                    <div style={{ padding: 14 }}>
                      <div className="ch-skeleton" style={{ height: 15, width: "75%", marginBottom: 8 }} />
                      <div className="ch-skeleton" style={{ height: 12, width: "100%", marginBottom: 6 }} />
                      <div className="ch-skeleton" style={{ height: 12, width: "60%" }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : episodes.length === 0 ? (
              <p style={{ color: "var(--ch-text-muted)" }}>No episode information available for this season yet.</p>
            ) : (
              <div className="ch-episodes-grid">
                {episodes.map((ep) => (
                  <article key={ep.id} className="ch-episode-card">
                    <div className="ch-episode-card__still">
                      <img
                        src={getStillUrl(ep.still_path, "w500")}
                        alt={ep.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = STILL_FALLBACK;
                        }}
                      />
                      <span className="ch-episode-card__num">EP {ep.episode_number}</span>
                    </div>
                    <div className="ch-episode-card__body">
                      <h3 className="ch-episode-card__title">{ep.name}</h3>
                      <div className="ch-episode-card__meta">
                        <span>{formatDate(ep.air_date)}</span>
                        {ep.runtime > 0 && <span>{formatRuntime(ep.runtime)}</span>}
                        {ep.vote_average > 0 && (
                          <span style={{ color: "var(--ch-amber)", fontWeight: 600 }}>
                            <i className="bi bi-star-fill"></i> {ep.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <p className="ch-episode-card__overview">
                        {ep.overview || "Episode synopsis coming soon."}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* CAST */}
      {cast.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Series Cast</span>
                <h2 className="ch-section__title">Starring</h2>
              </div>
            </div>
            <div className="ch-row-track" style={{ gridAutoColumns: "152px" }}>
              {cast.slice(0, 16).map((actor) => (
                <Link key={actor.id} to={`/person/${actor.id}`} className="ch-person-card">
                  <img
                    src={getProfileUrl(actor.profile_path, "w185")}
                    alt={actor.name}
                    className="ch-person-card__avatar"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = PROFILE_FALLBACK;
                    }}
                  />
                  <h3 className="ch-person-card__name">{actor.name}</h3>
                  <p className="ch-person-card__role">{actor.character || "Cast"}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SIMILAR & RECOMMENDED */}
      {(recommendations.length > 0 || similar.length > 0) && (
        <MovieRow
          eyebrow="More Like This"
          title={relatedTab === "recommendations" ? "Recommended Shows" : "Similar Shows"}
          movies={relatedList}
          isTvShow
          headerActions={
            recommendations.length > 0 && similar.length > 0 ? (
              <div className="ch-segmented">
                <button
                  className={`ch-segmented__btn ${relatedTab === "recommendations" ? "active" : ""}`}
                  onClick={() => setRelatedTab("recommendations")}
                >
                  Recommended
                </button>
                <button
                  className={`ch-segmented__btn ${relatedTab === "similar" ? "active" : ""}`}
                  onClick={() => setRelatedTab("similar")}
                >
                  Similar
                </button>
              </div>
            ) : null
          }
        />
      )}

      <TrailerModal
        isOpen={Boolean(modalVideo)}
        videoKey={modalVideo?.key}
        title={modalVideo ? `${show.name} — ${modalVideo.name}` : ""}
        videos={videos}
        onSelectVideo={(vid) => setModalVideo(vid)}
        onClose={() => setModalVideo(null)}
      />
    </div>
  );
};

export default TvShowsDetails;
