import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { getFairness, getFeatureImportance } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

// ── SHAP figure options shown to the user ────────────────────────────────────
const SHAP_VIEWS = [
  { key: 'waterfall', label: '📊 Waterfall (This Application)', needsLocal: true },
  { key: 'ranked',    label: '📋 Ranked List (This Application)', needsLocal: true },
  { key: 'split',     label: '⚖️ Supporting vs Risk Factors', needsLocal: true },
  { key: 'global',    label: '🌍 Global Feature Importance (All Applications)', needsLocal: false },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function MetricCard({ value, label, color }) {
  return (
    <div className="metric-card">
      <div className={`metric-value ${color || ''}`}>{value}</div>
      <div className="metric-label">{label}</div>
    </div>
  );
}

function ShapRow({ rank, label, value, positive }) {
  const barWidth = `${Math.min(value, 100)}%`;
  return (
    <div className="shap-full-row">
      <span className="shap-rank">#{rank}</span>
      <span className="shap-label-full">{label}</span>
      <div className="shap-bar-track">
        <div
          className={`shap-bar-fill ${positive ? 'shap-positive' : 'shap-negative'}`}
          style={{ width: barWidth }}
        />
      </div>
      <span className={`shap-val ${positive ? 'pos' : 'neg'}`}>
        {positive ? '+' : '-'}{value}%
      </span>
    </div>
  );
}


// ── Main Dashboard ────────────────────────────────────────────────────────────

export default function Dashboard({ shapData, lastResult }) {
  const [fairness, setFairness] = useState(null);
  const [shapView, setShapView] = useState(shapData ? 'waterfall' : 'global');
  const [globalImportance, setGlobalImportance] = useState(null);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');

  useEffect(() => {
    getFairness().then(r => setFairness(r.data)).catch(() => {});
  }, []);

  // Fetch global SHAP feature importance the first time that view is opened
  useEffect(() => {
    if (shapView === 'global' && !globalImportance && !globalLoading) {
      setGlobalLoading(true);
      setGlobalError('');
      getFeatureImportance()
        .then(r => setGlobalImportance(r.data.features || []))
        .catch(() => setGlobalError('Could not load global feature importance from the server.'))
        .finally(() => setGlobalLoading(false));
    }
  }, [shapView, globalImportance, globalLoading]);

  // Sorted features
  const features  = shapData ? [...shapData].sort((a, b) => b.value - a.value) : [];
  const positive  = features.filter(f => f.positive);
  const negative  = features.filter(f => !f.positive);
  const topFactor = features[0];

  // ── Chart.js waterfall data ──────────────────────────────────────────────
  const chartFeatures = features.slice(0, 10);
  const waterfallData = {
    labels: chartFeatures.map(f => f.label),
    datasets: [
      {
        label:           'SHAP Impact',
        data:            chartFeatures.map(f => f.positive ? f.value : -f.value),
        backgroundColor: chartFeatures.map(f =>
          f.positive ? 'rgba(29,158,117,0.85)' : 'rgba(226,75,74,0.85)'
        ),
        borderRadius:    5,
        borderSkipped:   false,
      },
    ],
  };

  const waterfallOptions = {
    indexAxis:   'y',
    responsive:  true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const v = ctx.parsed.x;
            const sign = v > 0 ? '✅ Supports' : '❌ Hurts';
            return `${sign} approval — ${Math.abs(v).toFixed(1)}% of explanation`;
          },
        },
      },
    },
    scales: {
      x: {
        grid:  { color: 'rgba(0,0,0,0.06)' },
        ticks: {
          callback: v => `${Math.abs(v)}%`,
          font:     { size: 11 },
        },
        title: {
          display: true,
          text:    '← Against Approval   |   Supports Approval →',
          font:    { size: 11 },
          color:   '#888780',
        },
      },
      y: {
        grid:  { display: false },
        ticks: { font: { size: 12 }, color: '#0D1B2A' },
      },
    },
  };

  // ── Chart.js data for global feature importance ──────────────────────────
  const globalFeatures = globalImportance ? [...globalImportance].sort((a, b) => b.value - a.value) : [];
  const globalChartData = {
    labels: globalFeatures.map(f => f.label),
    datasets: [
      {
        label:           'Avg. |SHAP| share',
        data:            globalFeatures.map(f => f.value),
        backgroundColor: globalFeatures.map(f =>
          f.positive ? 'rgba(29,158,117,0.85)' : 'rgba(226,75,74,0.85)'
        ),
        borderRadius:    5,
        borderSkipped:   false,
      },
    ],
  };
  const globalChartOptions = {
    indexAxis:   'y',
    responsive:  true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const f = globalFeatures[ctx.dataIndex];
            const dir = f?.positive ? 'tends to push toward approval' : 'tends to push toward rejection';
            return `${ctx.parsed.x}% avg. impact — ${dir}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid:  { color: 'rgba(0,0,0,0.06)' },
        ticks: { callback: v => `${v}%`, font: { size: 11 } },
        title: { display: true, text: 'Average share of model explanation (%)', font: { size: 11 }, color: '#888780' },
      },
      y: {
        grid:  { display: false },
        ticks: { font: { size: 12 }, color: '#0D1B2A' },
      },
    },
  };


  return (
    <>
      {/* Top metrics */}
      <div className="metrics-grid">
        <MetricCard
          value={lastResult ? lastResult.decision : '--'}
          label="Last decision"
          color={lastResult ? (lastResult.approved ? 'teal' : 'red') : ''}
        />
        <MetricCard
          value={fairness ? `${(fairness.fairness_index * 100).toFixed(1)}%` : '--'}
          label="Fairness index"
        />
        <MetricCard
          value={features.length || '--'}
          label="Features analysed"
          color="teal"
        />
        <MetricCard
          value={fairness ? `${(fairness.bias_deviation * 100).toFixed(1)}%` : '--'}
          label="Gender bias deviation"
          color="red"
        />
      </div>

      {/* ── SHAP Figure Selector ── */}
      <div className="card">
        <div className="card-title">🧠 SHAP Explanation — Choose a View</div>
        <div className="shap-chart-note" style={{ marginBottom: 10 }}>
          Pick which AI-explainability figure you want to explore. "This Application"
          views need a prediction from the Loan Form; "Global" works anytime.
        </div>
        <div className="shap-view-tabs">
          {SHAP_VIEWS.map(v => {
            const disabled = v.needsLocal && !shapData;
            return (
              <button
                key={v.key}
                className={`btn-secondary ${shapView === v.key ? 'shap-view-active' : ''}`}
                style={{
                  fontSize: 12.5,
                  opacity: disabled ? 0.5 : 1,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
                disabled={disabled}
                title={disabled ? 'Submit a loan application first to unlock this view' : ''}
                onClick={() => setShapView(v.key)}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty state — only when "This Application" view chosen but no data yet */}
      {!shapData && shapView !== 'global' && (
        <div className="card shap-empty-state">
          <div className="shap-empty-icon">📊</div>
          <div className="shap-empty-title">No prediction yet</div>
          <div className="shap-empty-sub">
            Submit a loan application on the <strong>Loan Form</strong> page to see
            your full SHAP analysis here — with a proper waterfall chart and
            factor breakdown. Meanwhile, try the <strong>Global Feature Importance</strong> view.
          </div>
        </div>
      )}

      {/* Decision summary banner + top factor — shown for all "this application" views */}
      {shapData && shapView !== 'global' && (
        <>
          {lastResult && (
            <div className={`shap-summary-banner ${lastResult.approved ? 'banner-approved' : 'banner-rejected'}`}>
              <div>
                <div className="banner-decision">
                  {lastResult.approved ? '✓ Approved' : '✗ Rejected'}
                </div>
                <div className="banner-sub">
                  {lastResult.confidence}% confidence · {lastResult.refId} · {lastResult.loanType}
                </div>
              </div>
              <div className="banner-prob">
                <div style={{ fontSize: 28, fontWeight: 700 }}>
                  {(lastResult.probability * 100).toFixed(1)}%
                </div>
                <div style={{ fontSize: 11, opacity: 0.75 }}>approval probability</div>
              </div>
            </div>
          )}

          {topFactor && (
            <div className="shap-top-factor">
              <span className="shap-top-label">🔍 Top deciding factor:</span>
              <span className={`shap-top-name ${topFactor.positive ? 'pos' : 'neg'}`}>
                {topFactor.label}
              </span>
              <span className="shap-top-impact">
                {topFactor.positive ? '+' : '-'}{topFactor.value}% of total explanation
              </span>
            </div>
          )}
        </>
      )}

      {/* ── View: Waterfall (local) ── */}
      {shapData && shapView === 'waterfall' && (
        <div className="card">
          <div className="card-title">SHAP Waterfall — Feature Impact Analysis</div>
          <div className="shap-chart-note">
            Each bar shows what % of the AI's decision is explained by that feature.
            Green = pushes toward approval. Red = pushes against approval.
          </div>
          <div style={{ height: Math.max(250, chartFeatures.length * 38) }}>
            <Bar data={waterfallData} options={waterfallOptions} />
          </div>
        </div>
      )}

      {/* ── View: Ranked list (local) ── */}
      {shapData && shapView === 'ranked' && (
        <div className="card">
          <div className="card-title">All Features — Ranked by Explanation Share</div>
          <div className="shap-legend">
            <span className="shap-legend-dot" style={{ background: 'var(--teal)' }} />
            <span>Positive impact (supports approval)</span>
            <span className="shap-legend-dot" style={{ background: 'var(--red)', marginLeft: 16 }} />
            <span>Negative impact (against approval)</span>
          </div>
          {features.map((f, i) => (
            <ShapRow
              key={i}
              rank={i + 1}
              label={f.label}
              value={f.value}
              positive={f.positive}
            />
          ))}
        </div>
      )}

      {/* ── View: Positive vs Negative split (local) ── */}
      {shapData && shapView === 'split' && (
        <div className="two-col">
          <div className="card">
            <div className="card-title" style={{ color: 'var(--teal-600)' }}>
              ✅ Supporting Factors ({positive.length})
            </div>
            {positive.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>None</div>
            )}
            {positive.map((f, i) => (
              <div className="shap-row" key={i}>
                <span className="shap-label">{f.label}</span>
                <div className="shap-bar-bg">
                  <div
                    className="shap-bar-fill shap-positive"
                    style={{ width: `${Math.min(f.value, 100)}%` }}
                  />
                </div>
                <span className="shap-pct pos">+{f.value}%</span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-title" style={{ color: 'var(--red-800)' }}>
              ❌ Risk Factors ({negative.length})
            </div>
            {negative.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--gray-500)' }}>None</div>
            )}
            {negative.map((f, i) => (
              <div className="shap-row" key={i}>
                <span className="shap-label">{f.label}</span>
                <div className="shap-bar-bg">
                  <div
                    className="shap-bar-fill shap-negative"
                    style={{ width: `${Math.min(f.value, 100)}%` }}
                  />
                </div>
                <span className="shap-pct neg">-{f.value}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── View: Global feature importance (model-wide) ── */}
      {shapView === 'global' && (
        <div className="card">
          <div className="card-title">Global Feature Importance — Across the Training Data</div>
          <div className="shap-chart-note">
            Average |SHAP| contribution of each feature across a sample of applications —
            this shows what the AI model relies on <strong>overall</strong>, not just for
            your last application.
          </div>
          {globalLoading && (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--gray-700)' }}>
              Loading global feature importance...
            </div>
          )}
          {globalError && (
            <div style={{ padding: 12, color: 'var(--red)' }}>⚠️ {globalError}</div>
          )}
          {!globalLoading && !globalError && globalFeatures.length > 0 && (
            <div style={{ height: Math.max(250, globalFeatures.length * 38) }}>
              <Bar data={globalChartData} options={globalChartOptions} />
            </div>
          )}
        </div>
      )}

      {/* Fairness report — always visible */}
      {fairness && (
        <div className="card">
          <div className="card-title">Fairness Report</div>
          <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
            <MetricCard value={`${(fairness.male_approval * 100).toFixed(1)}%`}   label="Male approval rate" />
            <MetricCard value={`${(fairness.female_approval * 100).toFixed(1)}%`} label="Female approval rate" />
            <MetricCard value={`${(fairness.gender_parity * 100).toFixed(1)}%`}   label="Gender parity" color="teal" />
          </div>
          {fairness.edu_parity !== undefined && (
            <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginTop: 10 }}>
              <MetricCard value={`${(fairness.grad_approval * 100).toFixed(1)}%`}    label="Graduate approval" />
              <MetricCard value={`${(fairness.nongrad_approval * 100).toFixed(1)}%`} label="Non-graduate approval" />
              <MetricCard value={`${(fairness.edu_parity * 100).toFixed(1)}%`}       label="Education parity" color="teal" />
            </div>
          )}
          {fairness.total_records && (
            <div style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 10 }}>
              Based on {fairness.total_records.toLocaleString()} training records
            </div>
          )}
        </div>
      )}
    </>
  );
}
