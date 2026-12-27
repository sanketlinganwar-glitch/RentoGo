import React, { useState, useEffect, useMemo } from 'react';
import { Calculator, Users, Minus, Plus, Copy, Check, Info } from 'lucide-react';
import { formatCurrency } from '../utils/formatters.js';

const MAX_ROOMMATES = 6;
const MAINTENANCE_PRESETS = [0, 2000, 3500, 5000];

const copyTextSafely = async (text) => {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
};

export const MoveInCalculator = ({ property, isUnlocked }) => {
  const baseRent = Math.max(0, Number(property?.rent) || 0);
  const listingDeposit =
    isUnlocked && property?.deposit !== undefined && property?.deposit !== null
      ? Math.max(0, Number(property.deposit) || 0)
      : null;

  const defaultDeposit = listingDeposit !== null ? listingDeposit : baseRent * 2;

  const [deposit, setDeposit] = useState(defaultDeposit);
  const [maintenance, setMaintenance] = useState(0);
  const [brokerageMode, setBrokerageMode] = useState('none'); // 'none' | 'half' | 'full' | 'custom'
  const [customBrokerage, setCustomBrokerage] = useState(0);
  const [roommates, setRoommates] = useState(1);
  const [copiedBreakdown, setCopiedBreakdown] = useState(false);

  // Sync default deposit when property changes or member unlocks exact deposit
  useEffect(() => {
    setDeposit(listingDeposit !== null ? listingDeposit : baseRent * 2);
  }, [property?._id, listingDeposit, baseRent]);

  const brokerageAmount = useMemo(() => {
    if (brokerageMode === 'half') return Math.round(baseRent * 0.5);
    if (brokerageMode === 'full') return baseRent;
    if (brokerageMode === 'custom') return Math.max(0, Number(customBrokerage) || 0);
    return 0;
  }, [brokerageMode, baseRent, customBrokerage]);

  const monthlyTotal = baseRent + Math.max(0, Number(maintenance) || 0);
  const upfrontTotal = monthlyTotal + Math.max(0, Number(deposit) || 0) + brokerageAmount;
  const perPersonMonthly = Math.ceil(monthlyTotal / roommates);
  const perPersonUpfront = Math.ceil(upfrontTotal / roommates);

  const handleNumberChange = (setter) => (e) => {
    const raw = e.target.value;
    if (raw === '') {
      setter(0);
      return;
    }
    const parsed = parseInt(raw, 10);
    setter(Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
  };

  const handleCopyBreakdown = async () => {
    const lines = [
      `RentoGo Cost Estimate — ${property?.title || 'Rental Listing'}`,
      `• Monthly Rent: ${formatCurrency(baseRent)}`,
      `• Maintenance / mo: ${formatCurrency(maintenance)}`,
      `• Security Deposit (refundable): ${formatCurrency(deposit)}${listingDeposit === null ? ' (estimated)' : ''}`,
      `• One-Time Brokerage: ${formatCurrency(brokerageAmount)}`,
      `• Total Monthly Cost: ${formatCurrency(monthlyTotal)}`,
      `• Total Upfront Move-In Cost: ${formatCurrency(upfrontTotal)}`,
      roommates > 1
        ? `• Split (${roommates} roommates): ${formatCurrency(perPersonMonthly)}/mo each · ${formatCurrency(perPersonUpfront)} upfront each`
        : '• Split: Solo (1 person)',
      `Link: ${window.location.href}`
    ];

    try {
      await copyTextSafely(lines.join('\n'));
      setCopiedBreakdown(true);
      setTimeout(() => setCopiedBreakdown(false), 2200);
    } catch {
      // Clipboard blocked silently
    }
  };

  return (
    <section className="move-in-calc card" aria-labelledby="move-in-calc-title">
      <div className="move-in-calc-header">
        <div className="move-in-calc-heading-wrap">
          <div className="move-in-calc-icon" aria-hidden="true">
            <Calculator size={20} />
          </div>
          <div>
            <h2 id="move-in-calc-title" className="detail-section-title move-in-calc-title">
              Move-In Cost &amp; Split Calculator
            </h2>
            <p className="move-in-calc-subtitle">
              Plan upfront cash needed and split rent evenly with roommates.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={`btn btn-outline btn-sm move-in-copy-btn ${copiedBreakdown ? 'copied' : ''}`}
          onClick={handleCopyBreakdown}
          aria-label="Copy cost breakdown"
        >
          {copiedBreakdown ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copiedBreakdown ? 'Copied!' : 'Copy Breakdown'}</span>
        </button>
      </div>

      <div className="move-in-calc-grid">
        {/* Left: Controls */}
        <div className="move-in-controls">
          {/* Security Deposit */}
          <div className="calc-field">
            <div className="calc-label-row">
              <label htmlFor="calc-deposit" className="calc-label">
                Security Deposit
              </label>
              <span className="calc-label-hint">
                {listingDeposit !== null ? 'From listing' : 'Est. 2× rent · Login for exact'}
              </span>
            </div>
            <div className="calc-currency-input">
              <span className="calc-rupee-prefix" aria-hidden="true">₹</span>
              <input
                id="calc-deposit"
                name="deposit"
                type="number"
                min="0"
                step="1000"
                value={deposit}
                onChange={handleNumberChange(setDeposit)}
                className="calc-input tabular"
              />
            </div>
            <div className="calc-chip-row">
              {listingDeposit !== null && (
                <button
                  type="button"
                  className={`calc-chip ${deposit === listingDeposit ? 'active' : ''}`}
                  onClick={() => setDeposit(listingDeposit)}
                >
                  Listing
                </button>
              )}
              {[1, 2, 3].map((months) => {
                const presetVal = baseRent * months;
                return (
                  <button
                    key={months}
                    type="button"
                    className={`calc-chip ${deposit === presetVal ? 'active' : ''}`}
                    onClick={() => setDeposit(presetVal)}
                  >
                    {months} mo
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monthly Maintenance */}
          <div className="calc-field">
            <div className="calc-label-row">
              <label htmlFor="calc-maintenance" className="calc-label">
                Monthly Maintenance
              </label>
              <span className="calc-label-hint">Optional</span>
            </div>
            <div className="calc-currency-input">
              <span className="calc-rupee-prefix" aria-hidden="true">₹</span>
              <input
                id="calc-maintenance"
                name="maintenance"
                type="number"
                min="0"
                step="500"
                value={maintenance}
                onChange={handleNumberChange(setMaintenance)}
                className="calc-input tabular"
              />
            </div>
            <div className="calc-chip-row">
              {MAINTENANCE_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`calc-chip tabular ${maintenance === val ? 'active' : ''}`}
                  onClick={() => setMaintenance(val)}
                >
                  {val === 0 ? '₹0' : formatCurrency(val)}
                </button>
              ))}
            </div>
          </div>

          {/* One-time Brokerage */}
          <div className="calc-field">
            <span className="calc-label">One-Time Brokerage</span>
            <div className="calc-chip-row">
              {[
                { id: 'none', label: 'No Brokerage' },
                { id: 'half', label: '15 Days' },
                { id: 'full', label: '1 Month' },
                { id: 'custom', label: 'Custom' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`calc-chip ${brokerageMode === opt.id ? 'active' : ''}`}
                  onClick={() => setBrokerageMode(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {brokerageMode === 'custom' && (
              <div className="calc-currency-input calc-custom-brokerage">
                <span className="calc-rupee-prefix" aria-hidden="true">₹</span>
                <input
                  id="calc-brokerage"
                  name="brokerage"
                  type="number"
                  min="0"
                  step="1000"
                  value={customBrokerage}
                  onChange={handleNumberChange(setCustomBrokerage)}
                  className="calc-input tabular"
                  aria-label="Custom brokerage amount in rupees"
                />
              </div>
            )}
          </div>

          {/* Roommate Splitter */}
          <div className="calc-field calc-roommate-field">
            <div className="calc-label-row">
              <span className="calc-label calc-roommate-label">
                <Users size={15} aria-hidden="true" />
                Split with Roommates
              </span>
              <span className="calc-label-hint">
                {roommates === 1 ? 'Solo' : `${roommates} people`}
              </span>
            </div>
            <div className="calc-stepper" role="group" aria-label="Number of people splitting rent">
              <button
                type="button"
                className="calc-stepper-btn"
                onClick={() => setRoommates((prev) => Math.max(1, prev - 1))}
                disabled={roommates <= 1}
                aria-label="Decrease number of people"
              >
                <Minus size={15} />
              </button>
              <span className="calc-stepper-value tabular" aria-live="polite">
                {roommates} {roommates === 1 ? 'Person' : 'People'}
              </span>
              <button
                type="button"
                className="calc-stepper-btn"
                onClick={() => setRoommates((prev) => Math.min(MAX_ROOMMATES, prev + 1))}
                disabled={roommates >= MAX_ROOMMATES}
                aria-label="Increase number of people"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Summary Card */}
        <div className="move-in-summary">
          <div className="calc-summary-hero">
            <span className="calc-summary-eyebrow">Estimated Move-In Upfront</span>
            <div className="calc-summary-total tabular">{formatCurrency(upfrontTotal)}</div>
            <span className="calc-summary-sub tabular">
              Monthly ongoing: <strong>{formatCurrency(monthlyTotal)}</strong>/mo
            </span>
          </div>

          <div className="calc-breakdown-list tabular">
            <div className="calc-breakdown-row">
              <span>First Month Rent</span>
              <span>{formatCurrency(baseRent)}</span>
            </div>
            <div className="calc-breakdown-row">
              <span>Security Deposit</span>
              <span>{formatCurrency(deposit)}</span>
            </div>
            <div className="calc-breakdown-row">
              <span>Maintenance (Month 1)</span>
              <span>{formatCurrency(maintenance)}</span>
            </div>
            <div className="calc-breakdown-row">
              <span>Brokerage (One-time)</span>
              <span>{formatCurrency(brokerageAmount)}</span>
            </div>
          </div>

          {roommates > 1 && (
            <div className="calc-split-card tabular" aria-live="polite">
              <div className="calc-split-heading">Per Person ({roommates} ways)</div>
              <div className="calc-split-metrics">
                <div>
                  <span className="calc-split-label">Upfront</span>
                  <strong className="calc-split-val">{formatCurrency(perPersonUpfront)}</strong>
                </div>
                <div className="calc-split-divider" aria-hidden="true" />
                <div>
                  <span className="calc-split-label">Monthly</span>
                  <strong className="calc-split-val">{formatCurrency(perPersonMonthly)}/mo</strong>
                </div>
              </div>
            </div>
          )}

          <p className="calc-disclaimer">
            <Info size={13} aria-hidden="true" />
            <span>
              Estimate only — confirm actual deposit, maintenance, and brokerage terms with the owner/agent.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
};

export default MoveInCalculator;
