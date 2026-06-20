import React from 'react';

export default function Topbar({ title, sub, auth, onLogin, onLogout }) {
  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        {sub && <div className="topbar-sub">{sub}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="topbar-badge">
          <span className="topbar-ai-dot" />
          AI Powered
        </div>
        {auth ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--gray-700)' }}>
            <span>👤 {auth.username}</span>
            <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 11 }} onClick={onLogout}>
              Logout
            </button>
          </div>
        ) : (
          <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 11 }} onClick={onLogin}>
            Login / Register
          </button>
        )}
      </div>
    </header>
  );
}
