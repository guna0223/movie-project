import React from "react";

const Pagination = ({ currentPage = 1, totalPages = 1, onPageChange }) => {
  // TMDB caps discover/search pages at 500
  const maxPages = Math.min(totalPages || 1, 500);
  if (maxPages <= 1) return null;

  const getPages = () => {
    const pages = [];
    const delta = 2;
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(maxPages - 1, currentPage + delta);

    pages.push(1);
    if (left > 2) pages.push("...");
    for (let i = left; i <= right; i++) pages.push(i);
    if (right < maxPages - 1) pages.push("...");
    if (maxPages > 1) pages.push(maxPages);
    return pages;
  };

  const handleSelect = (page) => {
    if (page < 1 || page > maxPages || page === currentPage) return;
    onPageChange(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav className="ch-pagination" aria-label="Pagination">
      <button
        className="ch-page-btn"
        onClick={() => handleSelect(currentPage - 1)}
        disabled={currentPage <= 1}
        aria-label="Previous page"
      >
        <i className="bi bi-chevron-left"></i>
      </button>

      {getPages().map((page, idx) =>
        page === "..." ? (
          <span key={`ellipsis-${idx}`} className="ch-page-ellipsis">
            …
          </span>
        ) : (
          <button
            key={page}
            className={`ch-page-btn ${page === currentPage ? "active" : ""}`}
            onClick={() => handleSelect(page)}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </button>
        )
      )}

      <button
        className="ch-page-btn"
        onClick={() => handleSelect(currentPage + 1)}
        disabled={currentPage >= maxPages}
        aria-label="Next page"
      >
        <i className="bi bi-chevron-right"></i>
      </button>
    </nav>
  );
};

export default Pagination;
