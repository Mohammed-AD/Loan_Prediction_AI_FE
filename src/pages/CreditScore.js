import React, { useState } from 'react';
import { getCreditScore } from '../services/api';

const INITIAL_FORM = {
  onTimePct:      '90',
  missedPayments: '0',
  utilization:    '30',
  creditAge:      '3',
  numAccounts:    '2',
  inquiries:      '0',
  monthlyIncome:  '',
  existingEmis:   '0',
};

const BAND_COLORS = {
  Poor:      { bg: 'var(--red-50)',   fg: 'var(--red-800)',  bar: 'var(--red)'   },
  Fair:      { bg: 'var(--amber-50)', fg: 'var(--amber)',    bar: 'var(--amber)' },
  Good:      { bg: 'var(--blue-50)',  fg: 'var(--blue-800)', bar: 'var(--blue)'  },
  'Very Good': { bg: 'var(--teal-50)', fg: 'var(--teal-600)', bar: 'var(--teal)'  },
  Excellent: { bg: 'var(--teal-50)', fg: 'var(--teal-800)', bar: 'var(--teal)'  },
};

export default function CreditScore({ onUseInApplication }) {
  const [form, setForm]       = useState(INITIAL_FORM);
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [applied, setApplied] = useState(false);

  const handleChange = (e) => {
    setApplied(false);
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCheck = async () => {
    setLoading(true);
    setApiError('');
    setResult(null);
    setApplied(false);

    try {
      const res = await getCreditScore({
        on_time_payment_pct:    parseFloat(form.onTimePct) || 0,
        missed_payments_12m:    parseInt(form.missedPayments) || 0,
        credit_utilization_pct: parseFloat(form.utilization) || 0,
        credit_age_years:       parseFloat(form.creditAge) || 0,
        num_credit_accounts:    parseInt(form.numAccounts) || 0,
        hard_inquiries_6m:      parseInt(form.inquiries) || 0,
        monthly_income:         parseFloat(form.monthlyIncome) || 50000,
        existing_emis:          parseFloat(form.existingEmis) || 0,
      });
      setResult(res.data);
    } catch (err) {
      setApiError(
        err.response?.data?.detail ||
        'Could not connect to backend. Make sure the API is running on port 8000.'
      );
    }
    setLoading(false);
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    setApiError('');
    setApplied(false);
  };

  const handleUseInApplication = () => {
    if (!result) return;
    onUseInApplication && onUseInApplication(result.credit_history, result.score);
    setApplied(true);
  };

  // Gauge geometry — semicircle from 300 to 900
  const pct = result ? Math.max(0, Math.min(1, (result.score - 300) / 600)) : 0;
  const angle = -180 + pct * 180; // degrees, -180 (left) to 0 (right)
  const colors = result ? (BAND_COLORS[result.band] || BAND_COLORS.Good) : BAND_COLORS.Good;

  return (
    <div className="form-container">

      {/* ── Input Form ── */}
      <div className="card">
        <div className="card-title">Check Your Estimated Credit Score</div>
        <p style={{ fontSize: 12, color: 'var(--gray-700)', marginBottom: 16 }}>
          Answer a few questions about your credit/payment behaviour — we'll estimate a
          CIBIL-style score (300–900) and show how it affects your loan approval chances.
        </p>

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">On-time payments in last year (%)</label>
            <input
              className="form-input" type="number" min="0" max="100"
              name="onTimePct" value={form.onTimePct} onChange={handleChange}
              placeholder="e.g. 95"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Missed payments (last 12 months)</label>
            <input
              className="form-input" type="number" min="0"
              name="missedPayments" value={form.missedPayments} onChange={handleChange}
              placeholder="e.g. 0"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Credit card / credit limit usage (%)</label>
            <input
              className="form-input" type="number" min="0" max="100"
              name="utilization" value={form.utilization} onChange={handleChange}
              placeholder="e.g. 30"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Credit history age (years)</label>
            <input
              className="form-input" type="number" min="0" step="0.5"
              name="creditAge" value={form.creditAge} onChange={handleChange}
              placeholder="e.g. 3"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Active loans / credit cards</label>
            <input
              className="form-input" type="number" min="0"
              name="numAccounts" value={form.numAccounts} onChange={handleChange}
              placeholder="e.g. 2"
            />
          </div>

          <div className="form-field">
            <label className="form-label">New credit applications (last 6 months)</label>
            <input
              className="form-input" type="number" min="0"
              name="inquiries" value={form.inquiries} onChange={handleChange}
              placeholder="e.g. 0"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Monthly income (₹)</label>
            <input
              className="form-input" type="number" min="0"
              name="monthlyIncome" value={form.monthlyIncome} onChange={handleChange}
              placeholder="e.g. 50000"
            />
          </div>

          <div className="form-field">
            <label className="form-label">Total existing EMIs / month (₹)</label>
            <input
              className="form-input" type="number" min="0"
              name="existingEmis" value={form.existingEmis} onChange={handleChange}
              placeholder="0 if none"
            />
          </div>
        </div>

        {apiError && <div className="api-error">{apiError}</div>}

        <div className="btn-row">
          <button className="btn-primary" onClick={handleCheck} disabled={loading}>
            {loading ? 'Calculating...' : 'Check My Score'}
          </button>
          <button className="btn-secondary" onClick={handleReset}>Reset</button>
        </div>
      </div>

      {/* ── Result ── */}
      {result && (
        <div className="card" style={{ marginTop: 18 }}>
          <div className="card-title">Your Estimated Score</div>

          <div className="credit-score-layout">
            {/* Gauge */}
            <div className="credit-gauge-wrap">
              <svg viewBox="0 0 200 110" className="credit-gauge">
                <path d="M10 100 A90 90 0 0 1 190 100" fill="none"
                      stroke="var(--gray-100)" strokeWidth="14" strokeLinecap="round" />
                <path d="M10 100 A90 90 0 0 1 190 100" fill="none"
                      stroke={colors.bar} strokeWidth="14" strokeLinecap="round"
                      strokeDasharray={`${pct * 283} 283`} />
                <g transform={`rotate(${angle} 100 100)`}>
                  <line x1="100" y1="100" x2="100" y2="22" stroke="var(--navy)" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="100" cy="100" r="5" fill="var(--navy)" />
                </g>
              </svg>
              <div className="credit-gauge-score">{result.score}</div>
              <div className="credit-gauge-range">
                <span>300</span><span>900</span>
              </div>
              <div className="credit-band" style={{ background: colors.bg, color: colors.fg }}>
                {result.band}
              </div>
            </div>

            {/* Factor breakdown */}
            <div className="credit-factors">
              {result.factors.map((f, i) => {
                const widthPct = Math.max(0, Math.min(100, (f.points / f.max_points) * 100));
                const negative = f.points < 0;
                return (
                  <div className="shap-row" key={i}>
                    <span className="shap-label" style={{ width: 150 }}>{f.label}</span>
                    <div className="shap-bar-bg">
                      <div
                        className={negative ? 'shap-negative' : 'shap-positive'}
                        style={{
                          height: '100%', borderRadius: 4,
                          width: `${negative ? 100 : widthPct}%`,
                          transition: 'width 0.8s ease',
                        }}
                      />
                    </div>
                    <span className={`shap-pct ${negative ? 'neg' : 'pos'}`} style={{ width: 70 }}>
                      {f.points > 0 ? '+' : ''}{f.points}/{f.max_points}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Factor notes */}
          <div className="credit-factor-notes">
            {result.factors.map((f, i) => (
              <div key={i} className="credit-factor-note">
                <strong>{f.label}:</strong> {f.note}
              </div>
            ))}
          </div>

          {/* Model-based impact */}
          {result.model_note && (
            <div className="lime-summary" style={{ marginTop: 14 }}>
              <span style={{ fontWeight: 600 }}>📊 ML Model Insight: </span>{result.model_note}
            </div>
          )}

          {/* Tips */}
          <div className="card-title" style={{ marginTop: 18 }}>Tips to Improve</div>
          <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--navy)', lineHeight: 1.8 }}>
            {result.tips.map((t, i) => <li key={i}>{t}</li>)}
          </ul>

          <div className="btn-row">
            <button className="btn-primary" onClick={handleUseInApplication}>
              {applied ? '✓ Applied to Loan Form' : 'Use This in Loan Application →'}
            </button>
          </div>
          {applied && (
            <div style={{ fontSize: 12, color: 'var(--teal-600)', marginTop: 8 }}>
              Credit History field on the Loan Application form has been set to{' '}
              <b>{result.credit_history === 1 ? 'Good' : 'Poor / Not sure'}</b> based on this score.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
