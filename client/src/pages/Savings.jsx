import { useState, useMemo } from 'react';
import { useUserStorage } from '../hooks/useUserStorage';
import { useFormNavigation } from '../hooks/useFormNavigation';
import PageActions from '../components/PageActions';

export default function Savings() {
  const [savingsGoals, setSavingsGoals] = useUserStorage('smartpa_savings', []);
  const [showModal, setShowModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [contributeGoalId, setContributeGoalId] = useState(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributeNote, setContributeNote] = useState('');
  const [form, setForm] = useState({
    name: '', targetAmount: '', savedAmount: '', deadline: '', category: 'General', notes: ''
  });
  useFormNavigation(showModal || showContributeModal);

  const CATEGORIES = ['General', 'Emergency Fund', 'Vacation', 'Education', 'Home', 'Car', 'Wedding', 'Retirement', 'Gadget', 'Other'];

  const stats = useMemo(() => {
    let totalTarget = 0, totalSaved = 0, completed = 0;
    savingsGoals.forEach(g => {
      totalTarget += g.targetAmount;
      totalSaved += g.savedAmount;
      if (g.savedAmount >= g.targetAmount) completed++;
    });
    const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
    return { totalTarget, totalSaved, overallProgress, completed, active: savingsGoals.length - completed };
  }, [savingsGoals]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const entry = {
      ...form,
      id: editingId || Date.now(),
      targetAmount: parseFloat(form.targetAmount),
      savedAmount: parseFloat(form.savedAmount || '0'),
      contributions: editingId
        ? (savingsGoals.find(g => g.id === editingId)?.contributions || [])
        : (parseFloat(form.savedAmount || '0') > 0
          ? [{ amount: parseFloat(form.savedAmount || '0'), date: new Date().toISOString().split('T')[0], note: 'Initial deposit' }]
          : []),
      createdAt: editingId ? (savingsGoals.find(g => g.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
    };
    if (editingId) {
      setSavingsGoals(prev => prev.map(g => g.id === editingId ? entry : g));
    } else {
      setSavingsGoals(prev => [...prev, entry]);
    }
    setShowModal(false);
    setEditingId(null);
    setForm({ name: '', targetAmount: '', savedAmount: '', deadline: '', category: 'General', notes: '' });
  };

  const handleEdit = (goal) => {
    setForm({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      savedAmount: String(goal.savedAmount),
      deadline: goal.deadline || '',
      category: goal.category || 'General',
      notes: goal.notes || ''
    });
    setEditingId(goal.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this savings goal?')) {
      setSavingsGoals(prev => prev.filter(g => g.id !== id));
    }
  };

  const openContribute = (goalId) => {
    setContributeGoalId(goalId);
    setContributeAmount('');
    setContributeNote('');
    setShowContributeModal(true);
  };

  const handleContribute = (e) => {
    e.preventDefault();
    const amount = parseFloat(contributeAmount);
    if (isNaN(amount) || amount <= 0) return;
    setSavingsGoals(prev => prev.map(g => {
      if (g.id !== contributeGoalId) return g;
      return {
        ...g,
        savedAmount: g.savedAmount + amount,
        contributions: [...(g.contributions || []), {
          amount,
          date: new Date().toISOString().split('T')[0],
          note: contributeNote || 'Contribution'
        }]
      };
    }));
    setShowContributeModal(false);
  };

  const getProgressColor = (pct) => {
    if (pct >= 100) return 'success';
    if (pct >= 60) return '';
    if (pct >= 30) return 'warning';
    return 'danger';
  };

  const getCategoryEmoji = (cat) => {
    const map = {
      'General': '💰', 'Emergency Fund': '🛡️', 'Vacation': '✈️', 'Education': '📚',
      'Home': '🏠', 'Car': '🚗', 'Wedding': '💒', 'Retirement': '🏖️', 'Gadget': '📱', 'Other': '📦'
    };
    return map[cat] || '💰';
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Savings</h1>
          <p className="page-subtitle">Track your savings goals and build your future</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions onClearAll={savingsGoals.length > 0 ? () => setSavingsGoals([]) : undefined} />
          <button className="btn btn-primary btn-sm" onClick={() => {
          setEditingId(null);
          setForm({ name: '', targetAmount: '', savedAmount: '', deadline: '', category: 'General', notes: '' });
          setShowModal(true);
        }}>
          + New Goal
        </button>
        </div>
      </div>

      {savingsGoals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏦</div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No savings goals yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px', maxWidth: '420px', margin: '0 auto 24px' }}>
            Set a savings target, track your progress, and build healthy financial habits. Start by creating your first goal.
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Your First Goal</button>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid-4" style={{ marginBottom: '24px' }}>
            <div className="stat-card">
              <div className="stat-icon blue">🎯</div>
              <div className="stat-info">
                <h3>₹{stats.totalTarget.toLocaleString()}</h3>
                <p>Total Target</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">💰</div>
              <div className="stat-info">
                <h3>₹{stats.totalSaved.toLocaleString()}</h3>
                <p>Total Saved</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon orange">📊</div>
              <div className="stat-info">
                <h3>{stats.overallProgress.toFixed(1)}%</h3>
                <p>Overall Progress</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon purple">🏆</div>
              <div className="stat-info">
                <h3>{stats.completed} / {savingsGoals.length}</h3>
                <p>Goals Completed</p>
              </div>
            </div>
          </div>

          {/* Overall Progress Bar */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>Overall Savings Progress</span>
              <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                ₹{stats.totalSaved.toLocaleString()} / ₹{stats.totalTarget.toLocaleString()}
              </span>
            </div>
            <div className="progress-bar" style={{ height: '12px' }}>
              <div className={`progress-bar-fill ${getProgressColor(stats.overallProgress)}`}
                style={{ width: `${Math.min(stats.overallProgress, 100)}%` }} />
            </div>
          </div>

          {/* Savings Goals Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {savingsGoals.map(goal => {
              const pct = goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;
              const remaining = goal.targetAmount - goal.savedAmount;
              const isComplete = pct >= 100;
              const daysLeft = goal.deadline ? Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24)) : null;

              return (
                <div key={goal.id} className="card" style={{
                  position: 'relative',
                  borderColor: isComplete ? 'rgba(0,230,118,0.3)' : 'var(--border-color)',
                  background: isComplete ? 'linear-gradient(135deg, var(--bg-card), rgba(0,230,118,0.05))' : 'var(--bg-card)',
                }}>
                  {isComplete && (
                    <div style={{
                      position: 'absolute', top: 12, right: 12,
                      background: 'rgba(0,230,118,0.15)', color: 'var(--accent-success)',
                      padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 700,
                    }}>✅ COMPLETED</div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 'var(--radius-md)',
                      background: 'rgba(0,163,255,0.12)', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', fontSize: '22px', flexShrink: 0,
                    }}>
                      {getCategoryEmoji(goal.category)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {goal.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {goal.category}
                        {daysLeft !== null && (
                          <span style={{ color: daysLeft <= 30 ? 'var(--accent-warning)' : 'var(--text-muted)' }}>
                            {' · '}{daysLeft > 0 ? `${daysLeft} days left` : 'Deadline passed'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Amount Info */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Target</div>
                      <div style={{ fontWeight: 700, fontSize: '16px' }}>₹{goal.targetAmount.toLocaleString()}</div>
                    </div>
                    <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Saved</div>
                      <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--accent-success)' }}>₹{goal.savedAmount.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Progress */}
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{pct.toFixed(1)}% completed</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {remaining > 0 ? `₹${remaining.toLocaleString()} remaining` : 'Goal reached! 🎉'}
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div className={`progress-bar-fill ${getProgressColor(pct)}`}
                        style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                  </div>

                  {/* Recent Contributions */}
                  {goal.contributions && goal.contributions.length > 0 && (
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Recent Contributions</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {goal.contributions.slice(-3).reverse().map((c, i) => (
                          <div key={i} style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                            fontSize: '12px', padding: '4px 8px', borderRadius: 'var(--radius-sm)',
                            background: 'rgba(0,230,118,0.05)',
                          }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{c.note} · {c.date}</span>
                            <span style={{ color: 'var(--accent-success)', fontWeight: 600 }}>+₹{c.amount.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {goal.notes && (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', fontStyle: 'italic' }}>
                      💡 {goal.notes}
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {!isComplete && (
                      <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => openContribute(goal.id)}>
                        + Add Savings
                      </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(goal)}>✏️</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleDelete(goal.id)} style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add/Edit Goal Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Savings Goal' : 'New Savings Goal'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Goal Name</label>
                  <input type="text" className="form-input" value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})} required
                    placeholder="e.g. Emergency Fund, Dream Vacation, New Laptop" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Target Amount (₹)</label>
                    <input type="number" className="form-input" value={form.targetAmount}
                      onChange={e => setForm({...form, targetAmount: e.target.value})} required min="1" step="1"
                      placeholder="50000" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Already Saved (₹)</label>
                    <input type="number" className="form-input" value={form.savedAmount}
                      onChange={e => setForm({...form, savedAmount: e.target.value})} min="0" step="1"
                      placeholder="0" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category}
                      onChange={e => setForm({...form, category: e.target.value})}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Deadline (optional)</label>
                    <input type="date" className="form-input" value={form.deadline}
                      onChange={e => setForm({...form, deadline: e.target.value})} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <input type="text" className="form-input" value={form.notes}
                    onChange={e => setForm({...form, notes: e.target.value})}
                    placeholder="e.g. Monthly SIP of ₹5000" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update Goal' : 'Create Goal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {showContributeModal && (
        <div className="modal-overlay" onClick={() => setShowContributeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h2>💰 Add to Savings</h2>
              <button className="btn-icon" onClick={() => setShowContributeModal(false)}>✕</button>
            </div>
            <form onSubmit={handleContribute}>
              <div className="modal-body">
                <div style={{
                  background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: '14px',
                  marginBottom: '16px', fontSize: '14px'
                }}>
                  <span style={{ color: 'var(--text-muted)' }}>Adding to: </span>
                  <strong>{savingsGoals.find(g => g.id === contributeGoalId)?.name}</strong>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (₹)</label>
                  <input type="number" className="form-input" value={contributeAmount}
                    onChange={e => setContributeAmount(e.target.value)} required min="1" step="1"
                    placeholder="Enter amount to save" autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">Note (optional)</label>
                  <input type="text" className="form-input" value={contributeNote}
                    onChange={e => setContributeNote(e.target.value)}
                    placeholder="e.g. This month's SIP, Bonus contribution" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowContributeModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">💰 Save Amount</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
