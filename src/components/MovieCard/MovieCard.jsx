import React, { memo } from "react";
import { Link } from "react-router-dom";
import { useMovieContext } from "../../contexts/MovieContext";
import { useToast } from "../../contexts/ToastContext";
import { RatingRing } from "../Charts/Charts";
import {
  getPosterUrl,
  getItemTitle,
  getItemDate,
  getYear,
  getMediaType,
  getLanguageName,
  POSTER_FALLBACK,
} from "../../utils/formatters";

const MovieCard = memo(
  ({
    movie,
    isTvShow = false,
    rank,
    showTypeBadge = false,
    watchStatus,
    onWatchStatusChange,
  }) => {
    const { isFavorite, toggleFavorite } = useMovieContext();
    const { showToast } = useToast();

    const mediaType = getMediaType(movie, isTvShow ? "tv" : "movie");
    const favorite = isFavorite(movie.id, mediaType);
    const title = getItemTitle(movie);
    const year = getYear(getItemDate(movie));
    const detailLink = mediaType === "tv" ? `/tv/${movie.id}` : `/movie/${movie.id}`;
    const rating = movie.vote_average || 0;

    const handleFavoriteClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const added = toggleFavorite(movie, mediaType);
      showToast(
        added ? `Added "${title}" to your watchlist` : `Removed "${title}" from your watchlist`,
        { type: added ? "success" : "info", duration: 2200 }
      );
    };

    return (
      <article className="ch-card">
        <Link to={detailLink} className="ch-card__link">
          <div className="ch-card__media">
            <img
              src={getPosterUrl(movie.poster_path, "w500")}
              alt={title}
              className="ch-card__img"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                e.currentTarget.src = POSTER_FALLBACK;
              }}
            />

            <div className="ch-card__top-left">
              {rank !== undefined && <span className="ch-card__rank">#{rank}</span>}
              {showTypeBadge && (
                <span className="ch-card__type">{mediaType === "tv" ? "TV" : "Movie"}</span>
              )}
            </div>

            <button
              type="button"
              className={`ch-card__fav ${favorite ? "active" : ""}`}
              onClick={handleFavoriteClick}
              aria-label={favorite ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
              title={favorite ? "Remove from watchlist" : "Add to watchlist"}
            >
              <i className={`bi ${favorite ? "bi-heart-fill" : "bi-heart"}`}></i>
            </button>

            <div className="ch-card__overlay">
              <p className="ch-card__overview">
                {movie.overview || "Explore details, cast, trailer, and streaming options."}
              </p>
            </div>

            <div className="ch-card__rating-float">
              <RatingRing value={rating} size={36} stroke={3} />
            </div>
          </div>

          <div className="ch-card__body">
            <h3 className="ch-card__title" title={title}>
              {title}
            </h3>
            <div className="ch-card__meta">
              <span className="tabular-nums">{year}</span>
              <span className="ch-card__score-inline">
                {movie.original_language ? getLanguageName(movie.original_language) : ""}
              </span>
            </div>
          </div>
        </Link>

        {watchStatus !== undefined && onWatchStatusChange && (
          <div style={{ padding: "0 13px 12px" }}>
            <select
              className="ch-card__status-select"
              value={watchStatus}
              onChange={(e) => onWatchStatusChange(movie.id, mediaType, e.target.value)}
              aria-label={`Watch status for ${title}`}
            >
              <option value="plan">Plan to Watch</option>
              <option value="watching">Watching</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        )}
      </article>
    );
  }
);

MovieCard.displayName = "MovieCard";

export default MovieCard;
