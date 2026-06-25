import React, { useState, useEffect, useCallback } from 'react';
import TitleBar from './components/TitleBar.jsx';
import LoginScreen from './components/LoginScreen.jsx';
import Player from './components/Player.jsx';
import styles from './App.module.css';

export default function App() {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true); // checking saved session
  const [logging, setLogging] = useState(false);
  const [error, setError]     = useState(null);

  // Restore saved session on startup — stay logged in between opens
  useEffect(() => {
    window.electronAPI?.spotifyGetSession().then(session => {
      if (session) setUser(session);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleLogin = useCallback(async () => {
    setLogging(true); setError(null);
    try {
      const res = await window.electronAPI.spotifyLogin();
      if (res?.success) setUser({ display_name: res.display_name });
    } catch (e) {
      setError(e.message || 'Login failed — check your Client ID and Secret in main.js');
    } finally { setLogging(false); }
  }, []);

  const handleLogout = useCallback(async () => {
    await window.electronAPI.spotifyLogout();
    setUser(null);
  }, []);

  if (loading) {
    return (
      <div className={styles.shell}>
        <TitleBar user={null} onLogout={null} />
        <div className={styles.body} style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
          <span style={{ fontFamily:"'Press Start 2P',monospace", fontSize:'7px', color:'var(--lav-dk)' }}>
            ♻ loading...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <TitleBar user={user} onLogout={handleLogout} />
      <div className={styles.body}>
        {user
          ? <Player user={user} onLogout={handleLogout} />
          : <LoginScreen onLogin={handleLogin} loading={logging} error={error} />
        }
      </div>
    </div>
  );
}
