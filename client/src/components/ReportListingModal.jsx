import React, { useState } from 'react';
import { Flag, X, CheckCircle2 } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const REASON_OPTIONS = [
  { value: 'fake_or_scam', label: 'Suspected fake or scam listing' },
  { value: 'already_rented', label: 'Property is already rented / unavailable' },
  { value: 'wrong_price_or_details', label: 'Incorrect rent, photos, or details' },
  { value: 'duplicate_listing', label: 'Duplicate listing' },
  { value: 'inappropriate_content', label: 'Inappropriate or misleading content' },
  { value: 'other', label: 'Other issue' }
];

export const ReportListingModal = ({ isOpen, onClose, property }) => {
  const { user } = useAuth();
  const [reason, setReason] = useState('wrong_price_or_details');
  const [details, setDetails] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen || !property) return null;

  const handleClose = () => {
    setError('');
    setSubmitted(false);
    setDetails('');
    setReason('wrong_price_or_details');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSubmitting(true);
      if (String(property._id).startsWith('ref-')) {
        setSubmitted(true);
        return;
      }

      const res = await api.post('/reports', {
        propertyId: property._id,
        reason,
        details: details.trim(),
        contactEmail: contactEmail.trim() || undefined
      });
      if (res.data?.success) {
        setSubmitted(true);
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message || 'Could not submit report. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="modal-box card report-modal-box">
        <button
          type="button"
          className="report-modal-close"
          onClick={handleClose}
          aria-label="Close report dialog"
        >
          <X size={18} />
        </button>

        {submitted ? (
          <div className="report-success-state">
            <CheckCircle2 size={40} color="var(--brand)" />
            <h3 id="report-modal-title" className="modal-title">Report Submitted</h3>
            <p className="modal-text">
              Thank you for helping keep RentoGo accurate. Our moderation team will review <strong>{property.title}</strong>.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="report-form">
            <div className="report-modal-header">
              <div className="report-icon-circle" aria-hidden="true">
                <Flag size={18} />
              </div>
              <div>
                <h3 id="report-modal-title" className="modal-title">Report Listing</h3>
                <p className="report-listing-ref">{property.title}</p>
              </div>
            </div>

            {error && <div className="contact-error-msg">{error}</div>}

            <div className="contact-field-group">
              <label htmlFor="report-reason">Reason</label>
              <select
                id="report-reason"
                name="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="contact-text-input"
              >
                {REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="contact-field-group">
              <label htmlFor="report-details">Additional Details (Optional)</label>
              <textarea
                id="report-details"
                name="details"
                rows={3}
                maxLength={1000}
                placeholder="Share what seems inaccurate or suspicious..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="contact-textarea-input"
              />
            </div>

            <div className="contact-field-group">
              <label htmlFor="report-email">Your Email (Optional)</label>
              <input
                id="report-email"
                name="contactEmail"
                type="email"
                placeholder="you@example.com"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="contact-text-input"
              />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={handleClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm report-submit-btn" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ReportListingModal;
