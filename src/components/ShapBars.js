import React from 'react';

/**
 * ShapBars — compact SHAP bar display for History page
 * Features come from the backend: { label, value (% of total), raw_value, positive }
 */
export default function ShapBars({ features = [] }) {
  if (!features || features.length === 0) {
    return (
      <div style={{ color: 'var(--gray-500)', fontSize: 13 }}>
        No SHAP data available for this application.
      </div>
    );
  }

  // Sort by impact descending, take top 8
  const sorted = [...features].sort((a, b) => b.value - a.value).slice(0, 8);

  return (
    <div>
      <div className="shap-section-title">SHAP Feature Impact</div>
      <div className="shap-chart-note" style={{ marginBottom: 8 }}>
        % of total AI explanation attributed to each feature
      </div>
      {sorted.map((f, i) => (
        <div className="shap-row" key={i}>
          <span className="shap-label">{f.label}</span>
          <div className="shap-bar-bg">
            <div
              className={`shap-bar-fill ${f.positive ? 'shap-positive' : 'shap-negative'}`}
              style={{ width: `${Math.min(f.value, 100)}%` }}
            />
          </div>
          <span className={`shap-pct ${f.positive ? 'pos' : 'neg'}`}>
            {f.positive ? '+' : '-'}{f.value}%
          </span>
        </div>
      ))}
    </div>
  );
}
