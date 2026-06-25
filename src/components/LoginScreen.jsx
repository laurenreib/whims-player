import React from 'react';
import styles from './LoginScreen.module.css';
import RecordPlayerScene from './RecordPlayerScene.jsx';

export default function LoginScreen({ onLogin, loading, error }) {
  return (
    <div className={styles.wrap}>
      {/* Illustrated scene (static on login) */}
      <div className={styles.scene}>
        <RecordPlayerScene playing={false} discType="vinyl" trackColor="#C4A8D4" />
      </div>

      <div className={styles.card}>
        <div className={styles.nowPlaying}>♪ connect to spotify ♪</div>
        <p className={styles.sub}>log in to load your playlists &amp; start listening</p>

        {error && <div className={styles.err}>{error}</div>}

        <button
          className={`pxbtn primary ${styles.loginBtn}`}
          onClick={onLogin}
          disabled={loading}
        >
          {loading ? '♻ connecting...' : '▶ login with spotify'}
        </button>

        <p className={styles.hint}>
          a browser window will open for spotify login.<br />
          return here after signing in.
        </p>
      </div>
    </div>
  );
}
