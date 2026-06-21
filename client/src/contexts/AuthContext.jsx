import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabase';
import { demoUser } from '../services/demoData';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

// --- localStorage auth helpers ---
const LOCAL_USERS_KEY = 'smartpa_local_users';
const LOCAL_SESSION_KEY = 'smartpa_local_session';

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
  } catch { return []; }
}

function saveLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function getLocalSession() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY));
  } catch { return null; }
}

function saveLocalSession(user) {
  if (user) {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    // Try Supabase session first, then local session
    const init = async () => {
      if (supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email,
              name: session.user.user_metadata?.full_name || session.user.email,
              avatar: session.user.user_metadata?.avatar_url || null,
            });
            setLoading(false);
            return;
          }
        } catch (e) {
          console.log('Supabase session check failed, trying local');
        }
      }

      // Fallback: check local session
      const localSession = getLocalSession();
      if (localSession) {
        setUser(localSession);
      }
      setLoading(false);
    };

    init();

    // Listen for Supabase auth changes if available
    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const u = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.user_metadata?.full_name || session.user.email,
            avatar: session.user.user_metadata?.avatar_url || null,
          };
          setUser(u);
          setIsDemo(false);
          saveLocalSession(u);
        } else if (!isDemo) {
          setUser(null);
          saveLocalSession(null);
        }
      });
      return () => subscription?.unsubscribe();
    }
  }, []);

  const loginDemo = () => {
    // Clear old demo data
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
       const key = localStorage.key(i);
       if (key?.startsWith('smartpa_') && key?.endsWith('_demo')) {
           keysToRemove.push(key);
       }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    setUser(demoUser);
    setIsDemo(true);
    // Do NOT store demo data permanently
  };

  const loginWithGoogle = async () => {
    if (!supabase) return { error: 'Supabase not configured. Use Demo Mode or Email login.' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) return { error: error.message };
    return { data: true };
  };

  const loginWithEmail = async (email, password) => {
    // Try Supabase first
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data?.user) return { data };
        // If Supabase fails, fall through to local auth
      } catch (e) {
        console.log('Supabase login failed, trying local auth');
      }
    }

    // Local auth fallback
    const users = getLocalUsers();
    const found = users.find(u => u.email === email && u.password === password);
    if (!found) {
      return { error: 'Invalid email or password. Please check your credentials or sign up first.' };
    }
    const localUser = { id: found.id, email: found.email, name: found.name, avatar: null };
    setUser(localUser);
    setIsDemo(false);
    saveLocalSession(localUser);
    return { data: localUser };
  };

  const signUpWithEmail = async (email, password, name) => {
    // Try Supabase first
    if (supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } }
        });
        if (!error && data?.user) {
          // Also save locally so local login works as fallback
          const users = getLocalUsers();
          if (!users.find(u => u.email === email)) {
            users.push({ id: data.user.id, email, password, name });
            saveLocalUsers(users);
          }
          return { data };
        }
      } catch (e) {
        console.log('Supabase signup failed, using local auth');
      }
    }

    // Local auth fallback
    const users = getLocalUsers();
    if (users.find(u => u.email === email)) {
      return { error: 'An account with this email already exists. Please log in instead.' };
    }
    if (password.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }
    const newUser = { id: 'local_' + Date.now(), email, password, name };
    users.push(newUser);
    saveLocalUsers(users);

    const sessionUser = { id: newUser.id, email: newUser.email, name: newUser.name, avatar: null };
    setUser(sessionUser);
    setIsDemo(false);
    saveLocalSession(sessionUser);
    return { data: sessionUser };
  };

  const logout = async () => {
    if (isDemo) {
      setUser(null);
      setIsDemo(false);
      saveLocalSession(null);
      return;
    }
    if (supabase) {
      try { await supabase.auth.signOut(); } catch (e) { /* ignore */ }
    }
    setUser(null);
    setIsDemo(false);
    saveLocalSession(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isDemo, loginDemo, loginWithGoogle, loginWithEmail, signUpWithEmail, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};
