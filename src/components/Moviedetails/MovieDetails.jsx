import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useMovieContext } from "../../contexts/MovieContext";
import { useCurrency } from "../../contexts/CurrencyContext";
import { useToast } from "../../contexts/ToastContext";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { getMovieDetails, getCollectionDetails, pickBestTrailer } from "../../services/api";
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
  formatRuntime,
  formatCompactNumber,
  formatDate,
  getYear,
  getLanguageName,
  POSTER_FALLBACK,
  PROFILE_FALLBACK,
} from "../../utils/formatters";

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite, addToRecentlyViewed, region } = useMovieContext();
  const { rate, rateSource, refreshRate, formatFromUsd, formatINRCompact, toInr } = useCurrency();
  const { showToast } = useToast();

  const [movie, setMovie] = useState(null);
  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [providerTab, setProviderTab] = useState("flatrate");
  const [relatedTab, setRelatedTab] = useState("recommendations");
  const [expandedReviews, setExpandedReviews] = useState({});
  const [modalVideo, setModalVideo] = useState(null);

  useDocumentTitle(movie?.title || "Movie Details");

  const loadMovie = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      setCollection(null);

      try {
        const data = await getMovieDetails(id, signal);
        if (signal?.aborted) return;
        setMovie(data);
        addToRecentlyViewed(data, "movie");

        if (data?.belongs_to_collection?.id) {
          getCollectionDetails(data.belongs_to_collection.id, signal)
            .then((col) => {
              if (!signal?.aborted) setCollection(col);
            })
            .catch(() => {
              if (!signal?.aborted) setCollection(null);
            });
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err?.message || "Failed to load movie details.");
          setMovie(null);
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [id, addToRecentlyViewed]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadMovie(controller.signal);
    return () => controller.abort();
  }, [loadMovie]);

  const videos = useMemo(
    () => (movie?.videos?.results || []).filter((v) => v.site === "YouTube"),
    [movie]
  );

  const bestTrailer = useMemo(() => pickBestTrailer(videos), [videos]);

  const regionProviders = useMemo(() => {
    const results = movie?.["watch/providers"]?.results || {};
    return results[region] || results.IN || results.US || null;
  }, [movie, region]);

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
  if (error || !movie) {
    return (
      <div className="ch-page">
        <div className="ch-container">
          <ErrorState
            title="Movie Not Found"
            message={error || "We couldn't find this movie on TMDB."}
            onRetry={() => loadMovie()}
          />
        </div>
      </div>
    );
  }

  const saved = isFavorite(movie.id, "movie");
  const director = movie.credits?.crew?.find((p) => p.job === "Director");
  const writers = (movie.credits?.crew || [])
    .filter((p) => p.job === "Screenplay" || p.job === "Writer")
    .slice(0, 2);
  const cast = movie.credits?.cast || [];
  const reviews = movie.reviews?.results || [];
  const similar = movie.similar?.results || [];
  const recommendations = movie.recommendations?.results || [];
  const relatedList =
    relatedTab === "recommendations"
      ? recommendations.length > 0
        ? recommendations
        : similar
      : similar;

  const profit = movie.budget > 0 && movie.revenue > 0 ? movie.revenue - movie.budget : null;
  const currentProviders = regionProviders?.[providerTab] || [];

  const handleToggleFav = () => {
    const added = toggleFavorite(movie, "movie");
    showToast(
      added ? `Added "${movie.title}" to your watchlist` : `Removed "${movie.title}" from your watchlist`,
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
        {movie.backdrop_path && (
          <img
            src={getBackdropUrl(movie.backdrop_path, "original")}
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
                src={getPosterUrl(movie.poster_path, "w500")}
                alt={movie.title}
                className="ch-details-poster"
                onError={(e) => {
                  e.currentTarget.src = POSTER_FALLBACK;
                }}
              />

              {/* WATCH PROVIDERS */}
              <div className="ch-providers-box">
                <div className="ch-providers-box__header">
                  <h3 className="ch-providers-box__title">
                    <i className="bi bi-broadcast" style={{ color: "var(--ch-accent)", marginRight: 6 }}></i>
                    Where to Watch ({region})
                  </h3>
                </div>

                {availableTabs.length > 0 ? (
                  <>
                    <div className="ch-segmented" style={{ marginBottom: 12, width: "100%", justifyContent: "space-between" }}>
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
                    Streaming availability not listed for {region}. Change region in the navbar to check others.
                  </p>
                )}
              </div>
            </div>

            {/* INFO COLUMN */}
            <div className="ch-details-info">
              <h1 className="ch-details-title">
                {movie.title} <span>({getYear(movie.release_date)})</span>
              </h1>
              {movie.tagline && <p className="ch-details-tagline">“{movie.tagline}”</p>}

              {movie.genres?.length > 0 && (
                <div className="ch-details-genres">
                  {movie.genres.map((g) => (
                    <Link
                      key={g.id}
                      to={`/discover?genre=${g.id}`}
                      className="ch-details-genre-chip"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              <div className="ch-details-score-bar">
                <RatingRing value={movie.vote_average} size={58} stroke={4.5} />
                <div className="ch-details-score-meta">
                  <strong>TMDB User Score</strong>
                  <span>{formatCompactNumber(movie.vote_count)} votes</span>
                </div>

                <div style={{ width: 1, height: 34, background: "rgba(255,255,255,0.14)" }} />

                <div className="ch-details-score-meta">
                  <strong>{formatRuntime(movie.runtime)}</strong>
                  <span>Runtime</span>
                </div>

                <div style={{ width: 1, height: 34, background: "rgba(255,255,255,0.14)" }} />

                <div className="ch-details-score-meta">
                  <strong>{getLanguageName(movie.original_language)}</strong>
                  <span>Original Language</span>
                </div>
              </div>

              <h2 style={{ fontSize: "1rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "rgba(244,244,245,0.7)", marginBottom: 8 }}>
                Overview
              </h2>
              <p className="ch-details-overview">
                {movie.overview || "No synopsis available for this movie."}
              </p>

              <div className="ch-details-actions">
                {bestTrailer && (
                  <button
                    className="ch-btn ch-btn--primary ch-btn--lg"
                    onClick={() => setModalVideo(bestTrailer)}
                  >
                    <i className="bi bi-play-fill" style={{ fontSize: "1.15rem" }}></i>
                    Play Trailer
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

              {/* FACTS GRID */}
              <div className="ch-details-facts">
                <div className="ch-fact-tile">
                  <div className="ch-fact-tile__label">Release Date</div>
                  <div className="ch-fact-tile__value">{formatDate(movie.release_date)}</div>
                </div>
                <div className="ch-fact-tile">
                  <div className="ch-fact-tile__label">Status</div>
                  <div className="ch-fact-tile__value">{movie.status || "Released"}</div>
                </div>
                <div className="ch-fact-tile">
                  <div className="ch-fact-tile__label">Director</div>
                  <div className="ch-fact-tile__value">
                    {director ? (
                      <Link to={`/person/${director.id}`} style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
                        {director.name}
                      </Link>
                    ) : (
                      "N/A"
                    )}
                  </div>
                </div>
                {writers.length > 0 && (
                  <div className="ch-fact-tile">
                    <div className="ch-fact-tile__label">Writers</div>
                    <div className="ch-fact-tile__value">{writers.map((w) => w.name).join(", ")}</div>
                  </div>
                )}
                <div
                  className="ch-fact-tile"
                  title={movie.budget > 0 ? `Exact INR: ${formatFromUsd(movie.budget)} (TMDB USD converted at ₹${rate.toFixed(2)}/USD)` : undefined}
                >
                  <div className="ch-fact-tile__label">Budget (INR)</div>
                  <div className="ch-fact-tile__value tabular-nums">
                    {movie.budget > 0 ? formatFromUsd(movie.budget, { compact: true }) : "N/A"}
                  </div>
                </div>
                <div
                  className="ch-fact-tile"
                  title={movie.revenue > 0 ? `Exact INR: ${formatFromUsd(movie.revenue)} (TMDB USD converted at ₹${rate.toFixed(2)}/USD)` : undefined}
                >
                  <div className="ch-fact-tile__label">Box Office (INR)</div>
                  <div className="ch-fact-tile__value tabular-nums">
                    {movie.revenue > 0 ? formatFromUsd(movie.revenue, { compact: true }) : "N/A"}
                  </div>
                </div>
                {profit !== null && (
                  <div
                    className="ch-fact-tile"
                    title={`Net difference in INR (converted at ₹${rate.toFixed(2)}/USD)`}
                  >
                    <div className="ch-fact-tile__label">Net Return (INR)</div>
                    <div
                      className="ch-fact-tile__value tabular-nums"
                      style={{ color: profit >= 0 ? "#4ade80" : "#fda4af" }}
                    >
                      {profit >= 0 ? "+" : ""}
                      {formatINRCompact(toInr(profit))}
                    </div>
                  </div>
                )}
              </div>

              {(movie.budget > 0 || movie.revenue > 0) && (
                <div
                  style={{
                    marginTop: 14,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    fontSize: "0.75rem",
                    color: "rgba(255,255,255,0.72)",
                  }}
                >
                  <i className="bi bi-currency-exchange"></i>
                  <span>
                    Converted to INR ({rateSource === "live" ? "live rate" : "reference rate"}: 1 USD = ₹{rate.toFixed(2)}) · Dates in DD/MM/YYYY (IST)
                  </span>
                  <button
                    type="button"
                    onClick={() => refreshRate(true)}
                    style={{
                      background: "transparent",
                      border: "1px solid rgba(255,255,255,0.28)",
                      borderRadius: 6,
                      color: "#FAF9F6",
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      padding: "2px 8px",
                      cursor: "pointer",
                    }}
                  >
                    Refresh Rate
                  </button>
                </div>
              )}

              {movie.production_companies?.length > 0 && (
                <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "rgba(244,244,245,0.58)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    Studios:
                  </span>
                  {movie.production_companies.slice(0, 4).map((c) => (
                    <span
                      key={c.id}
                      style={{
                        fontSize: "0.78rem",
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.14)",
                        color: "#e4e4e7",
                      }}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CAST */}
      {cast.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Ensemble</span>
                <h2 className="ch-section__title">Top Billed Cast</h2>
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

      {/* FRANCHISE / COLLECTION */}
      {collection?.parts?.length > 1 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-collection-banner">
              {collection.backdrop_path && (
                <img
                  src={getBackdropUrl(collection.backdrop_path, "w1280")}
                  alt=""
                  className="ch-collection-banner__bg"
                />
              )}
              <div className="ch-collection-banner__content">
                <span className="ch-badge ch-badge--accent" style={{ marginBottom: 10 }}>
                  Franchise Collection
                </span>
                <h2 className="ch-section__title" style={{ marginBottom: 6 }}>
                  {collection.name}
                </h2>
                {collection.overview && (
                  <p className="ch-section__subtitle" style={{ marginBottom: 18, maxWidth: 680 }}>
                    {collection.overview}
                  </p>
                )}
                <div className="ch-row-track" style={{ gridAutoColumns: "155px", paddingBottom: 4 }}>
                  {[...collection.parts]
                    .sort((a, b) => (a.release_date || "9999").localeCompare(b.release_date || "9999"))
                    .map((part) => (
                      <Link
                        key={part.id}
                        to={`/movie/${part.id}`}
                        className="ch-card"
                        style={{
                          borderColor: part.id === movie.id ? "var(--ch-accent)" : undefined,
                        }}
                      >
                        <div className="ch-card__media">
                          <img
                            src={getPosterUrl(part.poster_path, "w342")}
                            alt={part.title}
                            className="ch-card__img"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = POSTER_FALLBACK;
                            }}
                          />
                        </div>
                        <div className="ch-card__body">
                          <h3 className="ch-card__title">{part.title}</h3>
                          <div className="ch-card__meta">
                            <span>{getYear(part.release_date)}</span>
                            {part.id === movie.id && (
                              <span style={{ color: "var(--ch-accent)", fontWeight: 700 }}>Viewing</span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* VIDEOS GALLERY */}
      {videos.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Media</span>
                <h2 className="ch-section__title">Trailers & Clips</h2>
              </div>
            </div>
            <div className="ch-videos-grid">
              {videos.slice(0, 6).map((vid) => (
                <button
                  key={vid.id}
                  type="button"
                  className="ch-video-card"
                  onClick={() => setModalVideo(vid)}
                >
                  <div className="ch-video-card__thumb">
                    <img
                      src={`https://img.youtube.com/vi/${vid.key}/hqdefault.jpg`}
                      alt={vid.name}
                      loading="lazy"
                    />
                    <div className="ch-video-card__play">
                      <i className="bi bi-play-circle-fill"></i>
                    </div>
                  </div>
                  <div className="ch-video-card__meta">
                    <h4 className="ch-video-card__name">{vid.name}</h4>
                    <span className="ch-video-card__type">
                      {vid.type} {vid.official ? "· Official" : ""}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMMUNITY REVIEWS */}
      {reviews.length > 0 && (
        <section className="ch-section">
          <div className="ch-container">
            <div className="ch-section__header">
              <div className="ch-section__title-group">
                <span className="ch-section__eyebrow">Community</span>
                <h2 className="ch-section__title">Featured Reviews ({reviews.length})</h2>
              </div>
            </div>
            <div className="ch-reviews-grid">
              {reviews.slice(0, 4).map((rev) => {
                const isExpanded = Boolean(expandedReviews[rev.id]);
                const authorRating = rev.author_details?.rating;
                return (
                  <article key={rev.id} className="ch-review-card">
                    <div className="ch-review-card__header">
                      <div>
                        <div className="ch-review-card__author">{rev.author}</div>
                        <div className="ch-review-card__date">{formatDate(rev.created_at)}</div>
                      </div>
                      {authorRating && (
                        <span className="ch-badge ch-badge--amber">
                          <i className="bi bi-star-fill"></i> {authorRating}/10
                        </span>
                      )}
                    </div>
                    <p className={`ch-review-card__body ${isExpanded ? "" : "clamped"}`}>
                      {rev.content}
                    </p>
                    {rev.content?.length > 260 && (
                      <button
                        className="ch-btn ch-btn--ghost ch-btn--sm"
                        style={{ alignSelf: "flex-start", paddingLeft: 0 }}
                        onClick={() =>
                          setExpandedReviews((prev) => ({ ...prev, [rev.id]: !isExpanded }))
                        }
                      >
                        {isExpanded ? "Show less" : "Read full review"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* RELATED & RECOMMENDED */}
      {(recommendations.length > 0 || similar.length > 0) && (
        <MovieRow
          eyebrow="Keep Watching"
          title={relatedTab === "recommendations" ? "Recommended For You" : "Similar Movies"}
          movies={relatedList}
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

      {/* TRAILER MODAL — Fixed so closing stays on page! */}
      <TrailerModal
        isOpen={Boolean(modalVideo)}
        videoKey={modalVideo?.key}
        title={modalVideo ? `${movie.title} — ${modalVideo.name}` : ""}
        videos={videos}
        onSelectVideo={(vid) => setModalVideo(vid)}
        onClose={() => setModalVideo(null)}
      />
    </div>
  );
};

export default MovieDetails;
