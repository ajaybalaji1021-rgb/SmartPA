import { useState, useMemo, useEffect, useCallback } from 'react';
import { useUserStorage } from '../hooks/useUserStorage';
import { useFormNavigation } from '../hooks/useFormNavigation';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import CustomSelect from '../components/CustomSelect';
import PageActions from '../components/PageActions';

const COLORS = ['#00A3FF', '#00E676', '#FF6384', '#FFCE56', '#9966FF', '#FF9F40', '#4BC0C0', '#FF5252', '#36A2EB', '#8884d8'];
const API_URL = import.meta.env.VITE_API_URL || '';

export default function Investments() {
  const [investments, setInvestments] = useUserStorage('smartpa_investments', []);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '', buyPrice: '', quantity: '', buyDate: new Date().toISOString().split('T')[0],
    currentPrice: '', type: 'Stock', symbol: '', notes: ''
  });
  useFormNavigation(showModal);

  // Live prices state: { SYMBOL: { price, currency, name, loading, error } }
  const [livePrices, setLivePrices] = useState({});
  const [pricesLoading, setPricesLoading] = useState(false);
  const [lastFetched, setLastFetched] = useState(null);

  const DEFAULT_INVESTMENT_TYPES = ['Stock', 'Mutual Fund', 'ETF', 'Crypto', 'Gold', 'Fixed Deposit', 'Bond', 'Other'];

  // Get the effective current price for an investment (live or stored)
  const getPrice = useCallback((inv) => {
    if (inv.symbol) {
      const live = livePrices[inv.symbol.toUpperCase()];
      if (live && live.price && !live.error) return live.price;
    }
    return inv.currentPrice;
  }, [livePrices]);

  // Fetch live prices for all investments that have symbols
  const fetchLivePrices = useCallback(async () => {
    const symbols = [...new Set(
      investments.filter(inv => inv.symbol && inv.symbol.trim()).map(inv => inv.symbol.toUpperCase().trim())
    )];
    if (symbols.length === 0) return;

    setPricesLoading(true);
    // Set loading state for each symbol
    setLivePrices(prev => {
      const next = { ...prev };
      symbols.forEach(s => { next[s] = { ...next[s], loading: true, error: null }; });
      return next;
    });

    try {
      const resp = await fetch(`${API_URL}/api/investment/prices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols }),
      });
      if (!resp.ok) throw new Error('API request failed');
      const data = await resp.json();

      setLivePrices(prev => {
        const next = { ...prev };
        symbols.forEach(s => {
          const result = data.prices?.[s];
          if (result && result.price && !result.error) {
            next[s] = { price: result.price, currency: result.currency, name: result.name, loading: false, error: null };
          } else {
            next[s] = { ...next[s], loading: false, error: 'Price unavailable' };
          }
        });
        return next;
      });
      setLastFetched(new Date());
    } catch (e) {
      console.error('Batch price fetch failed:', e);
      setLivePrices(prev => {
        const next = { ...prev };
        symbols.forEach(s => { next[s] = { ...next[s], loading: false, error: 'Network error' }; });
        return next;
      });
    }
    setPricesLoading(false);
  }, [investments]);

  // Fetch prices on mount and when investments change
  useEffect(() => {
    fetchLivePrices();
  }, [investments.length]); // Only refetch when count changes, not on every edit

  // Calculations using live prices
  const stats = useMemo(() => {
    let totalInvested = 0, currentValue = 0;
    let bestPerformer = null, worstPerformer = null;

    investments.forEach(inv => {
      const invested = inv.buyPrice * inv.quantity;
      const price = getPrice(inv);
      const current = price * inv.quantity;
      const plPct = invested > 0 ? ((current - invested) / invested) * 100 : 0;

      totalInvested += invested;
      currentValue += current;

      if (!bestPerformer || plPct > bestPerformer.plPct) bestPerformer = { ...inv, plPct };
      if (!worstPerformer || plPct < worstPerformer.plPct) worstPerformer = { ...inv, plPct };
    });

    const totalPL = currentValue - totalInvested;
    const totalPLPct = totalInvested > 0 ? ((totalPL) / totalInvested) * 100 : 0;

    return { totalInvested, currentValue, totalPL, totalPLPct, bestPerformer, worstPerformer };
  }, [investments, livePrices, getPrice]);

  // Allocation pie chart
  const allocationData = useMemo(() => {
    const typeMap = {};
    investments.forEach(inv => {
      const price = getPrice(inv);
      const val = price * inv.quantity;
      const t = inv.type || 'Other';
      if (!typeMap[t]) typeMap[t] = { name: t, value: 0 };
      typeMap[t].value += val;
    });
    return Object.values(typeMap);
  }, [investments, livePrices, getPrice]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const entry = {
      ...form,
      id: editingId || Date.now(),
      buyPrice: parseFloat(form.buyPrice),
      quantity: parseFloat(form.quantity),
      currentPrice: parseFloat(form.currentPrice || form.buyPrice),
      symbol: form.symbol.trim().toUpperCase() || '',
    };
    if (editingId) {
      setInvestments(prev => prev.map(i => i.id === editingId ? entry : i));
    } else {
      setInvestments(prev => [...prev, entry]);
    }
    setShowModal(false);
    setEditingId(null);
    setForm({ name: '', buyPrice: '', quantity: '', buyDate: new Date().toISOString().split('T')[0], currentPrice: '', type: 'Stock', symbol: '', notes: '' });
  };

  const handleEdit = (inv) => {
    setForm({
      name: inv.name, buyPrice: String(inv.buyPrice), quantity: String(inv.quantity),
      buyDate: inv.buyDate, currentPrice: String(inv.currentPrice), type: inv.type,
      symbol: inv.symbol || '', notes: inv.notes || ''
    });
    setEditingId(inv.id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this investment?')) {
      setInvestments(prev => prev.filter(i => i.id !== id));
    }
  };

  const updatePrice = (id, newPrice) => {
    const price = parseFloat(newPrice);
    if (!isNaN(price) && price > 0) {
      setInvestments(prev => prev.map(i => i.id === id ? { ...i, currentPrice: price } : i));
    }
  };

  // Price display helper
  const PriceDisplay = ({ inv, showLabel = false }) => {
    const symbol = inv.symbol?.toUpperCase();
    const live = symbol ? livePrices[symbol] : null;
    const price = getPrice(inv);

    if (live?.loading) {
      return (
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 12, height: 12, border: '2px solid var(--border-color)', borderTop: '2px solid var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', display: 'inline-block' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Fetching...</span>
        </span>
      );
    }

    if (live?.error && symbol) {
      return (
        <span style={{ display: 'flex', flexDirection: 'column' }}>
          <span>₹{price.toLocaleString()}</span>
          <span style={{ fontSize: '10px', color: 'var(--accent-warning)' }}>⚠ Manual price</span>
        </span>
      );
    }

    if (live?.price && symbol) {
      return (
        <span style={{ display: 'flex', flexDirection: 'column' }}>
          <span>₹{price.toLocaleString()}</span>
          {showLabel && (
            <span style={{ fontSize: '10px', color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '3px' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }} />
              Live
            </span>
          )}
        </span>
      );
    }

    return <span>₹{price.toLocaleString()}</span>;
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Investment Portfolio</h1>
          <p className="page-subtitle">Track your stocks, mutual funds, and other investments</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions onClearAll={investments.length > 0 ? () => setInvestments([]) : undefined} />
          {investments.some(inv => inv.symbol) && (
            <button className="btn btn-secondary btn-sm" onClick={fetchLivePrices} disabled={pricesLoading}
              title="Refresh live prices">
              {pricesLoading ? '⏳' : '🔄'} {pricesLoading ? 'Updating...' : 'Refresh Prices'}
            </button>
          )}
          <button className="btn btn-primary btn-sm" onClick={() => {
            setEditingId(null);
            setForm({ name: '', buyPrice: '', quantity: '', buyDate: new Date().toISOString().split('T')[0], currentPrice: '', type: 'Stock', symbol: '', notes: '' });
            setShowModal(true);
          }}>
            + Add Investment
          </button>
        </div>
      </div>

      {lastFetched && investments.some(inv => inv.symbol) && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: pricesLoading ? 'var(--accent-warning)' : 'var(--accent-success)', display: 'inline-block' }} />
          Live prices last updated: {lastFetched.toLocaleTimeString()}
        </div>
      )}

      {investments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📈</div>
          <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No investments tracked yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px', maxWidth: '420px', margin: '0 auto 24px' }}>
            Add your stocks, mutual funds, crypto, or other investments to track real-time profit/loss and portfolio performance.
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Your First Investment</button>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid-4" style={{ marginBottom: '24px' }}>
            <div className="stat-card">
              <div className="stat-icon blue">💼</div>
              <div className="stat-info">
                <h3>₹{stats.totalInvested.toLocaleString()}</h3>
                <p>Total Invested</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon purple">📊</div>
              <div className="stat-info">
                <h3>₹{stats.currentValue.toLocaleString()}</h3>
                <p>Current Value</p>
              </div>
            </div>
            <div className="stat-card">
              <div className={`stat-icon ${stats.totalPL >= 0 ? 'green' : 'red'}`}>
                {stats.totalPL >= 0 ? '📈' : '📉'}
              </div>
              <div className="stat-info">
                <h3 style={{ color: stats.totalPL >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                  {stats.totalPL >= 0 ? '+' : ''}₹{stats.totalPL.toLocaleString()}
                </h3>
                <p>Total P/L ({stats.totalPLPct >= 0 ? '+' : ''}{stats.totalPLPct.toFixed(1)}%)</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green">🏆</div>
              <div className="stat-info">
                <h3 style={{ fontSize: '16px' }}>{stats.bestPerformer?.name || '—'}</h3>
                <p>Best Performer {stats.bestPerformer ? `(${stats.bestPerformer.plPct >= 0 ? '+' : ''}${stats.bestPerformer.plPct.toFixed(1)}%)` : ''}</p>
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: '24px' }}>
            {/* Portfolio Allocation */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">📊 Portfolio Allocation</h3>
              </div>
              {allocationData.length > 0 ? (
                <div className="chart-container" style={{ display: 'flex', alignItems: 'center' }}>
                  <ResponsiveContainer width="50%" height={200}>
                    <PieChart>
                      <Pie data={allocationData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                        {allocationData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {allocationData.map((item, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{item.name}</span>
                        <span style={{ fontWeight: 600 }}>₹{item.value.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Quick Price Update / Live Prices */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">⚡ Live Prices</h3>
                {pricesLoading && <span className="badge badge-orange" style={{ fontSize: '10px' }}>Updating...</span>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {investments.slice(0, 6).map(inv => {
                  const symbol = inv.symbol?.toUpperCase();
                  const live = symbol ? livePrices[symbol] : null;
                  const price = getPrice(inv);
                  const pl = price - inv.buyPrice;
                  const plPct = inv.buyPrice > 0 ? ((pl) / inv.buyPrice) * 100 : 0;

                  return (
                    <div key={inv.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.name}</div>
                        {symbol && (
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{symbol}</div>
                        )}
                      </div>
                      {symbol && live && !live.loading && !live.error ? (
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 600 }}>₹{price.toLocaleString()}</div>
                          <div style={{ fontSize: '10px', color: pl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                            {pl >= 0 ? '+' : ''}{plPct.toFixed(1)}%
                          </div>
                        </div>
                      ) : symbol && live?.loading ? (
                        <span style={{ width: 14, height: 14, border: '2px solid var(--border-color)', borderTop: '2px solid var(--accent-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite', display: 'inline-block' }} />
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>₹</span>
                          <input type="number" className="form-input"
                            value={inv.currentPrice}
                            onChange={e => updatePrice(inv.id, e.target.value)}
                            style={{ width: '90px', padding: '5px 8px', fontSize: '12px' }} />
                        </div>
                      )}
                    </div>
                  );
                })}
                {investments.some(inv => !inv.symbol) && (
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '8px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', marginTop: '4px' }}>
                    💡 Add a symbol (e.g. RELIANCE.NS) to enable live price tracking
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Investments List */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">All Investments</h3>
              <span className="badge badge-blue">{investments.length} holdings</span>
            </div>

            {/* Desktop Table */}
            <div className="hide-mobile">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Asset</th>
                      <th>Type</th>
                      <th>Qty</th>
                      <th>Buy Price</th>
                      <th>Current Price</th>
                      <th>Invested</th>
                      <th>Current Val</th>
                      <th>P/L</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.map(inv => {
                      const price = getPrice(inv);
                      const invested = inv.buyPrice * inv.quantity;
                      const current = price * inv.quantity;
                      const pl = current - invested;
                      const plPct = invested > 0 ? ((pl) / invested) * 100 : 0;
                      return (
                        <tr key={inv.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{inv.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              {inv.symbol && <span style={{ fontFamily: 'monospace', color: 'var(--accent-primary)' }}>{inv.symbol}</span>}
                              {inv.symbol && ' · '}
                              {inv.buyDate}
                            </div>
                          </td>
                          <td><span className="badge badge-blue" style={{ fontSize: '10px' }}>{inv.type}</span></td>
                          <td>{inv.quantity}</td>
                          <td>₹{inv.buyPrice.toLocaleString()}</td>
                          <td><PriceDisplay inv={inv} showLabel={true} /></td>
                          <td>₹{invested.toLocaleString()}</td>
                          <td>₹{current.toLocaleString()}</td>
                          <td>
                            <div style={{ color: pl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', fontWeight: 600 }}>
                              {pl >= 0 ? '+' : ''}₹{pl.toLocaleString()}
                              <div style={{ fontSize: '11px', fontWeight: 400 }}>({plPct >= 0 ? '+' : ''}{plPct.toFixed(1)}%)</div>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button className="btn-icon" onClick={() => handleEdit(inv)}>✏️</button>
                              <button className="btn-icon" onClick={() => handleDelete(inv.id)} style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="show-mobile" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {investments.map(inv => {
                const price = getPrice(inv);
                const invested = inv.buyPrice * inv.quantity;
                const current = price * inv.quantity;
                const pl = current - invested;
                const plPct = invested > 0 ? ((pl) / invested) * 100 : 0;
                const symbol = inv.symbol?.toUpperCase();
                const live = symbol ? livePrices[symbol] : null;
                return (
                  <div key={inv.id} style={{
                    background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: '16px',
                    border: `1px solid ${pl >= 0 ? 'rgba(0,230,118,0.15)' : 'rgba(255,82,82,0.15)'}`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '15px' }}>{inv.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          <span className="badge badge-blue" style={{ fontSize: '10px', padding: '2px 6px' }}>{inv.type}</span>
                          {symbol && <span style={{ fontFamily: 'monospace', marginLeft: '6px', color: 'var(--accent-primary)' }}>{symbol}</span>}
                          {' · '}{inv.buyDate}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, color: pl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                          {pl >= 0 ? '+' : ''}₹{pl.toLocaleString()}
                        </div>
                        <div style={{ fontSize: '12px', color: pl >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end' }}>
                          {plPct >= 0 ? '+' : ''}{plPct.toFixed(1)}%
                          {live?.price && !live.error && (
                            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }} />
                          )}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      <span>Qty: {inv.quantity}</span>
                      <span>Buy: ₹{inv.buyPrice.toLocaleString()}</span>
                      <span>Invested: ₹{invested.toLocaleString()}</span>
                      <span>Current: ₹{current.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px', justifyContent: 'flex-end' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(inv)}>✏️ Edit</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleDelete(inv.id)} style={{ color: 'var(--accent-danger)' }}>🗑️ Delete</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Add/Edit Investment Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Investment' : 'Add Investment'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Asset Name</label>
                    <input type="text" className="form-input" value={form.name}
                      onChange={e => setForm({...form, name: e.target.value})} required
                      placeholder="e.g. Reliance Industries" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Symbol <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>(for live prices)</span></label>
                    <input type="text" className="form-input" value={form.symbol}
                      onChange={e => setForm({...form, symbol: e.target.value})}
                      placeholder="e.g. RELIANCE.NS, GOLDBEES.NS"
                      style={{ fontFamily: 'monospace' }} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <CustomSelect
                      storageKey="smartpa_opt_investmentTypes"
                      defaults={DEFAULT_INVESTMENT_TYPES}
                      value={form.type}
                      onChange={e => setForm({...form, type: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Buy Date</label>
                    <input type="date" className="form-input" value={form.buyDate}
                      onChange={e => setForm({...form, buyDate: e.target.value})} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Buy Price (₹ per unit)</label>
                    <input type="number" className="form-input" value={form.buyPrice}
                      onChange={e => setForm({...form, buyPrice: e.target.value})} required min="0.01" step="0.01" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input type="number" className="form-input" value={form.quantity}
                      onChange={e => setForm({...form, quantity: e.target.value})} required min="0.001" step="0.001" />
                  </div>
                </div>
                {!form.symbol.trim() && (
                  <div className="form-group">
                    <label className="form-label">Current Price (₹ per unit) <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Manual — add symbol for auto</span></label>
                    <input type="number" className="form-input" value={form.currentPrice}
                      onChange={e => setForm({...form, currentPrice: e.target.value})}
                      placeholder="Leave empty to default to buy price" min="0" step="0.01" />
                  </div>
                )}
                {form.symbol.trim() && (
                  <div style={{
                    padding: '10px 14px', background: 'rgba(0,230,118,0.08)', borderRadius: 'var(--radius-sm)',
                    fontSize: '12px', color: 'var(--accent-success)', marginBottom: '16px',
                    display: 'flex', alignItems: 'center', gap: '8px'
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }} />
                    Live price will be auto-fetched for <strong style={{ fontFamily: 'monospace' }}>{form.symbol.toUpperCase()}</strong>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <input type="text" className="form-input" value={form.notes}
                    onChange={e => setForm({...form, notes: e.target.value})}
                    placeholder="e.g. Long-term hold, SIP investment" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Add Investment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
