import React, { useState, useRef, useEffect, useCallback } from 'react';
import { sendChat } from '../services/api';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Read the last loan-form result from localStorage (set by LoanForm.js). */
function loadLoanContext() {
  try {
    const raw = localStorage.getItem('loanai_last_result');
    if (!raw) return null;
    const r = JSON.parse(raw);
    // Normalise to the shape the backend /chat endpoint expects
    return {
      prediction:  r.approved ? 1 : 0,
      probability: r.probability,
      ref_id:      r.refId,
      loan_type:   r.loanType,
      loan_amount: r.loanAmount,   // raw ₹ value from form
      income:      r.income,       // monthly income ₹
      approved:    r.approved,
    };
  } catch {
    return null;
  }
}

/** Quick-question chips shown below the welcome message. */
function getQuickChips(ctx) {
  if (!ctx) {
    return [
      'What loans are available?',
      'How do I improve my eligibility?',
      'Explain EMI calculation',
      'What is a good CIBIL score?',
    ];
  }
  if (ctx.approved) {
    return [
      'What documents do I need next?',
      `Calculate my EMI for ₹${Number(ctx.loan_amount || 0).toLocaleString('en-IN')}`,
      'How long does disbursement take?',
      'Can I prepay my loan early?',
    ];
  }
  // Rejected
  return [
    'Why was my application rejected?',
    'What alternative loans can I get?',
    'How do I improve my credit score?',
    'When can I reapply?',
  ];
}

/** Format ₹ amounts nicely. */
function formatINR(val) {
  const n = Number(val);
  if (!n) return '';
  if (n >= 10_00_000) return `₹${(n / 10_00_000).toFixed(1)}L`;
  if (n >= 1_00_000)  return `₹${(n / 1_00_000).toFixed(1)} lakh`;
  return `₹${n.toLocaleString('en-IN')}`;
}

/** Render a bot message: convert **bold**, newlines and bullet lists to JSX. */
function BotMessage({ text }) {
  const paragraphs = text.split(/\n\n+/);
  return (
    <div className="bot-message-content">
      {paragraphs.map((para, pi) => {
        const lines = para.split('\n');
        const isList = lines.some(l => /^[-•*]\s/.test(l.trim()));
        if (isList) {
          return (
            <ul key={pi} style={{ margin: '4px 0 4px 16px', padding: 0 }}>
              {lines.map((line, li) => {
                const clean = line.replace(/^[-•*]\s/, '').trim();
                if (!clean) return null;
                return <li key={li} style={{ marginBottom: 2 }}>{renderInline(clean)}</li>;
              })}
            </ul>
          );
        }
        if (para.trim()) {
          return <p key={pi} style={{ margin: '4px 0' }}>{renderInline(para)}</p>;
        }
        return null;
      })}
    </div>
  );
}

/** Handle **bold** inline markdown. */
function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  );
}

// ─── Context Banner ───────────────────────────────────────────────────────────

function ContextBanner({ ctx, onDismiss }) {
  if (!ctx) return null;
  const approved = ctx.approved;
  const color = approved ? '#d1fae5' : '#fee2e2';
  const border = approved ? '#6ee7b7' : '#fca5a5';
  const icon  = approved ? '✅' : '❌';
  const label = approved ? 'Approved' : 'Rejected';

  return (
    <div style={{
      background: color,
      border: `1px solid ${border}`,
      borderRadius: 10,
      padding: '10px 14px',
      marginBottom: 12,
      fontSize: 13,
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      flexWrap: 'wrap',
    }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span style={{ flex: 1 }}>
        <strong>{ctx.loan_type}</strong> application{' '}
        <strong>{label}</strong>
        {ctx.loan_amount ? ` · ${formatINR(ctx.loan_amount)}` : ''}
        {ctx.income ? ` · Income ${formatINR(ctx.income)}/mo` : ''}
        {ctx.ref_id ? <span style={{ color: '#555', marginLeft: 6 }}>({ctx.ref_id})</span> : null}
      </span>
      <button
        onClick={onDismiss}
        title="Dismiss context"
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 15, color: '#888', padding: '0 4px',
        }}
      >✕</button>
    </div>
  );
}

// ─── Quick-chip row ───────────────────────────────────────────────────────────

