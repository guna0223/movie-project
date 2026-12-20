import React from "react";
import { Link } from "react-router-dom";

const ErrorState = ({
  icon = "bi-exclamation-triangle",
  title = "Something went wrong",
  message = "We couldn't load this data right now. Please try again.",
  onRetry,
  actionLabel = "Back to Home",
  actionTo = "/",
}) => (
  <div className="ch-state-box">
    <div className="ch-state-box__icon">
      <i className={`bi ${icon}`}></i>
    </div>
    <h3 className="ch-state-box__title">{title}</h3>
    <p className="ch-state-box__desc">{message}</p>
    <div style={{ display: "flex", gap: 10, marginTop: 6, flexWrap: "wrap", justifyContent: "center" }}>
      {onRetry && (
        <button className="ch-btn ch-btn--primary" onClick={onRetry}>
          <i className="bi bi-arrow-clockwise"></i> Try Again
        </button>
      )}
      {actionTo && (
        <Link to={actionTo} className="ch-btn ch-btn--secondary">
          <i className="bi bi-house"></i> {actionLabel}
        </Link>
      )}
    </div>
  </div>
);

export default ErrorState;
