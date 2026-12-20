import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useCurrency } from "../../contexts/CurrencyContext";

const Footer = () => {
  const { isDark, toggleTheme } = useTheme();
  const { rate, rateSource } = useCurrency();

  return (
    <footer className="ch-footer">
      <div className="ch-container">
        <div className="ch-footer__grid">
          <div>
            <Link to="/" className="ch-brand">
              <div className="ch-brand-mark">
                <i className="bi bi-film"></i>
              </div>
              <span className="ch-brand-text">
                Cine<span>Hub</span>
              </span>
            </Link>
            <p className="ch-footer__desc">
              India-focused cinema & OTT discovery platform. Explore Indian & global movies, TV
              series, streaming availability, and box office insights in Indian Rupees (₹).
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button className="ch-btn ch-btn--secondary ch-btn--sm" onClick={toggleTheme}>
                <i className={`bi ${isDark ? "bi-sun" : "bi-moon-stars"}`}></i>
                {isDark ? "Light Mode" : "Dark Mode"}
              </button>
            </div>
            <div className="ch-footer__locale-bar">
              <span>India (en-IN)</span>
              <span>·</span>
              <span>INR (₹)</span>
              <span>·</span>
              <span>IST (Asia/Kolkata)</span>
              <span>·</span>
              <span>+91</span>
            </div>
          </div>

          <div>
            <h4 className="ch-footer__heading">Explore</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/TvShows">TV Shows</Link>
              </li>
              <li>
                <Link to="/discover">Discover & Filter</Link>
              </li>
              <li>
                <Link to="/analytics">Box Office & Insights</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="ch-footer__heading">Indian Cinema</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/discover?lang=hi">Hindi Movies</Link>
              </li>
              <li>
                <Link to="/discover?lang=ta">Tamil Cinema</Link>
              </li>
              <li>
                <Link to="/discover?lang=te">Telugu Cinema</Link>
              </li>
              <li>
                <Link to="/discover?lang=ml">Malayalam Picks</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="ch-footer__heading">Library & Data</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/favourite">My Watchlist</Link>
              </li>
              <li>
                <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
                  TMDB API Data
                </a>
              </li>
              <li>
                <span style={{ fontSize: "0.82rem", color: "var(--ch-text-muted)" }}>
                  FX: 1 USD = ₹{rate.toFixed(2)} ({rateSource})
                </span>
              </li>
              <li>
                <span style={{ fontSize: "0.82rem", color: "var(--ch-text-muted)" }}>
                  Dates: DD/MM/YYYY
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="ch-footer__bottom">
          <span>© {new Date().getFullYear()} CineHub India. All rights reserved.</span>
          <span>
            This product uses the TMDB API but is not endorsed or certified by TMDB.
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