function QuickChips({ chips, onSelect }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {chips.map((chip, i) => (
        <button
          key={i}
          onClick={() => onSelect(chip)}
          style={{
            background: 'var(--teal-50, #f0fdfa)',
            border: '1px solid var(--teal-200, #99f6e4)',
            borderRadius: 20,
            padding: '5px 12px',
            fontSize: 12.5,
            cursor: 'pointer',
            color: 'var(--teal-700, #0f766e)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => (e.target.style.background = 'var(--teal-100, #ccfbf1)')}
          onMouseLeave={e => (e.target.style.background = 'var(--teal-50, #f0fdfa)')}
        >
          {chip}
        </button>
      ))}
    </div>
  );
}

// ─── Main Chatbot component ───────────────────────────────────────────────────

export default function Chatbot() {
  const [loanCtx, setLoanCtx] = useState(() => loadLoanContext());
  const chips = getQuickChips(loanCtx);

  const buildWelcome = useCallback((ctx) => {
    if (!ctx) {
      return "Hi 👋 I'm your AI Loan Advisor!\n\nAsk me anything about loan eligibility, EMI estimates, interest rates, or your application. You can also submit a loan application first and I'll give you personalised advice based on your result.";
    }
    if (ctx.approved) {
      return `🎉 Congratulations! Your **${ctx.loan_type}** application was **approved** (${Math.round((ctx.probability || 0) * 100)}% probability).\n\nI can help you with next steps, EMI planning, document preparation, or anything else about your loan. What would you like to know?`;
    }
    return `I can see your **${ctx.loan_type}** application was not approved this time (Ref: ${ctx.ref_id || '—'}).\n\nDon't worry — I can explain why this may have happened, suggest alternative loans you qualify for, and give you a clear plan to strengthen your next application. What would you like to explore first?`;
  }, []);

  const [messages, setMessages] = useState(() => [
    { id: 1, role: 'bot', text: buildWelcome(loadLoanContext()) },
  ]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [chipsVisible, setChipsVisible] = useState(true);
  const messagesEndRef          = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Re-load context if user navigates away and back after submitting a form
  useEffect(() => {
    const freshCtx = loadLoanContext();
    if (freshCtx && !loanCtx) {
      setLoanCtx(freshCtx);
      const welcome = buildWelcome(freshCtx);
      setMessages([{ id: 1, role: 'bot', text: welcome }]);
    }
  }, [loanCtx, buildWelcome]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const newUserMsg = { id: Date.now(), role: 'user', text: trimmed };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setLoading(true);
    setChipsVisible(false);  // hide chips after first interaction

    // Build history from the latest conversation state so the backend receives
    // the user's current message along with the recent context.
    const historyForApi = [...messages, newUserMsg]
      .slice(-20)
      .filter(m => m.id !== 1)
      .map(m => ({ role: m.role, text: m.text }));

    try {
      const res = await sendChat(trimmed, historyForApi, loanCtx);
      const botText =
        res?.data?.response ||
        res?.data?.message ||
        res?.data?.reply ||
        'Sorry, I couldn\'t generate a response.';
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'bot', text: botText }]);
    } catch (error) {
      const errorText =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        '⚠️ Unable to reach the AI server. Please make sure the backend is running on port 8000.';
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: errorText,
        },
      ]);
    }

    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleDismissCtx = () => {
    setLoanCtx(null);
  };

  return (
    <div className="card" style={{ flex: 1, minHeight: 540, display: 'flex', flexDirection: 'column' }}>
      <div className="chat-wrapper" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>

        {/* Context banner */}
        {loanCtx && (
          <ContextBanner ctx={loanCtx} onDismiss={handleDismissCtx} />
        )}

        {/* Quick chips (shown only at the start) */}
        {chipsVisible && (
          <QuickChips chips={chips} onSelect={(chip) => sendMessage(chip)} />
        )}

        {/* Message list */}
        <div className="chat-messages" style={{ flex: 1 }}>
          {messages.map(msg => (
            <div key={msg.id} className={`chat-msg-row ${msg.role === 'user' ? 'user' : ''}`}>
              <div className="chat-avatar">{msg.role === 'bot' ? '🤖' : '👤'}</div>
              <div className={`chat-bubble ${msg.role}`}>
                {msg.role === 'bot'
                  ? <BotMessage text={msg.text} />
                  : msg.text
                }
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-msg-row">
              <div className="chat-avatar">🤖</div>
              <div className="chat-bubble bot">
                <div className="typing-dots">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input row */}
        <div className="chat-input-row">
          <input
            className="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your loan…"
            disabled={loading}
          />
          <button
            className="chat-send-btn"
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
          >
            ➤
          </button>
        </div>

      </div>
    </div>
  );
}
