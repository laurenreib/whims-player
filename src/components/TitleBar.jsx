import React from 'react';
import styles from './TitleBar.module.css';

function Bow({ size = 20 }) {
  return (
    <svg width={size} height={size*0.65} viewBox="0 0 22 15" style={{imageRendering:'pixelated',flexShrink:0}}>
      <rect x="0" y="3" width="4" height="6" fill="#E8B4C4"/>
      <rect x="1" y="2" width="5" height="8" fill="#D4889C"/>
      <rect x="2" y="1" width="4" height="10" fill="#E8B4C4"/>
      <rect x="18" y="3" width="4" height="6" fill="#E8B4C4"/>
      <rect x="16" y="2" width="5" height="8" fill="#D4889C"/>
      <rect x="16" y="1" width="4" height="10" fill="#E8B4C4"/>
      <rect x="8" y="5" width="6" height="4" fill="#C47888"/>
      <rect x="9" y="4" width="4" height="6" fill="#E8B4C4"/>
      <rect x="10" y="6" width="2" height="2" fill="#fff" opacity="0.5"/>
    </svg>
  );
}

export default function TitleBar({ user, onLogout }) {
  const drag   = { WebkitAppRegion:'drag', userSelect:'none' };
  const noDrag = { WebkitAppRegion:'no-drag' };

  return (
    <div className={styles.bar} style={drag}>
      <div className={styles.bows}>
        <Bow size={18}/><Bow size={18}/>
      </div>

      <div className={styles.controls} style={noDrag}>
        {user && (
          <button className={styles.userBtn} onClick={onLogout}
            title={`${user.display_name} — click to logout`}>
            ✦ {user.display_name}
          </button>
        )}
        <button className={`${styles.winBtn} ${styles.minimize}`}
          onClick={() => window.electronAPI?.minimize()}>_</button>
        <button className={`${styles.winBtn} ${styles.maximize}`}
          onClick={() => window.electronAPI?.maximize()}>□</button>
        <button className={`${styles.winBtn} ${styles.close}`}
          onClick={() => window.electronAPI?.close()}>✕</button>
      </div>
    </div>
  );
}
