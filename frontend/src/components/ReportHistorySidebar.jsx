import { AlertCircle, History, Loader2, RefreshCw } from 'lucide-react';
import { formatReportDate } from '../utils/astroFormatters';

export default function ReportHistorySidebar({
  reports,
  selectedReportId,
  onSelectReport,
  isLoading,
  error,
  onRetry,
}) {
  return (
    <section className="card">
      <div className="card-header card-header-inline">
        <div className="history-title-wrap">
          <History size={17} />
          <h2 className="card-title">Saved Reports</h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onRetry}
          disabled={isLoading}
          title="Refresh report history"
          aria-label="Refresh report history"
        >
          <RefreshCw size={15} className={isLoading ? 'spin' : ''} />
        </button>
      </div>

      {isLoading ? (
        <div className="history-state">
          <Loader2 size={18} className="spin" />
          <span>Loading saved reports...</span>
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} className="alert-icon" />
          <span>{error}</span>
        </div>
      ) : reports.length === 0 ? (
        <p className="history-empty">
          No saved reports yet. Generate a chart above to save it to your history.
        </p>
      ) : (
        <ul className="history-list">
          {reports.map((item) => {
            const isActive = item.id === selectedReportId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`history-item ${isActive ? 'is-selected' : ''}`}
                  onClick={() => onSelectReport(item)}
                >
                  <div className="history-item-top">
                    <span className="history-name">{item.userDetails?.fullName}</span>
                    <span className="history-date tabular">{item.userDetails?.dateOfBirth}</span>
                  </div>
                  <div className="history-sub">
                    {item.userDetails?.placeOfBirth} · {item.userDetails?.timeOfBirth}
                  </div>
                  <div className="history-pills">
                    {item.summary?.ascendant && (
                      <span className="mini-pill">Asc: {item.summary.ascendant}</span>
                    )}
                    {item.summary?.sunSign && (
                      <span className="mini-pill">Sun: {item.summary.sunSign}</span>
                    )}
                    {item.summary?.moonSign && (
                      <span className="mini-pill">Moon: {item.summary.moonSign}</span>
                    )}
                  </div>
                  {item.createdAt && (
                    <div className="history-saved-at">{formatReportDate(item.createdAt)}</div>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
