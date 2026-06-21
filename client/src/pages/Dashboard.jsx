import { useState, useMemo } from 'react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useUserStorage } from '../hooks/useUserStorage';
import ThemeToggle from '../components/ThemeToggle';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 14px', boxShadow: 'var(--shadow-card)' }}>
      <p style={{ fontWeight: 600, marginBottom: '4px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontSize: '13px' }}>{p.name}: ₹{p.value?.toLocaleString()}</p>
      ))}
    </div>
  );
};

const CATEGORY_COLORS = {
  'Food & Dining': '#FF6384',
  'Transport': '#36A2EB',
  'Shopping': '#FFCE56',
  'Entertainment': '#4BC0C0',
  'Bills & Utilities': '#9966FF',
  'Healthcare': '#FF9F40',
  'Education': '#00E676',
  'Other': '#8884d8',
  'Income': '#00E676',
};

export default function Dashboard() {
  const [transactions] = useUserStorage('smartpa_transactions', []);
  const [budgets] = useUserStorage('smartpa_budgets', { monthly: { total: 0, spent: 0, categories: [] }, weekly: { total: 0, spent: 0, categories: [] } });
  const [bills] = useUserStorage('smartpa_bills', []);
  const [goals] = useUserStorage('smartpa_goals', []);
  const [tasks] = useUserStorage('smartpa_tasks', []);
  const [savingsGoals] = useUserStorage('smartpa_savings', []);

  // Computed stats from real data
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpenses;
  const tasksCompleted = tasks.filter(t => t.completed).length;
  const tasksTotal = tasks.length;

  // Budget calculations
  const budgetTotal = budgets?.monthly?.total || 0;
  const budgetSpent = budgets?.monthly?.spent || totalExpenses;
  const budgetPercent = budgetTotal > 0 ? Math.round((budgetSpent / budgetTotal) * 100) : 0;

  // Upcoming bills
  const upcomingBills = bills.filter(b => !b.paid).slice(0, 3);

  // Generate monthly trend from transactions
  const monthlyTrend = useMemo(() => {
    const monthMap = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    transactions.forEach(t => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(2)}`;
      if (!monthMap[key]) monthMap[key] = { month: label, income: 0, expenses: 0, sortKey: key };
      if (t.type === 'income') monthMap[key].income += t.amount;
      else monthMap[key].expenses += t.amount;
    });

    return Object.values(monthMap)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .slice(-6);
  }, [transactions]);

  // Category breakdown from transactions
  const categoryBreakdown = useMemo(() => {
    const catMap = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const cat = t.category || 'Other';
      if (!catMap[cat]) catMap[cat] = { name: cat, value: 0, color: CATEGORY_COLORS[cat] || '#8884d8' };
      catMap[cat].value += t.amount;
    });
    return Object.values(catMap).sort((a, b) => b.value - a.value);
  }, [transactions]);

  // AI Insights based on actual data
  const insights = useMemo(() => {
    const result = [];
    if (transactions.length === 0) return [{ icon: '💡', title: 'Get Started', text: 'Add your first transaction to see personalized financial insights here.' }];

    if (totalExpenses > totalIncome && totalIncome > 0) {
      result.push({ icon: '⚠️', title: 'Spending Alert', text: `Your expenses (₹${totalExpenses.toLocaleString()}) exceed your income (₹${totalIncome.toLocaleString()}). Consider reducing discretionary spending.` });
    } else if (totalIncome > 0) {
      const savingsRate = Math.round(((totalIncome - totalExpenses) / totalIncome) * 100);
      result.push({ icon: '📊', title: 'Savings Rate', text: `You're saving ${savingsRate}% of your income. ${savingsRate >= 20 ? 'Great job!' : 'Try to aim for at least 20%.'}` });
    }

    if (categoryBreakdown.length > 0) {
      const topCat = categoryBreakdown[0];
      const pct = totalExpenses > 0 ? Math.round((topCat.value / totalExpenses) * 100) : 0;
      result.push({ icon: '📊', title: 'Top Spending', text: `${topCat.name} is your biggest expense at ₹${topCat.value.toLocaleString()} (${pct}% of total).` });
    }

    if (goals.length > 0) {
      const activeGoals = goals.filter(g => g.currentAmount < g.targetAmount);
      if (activeGoals.length > 0) {
        const closest = activeGoals.reduce((a, b) => (b.currentAmount / b.targetAmount) > (a.currentAmount / a.targetAmount) ? b : a);
        const pct = Math.round((closest.currentAmount / closest.targetAmount) * 100);
        result.push({ icon: '🎯', title: 'Goal Progress', text: `"${closest.name}" is ${pct}% complete. Keep going!` });
      }
    }

    if (bills.filter(b => !b.paid).length > 0) {
      result.push({ icon: '🔔', title: 'Bills Pending', text: `You have ${bills.filter(b => !b.paid).length} unpaid bills totaling ₹${bills.filter(b => !b.paid).reduce((s, b) => s + b.amount, 0).toLocaleString()}.` });
    }

    if (result.length === 0) {
      result.push({ icon: '💡', title: 'Savings Tip', text: 'Setting up automatic transfers to savings on payday can boost your savings rate by 20%.' });
    }

    return result.slice(0, 4);
  }, [transactions, totalIncome, totalExpenses, categoryBreakdown, goals, bills]);

  const hasData = transactions.length > 0;

  // Savings calculations
  const savingsTotalTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
  const savingsTotalSaved = savingsGoals.reduce((s, g) => s + g.savedAmount, 0);
  const savingsProgress = savingsTotalTarget > 0 ? (savingsTotalSaved / savingsTotalTarget) * 100 : 0;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's your financial overview</p>
        </div>
        <ThemeToggle />
      </div>

      {/* Stat Cards */}
      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon green">💰</div>
          <div className="stat-info">
            <h3>₹{totalIncome.toLocaleString()}</h3>
            <p>Total Income</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">💸</div>
          <div className="stat-info">
            <h3>₹{totalExpenses.toLocaleString()}</h3>
            <p>Total Expenses</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">🏦</div>
          <div className="stat-info">
            <h3>₹{balance.toLocaleString()}</h3>
            <p>Current Balance</p>
            <div className={`trend ${balance >= 0 ? 'up' : 'down'}`}>{balance >= 0 ? 'Looking good!' : 'Expenses exceed income'}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">📊</div>
          <div className="stat-info">
            <h3>{budgetPercent > 0 ? `${budgetPercent}%` : '—'}</h3>
            <p>Budget Used</p>
            <div className={`trend ${budgetPercent > 80 ? 'down' : 'up'}`}>
              {budgetTotal > 0 ? `₹${(budgetTotal - budgetSpent).toLocaleString()} remaining` : 'Set up a budget'}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2" style={{ marginBottom: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Monthly Trend</h3>
            <span className="badge badge-blue">{monthlyTrend.length > 0 ? `${monthlyTrend.length} months` : 'No data'}</span>
          </div>
          {monthlyTrend.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer>
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00E676" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00E676" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF5252" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#FF5252" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={v => `₹${(v/1000)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="income" stroke="#00E676" fill="url(#incomeGrad)" strokeWidth={2} name="Income" />
                  <Area type="monotone" dataKey="expenses" stroke="#FF5252" fill="url(#expenseGrad)" strokeWidth={2} name="Expenses" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>📈</div>
              <p>Add transactions to see your monthly trend</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Spending by Category</h3>
            <span className="badge badge-purple">{categoryBreakdown.length > 0 ? 'Live data' : 'No data'}</span>
          </div>
          {categoryBreakdown.length > 0 ? (
            <div className="chart-container" style={{ display: 'flex', alignItems: 'center' }}>
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {categoryBreakdown.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {categoryBreakdown.map((cat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: cat.color, flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{cat.name}</span>
                    <span style={{ fontWeight: 600 }}>₹{cat.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>🍩</div>
              <p>Add expense transactions to see category breakdown</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {/* Upcoming Bills */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🔔 Upcoming Bills</h3>
          </div>
          {upcomingBills.length > 0 ? upcomingBills.map(bill => (
            <div key={bill.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '14px' }}>{bill.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Due: {bill.dueDate}</div>
              </div>
              <span style={{ fontWeight: 700, color: 'var(--accent-warning)' }}>₹{bill.amount.toLocaleString()}</span>
            </div>
          )) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No upcoming bills. Add bills to track due dates.
            </div>
          )}
        </div>

        {/* Goals Progress */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🎯 Goal Progress</h3>
          </div>
          {goals.length > 0 ? goals.slice(0, 3).map(goal => {
            const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);
            return (
              <div key={goal.id} style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                  <span style={{ fontWeight: 500 }}>{goal.name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{pct}%</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-bar-fill ${pct >= 80 ? 'success' : pct >= 50 ? '' : 'warning'}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          }) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No goals set. Visit Goals page to create one.
            </div>
          )}
        </div>

        {/* Quick Status */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">⚡ Quick Status</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                <span>📝 Tasks Completed</span>
                <span style={{ fontWeight: 600 }}>{tasksTotal > 0 ? `${tasksCompleted}/${tasksTotal}` : '—'}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill success" style={{ width: `${tasksTotal > 0 ? (tasksCompleted / tasksTotal) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                <span>💳 Transactions</span>
                <span style={{ fontWeight: 600 }}>{transactions.length} total</span>
              </div>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {bills.filter(b => !b.paid).length > 0 ? (
                <><span style={{ color: 'var(--accent-warning)' }}>⚠️</span> {bills.filter(b => !b.paid).length} unpaid bills pending</>
              ) : (
                <><span style={{ color: 'var(--accent-success)' }}>✅</span> All bills are paid</>
              )}
            </div>
          </div>
        </div>

        {/* Savings Progress */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🏦 Savings Progress</h3>
          </div>
          {savingsGoals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Saved</span>
                <span style={{ fontWeight: 700, color: 'var(--accent-success)' }}>₹{savingsTotalSaved.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Target</span>
                <span style={{ fontWeight: 600 }}>₹{savingsTotalTarget.toLocaleString()}</span>
              </div>
              <div className="progress-bar" style={{ height: '10px' }}>
                <div className={`progress-bar-fill ${savingsProgress >= 100 ? 'success' : savingsProgress >= 60 ? '' : 'warning'}`}
                  style={{ width: `${Math.min(savingsProgress, 100)}%` }} />
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
                {savingsProgress.toFixed(1)}% of target reached · {savingsGoals.length} goal{savingsGoals.length !== 1 ? 's' : ''}
              </div>
              {savingsGoals.slice(0, 2).map(g => {
                const pct = g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0;
                return (
                  <div key={g.id} style={{ fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 500 }}>{g.name}</span>
                      <span style={{ color: 'var(--text-muted)' }}>{pct}%</span>
                    </div>
                    <div className="progress-bar" style={{ height: '4px' }}>
                      <div className={`progress-bar-fill ${pct >= 80 ? 'success' : pct >= 50 ? '' : 'warning'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No savings goals yet. Visit Savings page to start.
            </div>
          )}
        </div>
      </div>

      {/* AI Insights + Recent Transactions */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">🤖 AI Financial Insights</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {insights.map((insight, i) => (
              <div key={i} style={{ padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', fontSize: '13px' }}>
                <div style={{ fontWeight: 600, marginBottom: '4px' }}>{insight.icon} {insight.title}</div>
                <div style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{insight.text}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">💳 Recent Transactions</h3>
          </div>
          {transactions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {transactions.slice(0, 6).map(t => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: t.type === 'income' ? 'rgba(0,230,118,0.15)' : 'rgba(255,82,82,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                      {t.type === 'income' ? '📥' : '📤'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '14px' }}>{t.description}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.category} • {t.date}</div>
                    </div>
                  </div>
                  <span style={{ fontWeight: 700, color: t.type === 'income' ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                    {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '30px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>💳</div>
              <p>No transactions yet. Add some to see them here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
