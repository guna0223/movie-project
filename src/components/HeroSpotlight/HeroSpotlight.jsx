import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useMovieContext } from "../../contexts/MovieContext";
import { useToast } from "../../contexts/ToastContext";
import { HeroSkeleton } from "../Skeleton/Skeleton";
import TrailerModal from "../TrailerModal/TrailerModal";
import { getMovieVideos, getTvVideos, pickBestTrailer } from "../../services/api";
import {
  getBackdropUrl,
  getItemTitle,
  getItemDate,
  getYear,
  getMediaType,
  getLanguageName,
  getItemRoute,
} from "../../utils/formatters";

const HeroSpotlight = ({ items = [], loading = false, genreMap = {}, badgeLabel = "Trending" }) => {
  const { isFavorite, toggleFavorite } = useMovieContext();
  const { showToast } = useToast();

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trailerState, setTrailerState] = useState({ open: false, key: "", title: "", loading: false });

  const slides = items.filter((item) => item.backdrop_path).slice(0, 6);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (slides.length > 0 ? (prev + 1) % slides.length : 0));
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) =>
      slides.length > 0 ? (prev - 1 + slides.length) % slides.length : 0
    );
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || paused || trailerState.open) return;
    const timer = setInterval(nextSlide, 7000);
    return () => clearInterval(timer);
  }, [slides.length, paused, trailerState.open, nextSlide]);

  if (loading) return <HeroSkeleton />;

  if (slides.length === 0) {
    return (
      <section className="ch-hero">
        <img src="/bg-images/bg-movie-app.jpeg" alt="CineHub Banner" className="ch-hero__backdrop" />
        <div className="ch-hero__scrim-left" />
        <div className="ch-hero__scrim-bottom" />
        <div className="ch-container ch-hero__content">
          <div className="ch-hero__eyebrow">
            <span className="ch-badge ch-badge--accent">CineHub</span>
          </div>
          <h1 className="ch-hero__title">Discover Cinema Beyond the Screen</h1>
          <p className="ch-hero__overview">
            Explore trending movies, acclaimed TV series, cast filmographies, streaming availability,
            and live rating analytics.
          </p>
          <div className="ch-hero__actions">
            <Link to="/discover" className="ch-btn ch-btn--primary ch-btn--lg">
              <i className="bi bi-compass"></i> Start Exploring
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const active = slides[activeIndex % slides.length];
  const mediaType = getMediaType(active);
  const title = getItemTitle(active);
  const saved = isFavorite(active.id, mediaType);
  const genreNames = (active.genre_ids || [])
    .slice(0, 3)
    .map((id) => genreMap[id])
    .filter(Boolean);

  const handleWatchTrailer = async () => {
    setTrailerState({ open: false, key: "", title, loading: true });
    try {
      const videos =
        mediaType === "tv" ? await getTvVideos(active.id) : await getMovieVideos(active.id);
      const best = pickBestTrailer(videos);
      if (best?.key) {
        setTrailerState({ open: true, key: best.key, title: `${title} — ${best.name}`, loading: false });
      } else {
        setTrailerState({ open: false, key: "", title: "", loading: false });
        showToast("No official trailer available for this title yet.", { type: "info" });
      }
    } catch {
      setTrailerState({ open: false, key: "", title: "", loading: false });
      showToast("Couldn't load trailer right now.", { type: "error" });
    }
  };

  const handleToggleWatchlist = () => {
    const added = toggleFavorite(active, mediaType);
    showToast(
      added ? `Added "${title}" to your watchlist` : `Removed "${title}" from your watchlist`,
      { type: added ? "success" : "info" }
    );
  };

  return (
    <>
      <section
        className="ch-hero"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <img
          key={active.id}
          src={getBackdropUrl(active.backdrop_path, "original")}
          alt={title}
          className="ch-hero__backdrop"
        />
        <div className="ch-hero__scrim-left" />
        <div className="ch-hero__scrim-bottom" />

        <div className="ch-container" style={{ position: "relative", zIndex: 2, width: "100%" }}>
          <div className="ch-hero__content" key={active.id}>
            <div className="ch-hero__eyebrow">
              <span className="ch-badge ch-badge--accent">
                <i className="bi bi-fire"></i> {badgeLabel} #{activeIndex + 1}
              </span>
              <span
                className="ch-badge"
                style={{ background: "rgba(255,255,255,0.16)", color: "#FFFFFF", borderColor: "rgba(255,255,255,0.3)" }}
              >
                {mediaType === "tv" ? "TV Series" : "Movie"}
              </span>
              {genreNames.map((g) => (
                <span
                  key={g}
                  className="ch-badge"
                  style={{ background: "rgba(23,37,84,0.68)", color: "#FAF9F6", borderColor: "rgba(255,255,255,0.22)" }}
                >
                  {g}
                </span>
              ))}
            </div>

            <h1 className="ch-hero__title">{title}</h1>

            <div className="ch-hero__meta">
              <span className="tabular-nums" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <i className="bi bi-star-fill" style={{ color: "var(--ch-amber)" }}></i>
                <strong>{active.vote_average ? active.vote_average.toFixed(1) : "NR"}</strong> / 10
              </span>
              <span className="ch-hero__dot" />
              <span className="tabular-nums">{getYear(getItemDate(active))}</span>
              {active.original_language && (
                <>
                  <span className="ch-hero__dot" />
                  <span>{getLanguageName(active.original_language)}</span>
                </>
              )}
            </div>

            <p className="ch-hero__overview">
              {active.overview || "Explore ratings, cast, reviews, and streaming availability on CineHub."}
            </p>

            <div className="ch-hero__actions">
              <button
                type="button"
                className="ch-btn ch-btn--primary ch-btn--lg"
                onClick={handleWatchTrailer}
                disabled={trailerState.loading}
              >
                <i className="bi bi-play-fill" style={{ fontSize: "1.15rem" }}></i>
                {trailerState.loading ? "Loading..." : "Watch Trailer"}
              </button>

              <Link to={getItemRoute(active)} className="ch-btn ch-btn--glass ch-btn--lg">
                <i className="bi bi-info-circle"></i> Details
              </Link>

              <button
                type="button"
                className="ch-btn ch-btn--glass ch-btn--lg"
                onClick={handleToggleWatchlist}
              >
                <i className={`bi ${saved ? "bi-bookmark-check-fill" : "bi-bookmark-plus"}`}></i>
                {saved ? "Saved" : "Watchlist"}
              </button>
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="ch-hero__controls">
            <button type="button" className="ch-hero__arrow" onClick={prevSlide} aria-label="Previous spotlight">
              <i className="bi bi-chevron-left"></i>
            </button>
            <div className="ch-hero__dots">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={`ch-hero__dot-btn ${i === activeIndex ? "active" : ""}`}
                  onClick={() => setActiveIndex(i)}
                  aria-label={`Spotlight ${i + 1}: ${getItemTitle(s)}`}
                />
              ))}
            </div>
            <button type="button" className="ch-hero__arrow" onClick={nextSlide} aria-label="Next spotlight">
              <i className="bi bi-chevron-right"></i>
            </button>
          </div>
        )}
      </section>

      <TrailerModal
        isOpen={trailerState.open}
        videoKey={trailerState.key}
        title={trailerState.title}
        onClose={() => setTrailerState({ open: false, key: "", title: "", loading: false })}
      />
    </>
  );
};

export default HeroSpotlight;
