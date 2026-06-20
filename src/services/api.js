import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: API_BASE });

// Auto-inject JWT token (optional — predict works without it)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const registerUser = (data) => api.post('/register', data);
export const loginUser = (username, password) => {
  const params = new URLSearchParams();
  params.append('username', username);
  params.append('password', password);
  return api.post('/login', params);
};

// ─── Loan Prediction ──────────────────────────────────────────────────────────
export const predictLoan  = (data)  => api.post('/predict', data);
export const explainLoan  = (refId) => api.get(`/explain/${refId}`);

// ─── History ──────────────────────────────────────────────────────────────────
export const getHistory   = ()      => api.get('/history');

// ─── Chat ─────────────────────────────────────────────────────────────────────
/**
 * Send a chat message to the AI advisor.
 * @param {string}  message     - The user's current message.
 * @param {Array}   history     - Prior turns: [{role:'user'|'bot', text:'...'}]
 * @param {Object|null} userContext - Loan application context from localStorage.
 *   Shape: { prediction, probability, refId, loanType, loanAmount, income, approved }
 */
export const sendChat = (message, history = [], userContext = null) =>
  api.post('/chat', {
    message,
    history,
    user_context: userContext,
  });

// ─── Credit Score ─────────────────────────────────────────────────────────────
export const getCreditScore = (data) => api.post('/credit-score', data);

// ─── Analytics ────────────────────────────────────────────────────────────────
export const getFairness          = ()  => api.get('/fairness');
export const getFeatureImportance = ()  => api.get('/feature-importance');

// ─── Admin — Data Upload & Retrain ────────────────────────────────────────────
export const uploadTrainingData = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/upload-data', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const retrainModel = () => api.post('/retrain');

// ─── Health check ─────────────────────────────────────────────────────────────
export const checkHealth = () => api.get('/health');

export default api;
