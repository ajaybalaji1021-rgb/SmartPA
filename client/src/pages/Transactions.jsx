import { useState, useRef } from 'react';
import PageActions from '../components/PageActions';
import { useUserStorage } from '../hooks/useUserStorage';
import { useFormNavigation } from '../hooks/useFormNavigation';
import { parseBankNotification, requestNotificationPermission, sendNotification } from '../services/notifications';
import { exportTransactions, parseCSV } from '../services/exportService';
import CustomSelect, { useCustomOptions } from '../components/CustomSelect';

const DEFAULT_CATEGORIES = ['Food & Dining', 'Transport', 'Shopping', 'Entertainment', 'Bills & Utilities', 'Healthcare', 'Education', 'Income', 'Other'];
const DEFAULT_PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash', 'Bank Transfer'];

export default function Transactions() {
  const [transactions, setTransactions] = useUserStorage('smartpa_transactions', []);
  const [showModal, setShowModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDate, setFilterDate] = useState('');
  const [smsText, setSmsText] = useState('');
  const [parsedSms, setParsedSms] = useState(null);
  const [notifEnabled, setNotifEnabled] = useState(typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const fileInputRef = useRef(null);
  const moreMenuRef = useRef(null);

  const [form, setForm] = useState({ amount: '', category: 'Food & Dining', description: '', paymentMethod: 'UPI', type: 'expense', date: new Date().toISOString().split('T')[0] });
  useFormNavigation(showModal || showBulkModal || showSmsModal);

  const filtered = transactions.filter(t => {
    if (filterCategory !== 'All' && t.category !== filterCategory) return false;
    if (filterDate && t.date !== filterDate) return false;
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const handleSubmit = (e, keepOpen = false) => {
    e.preventDefault();
    const entry = { ...form, amount: parseFloat(form.amount), id: editingId || Date.now(), merchant: form.description };
    if (editingId) {
      setTransactions(prev => prev.map(t => t.id === editingId ? entry : t));
      setShowModal(false);
      setEditingId(null);
    } else {
      setTransactions(prev => [entry, ...prev]);
      if (!keepOpen) setShowModal(false);
    }
    setForm({ amount: '', category: 'Food & Dining', description: '', paymentMethod: 'UPI', type: 'expense', date: new Date().toISOString().split('T')[0] });
    setEditingId(null);
  };

  const handleEdit = (t) => {
    setForm({ amount: String(t.amount), category: t.category, description: t.description, paymentMethod: t.paymentMethod, type: t.type, date: t.date });
    setEditingId(t.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear ALL transactions? This cannot be undone.')) {
      setTransactions([]);
    }
  };

  const handleSmsAnalyze = () => {
    const result = parseBankNotification(smsText);
    if (result) {
      setParsedSms(result);
    } else {
      setParsedSms({ error: 'Could not detect a bank transaction in this text.' });
    }
  };

  const handleSmsConfirm = () => {
    if (parsedSms && !parsedSms.error) {
      const entry = { id: Date.now(), ...parsedSms, paymentMethod: 'UPI' };
      setTransactions(prev => [entry, ...prev]);
      sendNotification('✅ Transaction Recorded', `₹${parsedSms.amount} ${parsedSms.type} recorded.`);
    }
    setShowSmsModal(false);
    setSmsText('');
    setParsedSms(null);
  };

  const handleCSVImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const imported = parseCSV(ev.target.result);
      if (imported.length > 0) {
        const withIds = imported.map((t, i) => ({ ...t, id: Date.now() + i, merchant: t.description }));
        setTransactions(prev => [...withIds, ...prev]);
        sendNotification('📊 Import Complete', `${imported.length} transactions imported.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotifEnabled(granted);
    if (granted) sendNotification('🔔 Notifications Enabled', 'You will now receive transaction alerts.');
  };

  // Voice-to-text using Web Speech API
  const startVoiceRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setForm(prev => ({ ...prev, description: prev.description ? prev.description + ' ' + transcript : transcript }));
    };

    recognition.start();
  };

  // Bulk add handler
  const handleBulkAdd = () => {
    const lines = bulkText.trim().split('\n').filter(l => l.trim());
    const newEntries = [];

    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 2) {
        const amount = parseFloat(parts[0]);
        const description = parts[1];
        const category = parts[2] || 'Other';
        const type = parts[3]?.toLowerCase() === 'income' ? 'income' : 'expense';
        const date = parts[4] || new Date().toISOString().split('T')[0];
        const paymentMethod = parts[5] || 'UPI';

        if (!isNaN(amount) && description) {
          newEntries.push({
            id: Date.now() + newEntries.length,
            amount,
            description,
            category: DEFAULT_CATEGORIES.includes(category) ? category : 'Other',
            type,
            date,
            paymentMethod,
            merchant: description
          });
        }
      }
    }

    if (newEntries.length > 0) {
      setTransactions(prev => [...newEntries, ...prev]);
      setShowBulkModal(false);
      setBulkText('');
    } else {
      alert('No valid entries found. Format: amount, description, category, type, date, method (one per line)');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Track all your income and expenses</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <PageActions 
            onClearAll={transactions.length > 0 ? () => setTransactions([]) : undefined}
            moreActions={[
              ...(notifEnabled ? [] : [{ label: '🔔 Enable Alerts', onClick: enableNotifications }]),
              { label: '📱 Detect SMS', onClick: () => setShowSmsModal(true) },
              { label: '📥 Import CSV', onClick: () => fileInputRef.current?.click() },
              { label: '📄 Export PDF', onClick: () => exportTransactions(transactions, 'pdf') },
              { label: '📊 Export Excel', onClick: () => exportTransactions(transactions, 'excel') },
              { label: '📋 Bulk Add', onClick: () => setShowBulkModal(true) }
            ]}
          />
          <input ref={fileInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleCSVImport} />

          <button className="btn btn-primary btn-sm" onClick={() => { setEditingId(null); setForm({ amount: '', category: 'Food & Dining', description: '', paymentMethod: 'UPI', type: 'expense', date: new Date().toISOString().split('T')[0] }); setShowModal(true); }}>+ Add</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon green">📥</div>
          <div className="stat-info"><h3>₹{totalIncome.toLocaleString()}</h3><p>Income</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">📤</div>
          <div className="stat-info"><h3>₹{totalExpense.toLocaleString()}</h3><p>Expenses</p></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">💰</div>
          <div className="stat-info"><h3>₹{(totalIncome - totalExpense).toLocaleString()}</h3><p>Net Balance</p></div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: '150px' }}>
            <label className="form-label">Category</label>
            <CustomSelect
              storageKey="smartpa_opt_categories"
              defaults={DEFAULT_CATEGORIES}
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              includeAll={true}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: '150px' }}>
            <label className="form-label">Date</label>
            <input type="date" className="form-input" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
          </div>
          {(filterCategory !== 'All' || filterDate) && (
            <button className="btn btn-secondary btn-sm" style={{ marginTop: '20px' }} onClick={() => { setFilterCategory('All'); setFilterDate(''); }}>Clear Filters</button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {transactions.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>💳</div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No transactions yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
            Start tracking your income and expenses. Click "+ Add" to record your first transaction, or use "More Actions" to import CSV or detect SMS.
          </p>
          <button className="btn btn-primary" onClick={() => { setEditingId(null); setForm({ amount: '', category: 'Food & Dining', description: '', paymentMethod: 'UPI', type: 'expense', date: new Date().toISOString().split('T')[0] }); setShowModal(true); }}>
            + Add Your First Transaction
          </button>
        </div>
      )}

      {/* Transaction Table - Desktop */}
      {transactions.length > 0 && (
        <div className="card hide-mobile">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td style={{ fontWeight: 500 }}>{t.description}</td>
                    <td><span className={`badge ${t.type === 'income' ? 'badge-green' : 'badge-blue'}`}>{t.category}</span></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{t.paymentMethod}</td>
                    <td className={t.type === 'income' ? 'amount-credit' : 'amount-debit'}>
                      {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button className="btn-icon" onClick={() => handleEdit(t)} title="Edit">✏️</button>
                        <button className="btn-icon" onClick={() => handleDelete(t.id)} title="Delete" style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No transactions match your filters</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Cards - Mobile */}
      {transactions.length > 0 && (
        <div className="show-mobile">
          {filtered.length === 0 && (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No transactions match your filters</div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filtered.map(t => (
              <div key={t.id} onClick={() => setSelectedTxn(t)} style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px',
                padding: '14px 16px', cursor: 'pointer', transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '18px', flexShrink: 0,
                    background: t.type === 'income' ? 'rgba(0,230,118,0.12)' : 'rgba(0,163,255,0.12)'
                  }}>
                    {t.type === 'income' ? '📥' : t.category === 'Food & Dining' ? '🍔' : t.category === 'Transport' ? '🚗' : t.category === 'Shopping' ? '🛍️' : t.category === 'Entertainment' ? '🎬' : t.category === 'Bills & Utilities' ? '💡' : t.category === 'Healthcare' ? '💊' : t.category === 'Education' ? '📚' : '💳'}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.description}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{t.date} · {t.paymentMethod}</div>
                  </div>
                </div>
                <div style={{
                  fontWeight: 700, fontSize: '15px', flexShrink: 0,
                  color: t.type === 'income' ? 'var(--accent-success)' : 'var(--accent-danger)'
                }}>
                  {t.type === 'income' ? '+' : '-'}₹{t.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction Detail Drawer - Mobile */}
      {selectedTxn && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          animation: 'fadeIn 0.2s ease'
        }} onClick={() => setSelectedTxn(null)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--bg-secondary)', borderRadius: '20px 20px 0 0',
            width: '100%', maxWidth: '500px', maxHeight: '80vh', overflowY: 'auto',
            animation: 'slideUp 0.3s ease', padding: '0'
          }}>
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px' }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--text-muted)', opacity: 0.4 }} />
            </div>
            <div style={{ padding: '0 20px 16px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  width: 52, height: 52, borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '24px',
                  background: selectedTxn.type === 'income' ? 'rgba(0,230,118,0.15)' : 'rgba(0,163,255,0.15)'
                }}>
                  {selectedTxn.type === 'income' ? '📥' : selectedTxn.category === 'Food & Dining' ? '🍔' : selectedTxn.category === 'Transport' ? '🚗' : selectedTxn.category === 'Shopping' ? '🛍️' : selectedTxn.category === 'Entertainment' ? '🎬' : selectedTxn.category === 'Bills & Utilities' ? '💡' : selectedTxn.category === 'Healthcare' ? '💊' : selectedTxn.category === 'Education' ? '📚' : '💳'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '17px' }}>{selectedTxn.description}</div>
                  <div style={{
                    fontWeight: 800, fontSize: '22px', marginTop: '4px',
                    color: selectedTxn.type === 'income' ? 'var(--accent-success)' : 'var(--accent-danger)'
                  }}>
                    {selectedTxn.type === 'income' ? '+' : '-'}₹{selectedTxn.amount.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
            <div style={{ padding: '16px 20px' }}>
              {[
                { label: 'Category', value: selectedTxn.category },
                { label: 'Date', value: selectedTxn.date },
                { label: 'Payment Method', value: selectedTxn.paymentMethod },
                { label: 'Type', value: selectedTxn.type === 'income' ? 'Income' : 'Expense' },
              ].map((item, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 0', borderBottom: i < 3 ? '1px solid var(--border-color)' : 'none'
                }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>{item.label}</span>
                  <span style={{ fontWeight: 500, fontSize: '14px' }}>{item.value}</span>
                </div>
              ))}
            </div>
            <div style={{ padding: '8px 20px 24px', display: 'flex', gap: '10px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => { handleEdit(selectedTxn); setSelectedTxn(null); }}>
                ✏️ Edit
              </button>
              <button className="btn btn-danger" style={{ flex: 1, background: 'rgba(255,82,82,0.15)' }} onClick={() => { handleDelete(selectedTxn.id); setSelectedTxn(null); }}>
                🗑️ Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Transaction' : 'Add Transaction'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount (₹)</label>
                    <input type="number" className="form-input" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required min="1" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input type="text" className="form-input" value={form.description} onChange={e => setForm({...form, description: e.target.value})} required placeholder="What was this for?" style={{ flex: 1 }} />
                    <button type="button" className={`btn ${isListening ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={startVoiceRecording}
                      title="Voice input"
                      style={{ padding: '8px 12px', flexShrink: 0, animation: isListening ? 'pulse 1s infinite' : 'none' }}>
                      🎤
                    </button>
                  </div>
                  {isListening && <div style={{ fontSize: '12px', color: 'var(--accent-primary)', marginTop: '4px' }}>🔴 Listening... speak now</div>}
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <CustomSelect
                      storageKey="smartpa_opt_categories"
                      defaults={DEFAULT_CATEGORIES}
                      value={form.category}
                      onChange={e => setForm({...form, category: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <CustomSelect
                      storageKey="smartpa_opt_paymentMethods"
                      defaults={DEFAULT_PAYMENT_METHODS}
                      value={form.paymentMethod}
                      onChange={e => setForm({...form, paymentMethod: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-input" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                {!editingId && (
                  <button type="button" className="btn btn-secondary" onClick={(e) => handleSubmit(e, true)}
                    style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}>
                    Add & Next ➕
                  </button>
                )}
                <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Add & Close'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SMS Parse Modal */}
      {showSmsModal && (
        <div className="modal-overlay" onClick={() => { setShowSmsModal(false); setParsedSms(null); setSmsText(''); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📱 Bank SMS Detection</h2>
              <button className="btn-icon" onClick={() => { setShowSmsModal(false); setParsedSms(null); setSmsText(''); }}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Paste a bank SMS or notification text below. Smart PA will automatically extract transaction details.
              </p>
              <div className="form-group">
                <label className="form-label">SMS / Notification Text</label>
                <textarea className="form-input" rows={4} value={smsText} onChange={e => setSmsText(e.target.value)}
                  placeholder='e.g. "Rs.500 debited from A/C XXXX1234 via UPI to Swiggy."' style={{ resize: 'vertical' }} />
              </div>
              <button className="btn btn-primary" onClick={handleSmsAnalyze} disabled={!smsText.trim()} style={{ marginBottom: '16px' }}>
                🔍 Analyze
              </button>

              {parsedSms && !parsedSms.error && (
                <div style={{ padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(0,230,118,0.2)' }}>
                  <h4 style={{ color: 'var(--accent-success)', marginBottom: '12px' }}>✅ Transaction Detected</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '14px' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Amount:</span> <strong>₹{parsedSms.amount.toLocaleString()}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Type:</span> <strong style={{ color: parsedSms.type === 'income' ? 'var(--accent-success)' : 'var(--accent-danger)' }}>{parsedSms.type}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Merchant:</span> <strong>{parsedSms.merchant}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Category:</span> <strong>{parsedSms.category}</strong></div>
                  </div>
                </div>
              )}
              {parsedSms?.error && (
                <div style={{ padding: '12px', background: 'rgba(255,82,82,0.1)', borderRadius: 'var(--radius-md)', color: 'var(--accent-danger)', fontSize: '13px' }}>
                  {parsedSms.error}
                </div>
              )}
            </div>
            {parsedSms && !parsedSms.error && (
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => { setShowSmsModal(false); setParsedSms(null); setSmsText(''); }}>Ignore</button>
                <button className="btn btn-primary" onClick={handleSmsConfirm}>✅ Record Transaction</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk Add Modal */}
      {showBulkModal && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📋 Bulk Add Transactions</h2>
              <button className="btn-icon" onClick={() => setShowBulkModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Add multiple transactions at once, one per line. Format:
              </p>
              <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontFamily: 'monospace', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.6 }}>
                amount, description, category, type, date, method<br/>
                <span style={{ color: 'var(--text-muted)' }}>Example:</span><br/>
                450, Swiggy order, Food & Dining, expense, 2026-03-11, UPI<br/>
                45000, Monthly salary, Income, income, 2026-03-10, Bank Transfer<br/>
                <span style={{ color: 'var(--text-muted)' }}>Only amount & description are required. Defaults: category=Other, type=expense, date=today, method=UPI</span>
              </div>
              <div className="form-group">
                <label className="form-label">Transactions (one per line)</label>
                <textarea className="form-input" rows={8} value={bulkText} onChange={e => setBulkText(e.target.value)}
                  placeholder="450, Swiggy order, Food & Dining, expense&#10;120, Uber ride, Transport, expense&#10;45000, Salary, Income, income"
                  style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: '13px' }} />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkAdd} disabled={!bulkText.trim()}>
                Add All Transactions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
