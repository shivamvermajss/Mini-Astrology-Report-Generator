import { useState } from 'react';
import { AlertCircle, Calendar, Clock, Loader2, MapPin, Sparkles, User } from 'lucide-react';
import api from '../api/axios';
import { extractApiError } from '../utils/astroFormatters';

function isValidCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1800 || year > 2100) return false;

  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export default function BirthDetailsForm({ onReportGenerated }) {
  const [form, setForm] = useState({
    fullName: '',
    dateOfBirth: '',
    timeOfBirth: '',
    placeOfBirth: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (apiError) {
      setApiError('');
    }
  }

  function validateInputs() {
    const errors = {};

    if (!form.fullName.trim()) {
      errors.fullName = 'Full Name is required.';
    }

    if (!form.dateOfBirth.trim()) {
      errors.dateOfBirth = 'Date of Birth is required.';
    } else if (!isValidCalendarDate(form.dateOfBirth)) {
      errors.dateOfBirth = 'Enter a valid date between 1800 and 2100.';
    }

    if (!form.timeOfBirth.trim()) {
      errors.timeOfBirth = 'Time of Birth is required.';
    } else if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(form.timeOfBirth.trim())) {
      errors.timeOfBirth = 'Enter a valid 24-hour time (HH:MM).';
    }

    if (!form.placeOfBirth.trim()) {
      errors.placeOfBirth = 'Place of Birth is required.';
    } else if (form.placeOfBirth.trim().length < 2) {
      errors.placeOfBirth = 'Place of Birth must be at least 2 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError('');

    if (!validateInputs()) return;

    setIsGenerating(true);
    try {
      const { data } = await api.post('/astrology/report', {
        fullName: form.fullName.trim(),
        dateOfBirth: form.dateOfBirth.trim(),
        timeOfBirth: form.timeOfBirth.trim(),
        placeOfBirth: form.placeOfBirth.trim(),
      });
      if (data?.report) {
        onReportGenerated(data.report);
      }
    } catch (err) {
      const serverFields = err?.response?.data?.fields;
      if (serverFields && typeof serverFields === 'object') {
        setFieldErrors(serverFields);
      }
      setApiError(
        extractApiError(err, 'Unable to generate astrology report. Please try again.')
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">Birth Details</h2>
        <p className="card-description">
          Enter exact birth date, time, and city to compute your planetary chart.
        </p>
      </div>

      {apiError && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} className="alert-icon" />
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="stack-md">
        <div className="form-field">
          <label htmlFor="fullName" className="field-label">
            <User size={14} />
            <span>Full Name</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            placeholder="e.g., Aarav Sharma"
            className={`field-input ${fieldErrors.fullName ? 'has-error' : ''}`}
            value={form.fullName}
            onChange={handleChange}
            disabled={isGenerating}
          />
          {fieldErrors.fullName && <p className="field-error">{fieldErrors.fullName}</p>}
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="dateOfBirth" className="field-label">
              <Calendar size={14} />
              <span>Date of Birth</span>
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              className={`field-input tabular ${fieldErrors.dateOfBirth ? 'has-error' : ''}`}
              value={form.dateOfBirth}
              onChange={handleChange}
              disabled={isGenerating}
            />
            {fieldErrors.dateOfBirth && <p className="field-error">{fieldErrors.dateOfBirth}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="timeOfBirth" className="field-label">
              <Clock size={14} />
              <span>Time of Birth</span>
            </label>
            <input
              id="timeOfBirth"
              name="timeOfBirth"
              type="time"
              className={`field-input tabular ${fieldErrors.timeOfBirth ? 'has-error' : ''}`}
              value={form.timeOfBirth}
              onChange={handleChange}
              disabled={isGenerating}
            />
            {fieldErrors.timeOfBirth && <p className="field-error">{fieldErrors.timeOfBirth}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="placeOfBirth" className="field-label">
            <MapPin size={14} />
            <span>Place of Birth</span>
          </label>
          <input
            id="placeOfBirth"
            name="placeOfBirth"
            type="text"
            placeholder="e.g., New Delhi, India"
            className={`field-input ${fieldErrors.placeOfBirth ? 'has-error' : ''}`}
            value={form.placeOfBirth}
            onChange={handleChange}
            disabled={isGenerating}
          />
          {fieldErrors.placeOfBirth && <p className="field-error">{fieldErrors.placeOfBirth}</p>}
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={isGenerating}>
          {isGenerating ? (
            <>
              <Loader2 size={18} className="spin" />
              <span>Generating your birth chart...</span>
            </>
          ) : (
            <>
              <Sparkles size={17} />
              <span>Generate Astrology Report</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
