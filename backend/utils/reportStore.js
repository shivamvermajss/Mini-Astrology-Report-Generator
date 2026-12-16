import mongoose from 'mongoose';
import Report from '../models/Report.js';

export function sanitizeReport(record) {
  if (!record) {
    return null;
  }
  const source = typeof record.toObject === 'function' ? record.toObject() : record;
  return {
    id: source.id ?? source._id?.toString(),
    createdAt:
      source.createdAt instanceof Date ? source.createdAt.toISOString() : source.createdAt,
    userDetails: source.userDetails,
    summary: source.summary,
    planetaryPositions: source.planetaryPositions,
    rawApiMeta: source.rawApiMeta,
  };
}

export async function saveReport(userId, report) {
  const doc = await Report.create({
    userId,
    userDetails: report.userDetails,
    summary: report.summary,
    planetaryPositions: report.planetaryPositions,
    rawApiMeta: report.rawApiMeta,
  });
  return sanitizeReport(doc);
}

export async function getReportsByUserId(userId) {
  if (!mongoose.isValidObjectId(userId)) {
    return [];
  }
  const docs = await Report.find({ userId }).sort({ createdAt: -1 }).lean();
  return docs.map(sanitizeReport);
}
