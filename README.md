# LoanAI Frontend — React App

Complete frontend for the Explainable & Fair AI Loan Approval System.

## Project Structure

```
loan-ai-frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── Sidebar.js       ← Left navigation
│   │   ├── Topbar.js        ← Top header bar
│   │   └── ShapBars.js      ← Reusable SHAP feature bars
│   ├── pages/
│   │   ├── LoanForm.js      ← React App: loan form + AI result
│   │   ├── Dashboard.js     ← Streamlit-style SHAP dashboard
│   │   ├── Chatbot.js       ← Chatbot UI (Claude API via /chat)
│   │   └── History.js       ← Application history + SHAP view
│   ├── App.js               ← Main router
│   ├── index.js             ← Entry point
│   └── index.css            ← All styles
├── .env                     ← API URL config
└── package.json
```

## How to Run

### Step 1 — Install dependencies
```bash
cd loan-ai-frontend
npm install
```

### Step 2 — Configure backend URL
Edit `.env`:
```
REACT_APP_API_URL=http://localhost:8000
```

### Step 3 — Start the app
```bash
npm start
```
Opens at http://localhost:3000

## Features

| Page       | Description                                      |
|------------|--------------------------------------------------|
| Loan Form  | Fill form → AI predicts → SHAP bars explained    |
| Dashboard  | Charts: accuracy, fairness, approval trends      |
| Chatbot    | Chat with Claude LLM about loans                 |
| History    | Past applications with expandable SHAP details   |

## Backend API Endpoints Expected

| Endpoint   | Method | Description                        |
|------------|--------|------------------------------------|
| /predict   | POST   | Random Forest prediction + SHAP    |
| /chat      | POST   | Claude API chatbot response        |
| /history   | GET    | User loan history                  |
| /login     | POST   | Auth (JWT)                         |

## Without Backend

The app runs in **demo mode** automatically — all pages work with mock data.
Once you build the FastAPI backend, set REACT_APP_API_URL and it connects live.

## Dependencies

- react, react-dom
- chart.js + react-chartjs-2  ← All charts
- axios                       ← API calls to FastAPI
- react-router-dom            ← Navigation
