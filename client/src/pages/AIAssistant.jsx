import { useState, useRef, useEffect } from 'react';
import { appGuide } from '../services/demoData';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function AIAssistant() {
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([
    { role: 'ai', text: "Hi! I'm Smart PA's AI Assistant. I can help you with financial questions, budget planning, health tips, and app guidance. What would you like to know?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const getAIResponse = (question) => {
    const q = question.toLowerCase();
    if (q.includes('spend') || q.includes('expense')) return "Based on your transaction data, your top spending categories are Food & Dining (₹2,600), Shopping (₹5,500), and Bills (₹16,500). Your total expenses this month are ₹30,720. Consider reducing shopping expenses to stay within budget.";
    if (q.includes('budget')) return "Your monthly budget is ₹40,000 with ₹30,720 spent (77%). Shopping has exceeded its limit by ₹500. I recommend reallocating ₹1,000 from Entertainment to Shopping for this month, and setting stricter limits next month.";
    if (q.includes('save') || q.includes('saving')) return "You're currently saving ₹34,280/month (53% savings rate). To boost savings: 1) Cook at home 3x/week to save ₹2,000 2) Cancel unused subscriptions 3) Use public transport twice a week. These changes could save an extra ₹5,000/month!";
    if (q.includes('goal')) return "You have 4 active goals. Your headphones goal (₹5,000) is 64% complete with 30 days remaining — you're on track! For your laptop goal, saving ₹5,000/month will get you there in 11 months.";
    if (q.includes('reduce') || q.includes('cut')) return "Here are 5 ways to reduce expenses: 1) Meal prep on weekends (saves ₹4,000/month) 2) Use cashback credit cards 3) Cancel unused subscriptions 4) Switch to annual billing for services 5) Set a 24-hour rule for purchases over ₹1,000.";
    if (q.includes('health') || q.includes('diet') || q.includes('water')) return "Health tips: Drink at least 8 glasses of water daily. Eat more fiber-rich foods like oats and lentils. Take breaks every 30 minutes if working at a desk. Aim for 7-8 hours of sleep. Try meditation for 10 minutes daily to reduce stress.";
    if (q.includes('bill')) return "You have 5 unpaid bills totaling ₹20,648. Rent (₹15,000) is due tomorrow — make sure to pay! Electricity (₹1,500) is due in 3 days. I recommend setting up auto-pay for recurring bills.";
    if (q.includes('how') && q.includes('use')) return "Welcome to Smart PA! Navigate using the sidebar: Dashboard for overview, Transactions to track money, Budget for planning, Bills for due dates, Goals for targets & tasks, Reports for analytics, Health for diet tracking, and this AI page for help. Try Demo Mode to explore all features!";
    if (q.includes('hello') || q.includes('hi')) return "Hello! 👋 I'm your Smart PA assistant. Ask me about your finances, budgets, goals, health tips, or how to use any feature of the app!";
    return "I can help you with: 💰 Financial analysis & spending patterns, 📋 Budget planning & optimization, 🎯 Goal tracking & savings plans, 🔔 Bill management, 🥗 Health & diet advice, 📱 App usage guidance. What specific topic interests you?";
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg })
      });
      if (!res.ok) throw new Error('API failed');
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', text: data.response }]);
    } catch (e) {
      console.error('AI chat error:', e);
      setMessages(prev => [...prev, { role: 'ai', text: '⚠️ AI temporarily unavailable. Please check your connection and try again later.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };

  const quickQuestions = [
    "How much did I spend this month?",
    "How can I reduce my expenses?",
    "How should I plan my budget?",
    "What are my active goals?",
    "Give me health tips",
    "How to use this app?"
  ];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div><h1 className="page-title">AI Assistance</h1><p className="page-subtitle">Your intelligent personal assistant</p></div>
      </div>

      <div className="tabs" style={{ maxWidth: '300px' }}>
        <button className={`tab ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>🤖 Chat</button>
        <button className={`tab ${activeTab === 'guide' ? 'active' : ''}`} onClick={() => setActiveTab('guide')}>📖 App Guide</button>
      </div>

      {activeTab === 'chat' && (
        <>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {quickQuestions.map((q, i) => (
              <button key={i} className="btn btn-secondary btn-sm" onClick={() => { setInput(q); }} style={{ fontSize: '12px' }}>
                {q}
              </button>
            ))}
          </div>

          <div className="chat-container">
            <div className="chat-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`chat-message ${msg.role === 'ai' ? 'ai' : 'user'}`}>
                  <div className="chat-avatar">{msg.role === 'ai' ? '🤖' : '👤'}</div>
                  <div className="chat-bubble">{msg.text}</div>
                </div>
              ))}
              {loading && (
                <div className="chat-message ai">
                  <div className="chat-avatar">🤖</div>
                  <div className="chat-bubble" style={{ display: 'flex', gap: '4px' }}>
                    <span style={{ animation: 'pulse 1s infinite' }}>●</span>
                    <span style={{ animation: 'pulse 1s infinite 0.2s' }}>●</span>
                    <span style={{ animation: 'pulse 1s infinite 0.4s' }}>●</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-input-area">
              <input className="chat-input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
                placeholder="Ask me anything about finances, health, or the app..." />
              <button className="btn btn-primary" onClick={handleSend} disabled={!input.trim() || loading}>
                Send
              </button>
            </div>
          </div>
        </>
      )}

      {activeTab === 'guide' && (
        <div className="card">
          <div className="card-header"><h3 className="card-title">📖 Complete App Guide</h3></div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Smart PA is your AI-powered personal life management assistant. Here's how to use each feature:
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {appGuide.map((item, i) => (
              <div key={i} style={{ padding: '20px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '24px' }}>{item.icon}</span>
                  <h4 style={{ fontSize: '16px', fontWeight: 600 }}>{item.title}</h4>
                </div>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
