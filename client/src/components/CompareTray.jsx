import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scale, X, ArrowRight } from 'lucide-react';
import { useCompare } from '../context/CompareContext.jsx';
import { formatCompactPrice } from '../utils/formatters.js';

export const CompareTray = () => {
  const { compareItems, compareCount, maxCompare, limitNotice, removeFromCompare, clearCompare } = useCompare();
  const location = useLocation();

  if (location.pathname === '/compare' || (compareCount === 0 && !limitNotice)) {
    return null;
  }

  return (
    <div className="compare-tray-wrap" role="region" aria-label="Property comparison tray">
      {limitNotice && (
        <div className="compare-limit-toast glass-strong" role="status">
          {limitNotice}
        </div>
      )}

      {compareCount > 0 && (
        <div className="compare-tray glass-strong">
          <div className="compare-tray-items">
            <div className="compare-tray-badge">
              <Scale size={15} aria-hidden="true" />
              <span className="tabular">{compareCount}/{maxCompare}</span>
            </div>

            {compareItems.map((item) => (
              <div key={item._id} className="compare-tray-chip">
                <img
                  src={
                    item.images?.[0]?.url ||
                    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=200&q=60'
                  }
                  alt=""
                  className="compare-tray-thumb"
                />
                <div className="compare-tray-meta">
                  <span className="compare-tray-title">{item.title}</span>
                  <span className="compare-tray-price tabular">{formatCompactPrice(item.rent)}/mo</span>
                </div>
                <button
                  type="button"
                  className="compare-tray-remove"
                  onClick={() => removeFromCompare(item._id)}
                  aria-label={`Remove ${item.title} from comparison`}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>

          <div className="compare-tray-actions">
            <button type="button" className="compare-tray-clear" onClick={clearCompare}>
              Clear
            </button>
            <Link to="/compare" className="btn btn-primary btn-sm compare-tray-go">
              Compare <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareTray;
