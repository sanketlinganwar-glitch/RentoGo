import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    propertyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true
    },
    reporterUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    reason: {
      type: String,
      required: true,
      enum: [
        'fake_or_scam',
        'already_rented',
        'wrong_price_or_details',
        'duplicate_listing',
        'inappropriate_content',
        'other'
      ]
    },
    details: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: null
    },
    status: {
      type: String,
      enum: ['open', 'dismissed', 'actioned'],
      default: 'open',
      index: true
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model('Report', reportSchema);
export default Report;
