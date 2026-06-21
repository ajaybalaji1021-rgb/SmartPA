import { useState, useEffect } from 'react';
import { useUserStorage } from '../hooks/useUserStorage';
import PageActions from '../components/PageActions';
import { useFormNavigation } from '../hooks/useFormNavigation';
import { playAlarm, sendNotification, requestNotificationPermission } from '../services/notifications';
import CustomSelect from '../components/CustomSelect';

export default function Bills() {
  const [bills, setBills] = useUserStorage('smartpa_bills', []);
  const [lending, setLending] = useUserStorage('smartpa_lending', []);
  const [customAlarm] = useUserStorage('smartpa_custom_alarm', null);
  const [activeTab, setActiveTab] = useState('bills');
  const [showModal, setShowModal] = useState(false);
  const [showLendingModal, setShowLendingModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingLendingId, setEditingLendingId] = useState(null);
  const [form, setForm] = useState({ name: '', amount: '', dueDate: '', alarmTime: '09:00', recurring: 'Monthly', autoBudget: false });
  const [lendForm, setLendForm] = useState({ person: '', amount: '', date: new Date().toISOString().split('T')[0], type: 'lent', status: 'pending', notes: '' });
  useFormNavigation(showModal || showLendingModal);

  // Check for due bills on mount
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    bills.forEach(bill => {
      if (!bill.paid && bill.dueDate === today) {
        sendNotification(`🔔 Bill Due: ${bill.name}`, `₹${bill.amount.toLocaleString()} is due today!`);
      }
    });
  }, []);

  // Bill handlers
  const handleSubmit = (e) => {
    e.preventDefault();
    const entry = { ...form, amount: parseFloat(form.amount), id: editingId || Date.now(), paid: false };
    if (editingId) {
      setBills(prev => prev.map(b => b.id === editingId ? entry : b));
    } else {
      setBills(prev => [...prev, entry]);
    }
    setShowModal(false);
    setEditingId(null);
    setForm({ name: '', amount: '', dueDate: '', alarmTime: '09:00', recurring: 'Monthly', autoBudget: false });
  };

  const handleEdit = (bill) => {
    setForm({ name: bill.name, amount: String(bill.amount), dueDate: bill.dueDate, alarmTime: bill.alarmTime, recurring: bill.recurring, autoBudget: bill.autoBudget });
    setEditingId(bill.id);
    setShowModal(true);
  };

  const togglePaid = (id) => {
    setBills(prev => prev.map(b => b.id === id ? { ...b, paid: !b.paid } : b));
  };

  const handleDelete = (id) => {
    setBills(prev => prev.filter(b => b.id !== id));
  };

  const testAlarm = (bill) => {
    playAlarm(customAlarm);
    sendNotification(`🔔 ${bill.name}`, `₹${bill.amount.toLocaleString()} is due now!`);
  };

  // Lending handlers
  const handleLendSubmit = (e) => {
    e.preventDefault();
    const entry = { ...lendForm, amount: parseFloat(lendForm.amount), id: editingLendingId || Date.now() };
    if (editingLendingId) {
      setLending(prev => prev.map(l => l.id === editingLendingId ? entry : l));
    } else {
      setLending(prev => [...prev, entry]);
    }
    setShowLendingModal(false);
    setEditingLendingId(null);
    setLendForm({ person: '', amount: '', date: new Date().toISOString().split('T')[0], type: 'lent', status: 'pending', notes: '' });
  };

  const handleEditLending = (item) => {
    setLendForm({ person: item.person, amount: String(item.amount), date: item.date, type: item.type, status: item.status, notes: item.notes || '' });
    setEditingLendingId(item.id);
    setShowLendingModal(true);
  };

  const toggleLendingStatus = (id) => {
    setLending(prev => prev.map(l => l.id === id ? { ...l, status: l.status === 'pending' ? 'settled' : 'pending' } : l));
  };

  const deleteLending = (id) => {
    setLending(prev => prev.filter(l => l.id !== id));
  };

  const totalUpcoming = bills.filter(b => !b.paid).reduce((s, b) => s + b.amount, 0);
  const totalPaid = bills.filter(b => b.paid).reduce((s, b) => s + b.amount, 0);

  const totalLent = lending.filter(l => l.type === 'lent' && l.status === 'pending').reduce((s, l) => s + l.amount, 0);
  const totalBorrowed = lending.filter(l => l.type === 'borrowed' && l.status === 'pending').reduce((s, l) => s + l.amount, 0);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Bills & Payments</h1>
          <p className="page-subtitle">Track recurring bills, lending & borrowing</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions onClearAll={
            (activeTab === 'bills' && bills.length > 0) ? () => setBills([]) : 
            (activeTab === 'lending' && lending.length > 0) ? () => setLending([]) : undefined
          } />
        <button className="btn btn-primary btn-sm" onClick={() => {
          if (activeTab === 'bills') {
            setEditingId(null);
            setForm({ name: '', amount: '', dueDate: '', alarmTime: '09:00', recurring: 'Monthly', autoBudget: false });
            setShowModal(true);
          } else {
            setEditingLendingId(null);
            setLendForm({ person: '', amount: '', date: new Date().toISOString().split('T')[0], type: 'lent', status: 'pending', notes: '' });
            setShowLendingModal(true);
          }
        }}>
          + Add {activeTab === 'bills' ? 'Bill' : 'Record'}
        </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: '24px' }}>
        <button className={`tab ${activeTab === 'bills' ? 'active' : ''}`} onClick={() => setActiveTab('bills')}>📋 Bills</button>
        <button className={`tab ${activeTab === 'lending' ? 'active' : ''}`} onClick={() => setActiveTab('lending')}>🤝 Lending & Borrowing</button>
      </div>

      {/* ===== BILLS TAB ===== */}
      {activeTab === 'bills' && (
        <>
          {/* Summary */}
          <div className="grid-3" style={{ marginBottom: '24px' }}>
            <div className="stat-card">
              <div className="stat-icon orange">📋</div>
              <div className="stat-info">
                <h3>{bills.filter(b => !b.paid).length}</h3>
                <p>Unpaid Bills</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon red">💸</div>
              <div className="stat-info">
                <h3>₹{totalUpcoming.toLocaleString()}</h3>
                <p>Upcoming Amount</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">✅</div>
              <div className="stat-info">
                <h3>₹{totalPaid.toLocaleString()}</h3>
                <p>Paid This Month</p>
              </div>
            </div>
          </div>

          {/* Bills List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">All Bills</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {bills.map(bill => {
                const isOverdue = !bill.paid && new Date(bill.dueDate) < new Date();
                return (
                  <div key={bill.id} style={{
                    display: 'flex', alignItems: 'center', gap: '16px', padding: '16px',
                    background: 'var(--bg-input)', borderRadius: 'var(--radius-md)',
                    border: `1px solid ${isOverdue ? 'rgba(255,82,82,0.3)' : bill.paid ? 'rgba(0,230,118,0.2)' : 'var(--border-color)'}`,
                    opacity: bill.paid ? 0.7 : 1, transition: 'all 0.2s'
                  }}>
                    <button onClick={() => togglePaid(bill.id)} style={{
                      width: 24, height: 24, borderRadius: '50%', border: `2px solid ${bill.paid ? 'var(--accent-success)' : 'var(--text-muted)'}`,
                      background: bill.paid ? 'var(--accent-success)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontSize: '12px', flexShrink: 0
                    }}>
                      {bill.paid && '✓'}
                    </button>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '15px', textDecoration: bill.paid ? 'line-through' : 'none' }}>{bill.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
                        <span>📅 Due: {bill.dueDate}</span>
                        <span>⏰ Alarm: {bill.alarmTime}</span>
                        <span>🔁 {bill.recurring}</span>
                        {bill.autoBudget && <span className="badge badge-blue" style={{ fontSize: '10px', padding: '2px 6px' }}>Auto Budget</span>}
                      </div>
                    </div>

                    <span style={{ fontWeight: 700, fontSize: '16px', color: isOverdue ? 'var(--accent-danger)' : 'var(--text-primary)' }}>
                      ₹{bill.amount.toLocaleString()}
                    </span>

                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn-icon" onClick={() => testAlarm(bill)} title="Test Alarm">🔔</button>
                      <button className="btn-icon" onClick={() => handleEdit(bill)} title="Edit">✏️</button>
                      <button className="btn-icon" onClick={() => handleDelete(bill.id)} title="Delete" style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                    </div>
                  </div>
                );
              })}
              {bills.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 20px' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔔</div>
                  <h3 style={{ fontWeight: 600, marginBottom: '8px' }}>No bills added yet</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Add your recurring bills to get due date reminders and alarms</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ===== LENDING & BORROWING TAB ===== */}
      {activeTab === 'lending' && (
        <>
          {/* Summary */}
          <div className="grid-3" style={{ marginBottom: '24px' }}>
            <div className="stat-card">
              <div className="stat-icon green">📤</div>
              <div className="stat-info">
                <h3>₹{totalLent.toLocaleString()}</h3>
                <p>Money Lent Out</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon red">📥</div>
              <div className="stat-info">
                <h3>₹{totalBorrowed.toLocaleString()}</h3>
                <p>Money Borrowed</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon blue">💰</div>
              <div className="stat-info">
                <h3>₹{(totalLent - totalBorrowed).toLocaleString()}</h3>
                <p>Net Balance</p>
              </div>
            </div>
          </div>

          {/* Lending List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">All Records</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {lending.map(item => (
                <div key={item.id} style={{
                  display: 'flex', alignItems: 'center', gap: '16px', padding: '16px',
                  background: 'var(--bg-input)', borderRadius: 'var(--radius-md)',
                  border: `1px solid ${item.status === 'settled' ? 'rgba(0,230,118,0.2)' : item.type === 'lent' ? 'rgba(0,163,255,0.2)' : 'rgba(255,152,0,0.2)'}`,
                  opacity: item.status === 'settled' ? 0.65 : 1, transition: 'all 0.2s'
                }}>
                  <button onClick={() => toggleLendingStatus(item.id)} style={{
                    width: 24, height: 24, borderRadius: '50%',
                    border: `2px solid ${item.status === 'settled' ? 'var(--accent-success)' : 'var(--text-muted)'}`,
                    background: item.status === 'settled' ? 'var(--accent-success)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: '12px', flexShrink: 0
                  }}>
                    {item.status === 'settled' && '✓'}
                  </button>

                  <div style={{
                    width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '20px', flexShrink: 0,
                    background: item.type === 'lent' ? 'rgba(0,163,255,0.12)' : 'rgba(255,152,0,0.12)'
                  }}>
                    {item.type === 'lent' ? '📤' : '📥'}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '15px', textDecoration: item.status === 'settled' ? 'line-through' : 'none' }}>
                      {item.person}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <span>{item.type === 'lent' ? '🔺 Lent to' : '🔻 Borrowed from'}</span>
                      <span>📅 {item.date}</span>
                      <span className={`badge ${item.status === 'settled' ? 'badge-green' : 'badge-orange'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                        {item.status}
                      </span>
                    </div>
                    {item.notes && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>📝 {item.notes}</div>}
                  </div>

                  <span style={{ fontWeight: 700, fontSize: '16px', color: item.type === 'lent' ? 'var(--accent-primary)' : 'var(--accent-warning)' }}>
                    ₹{item.amount.toLocaleString()}
                  </span>

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button className="btn-icon" onClick={() => handleEditLending(item)} title="Edit">✏️</button>
                    <button className="btn-icon" onClick={() => deleteLending(item.id)} title="Delete" style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                  </div>
                </div>
              ))}
              {lending.length === 0 && (
                <div style={{ textAlign: 'center', padding: '48px 20px' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🤝</div>
                  <h3 style={{ fontWeight: 600, marginBottom: '8px' }}>No lending or borrowing records</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Track money you've lent to or borrowed from friends and family</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Add/Edit Bill Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Bill' : 'Add Bill'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Bill Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="e.g. Electricity Bill" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input type="number" className="form-input" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required min="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-input" value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Alarm Time</label>
                    <input type="time" className="form-input" value={form.alarmTime} onChange={e => setForm({...form, alarmTime: e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Frequency</label>
                    <CustomSelect
                      storageKey="smartpa_opt_billFrequency"
                      defaults={['Monthly', 'Weekly', 'Yearly', 'One-time']}
                      value={form.recurring}
                      onChange={e => setForm({...form, recurring: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px' }}>
                    <input type="checkbox" checked={form.autoBudget} onChange={e => setForm({...form, autoBudget: e.target.checked})}
                      style={{ width: 18, height: 18, accentColor: 'var(--accent-primary)' }} />
                    Auto-record in budget
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Add Bill'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Lending Modal */}
      {showLendingModal && (
        <div className="modal-overlay" onClick={() => setShowLendingModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingLendingId ? 'Edit Record' : 'Add Lending / Borrowing'}</h2>
              <button className="btn-icon" onClick={() => setShowLendingModal(false)}>✕</button>
            </div>
            <form onSubmit={handleLendSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Person Name</label>
                  <input type="text" className="form-input" value={lendForm.person} onChange={e => setLendForm({...lendForm, person: e.target.value})} required placeholder="Who did you lend to / borrow from?" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input type="number" className="form-input" value={lendForm.amount} onChange={e => setLendForm({...lendForm, amount: e.target.value})} required min="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" className="form-input" value={lendForm.date} onChange={e => setLendForm({...lendForm, date: e.target.value})} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={lendForm.type} onChange={e => setLendForm({...lendForm, type: e.target.value})}>
                      <option value="lent">I Lent Money</option>
                      <option value="borrowed">I Borrowed Money</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={lendForm.status} onChange={e => setLendForm({...lendForm, status: e.target.value})}>
                      <option value="pending">Pending</option>
                      <option value="settled">Settled</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <input type="text" className="form-input" value={lendForm.notes} onChange={e => setLendForm({...lendForm, notes: e.target.value})} placeholder="e.g. For movie tickets" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowLendingModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingLendingId ? 'Update' : 'Add Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
