import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { useUserStorage } from '../hooks/useUserStorage';

const darkWallpapers = [
  { id: 'default', name: 'Default', preview: 'linear-gradient(135deg, #0A0E1A, #111827)' },
  { id: 'ocean', name: 'Ocean', preview: 'linear-gradient(135deg, #0A0E1A, #0D2137, #0A3D62)' },
  { id: 'sunset', name: 'Sunset', preview: 'linear-gradient(135deg, #1A0A1E, #2D1B3D, #1A0E2E)' },
  { id: 'forest', name: 'Forest', preview: 'linear-gradient(135deg, #0A1A0F, #1B2E1F, #0F1A12)' },
  { id: 'midnight', name: 'Midnight', preview: 'linear-gradient(135deg, #0A0A1A, #111133, #0A0A1A)' },
  { id: 'aurora', name: 'Aurora', preview: 'linear-gradient(135deg, #0A1A2E, #1A2E4A, #0D1B2A)' },
];

const lightWallpapers = [
  { id: 'default', name: 'Default', preview: 'linear-gradient(135deg, #F0F4F8, #E2E8F0)' },
  { id: 'biscuit', name: 'Biscuit', preview: 'linear-gradient(135deg, #F5E6D3, #E8D5B7, #F0DCC8)' },
  { id: 'lavender', name: 'Lavender', preview: 'linear-gradient(135deg, #E8E0F0, #D4C5E2, #EDE5F5)' },
  { id: 'peach', name: 'Peach', preview: 'linear-gradient(135deg, #FDE8D8, #F5D0B5, #FCEEE4)' },
  { id: 'sage', name: 'Sage', preview: 'linear-gradient(135deg, #DCE8D8, #C5D9BE, #E5EFE2)' },
  { id: 'rose', name: 'Rose', preview: 'linear-gradient(135deg, #F5E0E8, #E8C5D3, #FAEAF0)' },
  { id: 'cream', name: 'Cream', preview: 'linear-gradient(135deg, #FFF8F0, #F5EDE3, #FFFAF5)' },
];

