import React, { useEffect } from "react";

const TrailerModal = ({ isOpen, videoKey, title = "Trailer", videos = [], onSelectVideo, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !videoKey) return null;

  return (
    <div
      className="ch-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="ch-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="ch-modal-header">
          <h3 className="ch-modal-title">
            <i className="bi bi-play-circle-fill" style={{ color: "var(--ch-accent)", marginRight: 8 }}></i>
            {title}
          </h3>
          <button className="ch-modal-close" onClick={onClose} aria-label="Close trailer modal">
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <div className="ch-video-frame">
          <iframe
            src={`https://www.youtube.com/embed/${videoKey}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>

        {videos.length > 1 && onSelectVideo && (
          <div className="ch-modal-videos">
            {videos.slice(0, 8).map((vid) => (
              <button
                key={vid.id || vid.key}
                className={`ch-chip ${vid.key === videoKey ? "active" : ""}`}
                onClick={() => onSelectVideo(vid)}
              >
                <i className="bi bi-play-fill"></i>
                {vid.type || "Video"}: {vid.name?.slice(0, 26)}
                {vid.name?.length > 26 ? "…" : ""}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrailerModal;
