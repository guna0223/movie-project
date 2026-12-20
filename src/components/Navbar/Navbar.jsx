import React, { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { useMovieContext } from "../../contexts/MovieContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useDebounce } from "../../hooks/useDebounce";
import { searchMulti } from "../../services/api";
import {
  getPosterUrl,
  getProfileUrl,
  getItemTitle,
  getItemDate,
  getItemRoute,
  getMediaType,
  getYear,
  SUPPORTED_REGIONS,
  POSTER_FALLBACK,
  PROFILE_FALLBACK,
} from "../../utils/formatters";

const Navbar = () => {
  const { favorites, region, setRegion } = useMovieContext();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const searchWrapRef = useRef(null);
  const debouncedQuery = useDebounce(query.trim(), 300);

  const isHeroRoute = location.pathname === "/" || location.pathname.toLowerCase().startsWith("/movie/") || location.pathname.toLowerCase().startsWith("/tv/");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMenuOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  // Close instant search dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live instant search suggestions
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);

    searchMulti(debouncedQuery, 1, controller.signal)
      .then((data) => {
        setSuggestions((data?.results || []).slice(0, 6));
      })
      .catch((err) => {
        if (err.name !== "AbortError") setSuggestions([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setDropdownOpen(false);
    setMenuOpen(false);
    navigate(`/search/${encodeURIComponent(trimmed)}`);
  };

  const navClasses = [
    "ch-navbar",
    scrolled ? "ch-navbar--scrolled" : "",
    !isHeroRoute ? "ch-navbar--solid" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <nav className={navClasses} aria-label="Primary navigation">
        <div className="ch-container ch-navbar__inner">
          {/* BRAND */}
          <Link to="/" className="ch-brand" aria-label="CineHub Home">
            <div className="ch-brand-mark">
              <i className="bi bi-film"></i>
            </div>
            <span className="ch-brand-text">
              Cine<span>Hub</span>
            </span>
          </Link>

          {/* DESKTOP NAV LINKS */}
          <ul className="ch-nav-links">
            <li>
              <NavLink to="/" end className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
                <i className="bi bi-house-door"></i> Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/TvShows" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
                <i className="bi bi-tv"></i> TV Shows
              </NavLink>
            </li>
            <li>
              <NavLink to="/discover" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
                <i className="bi bi-compass"></i> Discover
              </NavLink>
            </li>
            <li>
              <NavLink to="/analytics" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
                <i className="bi bi-bar-chart-line"></i> Insights
              </NavLink>
            </li>
            <li>
              <NavLink to="/favourite" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
                <i className="bi bi-bookmark-heart"></i> Watchlist
                {favorites.length > 0 && <span className="ch-nav-count">{favorites.length}</span>}
              </NavLink>
            </li>
          </ul>

          {/* RIGHT CONTROLS */}
          <div className="ch-nav-right">
            {/* LIVE SEARCH */}
            <div className="ch-search-wrap" ref={searchWrapRef}>
              <form onSubmit={handleSearchSubmit} className="ch-search-form" role="search">
                <i className="bi bi-search"></i>
                <input
                  type="text"
                  className="ch-search-input"
                  placeholder="Search movies, shows, people..."
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  onFocus={() => query.trim().length >= 2 && setDropdownOpen(true)}
                  aria-label="Search movies, TV shows, and people"
                />
                {query && (
                  <button
                    type="button"
                    className="ch-search-clear"
                    onClick={() => {
                      setQuery("");
                      setSuggestions([]);
                    }}
                    aria-label="Clear search"
                  >
                    <i className="bi bi-x-circle-fill"></i>
                  </button>
                )}
              </form>

              {dropdownOpen && query.trim().length >= 2 && (
                <div className="ch-search-dropdown">
                  <div className="ch-search-dropdown__list">
                    {searching ? (
                      <div style={{ padding: "18px", textAlign: "center", color: "var(--ch-text-muted)", fontSize: "0.84rem" }}>
                        Searching TMDB...
                      </div>
                    ) : suggestions.length === 0 ? (
                      <div style={{ padding: "18px", textAlign: "center", color: "var(--ch-text-muted)", fontSize: "0.84rem" }}>
                        No matches for "{query.trim()}"
                      </div>
                    ) : (
                      suggestions.map((item) => {
                        const type = getMediaType(item);
                        const isPerson = type === "person";
                        const imgSrc = isPerson
                          ? getProfileUrl(item.profile_path, "w185")
                          : getPosterUrl(item.poster_path, "w154");
                        return (
                          <Link
                            key={`${type}-${item.id}`}
                            to={getItemRoute(item)}
                            className="ch-search-item"
                            onClick={() => {
                              setDropdownOpen(false);
                              setQuery("");
                            }}
                          >
                            <img
                              src={imgSrc}
                              alt={getItemTitle(item)}
                              className="ch-search-item__img"
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = isPerson ? PROFILE_FALLBACK : POSTER_FALLBACK;
                              }}
                            />
                            <div className="ch-search-item__meta">
                              <div className="ch-search-item__title">{getItemTitle(item)}</div>
                              <div className="ch-search-item__sub">
                                <span className="ch-badge" style={{ padding: "1px 6px", fontSize: "0.62rem" }}>
                                  {type}
                                </span>
                                {isPerson ? (
                                  <span>{item.known_for_department || "Talent"}</span>
                                ) : (
                                  <>
                                    <span>{getYear(getItemDate(item))}</span>
                                    {item.vote_average > 0 && (
                                      <span>
                                        <i className="bi bi-star-fill" style={{ color: "var(--ch-amber)", marginRight: 3 }}></i>
                                        {item.vote_average.toFixed(1)}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>
                  <button
                    type="button"
                    className="ch-search-dropdown__footer"
                    onClick={handleSearchSubmit}
                  >
                    View all results for "{query.trim()}" <i className="bi bi-arrow-right"></i>
                  </button>
                </div>
              )}
            </div>

            {/* CURRENCY INDICATOR */}
            <div className="ch-currency-pill" title="All financial figures displayed in Indian Rupees (INR)">
              <span>₹</span> INR
            </div>

            {/* REGION SELECTOR */}
            <select
              className="ch-region-select"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Streaming provider region"
              title="Streaming availability region"
            >
              {SUPPORTED_REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code}
                </option>
              ))}
            </select>

            {/* THEME TOGGLE */}
            <button
              type="button"
              className="ch-icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
              title={`Switch to ${isDark ? "light" : "dark"} mode`}
            >
              <i className={`bi ${isDark ? "bi-sun-fill" : "bi-moon-stars-fill"}`}></i>
            </button>

            {/* MOBILE MENU TOGGLE */}
            <button
              type="button"
              className="ch-nav-toggle"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              <i className={`bi ${menuOpen ? "bi-x-lg" : "bi-list"}`}></i>
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE DRAWER */}
      <div className={`ch-mobile-menu ${menuOpen ? "open" : ""}`}>
        <form onSubmit={handleSearchSubmit} className="ch-search-form" role="search">
          <i className="bi bi-search"></i>
          <input
            type="text"
            className="ch-search-input"
            placeholder="Search movies, shows, people..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="ch-btn ch-btn--primary ch-btn--sm">
            Go
          </button>
        </form>

        <div className="ch-mobile-menu__links">
          <NavLink to="/" end className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
            <i className="bi bi-house-door"></i> Home
          </NavLink>
          <NavLink to="/TvShows" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
            <i className="bi bi-tv"></i> TV Shows
          </NavLink>
          <NavLink to="/discover" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
            <i className="bi bi-compass"></i> Discover & Filter
          </NavLink>
          <NavLink to="/analytics" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
            <i className="bi bi-bar-chart-line"></i> Insights Dashboard
          </NavLink>
          <NavLink to="/favourite" className={({ isActive }) => `ch-nav-link ${isActive ? "active" : ""}`}>
            <i className="bi bi-bookmark-heart"></i> Watchlist
            {favorites.length > 0 && <span className="ch-nav-count">{favorites.length}</span>}
          </NavLink>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px 0", borderTop: "1px solid var(--ch-border)", marginTop: 8 }}>
            <span style={{ fontSize: "0.82rem", color: "var(--ch-text-secondary)" }}>Streaming Region</span>
            <select
              className="ch-select"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              style={{ padding: "6px 10px" }}
            >
              {SUPPORTED_REGIONS.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </>
  );
};

export default Navbar;
