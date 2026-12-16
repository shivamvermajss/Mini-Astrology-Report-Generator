import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userDetails: {
      type: Object,
      required: true,
    },
    summary: {
      type: Object,
      required: true,
    },
    planetaryPositions: {
      type: Array,
      default: [],
    },
    rawApiMeta: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ userId: 1, createdAt: -1 });

const Report = mongoose.models.Report || mongoose.model('Report', reportSchema);

export default Report;
