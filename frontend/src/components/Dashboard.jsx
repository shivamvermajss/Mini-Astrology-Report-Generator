import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { extractApiError } from '../utils/astroFormatters';
import BirthDetailsForm from './BirthDetailsForm';
import Navbar from './Navbar';
import ReportHistorySidebar from './ReportHistorySidebar';
import ReportViewer from './ReportViewer';

export default function Dashboard() {
  const [activeReport, setActiveReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    setHistoryError('');
    try {
      const { data } = await api.get('/astrology/history');
      setHistory(Array.isArray(data?.reports) ? data.reports : []);
    } catch (err) {
      setHistoryError(extractApiError(err, 'Unable to load saved reports.'));
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  function handleReportGenerated(newReport) {
    setActiveReport(newReport);
    setHistory((prev) => [newReport, ...prev.filter((item) => item.id !== newReport.id)]);
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="dashboard-container">
        <div className="dashboard-grid">
          <aside className="dashboard-sidebar">
            <BirthDetailsForm onReportGenerated={handleReportGenerated} />
            <ReportHistorySidebar
              reports={history}
              selectedReportId={activeReport?.id || null}
              onSelectReport={setActiveReport}
              isLoading={isLoadingHistory}
              error={historyError}
              onRetry={fetchHistory}
            />
          </aside>

          <div className="dashboard-main">
            <ReportViewer report={activeReport} />
          </div>
        </div>
      </main>
    </div>
  );
}
