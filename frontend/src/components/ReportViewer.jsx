import { Calendar, Clock, Compass, Globe, MapPin, Moon, Sparkles, Sun, Sunrise } from 'lucide-react';
import {
  formatDegree,
  formatReportDate,
  formatTimezoneOffset,
  getZodiacGlyph,
} from '../utils/astroFormatters';

export default function ReportViewer({ report }) {
  if (!report) {
    return (
      <section className="card report-empty">
        <div className="empty-orb">
          <Compass size={28} />
        </div>
        <h2 className="empty-title">Your Birth Chart Awaits</h2>
        <p className="empty-copy">
          Enter birth details on the left to calculate your Ascendant, Sun &amp; Moon signs, and
          planetary positions — or select a saved chart from your history.
        </p>
      </section>
    );
  }

  const { userDetails = {}, summary = {}, planetaryPositions = [], createdAt, rawApiMeta } = report;
  const latLabel =
    typeof userDetails.latitude === 'number' ? `${userDetails.latitude.toFixed(4)}°` : 'N/A';
  const lonLabel =
    typeof userDetails.longitude === 'number' ? `${userDetails.longitude.toFixed(4)}°` : 'N/A';

  const summaryCards = [
    {
      label: 'Ascendant (Lagna)',
      value: summary.ascendant || 'Unavailable',
      icon: Sunrise,
      accentClass: 'summary-card-ascendant',
    },
    {
      label: 'Sun Sign',
      value: summary.sunSign || 'Unavailable',
      icon: Sun,
      accentClass: 'summary-card-sun',
    },
    {
      label: 'Moon Sign',
      value: summary.moonSign || 'Unavailable',
      icon: Moon,
      accentClass: 'summary-card-moon',
    },
  ];

  return (
    <div className="stack-lg">
      {/* Header Card with User & Location Details */}
      <section className="card report-header-card">
        <div className="report-header-top">
          <div>
            <span className="eyebrow">Natal Chart Report</span>
            <h2 className="report-subject">{userDetails.fullName}</h2>
          </div>
          {createdAt && <span className="timestamp-pill">Generated {formatReportDate(createdAt)}</span>}
        </div>

        <div className="meta-grid">
          <div className="meta-item">
            <Calendar size={15} className="meta-icon" />
            <div>
              <span className="meta-label">Date of Birth</span>
              <span className="meta-value tabular">{userDetails.dateOfBirth}</span>
            </div>
          </div>

          <div className="meta-item">
            <Clock size={15} className="meta-icon" />
            <div>
              <span className="meta-label">Time of Birth</span>
              <span className="meta-value tabular">{userDetails.timeOfBirth}</span>
            </div>
          </div>

          <div className="meta-item meta-item-wide">
            <MapPin size={15} className="meta-icon" />
            <div>
              <span className="meta-label">Resolved Location</span>
              <span className="meta-value">
                {userDetails.resolvedLocation || userDetails.placeOfBirth}
              </span>
            </div>
          </div>

          <div className="meta-item meta-item-wide">
            <Globe size={15} className="meta-icon" />
            <div>
              <span className="meta-label">Coordinates &amp; Timezone</span>
              <span className="meta-value tabular">
                {latLabel}, {lonLabel} · {formatTimezoneOffset(userDetails.timezone)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Summary Cards */}
      <section className="summary-grid" aria-label="Core astrological signs">
        {summaryCards.map(({ label, value, icon: Icon, accentClass }) => (
          <article key={label} className={`summary-card ${accentClass}`}>
            <div className="summary-card-top">
              <span className="summary-label">{label}</span>
              <Icon size={18} className="summary-icon" />
            </div>
            <div className="summary-value-row">
              <span className="zodiac-glyph" aria-hidden="true">
                {getZodiacGlyph(value)}
              </span>
              <span className="summary-value">{value}</span>
            </div>
          </article>
        ))}
      </section>

      {/* Planetary Positions Table */}
      <section className="card">
        <div className="card-header card-header-inline">
          <div>
            <h3 className="card-title">Planetary Positions</h3>
            <p className="card-description">
              Sidereal longitudes, houses, and motion status across celestial bodies.
            </p>
          </div>
          <span className="count-pill tabular">{planetaryPositions.length} Bodies</span>
        </div>

        <div className="table-scroll">
          <table className="planet-table">
            <thead>
              <tr>
                <th>Planet</th>
                <th>Zodiac Sign</th>
                <th>Degree</th>
                <th>House</th>
                <th>Retrograde Status</th>
              </tr>
            </thead>
            <tbody>
              {planetaryPositions.map((row) => (
                <tr key={row.planet}>
                  <td className="planet-cell">
                    <Sparkles size={14} className="planet-dot" />
                    <span>{row.planet}</span>
                  </td>
                  <td>
                    <span className="sign-cell">
                      <span className="zodiac-glyph-sm" aria-hidden="true">
                        {getZodiacGlyph(row.sign)}
                      </span>
                      <span>{row.sign || '—'}</span>
                    </span>
                  </td>
                  <td className="tabular">{formatDegree(row.degree)}</td>
                  <td className="tabular">{row.house ?? '—'}</td>
                  <td>
                    <span className={`status-badge ${row.isRetrograde ? 'is-retrograde' : 'is-direct'}`}>
                      {row.isRetrograde ? 'Retrograde' : 'Direct'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rawApiMeta?.endpointUsed && (
          <div className="report-footer-meta">
            Source: {rawApiMeta.endpointUsed} ({rawApiMeta.status || 'success'})
          </div>
        )}
      </section>
    </div>
  );
}
