import React, { useState, useEffect } from 'react';
import ShapBars from '../components/ShapBars';
import { getHistory, explainLoan } from '../services/api';

const STATUS_CLASS = { approved: 'pill-approved', rejected: 'pill-rejected', pending: 'pill-pending' };

export default function History() {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const [expandedId, setExpandedId]   = useState(null);
  const [shapCache, setShapCache]     = useState({});   // { refId: shap_values[] }
  const [shapLoading, setShapLoading] = useState('');

  // ─── Fetch history from backend on mount ──────────────────────────────────
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await getHistory();
        setHistoryData(res.data.applications || []);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load history. Please log in.');
      }
      setLoading(false);
    };
    fetchHistory();
  }, []);

  // ─── Toggle SHAP row — fetch from /explain/{refId} if not cached ──────────
  const toggleExpand = async (refId) => {
    if (expandedId === refId) { setExpandedId(null); return; }
    setExpandedId(refId);

    if (!shapCache[refId]) {
      setShapLoading(refId);
      try {
        const res = await explainLoan(refId);
        setShapCache(prev => ({ ...prev, [refId]: res.data.shap_values }));
      } catch {
        setShapCache(prev => ({ ...prev, [refId]: [] }));
      }
      setShapLoading('');
    }
  };

  const approved = historyData.filter(d => d.status === 'approved').length;
  const rejected = historyData.filter(d => d.status === 'rejected').length;

  if (loading) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-700)' }}>
        Loading your history...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40 }}>
        <div style={{ color: 'var(--red)', marginBottom: 8 }}>⚠️ {error}</div>
      </div>
    );
  }

  if (historyData.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--gray-700)' }}>
        No applications yet. Submit a loan form to see your history here.
      </div>
    );
  }

  return (
    <>
      {/* Summary metrics — live from backend */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-value">{historyData.length}</div>
          <div className="metric-label">Total applications</div>
        </div>
        <div className="metric-card">
          <div className="metric-value teal">{approved}</div>
          <div className="metric-label">Approved</div>
        </div>
        <div className="metric-card">
          <div className="metric-value red">{rejected}</div>
          <div className="metric-label">Rejected</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">
            {Math.round((approved / historyData.length) * 100)}%
          </div>
          <div className="metric-label">Success rate</div>
        </div>
      </div>

      {/* History table */}
      <div className="card">
        <div className="card-title">Application History</div>

        <table className="hist-table">
          <thead>
            <tr>
              <th>Ref ID</th>
              <th>Loan Type</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Confidence</th>
              <th>SHAP</th>
            </tr>
          </thead>
          <tbody>
            {historyData.map(row => (
              <React.Fragment key={row.ref_id}>
                <tr>
                  <td className="mono">{row.ref_id}</td>
                  <td>{row.loan_type}</td>
                  {/* loan_amount from backend is in thousands */}
                  <td>₹{(row.loan_amount * 1000).toLocaleString()}</td>
                  <td>{new Date(row.created_at).toLocaleDateString()}</td>
                  <td>
                    <span className={`status-pill ${STATUS_CLASS[row.status] || ''}`}>
                      {row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                    </span>
                  </td>
                  <td>{row.confidence}%</td>
                  <td>
                    <button
                      className="btn-secondary"
                      style={{ padding: '4px 12px', fontSize: 11 }}
                      onClick={() => toggleExpand(row.ref_id)}
                    >
                      {expandedId === row.ref_id ? 'Hide' : 'View SHAP'}
                    </button>
                  </td>
                </tr>

                {/* SHAP expand — fetched live from /explain/{ref_id} */}
                {expandedId === row.ref_id && (
                  <tr>
                    <td colSpan={7} style={{ background: 'var(--gray-50)', padding: '14px 16px' }}>
                      {shapLoading === row.ref_id ? (
                        <div style={{ fontSize: 13, color: 'var(--gray-700)' }}>Loading SHAP data...</div>
                      ) : (
                        <div style={{ maxWidth: 500 }}>
                          <ShapBars features={shapCache[row.ref_id] || []} />
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
