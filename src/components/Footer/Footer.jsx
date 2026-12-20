import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";

const Footer = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <footer className="ch-footer">
      <div className="ch-container">
        <div className="ch-footer__grid">
          <div>
            <Link to="/" className="ch-brand" aria-label="CineHub Home">
              <img
                src={isDark ? "/logo/cinehub-logo-dark.png" : "/logo/cinehub-logo-light.png"}
                alt="CineHub — Watch, Explore, Enjoy"
                className="ch-brand-logo-full ch-brand-logo-full--footer"
              />
            </Link>
            <p className="ch-footer__desc">
              Built for Tamil Nadu & Indian cinema lovers. Explore Kollywood, Hindi, Telugu,
              Malayalam & Kannada movies, OTT streaming in India, and box office insights.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button className="ch-btn ch-btn--secondary ch-btn--sm" onClick={toggleTheme}>
                <i className={`bi ${isDark ? "bi-sun" : "bi-moon-stars"}`}></i>
                {isDark ? "Light Mode" : "Dark Mode"}
              </button>
            </div>
            <div className="ch-footer__locale-bar">
              <span>Tamil Nadu · India</span>
              <span>·</span>
              <span>IST</span>
            </div>
          </div>

          <div>
            <h4 className="ch-footer__heading">Tamil & Kollywood</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/discover?lang=ta">Popular Tamil Movies</Link>
              </li>
              <li>
                <Link to="/discover?lang=ta&sort=primary_release_date.desc">Latest Tamil Releases</Link>
              </li>
              <li>
                <Link to="/discover?lang=ta&sort=vote_average.desc">Top Rated Tamil</Link>
              </li>
              <li>
                <Link to="/discover?type=tv&lang=ta">Tamil Web Series</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="ch-footer__heading">Indian Cinema</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/discover?lang=hi">Hindi (Bollywood)</Link>
              </li>
              <li>
                <Link to="/discover?lang=te">Telugu (Tollywood)</Link>
              </li>
              <li>
                <Link to="/discover?lang=ml">Malayalam (Mollywood)</Link>
              </li>
              <li>
                <Link to="/discover?lang=kn">Kannada (Sandalwood)</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="ch-footer__heading">Platform & Data</h4>
            <ul className="ch-footer__links">
              <li>
                <Link to="/analytics">Box Office & Insights</Link>
              </li>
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
                  Dates: DD/MM/YYYY
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="ch-footer__bottom">
          <span>© {new Date().getFullYear()} CineHub Tamil · India. All rights reserved.</span>
          <span>
            This product uses the TMDB API but is not endorsed or certified by TMDB.
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
