import React, { useState } from 'react';
import { loginUser, registerUser } from '../services/api';

export default function Login({ onLogin }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async () => {
    if (!form.username || !form.password) {
      setError('Please enter username and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await loginUser(form.username, form.password);
      onLogin(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Check your credentials.');
    }
    setLoading(false);
  };

  const handleRegister = async () => {
    if (!form.username || !form.email || !form.password) {
      setError('All fields are required.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await registerUser({
        username: form.username,
        email: form.email,
        password: form.password,
      });
      // Registration returns no token — switch to login tab so user can sign in
      setTab('login');
      setForm({ username: form.username, email: '', password: '' });
      setSuccess('Account created! Please sign in with your new credentials.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Try a different username.');
    }
    setLoading(false);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') tab === 'login' ? handleLogin() : handleRegister();
  };

  return (
    <div className="login-page">
      <div className="login-card">

        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <svg viewBox="0 0 16 16" fill="white" width="20" height="20">
              <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm-1 4h2v4H7zm0 5h2v2H7z" />
            </svg>
          </div>
          <span className="login-logo-text">LoanAI</span>
        </div>

        <p className="login-tagline">Explainable AI for smarter loan decisions</p>

        {/* Tabs */}
        <div className="login-tabs">
          <button
            className={`login-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => { setTab('login'); setError(''); setSuccess(''); }}
          >
            Sign In
          </button>
          <button
            className={`login-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => { setTab('register'); setError(''); setSuccess(''); }}
          >
            Register
          </button>
        </div>

        {/* Fields */}
        <div className="login-fields">
          <div className="form-field">
            <label className="form-label">Username</label>
            <input
              className="form-input"
              name="username"
              value={form.username}
              onChange={handleChange}
              onKeyDown={handleKey}
              placeholder="Enter username"
              autoFocus
            />
          </div>

          {tab === 'register' && (
            <div className="form-field">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onKeyDown={handleKey}
                placeholder="Enter email"
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label">Password</label>
            <input
              className="form-input"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              onKeyDown={handleKey}
              placeholder="Enter password"
            />
          </div>
        </div>

        {error && <div className="login-error">{error}</div>}
        {success && <div className="login-success" style={{ color: 'var(--teal-600)', fontSize: 13, margin: '8px 0', textAlign: 'center' }}>{success}</div>}

        <button
          className="btn-primary"
          style={{ width: '100%', marginTop: '8px' }}
          onClick={tab === 'login' ? handleLogin : handleRegister}
          disabled={loading}
        >
          {loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}
        </button>

        <p className="login-switch">
          {tab === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <span
            className="login-switch-link"
            onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); setSuccess(''); }}
          >
            {tab === 'login' ? 'Register' : 'Sign In'}
          </span>
        </p>
      </div>
    </div>
  );
}