export default function Profile() {
  const { user, setUser, isDemo } = useAuth();
  const { theme, wallpaper, toggleTheme, setWallpaper, uploadCustomWallpaper, customWallpaperBase64 } = useTheme();
  const [customAlarm, setCustomAlarm] = useUserStorage('smartpa_custom_alarm', null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  const handleSave = () => {
    setUser(prev => ({ ...prev, name, email }));
    setEditing(false);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setUser(prev => ({ ...prev, avatar: ev.target.result }));
      reader.readAsDataURL(file);
    }
  };

  const reportHistory = [
    { name: 'Monthly Report - January 2026', date: '2026-01-31', type: 'PDF' },
    { name: 'Transaction Export - February 2026', date: '2026-02-28', type: 'Excel' },
    { name: 'Budget Analysis - March 2026', date: '2026-03-01', type: 'PDF' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div><h1 className="page-title">Profile</h1><p className="page-subtitle">Manage your account and preferences</p></div>
      </div>

      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {/* Profile Info */}
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <div style={{
                width: 100, height: 100, borderRadius: '50%', background: 'var(--accent-gradient)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px',
                fontWeight: 800, color: 'white', margin: '0 auto', overflow: 'hidden',
                border: '3px solid var(--accent-primary)', boxShadow: 'var(--accent-glow)'
              }}>
                {user?.avatar ? (
                  <img src={user.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  user?.name?.[0]?.toUpperCase() || 'U'
                )}
              </div>
              <label style={{
                position: 'absolute', bottom: 0, right: 0, width: 32, height: 32, borderRadius: '50%',
                background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', fontSize: '14px', boxShadow: 'var(--shadow-card)'
              }}>
                📷
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
              </label>
            </div>
            <h2 style={{ marginTop: '16px', fontSize: '20px', fontWeight: 700 }}>{user?.name}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>{user?.email}</p>
            {isDemo && <span className="badge badge-orange" style={{ marginTop: '8px' }}>Demo Mode</span>}
          </div>

          {editing ? (
            <div>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-primary" onClick={handleSave}>Save</button>
                <button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Name</span>
                <span style={{ fontWeight: 500 }}>{user?.name}</span>
              </div>
              <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Email</span>
                <span style={{ fontWeight: 500 }}>{user?.email}</span>
              </div>
              <div style={{ padding: '12px 0', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Account Type</span>
                <span style={{ fontWeight: 500 }}>{isDemo ? 'Demo' : 'Google Account'}</span>
              </div>
              <button className="btn btn-secondary" onClick={() => setEditing(true)} style={{ marginTop: '16px', width: '100%' }}>✏️ Edit Profile</button>
            </div>
          )}
        </div>

        {/* Theme & Wallpaper */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">🎨 Appearance</h3></div>
          
          <div style={{ marginBottom: '24px' }}>
            <div className="form-label">Theme</div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => { if (theme !== 'dark') { toggleTheme(); setWallpaper('default'); } }} className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }}>
                🌙 Dark
              </button>
              <button onClick={() => { if (theme !== 'light') { toggleTheme(); setWallpaper('default'); } }} className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`} style={{ flex: 1 }}>
                ☀️ Light
              </button>
            </div>
          </div>

          <div>
            <div className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Wallpaper</span>
              <div>
                <input type="file" accept="image/*" style={{ display: 'none' }} id="custom-wallpaper-upload" onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => uploadCustomWallpaper(ev.target.result);
                    reader.readAsDataURL(file);
                  }
                }} />
                <label htmlFor="custom-wallpaper-upload" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', padding: '4px 8px', fontSize: '11px', margin: 0 }}>
                  📤 Custom Image
                </label>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {(theme === 'dark' ? darkWallpapers : lightWallpapers).map(wp => (
                <button key={wp.id} onClick={() => setWallpaper(wp.id)} style={{
                  height: 60, borderRadius: 'var(--radius-md)', background: wp.preview,
                  border: `2px solid ${wallpaper === wp.id ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                  cursor: 'pointer', position: 'relative', transition: 'all 0.2s'
                }}>
                  <span style={{ position: 'absolute', bottom: 4, left: 0, right: 0, textAlign: 'center', fontSize: '10px', color: theme === 'dark' ? 'white' : '#333' }}>{wp.name}</span>
                </button>
              ))}
            </div>

            {(wallpaper === 'custom' && customWallpaperBase64) && (
              <div style={{ marginTop: '16px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Custom Wallpaper (Active)</div>
                <div style={{
                  height: 80, borderRadius: 'var(--radius-md)',
                  background: `url(${customWallpaperBase64}) center/cover no-repeat`,
                  border: `2px solid var(--accent-primary)`,
                  position: 'relative'
                }}>
                  <button onClick={() => setWallpaper('default')} style={{
                    position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)',
                    color: 'white', border: 'none', borderRadius: '50%', width: 24, height: 24,
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px'
                  }}>✕</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Custom Alarm Sound */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">🔔 Alarm Sound</h3></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Choose a custom audio file (MP3/WAV) to play when a bill is due or a timer ends.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <input type="file" accept="audio/*" id="alarm-upload" style={{ display: 'none' }} onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => setCustomAlarm(ev.target.result);
                  reader.readAsDataURL(file);
                }
              }} />
              <label htmlFor="alarm-upload" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                📤 Upload Sound
              </label>
              {customAlarm && (
                <>
                  <button className="btn btn-primary btn-sm" onClick={() => {
                    const audio = new Audio(customAlarm);
                    audio.play();
                  }}>▶️ Test</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setCustomAlarm(null)} style={{ color: 'var(--accent-danger)' }}>🗑️ Remove</button>
                </>
              )}
            </div>
            {customAlarm ? (
              <div style={{ fontSize: '12px', color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-success)', display: 'inline-block' }} />
                Custom alarm sound is active
              </div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Using default beep sound
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Report History */}
      <div className="card">
        <div className="card-header"><h3 className="card-title">📋 Report History</h3></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {reportHistory.map((r, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: '14px' }}>{r.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Generated: {r.date}</div>
              </div>
              <span className={`badge ${r.type === 'PDF' ? 'badge-red' : 'badge-green'}`}>{r.type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
