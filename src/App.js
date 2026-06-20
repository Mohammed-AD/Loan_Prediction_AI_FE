import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import LoanForm from './pages/LoanForm';
import Dashboard from './pages/Dashboard';
import Chatbot from './pages/Chatbot';
import History from './pages/History';
import CreditScore from './pages/CreditScore';
import Login from './pages/Login';

const PAGE_TITLES = {
  form:        { title: 'Loan Application',   sub: 'AI-powered assessment with SHAP explanations' },
  dashboard:   { title: 'SHAP Dashboard',     sub: 'Model metrics, fairness index, feature importance' },
  chatbot:     { title: 'AI Chatbot',         sub: 'Chat with our AI loan advisor' },
  history:     { title: 'Application History',sub: 'Your past loan applications and decisions' },
  creditscore: { title: 'Credit Score Check', sub: 'Estimate your credit score and its impact on approval' },
  login:       { title: 'Account',            sub: 'Sign in to save and view your application history' },
};

const loadSavedAuth = () => {
  try {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const customerId = localStorage.getItem('customer_id');
    if (token && username) return { token, username, customerId };
    return null;
  } catch {
    return null;
  }
};

export default function App() {
  const [activePage, setActivePage] = useState('form');
  const [auth, setAuth] = useState(loadSavedAuth);

  const handleLogin = (data) => {
    try {
      if (data.access_token) localStorage.setItem('token', data.access_token);
      if (data.username) localStorage.setItem('username', data.username);
      if (data.customer_id) localStorage.setItem('customer_id', data.customer_id);
    } catch {}
    setAuth({ token: data.access_token, username: data.username, customerId: data.customer_id });
    setActivePage('history');
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('customer_id');
    } catch {}
    setAuth(null);
    setActivePage('form');
  };

  const [shapData, setShapDataState]     = useState(() => {
    try {
      const raw = localStorage.getItem('loanai_shap_data');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });
  const [lastResult, setLastResultState] = useState(() => {
    try {
      const raw = localStorage.getItem('loanai_last_result');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });

  // Wrap setters so the latest prediction/SHAP data is cached in localStorage
  // and survives page refreshes / navigation.
  const setShapData = (data) => {
    setShapDataState(data);
    try {
      if (data) localStorage.setItem('loanai_shap_data', JSON.stringify(data));
      else localStorage.removeItem('loanai_shap_data');
    } catch {}
  };
  const setLastResult = (data) => {
    setLastResultState(data);
    try {
      if (data) localStorage.setItem('loanai_last_result', JSON.stringify(data));
      else localStorage.removeItem('loanai_last_result');
    } catch {}
  };

  // ── Credit Score → Loan Form bridge ──
  const [presetCreditHistory, setPresetCreditHistory] = useState(null); // 0 | 1 | null
  const [presetCreditScore, setPresetCreditScore]     = useState(null);

  const applyCreditScoreToForm = (creditHistory, score) => {
    setPresetCreditHistory(creditHistory);
    setPresetCreditScore(score);
    setActivePage('form');
  };

  // ── No login required — runs as guest (predictions work without auth) ──
  // For History page, user needs to have registered; other pages work freely.
  const renderPage = () => {
    switch (activePage) {
      case 'form':
        return (
          <LoanForm
            setShapData={setShapData}
            setLastResult={setLastResult}
            onGoToDashboard={() => setActivePage('dashboard')}
            presetCreditHistory={presetCreditHistory}
            presetCreditScore={presetCreditScore}
            onConsumePreset={() => { setPresetCreditHistory(null); setPresetCreditScore(null); }}
          />
        );
      case 'dashboard':
        return <Dashboard shapData={shapData} lastResult={lastResult} />;
      case 'chatbot':
        return <Chatbot />;
      case 'history':
        return auth ? <History /> : <Login onLogin={handleLogin} />;
      case 'creditscore':
        return <CreditScore onUseInApplication={applyCreditScoreToForm} />;
      case 'login':
        return <Login onLogin={handleLogin} />;
      default:
        return (
          <LoanForm
            setShapData={setShapData}
            setLastResult={setLastResult}
            onGoToDashboard={() => setActivePage('dashboard')}
            presetCreditHistory={presetCreditHistory}
            presetCreditScore={presetCreditScore}
            onConsumePreset={() => { setPresetCreditHistory(null); setPresetCreditScore(null); }}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={setActivePage} auth={auth} onLogout={handleLogout} />
      <div className="main-area">
        <Topbar {...PAGE_TITLES[activePage]} auth={auth} onLogin={() => setActivePage('login')} onLogout={handleLogout} />
        <div className="page-content">{renderPage()}</div>
      </div>
    </div>
  );
}
