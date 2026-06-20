import React from 'react';

const NAV_ITEMS = [
  {
    id: 'form', label: 'Loan Form',
    icon: <path d="M2 3h12v2H2zm0 4h12v2H2zm0 4h8v2H2z" />,
  },
  {
    id: 'dashboard', label: 'Dashboard',
    icon: (
      <>
        <rect x="1" y="9" width="4" height="6" rx="1" />
        <rect x="6" y="5" width="4" height="10" rx="1" />
        <rect x="11" y="1" width="4" height="14" rx="1" />
      </>
    ),
  },
  {
    id: 'creditscore', label: 'Credit Score',
    icon: (
      <>
        <rect x="1" y="3" width="14" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M1 6h14" stroke="currentColor" strokeWidth="1.3" />
        <path d="M3 9.5h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'chatbot', label: 'Chatbot',
    icon: <path d="M2 2h12v9H9l-3 3V11H2z" />,
  },
  {
    id: 'history', label: 'History',
    icon: (
      <>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 5v3.5L10.5 10" />
      </>
    ),
  },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <svg viewBox="0 0 16 16">
            <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-1 4h2v4H7zm0 5h2v2H7z" />
          </svg>
        </div>
        <span className="sidebar-logo-text">LoanAI</span>
      </div>

      {/* Nav */}
      <span className="sidebar-section-label">Navigation</span>
      {NAV_ITEMS.map(item => (
        <div
          key={item.id}
          className={`sidebar-item ${activePage === item.id ? 'active' : ''}`}
          onClick={() => onNavigate(item.id)}
        >
          <svg viewBox="0 0 16 16" fill="currentColor">{item.icon}</svg>
          <span>{item.label}</span>
        </div>
      ))}

      {/* Footer tagline */}
      <div className="sidebar-tagline">
        Explainable AI for smarter loan decisions
      </div>
    </aside>
  );
}
