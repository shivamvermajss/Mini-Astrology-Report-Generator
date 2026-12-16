import express from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { generateAstrologyReport } from '../services/astrologyService.js';
import { getCoordinatesFromPlace } from '../utils/geoHelper.js';
import { getReportsByUserId, saveReport } from '../utils/reportStore.js';

const router = express.Router();

function isValidCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const date = Number(match[3]);
  if (year < 1800 || year > 2100) {
    return false;
  }

  const utc = new Date(Date.UTC(year, month - 1, date));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === date
  );
}

function validateReportInput(body) {
  const { fullName, dateOfBirth, timeOfBirth, placeOfBirth } = body ?? {};
  const fields = {};

  if (typeof fullName !== 'string' || !fullName.trim()) {
    fields.fullName = 'Full name is required.';
  }

  if (typeof dateOfBirth !== 'string' || !dateOfBirth.trim()) {
    fields.dateOfBirth = 'Date of birth is required.';
  } else if (!isValidCalendarDate(dateOfBirth)) {
    fields.dateOfBirth = 'Date of birth must be a valid calendar date in YYYY-MM-DD format.';
  }

  if (typeof timeOfBirth !== 'string' || !timeOfBirth.trim()) {
    fields.timeOfBirth = 'Time of birth is required.';
  } else if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(timeOfBirth.trim())) {
    fields.timeOfBirth = 'Time of birth must be in HH:MM (24-hour) format.';
  }

  if (typeof placeOfBirth !== 'string' || placeOfBirth.trim().length < 2) {
    fields.placeOfBirth = 'Place of birth is required (at least 2 characters).';
  }

  return {
    isValid: Object.keys(fields).length === 0,
    fields,
  };
}

router.post('/report', authMiddleware, async (req, res, next) => {
  try {
    const validation = validateReportInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Validation failed. Please check the provided birth details.',
        fields: validation.fields,
      });
    }

    const { fullName, dateOfBirth, timeOfBirth, placeOfBirth } = req.body;
    const location = await getCoordinatesFromPlace(placeOfBirth);

    const report = await generateAstrologyReport({
      fullName,
      dateOfBirth,
      timeOfBirth,
      placeOfBirth,
      location,
    });

    const savedReport = await saveReport(req.user.id, report);

    return res.status(201).json({
      message: 'Astrology report generated successfully.',
      report: savedReport,
    });
  } catch (err) {
    if (err.statusCode === 400 && err.field) {
      return res.status(400).json({
        error: err.message,
        fields: { [err.field]: err.message },
      });
    }
    return next(err);
  }
});

router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const reports = await getReportsByUserId(req.user.id);
    return res.status(200).json({ reports });
  } catch (err) {
    return next(err);
  }
});

export default router;
