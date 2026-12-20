import React from "react";
import { getRatingColor, getRatingPercent, formatNumber } from "../../utils/formatters";

// eslint-disable-next-line react-refresh/only-export-components
export const INDIAN_CHART_PALETTE = [
  "#172554", // Deep Royal Navy
  "#0F766E", // Peacock Blue
  "#4338CA", // Premium Indigo
  "#F59E0B", // Saffron
  "#15803D", // Emerald Green
  "#881337", // Burgundy
];

export const RatingRing = ({ value = 0, size = 38, stroke = 3.2 }) => {
  const pct = getRatingPercent(value);
  const color = getRatingColor(value);
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div
      className="ch-rating-ring"
      style={{ width: size, height: size }}
      aria-label={value > 0 ? `Rating ${value.toFixed(1)} out of 10` : "Not rated"}
      title={value > 0 ? `TMDB Score: ${value.toFixed(1)} / 10 (${pct}%)` : "Not rated"}
    >
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 0.55s ease" }}
        />
      </svg>
      <span
        className="ch-rating-ring__value"
        style={{ fontSize: Math.max(9, Math.round(size * 0.27)) }}
      >
        {value > 0 ? `${pct}` : "NR"}
      </span>
    </div>
  );
};

export const StatCard = ({ icon, label, value, hint, color = "var(--ch-accent)", bg }) => (
  <div className="ch-stat-card">
    <div
      className="ch-stat-card__icon"
      style={{
        color,
        background: bg || `color-mix(in srgb, ${color} 12%, transparent)`,
      }}
    >
      <i className={`bi ${icon}`}></i>
    </div>
    <div>
      <div className="ch-stat-card__label">{label}</div>
      <div className="ch-stat-card__value">{value}</div>
      {hint && <div className="ch-stat-card__hint">{hint}</div>}
    </div>
  </div>
);

export const HorizontalBarChart = ({
  title,
  subtitle,
  items = [],
  barColor = "#172554",
  formatValue = (v) => formatNumber(v),
  legend = [],
  badge,
}) => {
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="ch-chart-card">
      <div className="ch-chart-card__header">
        <div>
          <h3 className="ch-chart-card__title">{title}</h3>
          {subtitle && <p className="ch-chart-card__sub">{subtitle}</p>}
        </div>
        {badge && <span className="ch-badge ch-badge--sky">{badge}</span>}
      </div>

      {items.length === 0 ? (
        <p className="ch-chart-card__sub" style={{ marginBottom: 0 }}>
          Not enough data yet.
        </p>
      ) : (
        <div className="ch-hbar-list">
          {items.map((item, idx) => {
            const fill = item.color || (barColor === "palette" ? INDIAN_CHART_PALETTE[idx % INDIAN_CHART_PALETTE.length] : barColor);
            const valueText = formatValue(item.value);
            return (
              <div
                key={item.label}
                title={item.tooltip || `${item.label}: ${valueText}${item.extra ? ` (${item.extra})` : ""}`}
              >
                <div className="ch-hbar-item__top">
                  <span className="ch-hbar-item__label">{item.label}</span>
                  <span className="ch-hbar-item__val">
                    {valueText}
                    {item.extra ? ` · ${item.extra}` : ""}
                  </span>
                </div>
                <div className="ch-hbar-track">
                  <div
                    className="ch-hbar-fill"
                    style={{
                      width: `${Math.max(4, (item.value / maxVal) * 100)}%`,
                      background: fill,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {legend.length > 0 && (
        <div className="ch-chart-legend">
          {legend.map((entry) => (
            <span key={entry.label} className="ch-chart-legend__item">
              <span className="ch-chart-legend__dot" style={{ background: entry.color }} />
              {entry.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const VerticalBarChart = ({
  title,
  subtitle,
  items = [],
  color = "#0F766E",
  formatValue = (v) => formatNumber(v),
  legend = [],
  badge,
}) => {
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className="ch-chart-card">
      <div className="ch-chart-card__header">
        <div>
          <h3 className="ch-chart-card__title">{title}</h3>
          {subtitle && <p className="ch-chart-card__sub">{subtitle}</p>}
        </div>
        {badge && <span className="ch-badge ch-badge--indigo">{badge}</span>}
      </div>

      {items.length === 0 ? (
        <p className="ch-chart-card__sub" style={{ marginBottom: 0 }}>
          Not enough data yet.
        </p>
      ) : (
        <div className="ch-vchart" role="img" aria-label={title}>
          {items.map((item) => {
            const heightPct = item.value > 0 ? Math.max(8, (item.value / maxVal) * 100) : 2;
            const labelVal = formatValue(item.value);
            return (
              <div
                key={item.label}
                className="ch-vchart__col"
                title={item.tooltip || `${item.label}: ${labelVal}`}
              >
                <div className="ch-vchart__bar-wrap">
                  <div
                    className="ch-vchart__bar"
                    style={{
                      height: `${heightPct}%`,
                      background: item.color || color,
                    }}
                  >
                    {item.value > 0 && <span className="ch-vchart__count">{labelVal}</span>}
                  </div>
                </div>
                <span className="ch-vchart__label">{item.label}</span>
              </div>
            );
          })}
        </div>
      )}

      {legend.length > 0 && (
        <div className="ch-chart-legend">
          {legend.map((entry) => (
            <span key={entry.label} className="ch-chart-legend__item">
              <span className="ch-chart-legend__dot" style={{ background: entry.color }} />
              {entry.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
