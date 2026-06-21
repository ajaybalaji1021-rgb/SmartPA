import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import PageActions from '../components/PageActions';
import { useUserStorage } from '../hooks/useUserStorage';
import { useFormNavigation } from '../hooks/useFormNavigation';
import { useCustomOptions } from '../components/CustomSelect';

const DEFAULT_CATEGORIES = ['Food & Dining', 'Transport', 'Shopping', 'Entertainment', 'Bills & Utilities', 'Healthcare', 'Education', 'Other'];

const emptyBudget = {
  monthly: { total: 0, spent: 0, period: 'monthly', categories: [] },
  weekly: { total: 0, spent: 0, period: 'weekly', categories: [] }
};

// Helper: get start of current week (Monday) and current month
function getPeriodRange(period) {
  const now = new Date();
  if (period === 'weekly') {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday = start
    const start = new Date(now);
    start.setDate(now.getDate() - diff);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }
  // monthly
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export default function Budget() {
  const [period, setPeriod] = useState('monthly');
  const [budget, setBudget] = useUserStorage('smartpa_budgets', emptyBudget);
  const [transactions] = useUserStorage('smartpa_transactions', []);
  const customCategories = useCustomOptions('smartpa_opt_categories', DEFAULT_CATEGORIES);
  // Filter out 'Income' since budgets track expenses only
  const budgetCategories = customCategories.filter(c => c !== 'Income');
  const [showModal, setShowModal] = useState(false);
  const [newBudget, setNewBudget] = useState({ total: '', categories: budgetCategories.map(c => ({ name: c, budget: '' })) });
  useFormNavigation(showModal);

  // Compute actual spend from transactions for the current period
  const current = useMemo(() => {
    const raw = (budget && budget[period]) ? budget[period] : emptyBudget[period];
    if (!raw || !raw.categories || raw.categories.length === 0) {
      return { total: 0, spent: 0, categories: [], period };
    }

    const { start, end } = getPeriodRange(period);

    // Filter expense transactions within the period
    const periodExpenses = (transactions || []).filter(t => {
      if (!t || t.type !== 'expense') return false;
      const d = new Date(t.date);
      return d >= start && d <= end;
    });

    // Compute spent per category
    const categories = raw.categories.map(cat => {
      const catSpent = periodExpenses
        .filter(t => t.category === cat.name)
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      return { ...cat, spent: catSpent };
    });

    const totalSpent = categories.reduce((sum, c) => sum + (c.spent || 0), 0);

    return { ...raw, categories, spent: totalSpent, total: raw.total || 0 };
  }, [budget, period, transactions]);

  const hasBudget = current.categories && current.categories.length > 0;
  const overSpent = hasBudget ? current.categories.filter(c => (c.spent || 0) > (c.budget || 0)) : [];
  const remaining = (current.total || 0) - (current.spent || 0);
  const usedPercent = current.total > 0 ? Math.round(((current.spent || 0) / current.total) * 100) : 0;

  const chartData = hasBudget ? current.categories.map(c => ({
    name: (c.name || '').split(' ')[0],
    Budget: c.budget || 0,
    Spent: c.spent || 0,
  })) : [];

  const handleCreateBudget = (e) => {
    e.preventDefault();
    const cats = newBudget.categories.filter(c => c.budget).map(c => ({ ...c, budget: parseFloat(c.budget), spent: 0 }));
    const total = parseFloat(newBudget.total) || cats.reduce((s, c) => s + c.budget, 0);
    setBudget(prev => {
      const safePrev = prev || emptyBudget;
      return {
        ...safePrev,
        [period]: { ...(safePrev[period] || {}), total, categories: cats, spent: 0, period }
      };
    });
    setShowModal(false);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Budget Planning</h1>
          <p className="page-subtitle">Manage your weekly and monthly budgets</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions onClearAll={hasBudget ? () => setBudget(emptyBudget) : undefined} />
          <button className="btn btn-primary btn-sm" onClick={() => {
            setNewBudget({ total: '', categories: budgetCategories.map(c => ({ name: c, budget: '' })) });
            setShowModal(true);
          }}>+ New Budget</button>
        </div>
      </div>

      {/* Period Tabs */}
      <div className="tabs" style={{ maxWidth: '300px' }}>
        <button className={`tab ${period === 'weekly' ? 'active' : ''}`} onClick={() => setPeriod('weekly')}>Weekly</button>
        <button className={`tab ${period === 'monthly' ? 'active' : ''}`} onClick={() => setPeriod('monthly')}>Monthly</button>
      </div>

      {!hasBudget ? (
        /* Empty Placeholder */
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No {period} budget set</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
            Create a budget to track your spending across categories and stay on top of your finances.
          </p>
          <button className="btn btn-primary" onClick={() => {
            setNewBudget({ total: '', categories: budgetCategories.map(c => ({ name: c, budget: '' })) });
            setShowModal(true);
          }}>+ Create {period === 'weekly' ? 'Weekly' : 'Monthly'} Budget</button>
        </div>
      ) : (
        <>
          {/* Overview Cards */}
          <div className="grid-3" style={{ marginBottom: '24px' }}>
            <div className="stat-card">
              <div className="stat-icon blue">📋</div>
              <div className="stat-info">
                <h3>₹{current.total.toLocaleString()}</h3>
                <p>Total Budget</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon orange">💸</div>
              <div className="stat-info">
                <h3>₹{current.spent.toLocaleString()}</h3>
                <p>Total Spent</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: remaining >= 0 ? 'rgba(0,230,118,0.15)' : 'rgba(255,82,82,0.15)', color: remaining >= 0 ? '#00E676' : '#FF5252' }}>
                {remaining >= 0 ? '✅' : '⚠️'}
              </div>
              <div className="stat-info">
                <h3 style={{ color: remaining >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>₹{Math.abs(remaining).toLocaleString()}</h3>
                <p>{remaining >= 0 ? 'Remaining' : 'Over Budget'}</p>
              </div>
            </div>
          </div>

          {/* Overall Progress */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header">
              <h3 className="card-title">Overall Budget Progress</h3>
              <span className={`badge ${usedPercent > 90 ? 'badge-red' : usedPercent > 70 ? 'badge-orange' : 'badge-green'}`}>{usedPercent}% used</span>
            </div>
            <div className="progress-bar" style={{ height: '12px' }}>
              <div className={`progress-bar-fill ${usedPercent > 90 ? 'danger' : usedPercent > 70 ? 'warning' : 'success'}`} style={{ width: `${Math.min(usedPercent, 100)}%` }} />
            </div>

            {overSpent.length > 0 && (
              <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,82,82,0.1)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,82,82,0.2)' }}>
                <div style={{ fontWeight: 600, color: 'var(--accent-danger)', marginBottom: '8px' }}>⚠️ Budget Exceeded in:</div>
                {overSpent.map(c => (
                  <div key={c.name} style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    • {c.name}: ₹{c.spent.toLocaleString()} / ₹{c.budget.toLocaleString()} (exceeded by ₹{(c.spent - c.budget).toLocaleString()})
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid-2">
            {/* Category Budgets */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Category Budgets</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {current.categories.map(cat => {
                  const pct = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                  const isOver = cat.spent > cat.budget;
                  return (
                    <div key={cat.name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: 500 }}>{cat.name}</span>
                        <span style={{ color: isOver ? 'var(--accent-danger)' : 'var(--text-muted)' }}>
                          ₹{cat.spent.toLocaleString()} / ₹{cat.budget.toLocaleString()}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div className={`progress-bar-fill ${isOver ? 'danger' : pct > 75 ? 'warning' : 'success'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chart */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Budget vs Spending</h3>
              </div>
              <div className="chart-container">
                <ResponsiveContainer>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} tickFormatter={v => `₹${(v/1000)}k`} />
                    <Tooltip formatter={v => `₹${v.toLocaleString()}`} contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
                    <Bar dataKey="Budget" fill="#00A3FF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Spent" fill="#FF5252" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* New Budget Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create {period === 'weekly' ? 'Weekly' : 'Monthly'} Budget</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateBudget}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Total Budget (₹)</label>
                  <input type="number" className="form-input" value={newBudget.total} onChange={e => setNewBudget({...newBudget, total: e.target.value})} placeholder="Leave empty to auto-sum categories" />
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-secondary)' }}>Category Budgets</div>
                {newBudget.categories.map((cat, i) => (
                  <div key={cat.name} className="form-row" style={{ marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', fontSize: '14px' }}>{cat.name}</div>
                    <input type="number" className="form-input" placeholder="₹0"
                      value={cat.budget} onChange={e => {
                        const cats = [...newBudget.categories];
                        cats[i] = { ...cats[i], budget: e.target.value };
                        setNewBudget({ ...newBudget, categories: cats });
                      }} />
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Budget</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
