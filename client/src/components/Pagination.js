/**
 * Pagination — with rows-per-page (5 / 10 / 15) and jump-to-page.
 *
 * Props:
 *   currentPage      : number  (1-based)
 *   totalPages       : number
 *   totalItems       : number
 *   pageSize         : number
 *   onPageChange     : (page: number) => void
 *   onPageSizeChange : (size: number) => void  (optional — omit to hide selector)
 */
import { useState } from "react";

const PAGE_SIZE_OPTIONS = [5, 10, 15];

function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const [jumpValue, setJumpValue] = useState("");

  if (!totalItems || totalItems === 0) return null;

  const from = (currentPage - 1) * pageSize + 1;
  const to   = Math.min(currentPage * pageSize, totalItems);

  // Build visible page numbers
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - 1 && i <= currentPage + 1)
    ) {
      pages.push(i);
    } else if (
      (i === currentPage - 2 && currentPage - 2 > 1) ||
      (i === currentPage + 2 && currentPage + 2 < totalPages)
    ) {
      pages.push("...");
    }
  }

  // De-dup consecutive ellipses
  const deduped = pages.filter(
    (p, idx) => !(p === "..." && pages[idx - 1] === "...")
  );

  const handleJump = () => {
    const parsed = parseInt(jumpValue, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
      onPageChange(parsed);
      setJumpValue("");
    }
  };

  const handleJumpKeyDown = (e) => {
    if (e.key === "Enter") handleJump();
  };

  const handlePageSizeChange = (e) => {
    const newSize = Number(e.target.value);
    if (onPageSizeChange) onPageSizeChange(newSize);
    onPageChange(1);
  };

  return (
    <div className="pagination">

      {/* Left: result count + rows-per-page */}
      <div className="pagination-left">
        <span className="pagination-info">
          Showing <strong>{from}–{to}</strong> of <strong>{totalItems}</strong> results
        </span>

        {onPageSizeChange && (
          <>
            <div className="pagination-divider" />
            <div className="rows-per-page">
              <label className="rows-per-page-label" htmlFor="page-size-select">
                Rows per page
              </label>
              <select
                id="page-size-select"
                className="rows-per-page-select"
                value={pageSize}
                onChange={handlePageSizeChange}
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* Right: page buttons + jump-to-page */}
      <div className="pagination-right">
        {totalPages > 1 && (
          <div className="pagination-controls">
            <button
              className="page-btn"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              title="Previous page"
              type="button"
            >
              ‹
            </button>

            {deduped.map((p, idx) =>
              p === "..." ? (
                <span key={`ellipsis-${idx}`} className="page-ellipsis">…</span>
              ) : (
                <button
                  key={p}
                  className={`page-btn${p === currentPage ? " active" : ""}`}
                  onClick={() => onPageChange(p)}
                  type="button"
                >
                  {p}
                </button>
              )
            )}

            <button
              className="page-btn"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              title="Next page"
              type="button"
            >
              ›
            </button>
          </div>
        )}

        <div className="pagination-divider" />

        {/* Jump-to-page */}
        <div className="jump-to-page">
          <label className="jump-to-page-label" htmlFor="jump-page-input">
            Go to
          </label>
          <input
            id="jump-page-input"
            className="jump-input"
            type="number"
            min={1}
            max={totalPages}
            value={jumpValue}
            placeholder={String(currentPage)}
            onChange={(e) => setJumpValue(e.target.value)}
            onKeyDown={handleJumpKeyDown}
          />
          <button
            className="jump-btn"
            type="button"
            onClick={handleJump}
          >
            Go
          </button>
        </div>
      </div>

    </div>
  );
}

export default Pagination;