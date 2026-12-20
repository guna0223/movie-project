import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getPersonDetails } from "../services/api";
import MovieCard from "../components/MovieCard/MovieCard";
import { StatCard } from "../components/Charts/Charts";
import { DetailsSkeleton } from "../components/Skeleton/Skeleton";
import ErrorState from "../components/ErrorState/ErrorState";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import {
  getProfileUrl,
  formatDate,
  getAge,
  getItemDate,
  getMediaType,
  PROFILE_FALLBACK,
} from "../utils/formatters";

const PersonDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("popularity");

  useDocumentTitle(person?.name || "Person Profile");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setBioExpanded(false);

    getPersonDetails(id, controller.signal)
      .then((data) => setPerson(data))
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err?.message || "Failed to load profile.");
          setPerson(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  // Deduplicate credits across cast & crew
  const allCredits = useMemo(() => {
    if (!person?.combined_credits) return [];
    const cast = person.combined_credits.cast || [];
    const crew = person.combined_credits.crew || [];
    const seen = new Set();
    const merged = [];

    [...cast, ...crew].forEach((credit) => {
      const type = getMediaType(credit);
      const key = `${type}-${credit.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push({ ...credit, media_type: type });
    });

    return merged;
  }, [person]);

  const stats = useMemo(() => {
    const movies = allCredits.filter((c) => c.media_type === "movie").length;
    const tv = allCredits.filter((c) => c.media_type === "tv").length;
    const rated = allCredits.filter((c) => c.vote_average > 0 && (c.vote_count || 0) >= 20);
    const avgScore =
      rated.length > 0
        ? (rated.reduce((s, c) => s + c.vote_average, 0) / rated.length).toFixed(1)
        : "—";
    return { total: allCredits.length, movies, tv, avgScore };
  }, [allCredits]);

  const visibleCredits = useMemo(() => {
    let list =
      filterType === "all"
        ? [...allCredits]
        : allCredits.filter((c) => c.media_type === filterType);

    if (sortBy === "rating") list.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    else if (sortBy === "newest") list.sort((a, b) => (getItemDate(b) || "").localeCompare(getItemDate(a) || ""));
    else list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

    return list.slice(0, 36);
  }, [allCredits, filterType, sortBy]);

  if (loading) return <DetailsSkeleton />;
  if (error || !person) {
    return (
      <div className="ch-page">
        <div className="ch-container">
          <ErrorState
            icon="bi-person"
            title="Profile Not Found"
            message={error || "We couldn't find this person on TMDB."}
          />
        </div>
      </div>
    );
  }

  const age = getAge(person.birthday, person.deathday);

  return (
    <div className="ch-page">
      <div className="ch-container">
        <button
          className="ch-btn ch-btn--secondary ch-btn--sm"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 22 }}
        >
          <i className="bi bi-arrow-left"></i> Back
        </button>

        <div className="ch-person-hero">
          <img
            src={getProfileUrl(person.profile_path, "h632")}
            alt={person.name}
            className="ch-person-photo"
            onError={(e) => {
              e.currentTarget.src = PROFILE_FALLBACK;
            }}
          />

          <div>
            <span className="ch-badge ch-badge--accent" style={{ marginBottom: 10 }}>
              {person.known_for_department || "Talent"}
            </span>
            <h1 className="ch-page-header__title" style={{ marginBottom: 14 }}>
              {person.name}
            </h1>

            <div className="ch-stats-grid" style={{ marginBottom: 22 }}>
              <StatCard icon="bi-film" label="Total Credits" value={stats.total} color="var(--ch-accent)" />
              <StatCard icon="bi-camera-reels" label="Movies" value={stats.movies} color="var(--ch-sky)" />
              <StatCard icon="bi-tv" label="TV Shows" value={stats.tv} color="var(--ch-emerald)" />
              <StatCard
                icon="bi-star-fill"
                label="Avg Rating"
                value={stats.avgScore === "—" ? "—" : `${stats.avgScore} / 10`}
                color="var(--ch-amber)"
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginBottom: 18, fontSize: "0.88rem", color: "var(--ch-text-secondary)" }}>
              {person.birthday && (
                <span>
                  <strong style={{ color: "var(--ch-text)" }}>Born:</strong> {formatDate(person.birthday)}
                  {age ? ` (${person.deathday ? `died at ${age}` : `age ${age}`})` : ""}
                </span>
              )}
              {person.place_of_birth && (
                <span>
                  <strong style={{ color: "var(--ch-text)" }}>From:</strong> {person.place_of_birth}
                </span>
              )}
            </div>

            <h2 className="ch-section__title" style={{ fontSize: "1.1rem", marginBottom: 6 }}>
              Biography
            </h2>
            <p className={`ch-person-bio ${bioExpanded ? "" : "clamped"}`}>
              {person.biography || `No biography is available for ${person.name} yet.`}
            </p>
            {person.biography?.length > 420 && (
              <button
                className="ch-btn ch-btn--ghost ch-btn--sm"
                style={{ paddingLeft: 0 }}
                onClick={() => setBioExpanded((prev) => !prev)}
              >
                {bioExpanded ? "Show less" : "Read full biography"}
              </button>
            )}
          </div>
        </div>

        {/* FILMOGRAPHY */}
        <section className="ch-section">
          <div className="ch-section__header">
            <div className="ch-section__title-group">
              <span className="ch-section__eyebrow">Career</span>
              <h2 className="ch-section__title">Filmography & Credits</h2>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div className="ch-segmented">
                {[
                  { id: "all", label: `All (${stats.total})` },
                  { id: "movie", label: `Movies (${stats.movies})` },
                  { id: "tv", label: `TV (${stats.tv})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    className={`ch-segmented__btn ${filterType === t.id ? "active" : ""}`}
                    onClick={() => setFilterType(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <select
                className="ch-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort filmography"
              >
                <option value="popularity">Sort: Popularity</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>

          {visibleCredits.length === 0 ? (
            <p style={{ color: "var(--ch-text-muted)" }}>No credits found for this filter.</p>
          ) : (
            <div className="ch-grid">
              {visibleCredits.map((credit) => (
                <MovieCard
                  key={`${credit.media_type}-${credit.id}`}
                  movie={credit}
                  isTvShow={credit.media_type === "tv"}
                  showTypeBadge
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default PersonDetails;
