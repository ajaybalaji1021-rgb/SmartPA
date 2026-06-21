import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { loginWithGoogle, loginWithEmail, signUpWithEmail, loginDemo } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      if (isSignUp) {
        const result = await signUpWithEmail(email, password, name);
        if (result.error) setError(result.error);
      } else {
        const result = await loginWithEmail(email, password);
        if (result.error) setError(result.error);
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">S</div>
        <h1>Smart PA</h1>
        <p className="subtitle">Your AI-Powered Personal Life Assistant</p>

        <div className="login-tabs">
          <button className={`login-tab ${!isSignUp ? 'active' : ''}`} onClick={() => { setIsSignUp(false); setError(''); }}>
            Log In
          </button>
          <button className={`login-tab ${isSignUp ? 'active' : ''}`} onClick={() => { setIsSignUp(true); setError(''); }}>
            Sign Up
          </button>
        </div>

        <button className="google-btn" onClick={async () => {
          setLoading(true);
          setError('');
          const result = await loginWithGoogle();
          if (result?.error) setError(result.error);
          setLoading(false);
        }} disabled={loading}>
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Sign in with Google
        </button>

        <div className="divider">or</div>

        <form onSubmit={handleSubmit}>
          {isSignUp && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                type="text" className="form-input" placeholder="Enter your name"
                value={name} onChange={(e) => setName(e.target.value)} required
              />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input 
              type="email" className="form-input" placeholder="Enter your email"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" className="form-input" placeholder="Enter your password"
              value={password} onChange={(e) => setPassword(e.target.value)} required
            />
          </div>

          {error && (
            <div style={{ color: 'var(--accent-danger)', fontSize: '13px', marginBottom: '12px', padding: '8px', background: 'rgba(255,82,82,0.1)', borderRadius: '8px' }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Please wait...' : (isSignUp ? 'Create Account' : 'Log In')}
          </button>
        </form>

        <div className="divider">or</div>

        <button className="demo-btn" onClick={loginDemo}>
          ✨ Try Demo Mode
        </button>

        <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)', marginTop: '20px' }}>
          By signing in, you agree to Smart PA's Terms of Service
        </p>
      </div>
    </div>
  );
}
