import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Scale, X, ArrowLeft, CheckCircle2, LockKeyhole, Compass } from 'lucide-react';
import api from '../services/api.js';
import { useCompare } from '../context/CompareContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, formatDate, getPricePerSqft, getPropertyTypeLabel } from '../utils/formatters.js';

export const Compare = () => {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const { isAuthenticated } = useAuth();
  const [detailedItems, setDetailedItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareItems.length === 0) {
      setDetailedItems([]);
      return;
    }

    let isMounted = true;
    const loadDetails = async () => {
      setLoading(true);
      const results = await Promise.all(
        compareItems.map(async (item) => {
          if (String(item._id).startsWith('ref-')) return item;
          try {
            const res = await api.get(`/properties/${item._id}`);
            return res.data?.success ? res.data.data : item;
          } catch {
            return item;
          }
        })
      );
      if (isMounted) {
        setDetailedItems(results.filter(Boolean));
        setLoading(false);
      }
    };

    loadDetails();
    return () => {
      isMounted = false;
    };
  }, [compareItems, isAuthenticated]);

  const items = detailedItems.length > 0 ? detailedItems : compareItems;

  const lowestRent = useMemo(() => {
    const rents = items.map((p) => Number(p.rent) || Infinity).filter((n) => n < Infinity);
    return rents.length > 1 ? Math.min(...rents) : null;
  }, [items]);

  const lowestSqftPrice = useMemo(() => {
    const vals = items
      .map((p) => getPricePerSqft(p.rent, p.area, p.areaUnit))
      .filter((v) => v !== null);
    return vals.length > 1 ? Math.min(...vals) : null;
  }, [items]);

  const allAmenities = useMemo(() => {
    const set = new Set();
    items.forEach((p) => {
      if (Array.isArray(p.amenities)) {
        p.amenities.forEach((a) => set.add(a));
      }
    });
    return Array.from(set).sort();
  }, [items]);

  return (
    <div className="compare-page-root">
      <div className="container">
        <div className="compare-page-header">
          <div>
            <Link to="/properties" className="back-link">
              <ArrowLeft size={16} /> Back to Explore
            </Link>
            <h1 className="compare-page-title">Compare Properties</h1>
            <p className="compare-page-subtitle">
              Side-by-side comparison of rent, ₹/sqft value, specifications, and verification status.
            </p>
          </div>

          {items.length > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={clearCompare}>
              Clear All
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="compare-empty card">
            <div className="compare-empty-icon" aria-hidden="true">
              <Scale size={28} />
            </div>
            <h2>No properties selected yet</h2>
            <p>Click the compare icon on up to 3 rental cards while browsing to view them side by side.</p>
            <Link to="/properties" className="btn btn-primary">
              <Compass size={16} /> Explore Rentals
            </Link>
          </div>
        ) : (
          <>
            {!isAuthenticated && (
              <div className="compare-guest-note card">
                <LockKeyhole size={16} aria-hidden="true" />
                <span>
                  Public metrics are shown below. <Link to="/login">Sign in</Link> to also compare security deposits, move-in dates, and full amenities.
                </span>
              </div>
            )}

            <div className="compare-table-shell card">
              {loading && <div className="compare-loading-bar">Updating live details...</div>}
              <table className="compare-table">
                <thead>
                  <tr>
                    <th className="compare-feature-col">Feature</th>
                    {items.map((prop) => (
                      <th key={prop._id} className="compare-prop-col">
                        <div className="compare-col-card">
                          <button
                            type="button"
                            className="compare-col-remove"
                            onClick={() => removeFromCompare(prop._id)}
                            aria-label={`Remove ${prop.title}`}
                          >
                            <X size={14} />
                          </button>
                          <Link to={`/properties/${prop._id}`} className="compare-col-img-link">
                            <img
                              src={
                                prop.images?.[0]?.url ||
                                'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80'
                              }
                              alt={prop.title}
                              className="compare-col-img"
                            />
                          </Link>
                          <Link to={`/properties/${prop._id}`} className="compare-col-title">
                            {prop.title}
                          </Link>
                          <span className="compare-col-loc">
                            {prop.locality ? `${prop.locality}, ` : ''}{prop.city}
                          </span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular">
                  <tr>
                    <td className="compare-feature-col">Monthly Rent</td>
                    {items.map((prop) => {
                      const isBest = lowestRent !== null && Number(prop.rent) === lowestRent;
                      return (
                        <td key={prop._id}>
                          <div className="compare-highlight-val">
                            <span className="compare-price-text">{formatCurrency(prop.rent)}</span>
                            <span className="compare-period">/mo</span>
                            {isBest && <span className="compare-best-pill">Lowest</span>}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Rent per sq ft</td>
                    {items.map((prop) => {
                      const pps = getPricePerSqft(prop.rent, prop.area, prop.areaUnit);
                      const isBest = lowestSqftPrice !== null && pps === lowestSqftPrice;
                      return (
                        <td key={prop._id}>
                          {pps !== null ? (
                            <div className="compare-highlight-val">
                              <span>{formatCurrency(pps)}/sqft</span>
                              {isBest && <span className="compare-best-pill">Best value</span>}
                            </div>
                          ) : (
                            <span className="compare-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Property Type</td>
                    {items.map((prop) => (
                      <td key={prop._id}>{getPropertyTypeLabel(prop.propertyType)}</td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Bedrooms / Bathrooms</td>
                    {items.map((prop) => (
                      <td key={prop._id}>
                        {prop.bedrooms ?? '—'} BHK · {prop.bathrooms ?? '—'} Bath
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Carpet Area</td>
                    {items.map((prop) => (
                      <td key={prop._id}>
                        {prop.area ? `${prop.area} ${prop.areaUnit || 'sqft'}` : '—'}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Furnishing</td>
                    {items.map((prop) => (
                      <td key={prop._id} style={{ textTransform: 'capitalize' }}>
                        {prop.furnishing || '—'}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Verification</td>
                    {items.map((prop) => (
                      <td key={prop._id}>
                        <span className={`compare-verify-badge ${prop.verification === 'verified' ? 'verified' : ''}`}>
                          {prop.verification === 'verified' && <CheckCircle2 size={13} />}
                          {prop.verification === 'verified' ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Security Deposit</td>
                    {items.map((prop) => (
                      <td key={prop._id}>
                        {prop.isRestricted || prop.deposit === undefined ? (
                          <span className="compare-locked">
                            <LockKeyhole size={12} /> Login to view
                          </span>
                        ) : (
                          formatCurrency(prop.deposit)
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="compare-feature-col">Availability</td>
                    {items.map((prop) => (
                      <td key={prop._id}>
                        {prop.isRestricted || prop.availableFrom === undefined ? (
                          <span className="compare-locked">
                            <LockKeyhole size={12} /> Login to view
                          </span>
                        ) : (
                          formatDate(prop.availableFrom)
                        )}
                      </td>
                    ))}
                  </tr>

                  {isAuthenticated && allAmenities.length > 0 && (
                    <tr>
                      <td className="compare-feature-col">Amenities</td>
                      {items.map((prop) => (
                        <td key={prop._id}>
                          {Array.isArray(prop.amenities) && prop.amenities.length > 0 ? (
                            <div className="compare-amenity-chips">
                              {prop.amenities.slice(0, 6).map((a) => (
                                <span key={a} className="compare-amenity-chip">
                                  {a}
                                </span>
                              ))}
                              {prop.amenities.length > 6 && (
                                <span className="compare-amenity-chip">+{prop.amenities.length - 6}</span>
                              )}
                            </div>
                          ) : (
                            <span className="compare-muted">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Compare;
