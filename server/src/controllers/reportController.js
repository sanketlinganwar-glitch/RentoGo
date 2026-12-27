import Report from '../models/Report.js';
import Property from '../models/Property.js';
import AuditLog from '../models/AuditLog.js';
import { reportCreateSchema, reportResolveSchema } from '../validators/schemas.js';

export const createReport = async (req, res, next) => {
  try {
    const validated = reportCreateSchema.parse(req.body);

    const property = await Property.findById(validated.propertyId).select('_id status title');
    if (!property || property.status === 'removed') {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PROPERTY_NOT_FOUND',
          message: 'The reported listing could not be found'
        }
      });
    }

    const report = await Report.create({
      propertyId: property._id,
      reporterUserId: req.user ? req.user._id : null,
      reason: validated.reason,
      details: validated.details || '',
      contactEmail: validated.contactEmail || (req.user ? req.user.email : null),
      status: 'open'
    });

    return res.status(201).json({
      success: true,
      data: {
        reportId: report._id,
        status: report.status,
        message: 'Thank you. Our moderation team will review this listing.'
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminReports = async (req, res, next) => {
  try {
    const { status = 'open' } = req.query;
    const filter = {};
    if (status && status !== 'all') {
      const allowed = ['open', 'dismissed', 'actioned'];
      if (allowed.includes(String(status))) {
        filter.status = String(status);
      }
    }

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('propertyId', 'title city locality rent status verification images')
      .populate('reporterUserId', 'name email role')
      .populate('resolvedBy', 'name email');

    return res.json({
      success: true,
      data: reports
    });
  } catch (error) {
    next(error);
  }
};

export const resolveAdminReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const validated = reportResolveSchema.parse(req.body);

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'REPORT_NOT_FOUND',
          message: 'Report not found'
        }
      });
    }

    report.status = validated.status;
    report.resolutionNote = validated.resolutionNote || '';
    report.resolvedBy = req.user._id;
    report.resolvedAt = new Date();
    await report.save();

    let propertyMovedToPending = false;
    if (validated.status === 'actioned' && validated.flagPropertyPending) {
      const prop = await Property.findById(report.propertyId);
      if (prop && prop.status === 'approved') {
        prop.status = 'pending';
        await prop.save();
        propertyMovedToPending = true;
      }
    }

    await AuditLog.create({
      actorId: req.user._id,
      action: 'resolve_report',
      targetType: 'Report',
      targetId: report._id,
      meta: {
        propertyId: report.propertyId,
        status: validated.status,
        propertyMovedToPending,
        reason: report.reason
      }
    });

    return res.json({
      success: true,
      data: {
        report,
        propertyMovedToPending
      }
    });
  } catch (error) {
    next(error);
  }
};
