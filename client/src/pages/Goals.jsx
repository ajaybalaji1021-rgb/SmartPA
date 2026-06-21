import { useState, useEffect } from 'react';
import { useUserStorage } from '../hooks/useUserStorage';
import PageActions from '../components/PageActions';
import { useFormNavigation } from '../hooks/useFormNavigation';
import Confetti from '../components/Confetti';

export default function Goals() {
  const [activeTab, setActiveTab] = useState('financial');
  const [goals, setGoals] = useUserStorage('smartpa_goals', []);
  const [tasks, setTasks] = useUserStorage('smartpa_tasks', []);
  const [schedule, setSchedule] = useUserStorage('smartpa_schedule', { wakeTime: '06:00', activities: [] });
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showBulkGoalModal, setShowBulkGoalModal] = useState(false);
  const [showBulkTaskModal, setShowBulkTaskModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [activeTimers, setActiveTimers] = useState({});
  const [goalForm, setGoalForm] = useState({ name: '', targetAmount: '', currentAmount: '0', deadline: '', type: 'short' });
  const [taskForm, setTaskForm] = useState({ title: '', timerMinutes: '' });
  const [newActivity, setNewActivity] = useState({ time: '', activity: '', duration: '' });
  const [bulkGoalText, setBulkGoalText] = useState('');
  const [bulkTaskText, setBulkTaskText] = useState('');
  useFormNavigation(showGoalModal || showTaskModal || showScheduleModal || showBulkGoalModal || showBulkTaskModal);

  const allTasksCompleted = tasks.length > 0 && tasks.every(t => t.completed);

  const toggleTask = (id) => {
    setTasks(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
      const allDone = updated.every(t => t.completed);
      if (allDone && !prev.every(t => t.completed)) {
        setShowConfetti(true);
      }
      return updated;
    });
  };

  const startTimer = (taskId, minutes) => {
    if (!minutes || activeTimers[taskId]) return;
    const end = Date.now() + minutes * 60 * 1000;
    setActiveTimers(prev => ({ ...prev, [taskId]: { end, remaining: minutes * 60 } }));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTimers(prev => {
        const updated = {};
        Object.entries(prev).forEach(([id, timer]) => {
          const remaining = Math.max(0, Math.floor((timer.end - Date.now()) / 1000));
          if (remaining > 0) {
            updated[id] = { ...timer, remaining };
          }
        });
        return updated;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const addGoal = (e, keepOpen = false) => {
    e.preventDefault();
    setGoals(prev => [...prev, { ...goalForm, id: Date.now(), targetAmount: parseFloat(goalForm.targetAmount), currentAmount: parseFloat(goalForm.currentAmount), aiPlan: 'AI will generate a savings plan based on your budget.' }]);
    if (!keepOpen) setShowGoalModal(false);
    setGoalForm({ name: '', targetAmount: '', currentAmount: '0', deadline: '', type: 'short' });
  };

  const addTask = (e, keepOpen = false) => {
    e.preventDefault();
    setTasks(prev => [...prev, { id: Date.now(), title: taskForm.title, completed: false, date: new Date().toISOString().split('T')[0], timerMinutes: parseInt(taskForm.timerMinutes) || 0 }]);
    if (!keepOpen) setShowTaskModal(false);
    setTaskForm({ title: '', timerMinutes: '' });
  };

  const addActivity = (e) => {
    e.preventDefault();
    setSchedule(prev => ({
      ...prev,
      activities: [...prev.activities, { time: newActivity.time, activity: newActivity.activity, duration: parseInt(newActivity.duration) }]
        .sort((a, b) => a.time.localeCompare(b.time))
    }));
    setShowScheduleModal(false);
    setNewActivity({ time: '', activity: '', duration: '' });
  };

  const generateAITasks = () => {
    const aiTasks = [
      { id: Date.now() + 1, title: 'Review this week\'s spending', completed: false, date: new Date().toISOString().split('T')[0], timerMinutes: 10 },
      { id: Date.now() + 2, title: 'Check upcoming bill payments', completed: false, date: new Date().toISOString().split('T')[0], timerMinutes: 5 },
      { id: Date.now() + 3, title: 'Update goal savings progress', completed: false, date: new Date().toISOString().split('T')[0], timerMinutes: 5 },
    ];
    setTasks(prev => [...prev, ...aiTasks]);
  };

  // Bulk add goals
  const handleBulkGoalAdd = () => {
    const lines = bulkGoalText.trim().split('\n').filter(l => l.trim());
    const newGoals = [];
    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim());
      if (parts.length >= 2) {
        const name = parts[0];
        const targetAmount = parseFloat(parts[1]);
        const currentAmount = parseFloat(parts[2]) || 0;
        const deadline = parts[3] || new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const type = ['short', 'mid', 'long'].includes(parts[4]) ? parts[4] : 'short';
        if (name && !isNaN(targetAmount)) {
          newGoals.push({ id: Date.now() + newGoals.length, name, targetAmount, currentAmount, deadline, type, aiPlan: 'AI will generate a plan.' });
        }
      }
    }
    if (newGoals.length > 0) {
      setGoals(prev => [...prev, ...newGoals]);
      setShowBulkGoalModal(false);
      setBulkGoalText('');
    } else {
      alert('No valid goals found. Format: name, targetAmount, currentAmount, deadline, type (one per line)');
    }
  };

  // Bulk add tasks
  const handleBulkTaskAdd = () => {
    const lines = bulkTaskText.trim().split('\n').filter(l => l.trim());
    const newTasks = lines.map((line, i) => {
      const parts = line.split(',').map(p => p.trim());
      return {
        id: Date.now() + i,
        title: parts[0],
        completed: false,
        date: new Date().toISOString().split('T')[0],
        timerMinutes: parseInt(parts[1]) || 0
      };
    }).filter(t => t.title);
    if (newTasks.length > 0) {
      setTasks(prev => [...prev, ...newTasks]);
      setShowBulkTaskModal(false);
      setBulkTaskText('');
    }
  };

  const goalsByType = { short: goals.filter(g => g.type === 'short'), mid: goals.filter(g => g.type === 'mid'), long: goals.filter(g => g.type === 'long') };

  return (
    <div className="animate-fade-in">
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      <div className="page-header">
        <div>
          <h1 className="page-title">Goals Management</h1>
          <p className="page-subtitle">Track financial goals, daily tasks, and time management</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <PageActions onClearAll={
            activeTab === 'financial' && goals.length > 0 ? () => setGoals([]) :
            activeTab === 'tasks' && tasks.length > 0 ? () => setTasks([]) :
            activeTab === 'time' && schedule.activities.length > 0 ? () => setSchedule({ wakeTime: '06:00', activities: [] }) : undefined
          } />
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'financial' ? 'active' : ''}`} onClick={() => setActiveTab('financial')}>🎯 Financial Goals</button>
        <button className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>✅ Daily Tasks</button>
        <button className={`tab ${activeTab === 'time' ? 'active' : ''}`} onClick={() => setActiveTab('time')}>⏰ Time Management</button>
      </div>

      {/* FINANCIAL GOALS TAB */}
      {activeTab === 'financial' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px', gap: '8px' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowBulkGoalModal(true)}>📋 Bulk Add</button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowGoalModal(true)}>+ Add Goal</button>
          </div>

          {goals.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No financial goals yet</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
                Set short, mid, or long-term financial goals to track your savings progress.
              </p>
              <button className="btn btn-primary" onClick={() => setShowGoalModal(true)}>+ Add Your First Goal</button>
            </div>
          ) : (
            ['short', 'mid', 'long'].map(type => (
              <div key={type} style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-secondary)' }}>
                  {type === 'short' ? '🎯 Short Term (< 6 months)' : type === 'mid' ? '📌 Mid Term (6-24 months)' : '🏆 Long Term (2+ years)'}
                </h3>
                <div className="grid-2">
                  {goalsByType[type].map(goal => {
                    const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);
                    return (
                      <div key={goal.id} className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '16px' }}>{goal.name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Deadline: {goal.deadline}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={`badge ${pct >= 75 ? 'badge-green' : pct >= 40 ? 'badge-blue' : 'badge-orange'}`}>{pct}%</span>
                            <button className="btn-icon" onClick={() => setGoals(prev => prev.filter(g => g.id !== goal.id))} style={{ color: 'var(--accent-danger)', width: 24, height: 24, fontSize: '12px' }}>🗑️</button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '8px' }}>
                          <span>₹{goal.currentAmount.toLocaleString()}</span>
                          <span style={{ color: 'var(--text-muted)' }}>₹{goal.targetAmount.toLocaleString()}</span>
                        </div>
                        <div className="progress-bar" style={{ marginBottom: '12px' }}>
                          <div className={`progress-bar-fill ${pct >= 75 ? 'success' : ''}`} style={{ width: `${pct}%` }} />
                        </div>
                        <div style={{ padding: '10px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                          <span style={{ color: 'var(--accent-primary)' }}>🤖 AI Plan:</span> {goal.aiPlan}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {goalsByType[type].length === 0 && (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>No {type} term goals yet</div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* DAILY TASKS TAB */}
      {activeTab === 'tasks' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Completed: <strong>{tasks.filter(t => t.completed).length}/{tasks.length}</strong>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={generateAITasks}>🤖 AI Suggest</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowBulkTaskModal(true)}>📋 Bulk Add</button>
              <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
            </div>
          </div>

          {tasks.length > 0 && (
            <div className="progress-bar" style={{ height: '10px', marginBottom: '24px' }}>
              <div className="progress-bar-fill success" style={{ width: `${tasks.length > 0 ? (tasks.filter(t => t.completed).length / tasks.length * 100) : 0}%` }} />
            </div>
          )}

          {tasks.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No tasks for today</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>Add tasks manually or let AI suggest some!</p>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={generateAITasks}>🤖 AI Suggest Tasks</button>
                <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
              </div>
            </div>
          ) : (
            <div className="card">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {tasks.map(task => (
                  <div key={task.id} style={{
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '14px',
                    background: 'var(--bg-input)', borderRadius: 'var(--radius-md)',
                    opacity: task.completed ? 0.6 : 1, transition: 'all 0.2s'
                  }}>
                    <button onClick={() => toggleTask(task.id)} style={{
                      width: 22, height: 22, borderRadius: '4px', border: `2px solid ${task.completed ? 'var(--accent-success)' : 'var(--text-muted)'}`,
                      background: task.completed ? 'var(--accent-success)' : 'transparent', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '11px', flexShrink: 0
                    }}>
                      {task.completed && '✓'}
                    </button>
                    <span style={{ flex: 1, textDecoration: task.completed ? 'line-through' : 'none', fontSize: '14px' }}>
                      {task.title}
                    </span>
                    {task.timerMinutes > 0 && (
                      <>
                        {activeTimers[task.id] ? (
                          <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: '14px', fontWeight: 600, color: 'var(--accent-primary)' }}>
                            {formatTime(activeTimers[task.id].remaining)}
                          </span>
                        ) : (
                          <button className="btn btn-secondary btn-sm" onClick={() => startTimer(task.id, task.timerMinutes)} style={{ fontSize: '12px' }}>
                            ⏱ {task.timerMinutes}min
                          </button>
                        )}
                      </>
                    )}
                    <button className="btn-icon" onClick={() => setTasks(prev => prev.filter(t => t.id !== task.id))} style={{ color: 'var(--accent-danger)', width: 28, height: 28 }}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TIME MANAGEMENT TAB */}
      {activeTab === 'time' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Wake Time: <strong>{schedule.wakeTime}</strong> • {schedule.activities.length} activities
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <input type="time" className="form-input" value={schedule.wakeTime} onChange={e => setSchedule({...schedule, wakeTime: e.target.value})} style={{ padding: '6px 12px' }} />
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => setShowScheduleModal(true)}>+ Add Activity</button>
            </div>
          </div>

          {schedule.activities.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏰</div>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>No schedule activities</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>Plan your day by adding activities to your schedule.</p>
              <button className="btn btn-primary" onClick={() => setShowScheduleModal(true)}>+ Add Activity</button>
            </div>
          ) : (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">📅 Daily Schedule</h3>
              </div>
              <div style={{ position: 'relative', paddingLeft: '24px' }}>
                <div style={{ position: 'absolute', left: '10px', top: 0, bottom: 0, width: '2px', background: 'var(--accent-primary)', opacity: 0.3 }} />
                {schedule.activities.map((act, i) => (
                  <div key={i} style={{ display: 'flex', gap: '16px', padding: '12px 0', position: 'relative' }}>
                    <div style={{
                      position: 'absolute', left: '-18px', top: '16px', width: 12, height: 12,
                      borderRadius: '50%', background: 'var(--accent-primary)', border: '2px solid var(--bg-card)'
                    }} />
                    <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--accent-primary)', minWidth: '50px' }}>{act.time}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: '14px' }}>{act.activity}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{act.duration} minutes</div>
                    </div>
                    <button className="btn-icon" onClick={() => setSchedule(prev => ({ ...prev, activities: prev.activities.filter((_, idx) => idx !== i) }))}
                      style={{ color: 'var(--accent-danger)', width: 24, height: 24, fontSize: '12px' }}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Goal Modal */}
      {showGoalModal && (
        <div className="modal-overlay" onClick={() => setShowGoalModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Financial Goal</h2>
              <button className="btn-icon" onClick={() => setShowGoalModal(false)}>✕</button>
            </div>
            <form onSubmit={addGoal}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Goal Name</label>
                  <input type="text" className="form-input" value={goalForm.name} onChange={e => setGoalForm({...goalForm, name: e.target.value})} required placeholder="e.g. Buy a Laptop" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Target Amount (₹)</label>
                    <input type="number" className="form-input" value={goalForm.targetAmount} onChange={e => setGoalForm({...goalForm, targetAmount: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Saved So Far (₹)</label>
                    <input type="number" className="form-input" value={goalForm.currentAmount} onChange={e => setGoalForm({...goalForm, currentAmount: e.target.value})} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Deadline</label>
                    <input type="date" className="form-input" value={goalForm.deadline} onChange={e => setGoalForm({...goalForm, deadline: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={goalForm.type} onChange={e => setGoalForm({...goalForm, type: e.target.value})}>
                      <option value="short">Short Term (&lt; 6 months)</option>
                      <option value="mid">Mid Term (6-24 months)</option>
                      <option value="long">Long Term (2+ years)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowGoalModal(false)}>Cancel</button>
                <button type="button" className="btn btn-secondary" onClick={(e) => addGoal(e, true)}
                  style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}>Add & Next ➕</button>
                <button type="submit" className="btn btn-primary">Add & Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Goal Modal */}
      {showBulkGoalModal && (
        <div className="modal-overlay" onClick={() => setShowBulkGoalModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📋 Bulk Add Goals</h2>
              <button className="btn-icon" onClick={() => setShowBulkGoalModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Add multiple goals, one per line:</p>
              <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontFamily: 'monospace', color: 'var(--text-muted)', marginBottom: '16px' }}>
                name, targetAmount, currentAmount, deadline, type<br/>
                Example: Buy Laptop, 80000, 25000, 2027-01-01, mid
              </div>
              <textarea className="form-input" rows={6} value={bulkGoalText} onChange={e => setBulkGoalText(e.target.value)}
                placeholder="Buy Laptop, 80000, 25000, 2027-01-01, mid&#10;Emergency Fund, 100000, 0, 2026-12-31, short"
                style={{ fontFamily: 'monospace', fontSize: '13px' }} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkGoalModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkGoalAdd} disabled={!bulkGoalText.trim()}>Add All Goals</button>
            </div>
          </div>
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Task</h2>
              <button className="btn-icon" onClick={() => setShowTaskModal(false)}>✕</button>
            </div>
            <form onSubmit={addTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Task Title</label>
                  <input type="text" className="form-input" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} required placeholder="What do you need to do?" />
                </div>
                <div className="form-group">
                  <label className="form-label">Timer (minutes, optional)</label>
                  <input type="number" className="form-input" value={taskForm.timerMinutes} onChange={e => setTaskForm({...taskForm, timerMinutes: e.target.value})} placeholder="Leave empty for no timer" min="1" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="button" className="btn btn-secondary" onClick={(e) => addTask(e, true)}
                  style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}>Add & Next ➕</button>
                <button type="submit" className="btn btn-primary">Add & Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Task Modal */}
      {showBulkTaskModal && (
        <div className="modal-overlay" onClick={() => setShowBulkTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>📋 Bulk Add Tasks</h2>
              <button className="btn-icon" onClick={() => setShowBulkTaskModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>Add multiple tasks, one per line:</p>
              <div style={{ padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontFamily: 'monospace', color: 'var(--text-muted)', marginBottom: '16px' }}>
                task title, timer minutes (optional)<br/>
                Example: Review budget, 10
              </div>
              <textarea className="form-input" rows={6} value={bulkTaskText} onChange={e => setBulkTaskText(e.target.value)}
                placeholder="Review budget, 10&#10;Pay electricity bill&#10;Exercise, 30&#10;Read for 20 minutes, 20"
                style={{ fontFamily: 'monospace', fontSize: '13px' }} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkTaskAdd} disabled={!bulkTaskText.trim()}>Add All Tasks</button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Activity</h2>
              <button className="btn-icon" onClick={() => setShowScheduleModal(false)}>✕</button>
            </div>
            <form onSubmit={addActivity}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Time</label>
                    <input type="time" className="form-input" value={newActivity.time} onChange={e => setNewActivity({...newActivity, time: e.target.value})} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (minutes)</label>
                    <input type="number" className="form-input" value={newActivity.duration} onChange={e => setNewActivity({...newActivity, duration: e.target.value})} required min="5" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Activity</label>
                  <input type="text" className="form-input" value={newActivity.activity} onChange={e => setNewActivity({...newActivity, activity: e.target.value})} required placeholder="e.g. Morning workout" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowScheduleModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Activity</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
