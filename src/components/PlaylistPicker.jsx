import React from 'react';
import styles from './PlaylistPicker.module.css';

export default function PlaylistPicker({ playlists, current, onSelect, loading }) {
  if (loading) return <div className={styles.loading}>loading playlists...</div>;
  if (!playlists.length) return <div className={styles.loading}>no playlists found ✦</div>;

  return (
    <div className={styles.list}>
      {playlists.map(pl => (
        <div
          key={pl.id}
          className={`${styles.row} ${current?.id === pl.id ? styles.active : ''}`}
          onClick={() => onSelect(pl)}
        >
          {pl.images?.[0]?.url
            ? <img src={pl.images[0].url} alt="" className={styles.img} />
            : <div className={styles.imgPlaceholder}>♪</div>
          }
          <div className={styles.info}>
            <div className={styles.name}>{pl.name || '(unnamed)'}</div>
            <div className={styles.meta}>
              {pl.tracks?.total != null ? `${pl.tracks.total} tracks` : 'tracks'} · {pl.owner?.display_name || ''}
            </div>
          </div>
          {current?.id === pl.id && <span className={styles.check}>✦</span>}
        </div>
      ))}
    </div>
  );
}
