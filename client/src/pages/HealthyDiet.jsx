import { useState, useEffect, useCallback, useRef } from 'react';
import { useUserStorage } from '../hooks/useUserStorage';
import PageActions from '../components/PageActions';
import { useFormNavigation } from '../hooks/useFormNavigation';
import { healthTips } from '../services/demoData';
import { startWaterReminder, stopWaterReminder, requestNotificationPermission, sendNotification } from '../services/notifications';
import CustomSelect from '../components/CustomSelect';

const API_URL = import.meta.env.VITE_API_URL || '';
const UNITS = ['piece', 'plate', 'bowl', 'cup', 'glass', 'slice', 'grams', 'tbsp'];

export default function HealthyDiet() {
  const [health, setHealth] = useUserStorage('smartpa_health', {
    meals: [],
    waterGlasses: 0,
    waterGoal: 8,
    calorieGoal: 2000,
  });
  const [waterReminder, setWaterReminder] = useState(false);
  const [reminderInterval, setReminderInterval] = useState(60);
  const [showMealModal, setShowMealModal] = useState(false);
  const [mealForm, setMealForm] = useState({
    type: 'Breakfast', foodName: '', quantity: 1, unit: 'piece', calories: '', time: '', manualCalories: false
  });
  const [tipFilter, setTipFilter] = useState('all');
  useFormNavigation(showMealModal);

  // AI calorie state
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiSource, setAiSource] = useState(null); // 'database' | 'ai' | 'ai-cache'
  const lookupTimer = useRef(null);

  const totalCalories = health.meals.reduce((s, m) => s + (m.calories || 0), 0);
  const caloriePercent = health.calorieGoal > 0 ? Math.round((totalCalories / health.calorieGoal) * 100) : 0;
  const waterPercent = health.waterGoal > 0 ? Math.round((health.waterGlasses / health.waterGoal) * 100) : 0;

  const toggleWaterReminder = async () => {
    if (!waterReminder) {
      await requestNotificationPermission();
      startWaterReminder(reminderInterval);
      setWaterReminder(true);
      sendNotification('💧 Water Reminder Active', `You'll be reminded every ${reminderInterval} minutes.`);
    } else {
      stopWaterReminder();
      setWaterReminder(false);
    }
  };

  useEffect(() => () => stopWaterReminder(), []);

  const addWater = () => {
    if (health.waterGlasses < health.waterGoal) setHealth(p => ({ ...p, waterGlasses: p.waterGlasses + 1 }));
  };
  const removeWater = () => {
    if (health.waterGlasses > 0) setHealth(p => ({ ...p, waterGlasses: p.waterGlasses - 1 }));
  };

  // AI-powered calorie analysis
  const analyzeCalories = useCallback(async (foodName, qty, u) => {
    if (!foodName || foodName.trim().length < 2) {
      setAiResult(null);
      setAiError(null);
      setAiSource(null);
      return;
    }

    setAiLoading(true);
    setAiError(null);

    try {
      const resp = await fetch(`${API_URL}/api/diet/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          food: foodName.trim(),
          quantity: parseFloat(qty) || 1,
          unit: u || 'piece',
        }),
      });
      if (!resp.ok) throw new Error('API error');
      const data = await resp.json();

      if (data.found) {
        setAiResult(data);
        setAiSource(data.source);
        setMealForm(prev => ({ ...prev, manualCalories: false }));
      } else {
        setAiResult(null);
        setAiSource(null);
        setAiError(data.error || 'Calories not available — enter manually');
        setMealForm(prev => ({ ...prev, manualCalories: true }));
      }
    } catch (e) {
      console.error('Calorie analysis failed:', e);
      setAiError('Calories not available — enter manually');
      setMealForm(prev => ({ ...prev, manualCalories: true }));
      setAiResult(null);
      setAiSource(null);
    }
    setAiLoading(false);
  }, []);

  // Debounced food name change
  const handleFoodNameChange = (value) => {
    setMealForm(prev => ({ ...prev, foodName: value }));
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    lookupTimer.current = setTimeout(() => {
      analyzeCalories(value, mealForm.quantity, mealForm.unit);
    }, 600);
  };

  // Re-analyze when quantity or unit changes
  const handleQuantityChange = (value) => {
    setMealForm(prev => ({ ...prev, quantity: value }));
    if (mealForm.foodName.trim().length >= 2) {
      if (lookupTimer.current) clearTimeout(lookupTimer.current);
      lookupTimer.current = setTimeout(() => {
        analyzeCalories(mealForm.foodName, value, mealForm.unit);
      }, 400);
    }
  };

  const handleUnitChange = (value) => {
    setMealForm(prev => ({ ...prev, unit: value }));
    if (mealForm.foodName.trim().length >= 2) {
      if (lookupTimer.current) clearTimeout(lookupTimer.current);
      lookupTimer.current = setTimeout(() => {
        analyzeCalories(mealForm.foodName, mealForm.quantity, value);
      }, 400);
    }
  };

  const addMeal = (e) => {
    e.preventDefault();
    const calories = mealForm.manualCalories
      ? parseInt(mealForm.calories)
      : (aiResult?.totalCalories || parseInt(mealForm.calories) || 0);

    const newMeal = {
      id: Date.now(),
      type: mealForm.type,
      items: mealForm.foodName,
      calories,
      time: mealForm.time,
      quantity: parseFloat(mealForm.quantity) || 1,
      unit: mealForm.unit,
      autoCalculated: !mealForm.manualCalories && aiResult?.found,
      source: aiSource || 'manual',
    };

    setHealth(p => ({ ...p, meals: [...p.meals, newMeal] }));
    setShowMealModal(false);
    setMealForm({ type: 'Breakfast', foodName: '', quantity: 1, unit: 'piece', calories: '', time: '', manualCalories: false });
    setAiResult(null);
    setAiError(null);
    setAiSource(null);
  };

  const deleteMeal = (id) => {
    setHealth(p => ({ ...p, meals: p.meals.filter(m => m.id !== id) }));
  };

  const filteredTips = tipFilter === 'all' ? healthTips : healthTips.filter(t => t.type === tipFilter);

  const sourceLabel = aiSource === 'ai' ? '🤖 AI Calculated' : aiSource === 'ai-cache' ? '⚡ AI (Cached)' : aiSource === 'database' ? '📊 Database' : '';

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div><h1 className="page-title">Healthy Diet & Wellness</h1><p className="page-subtitle">Track your nutrition, water intake, and health habits</p></div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions 
            onClearAll={health.meals.length > 0 || health.waterGlasses > 0 ? () => setHealth({ meals: [], waterGlasses: 0, waterGoal: 8, dailyCalories: 2000 }) : undefined} 
          />
          <button className="btn btn-primary btn-sm" onClick={() => {
          setMealForm({ type: 'Breakfast', foodName: '', quantity: 1, unit: 'piece', calories: '', time: '', manualCalories: false });
          setAiResult(null); setAiError(null); setAiSource(null);
          setShowMealModal(true);
        }}>+ Log Meal</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon orange">🔥</div>
          <div className="stat-info">
            <h3>{totalCalories}</h3><p>Calories Today</p>
            <div className={`trend ${caloriePercent > 100 ? 'down' : 'up'}`}>{caloriePercent}% of {health.calorieGoal} goal</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">💧</div>
          <div className="stat-info">
            <h3>{health.waterGlasses}/{health.waterGoal}</h3><p>Water Glasses</p>
            <div className={`trend ${waterPercent >= 75 ? 'up' : 'down'}`}>{waterPercent}% complete</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">🥗</div>
          <div className="stat-info">
            <h3>{health.meals.length}</h3><p>Meals Logged</p>
            <div className="trend up">Keep tracking!</div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {/* Water Tracker */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">💧 Water Intake</h3>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select className="form-select" value={reminderInterval} onChange={e => setReminderInterval(Number(e.target.value))} style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}>
                <option value={30}>30 min</option><option value={60}>1 hr</option><option value={90}>1.5 hr</option><option value={120}>2 hr</option>
              </select>
              <button className={`btn btn-sm ${waterReminder ? 'btn-danger' : 'btn-primary'}`} onClick={toggleWaterReminder}>
                {waterReminder ? '🔕 Stop' : '🔔 Remind'}
              </button>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '48px', fontWeight: 800, color: 'var(--accent-info)' }}>{health.waterGlasses}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>of {health.waterGoal} glasses</div>
          </div>
          <div className="progress-bar" style={{ height: '12px', marginBottom: '16px' }}>
            <div className={`progress-bar-fill ${waterPercent >= 100 ? 'success' : ''}`} style={{ width: `${Math.min(waterPercent, 100)}%`, background: 'linear-gradient(135deg, #40C4FF, #00A3FF)' }} />
          </div>
          <div className="water-glasses" style={{ justifyContent: 'center', marginBottom: '16px' }}>
            {Array.from({ length: health.waterGoal }, (_, i) => (
              <div key={i} className={`water-glass ${i < health.waterGlasses ? 'filled' : ''}`} onClick={addWater} title={i < health.waterGlasses ? 'Filled' : 'Click to fill'} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            <button className="btn btn-secondary btn-sm" onClick={removeWater}>−</button>
            <button className="btn btn-primary btn-sm" onClick={addWater}>+ Add Glass</button>
          </div>
        </div>

        {/* Meals */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">🍽️ Today's Meals</h3></div>
          {health.meals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {health.meals.map((m, i) => (
                <div key={m.id || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px' }}>
                      {m.type} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>• {m.time}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {m.items}
                      {m.quantity && m.unit && (
                        <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                          ({m.quantity} {m.unit})
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontWeight: 700, color: 'var(--accent-warning)' }}>{m.calories} cal</span>
                      {m.autoCalculated && (
                        <div style={{ fontSize: '9px', color: m.source === 'ai' ? 'var(--accent-primary)' : 'var(--accent-success)' }}>
                          {m.source === 'ai' ? '🤖 AI' : m.source === 'database' ? '📊 DB' : 'auto'}
                        </div>
                      )}
                    </div>
                    <button className="btn-icon" onClick={() => deleteMeal(m.id || i)} style={{ color: 'var(--accent-danger)', fontSize: '12px' }} title="Delete">🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              No meals logged yet. Click "+ Log Meal" to start.
            </div>
          )}
          <div style={{ marginTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 600, marginBottom: '6px' }}>
              <span>Calorie Progress</span><span style={{ color: caloriePercent > 100 ? 'var(--accent-danger)' : 'var(--accent-success)' }}>{totalCalories}/{health.calorieGoal}</span>
            </div>
            <div className="progress-bar"><div className={`progress-bar-fill ${caloriePercent > 100 ? 'danger' : caloriePercent > 80 ? 'warning' : 'success'}`} style={{ width: `${Math.min(caloriePercent, 100)}%` }} /></div>
          </div>
        </div>
      </div>

      {/* Health Tips */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">🤖 AI Health Tips</h3>
          <div className="tabs" style={{ marginBottom: 0, background: 'none', padding: 0 }}>
            {['all', 'physical', 'mental', 'diet'].map(t => (
              <button key={t} className={`tab ${tipFilter === t ? 'active' : ''}`} onClick={() => setTipFilter(t)} style={{ padding: '6px 12px', fontSize: '12px' }}>
                {t === 'all' ? '🌟 All' : t === 'physical' ? '💪 Physical' : t === 'mental' ? '🧘 Mental' : '🥗 Diet'}
              </button>
            ))}
          </div>
        </div>
        <div className="grid-2">
          {filteredTips.map((tip, i) => (
            <div key={i} style={{ padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', fontSize: '14px', lineHeight: 1.6 }}>
              <span className={`badge ${tip.type === 'physical' ? 'badge-green' : tip.type === 'mental' ? 'badge-purple' : 'badge-orange'}`} style={{ marginBottom: '8px' }}>
                {tip.type}
              </span>
              <div style={{ marginTop: '8px' }}>{tip.tip}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Meal Modal */}
      {showMealModal && (
        <div className="modal-overlay" onClick={() => setShowMealModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Log Meal</h2><button className="btn-icon" onClick={() => setShowMealModal(false)}>✕</button></div>
            <form onSubmit={addMeal}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Meal Type</label>
                    <CustomSelect
                      storageKey="smartpa_opt_mealTypes"
                      defaults={['Breakfast', 'Lunch', 'Snack', 'Dinner']}
                      value={mealForm.type}
                      onChange={e => setMealForm({...mealForm, type: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time</label>
                    <input type="time" className="form-input" value={mealForm.time} onChange={e => setMealForm({...mealForm, time: e.target.value})} required />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Food Name</label>
                  <div style={{ position: 'relative' }}>
                    <input type="text" className="form-input" value={mealForm.foodName}
                      onChange={e => handleFoodNameChange(e.target.value)} required
                      placeholder="Enter any food — e.g. Dosa, Shawarma, Sushi, Avocado Toast"
                      style={{ paddingRight: '40px' }} />
                    {aiLoading && (
                      <span style={{
                        position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                        width: 16, height: 16, border: '2px solid var(--border-color)',
                        borderTop: '2px solid var(--accent-primary)', borderRadius: '50%',
                        animation: 'spin 1s linear infinite', display: 'inline-block'
                      }} />
                    )}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input type="number" className="form-input" value={mealForm.quantity}
                      onChange={e => handleQuantityChange(e.target.value)}
                      required min="0.1" step="0.1" placeholder="1" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-select" value={mealForm.unit}
                      onChange={e => handleUnitChange(e.target.value)}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>

                {/* AI Result Banner */}
                {aiResult && !aiLoading && (
                  <div style={{
                    padding: '14px 16px', background: 'rgba(0,230,118,0.08)', borderRadius: 'var(--radius-md)',
                    border: '1px solid rgba(0,230,118,0.2)', marginBottom: '12px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--accent-success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }} />
                        Calories (Auto Calculated using AI)
                      </span>
                      <span style={{
                        fontSize: '10px', padding: '2px 8px', borderRadius: '10px',
                        background: aiSource === 'ai' ? 'rgba(0,176,255,0.15)' : 'rgba(0,230,118,0.15)',
                        color: aiSource === 'ai' ? 'var(--accent-info)' : 'var(--accent-success)',
                      }}>
                        {sourceLabel}
                      </span>
                    </div>
                    <div style={{
                      fontSize: '28px', fontWeight: 800, color: 'var(--accent-warning)',
                      display: 'flex', alignItems: 'baseline', gap: '8px'
                    }}>
                      {aiResult.totalCalories} <span style={{ fontSize: '14px', fontWeight: 400, color: 'var(--text-muted)' }}>cal</span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {aiResult.caloriesPerUnit} cal/{aiResult.unit} × {aiResult.quantity} {aiResult.unit}
                    </div>
                    <button type="button" style={{
                      fontSize: '11px', color: 'var(--text-muted)', background: 'none',
                      border: 'none', cursor: 'pointer', marginTop: '6px', textDecoration: 'underline'
                    }}
                      onClick={() => setMealForm(prev => ({ ...prev, manualCalories: true, calories: String(aiResult.totalCalories || '') }))}>
                      Override with manual entry
                    </button>
                  </div>
                )}

                {/* Error Banner */}
                {aiError && !aiLoading && (
                  <div style={{
                    padding: '10px 14px', background: 'rgba(255,152,0,0.08)', borderRadius: 'var(--radius-sm)',
                    fontSize: '12px', color: 'var(--accent-warning)', marginBottom: '12px',
                    display: 'flex', alignItems: 'center', gap: '8px'
                  }}>
                    <span>⚠️</span>
                    <span>{aiError}</span>
                  </div>
                )}

                {/* Manual calorie fallback */}
                {(mealForm.manualCalories || (!aiResult && !aiLoading && mealForm.foodName.length >= 2)) && (
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      Calories
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 400 }}>(Manual Entry)</span>
                    </label>
                    <input type="number" className="form-input" value={mealForm.calories}
                      onChange={e => setMealForm({...mealForm, calories: e.target.value})}
                      required min="1" placeholder="Enter calories" />
                    {mealForm.manualCalories && aiResult && (
                      <button type="button" style={{
                        fontSize: '11px', color: 'var(--accent-primary)', background: 'none',
                        border: 'none', cursor: 'pointer', marginTop: '4px', textDecoration: 'underline'
                      }}
                        onClick={() => setMealForm(prev => ({ ...prev, manualCalories: false }))}>
                        Use AI-calculated calories
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMealModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"
                  disabled={aiLoading || ((!aiResult || mealForm.manualCalories) && !mealForm.calories)}>
                  {aiLoading ? 'Calculating...' : 'Log Meal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
