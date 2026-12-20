import React, { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import MovieCard from "./MovieCard";
import { RowSkeleton } from "../Skeleton/Skeleton";

const MovieRow = ({
  title,
  eyebrow,
  subtitle,
  movies = [],
  loading = false,
  isTvShow = false,
  showTitle = true,
  showRank = false,
  showTypeBadge = false,
  seeAllTo,
  seeAllLabel = "See All",
  headerActions,
}) => {
  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const updateScrollState = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [movies, loading]);

  const scrollBy = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(el.clientWidth * 0.8, 360), behavior: "smooth" });
  };

  if (!loading && (!movies || movies.length === 0)) {
    return null;
  }

  return (
    <section className="ch-section">
      <div className="ch-container">
        {showTitle && (
          <div className="ch-section__header">
            <div className="ch-section__title-group">
              {eyebrow && <span className="ch-section__eyebrow">{eyebrow}</span>}
              <h2 className="ch-section__title">{title}</h2>
              {subtitle && <p className="ch-section__subtitle">{subtitle}</p>}
            </div>
            <div className="ch-section__actions">
              {headerActions}
              {seeAllTo && (
                <Link to={seeAllTo} className="ch-btn ch-btn--ghost ch-btn--sm">
                  {seeAllLabel} <i className="bi bi-arrow-right"></i>
                </Link>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <RowSkeleton count={8} />
        ) : (
          <div className="ch-row-wrapper">
            {canLeft && (
              <button
                type="button"
                className="ch-row-arrow ch-row-arrow--left"
                onClick={() => scrollBy(-1)}
                aria-label={`Scroll ${title} left`}
              >
                <i className="bi bi-chevron-left"></i>
              </button>
            )}

            <div className="ch-row-track" ref={trackRef}>
              {movies.slice(0, 20).map((item, idx) => (
                <MovieCard
                  key={`${item.media_type || (isTvShow ? "tv" : "movie")}-${item.id}`}
                  movie={item}
                  isTvShow={isTvShow}
                  rank={showRank ? idx + 1 : undefined}
                  showTypeBadge={showTypeBadge}
                />
              ))}
            </div>

            {canRight && (
              <button
                type="button"
                className="ch-row-arrow ch-row-arrow--right"
                onClick={() => scrollBy(1)}
                aria-label={`Scroll ${title} right`}
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default MovieRow;
