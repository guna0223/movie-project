import React from "react";

export const CardSkeleton = () => (
  <div className="ch-skeleton-card" aria-hidden="true">
    <div className="ch-skeleton ch-skeleton-poster" />
    <div style={{ padding: "12px 13px 14px" }}>
      <div className="ch-skeleton" style={{ height: 14, width: "80%", marginBottom: 8 }} />
      <div className="ch-skeleton" style={{ height: 11, width: "45%" }} />
    </div>
  </div>
);

export const GridSkeleton = ({ count = 12 }) => (
  <div className="ch-grid">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

export const RowSkeleton = ({ count = 8 }) => (
  <div className="ch-row-track">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

export const HeroSkeleton = () => (
  <div className="ch-hero" style={{ background: "var(--ch-bg-elevated)" }}>
    <div className="ch-container" style={{ position: "relative", zIndex: 2, paddingBottom: 70 }}>
      <div className="ch-skeleton" style={{ height: 24, width: 160, marginBottom: 16 }} />
      <div className="ch-skeleton" style={{ height: 52, width: "min(520px, 85%)", marginBottom: 14 }} />
      <div className="ch-skeleton" style={{ height: 18, width: "min(600px, 90%)", marginBottom: 10 }} />
      <div className="ch-skeleton" style={{ height: 18, width: "min(440px, 70%)", marginBottom: 26 }} />
      <div style={{ display: "flex", gap: 12 }}>
        <div className="ch-skeleton" style={{ height: 46, width: 150 }} />
        <div className="ch-skeleton" style={{ height: 46, width: 140 }} />
      </div>
    </div>
  </div>
);

export const DetailsSkeleton = () => (
  <div className="ch-page">
    <div className="ch-container">
      <div className="ch-details-hero__inner" style={{ marginTop: 24 }}>
        <div className="ch-skeleton" style={{ aspectRatio: "2/3", borderRadius: 20, width: "100%", maxWidth: 300 }} />
        <div>
          <div className="ch-skeleton" style={{ height: 44, width: "70%", marginBottom: 14 }} />
          <div className="ch-skeleton" style={{ height: 20, width: "45%", marginBottom: 22 }} />
          <div className="ch-skeleton" style={{ height: 68, width: "100%", maxWidth: 680, marginBottom: 22 }} />
          <div className="ch-skeleton" style={{ height: 18, width: "90%", marginBottom: 10 }} />
          <div className="ch-skeleton" style={{ height: 18, width: "80%", marginBottom: 10 }} />
          <div className="ch-skeleton" style={{ height: 18, width: "60%", marginBottom: 28 }} />
          <div style={{ display: "flex", gap: 12 }}>
            <div className="ch-skeleton" style={{ height: 46, width: 160 }} />
            <div className="ch-skeleton" style={{ height: 46, width: 160 }} />
          </div>
        </div>
      </div>
    </div>
  </div>
);
