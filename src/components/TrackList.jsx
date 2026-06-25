import React, { useMemo } from 'react';
import styles from './TrackList.module.css';

function MiniDisc({ type, color, size = 22 }) {
  const id = `disc-${type}-${color.replace('#','')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 22 22"
      style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
      {type === 'vinyl' ? (
        <VinylPath cx={11} cy={11} r={10} color={color} />
      ) : (
        <CDPath cx={11} cy={11} r={10} silver={type === 'cd-silver'} />
      )}
      {/* center hole */}
      <circle cx={11} cy={11} r={2} fill="#888" />
      <circle cx={11} cy={11} r={1} fill="#ccc" />
    </svg>
  );
}

function VinylPath({ cx, cy, r, color }) {
  const px = 2;
  const cells = [];
  for (let dy = -r; dy < r; dy += px) {
    for (let dx = -r; dx < r; dx += px) {
      const d = Math.sqrt(dx*dx+dy*dy);
      if (d > r || d < 2) continue;
      let fill;
      if (d < r * 0.38) {
        const ang = (Math.atan2(dy,dx) + Math.PI) / (Math.PI*2);
        const seg = Math.floor(ang * 4);
        const cols = [color, '#E8C44A', lighten(color, 30), '#8BAF6E'];
        fill = cols[seg % cols.length];
      } else {
        const band = Math.floor(d/px)%3;
        fill = ['#111','#1a1a1a','#222'][band];
      }
      cells.push(<rect key={`${dx},${dy}`} x={cx+dx} y={cy+dy} width={px} height={px} fill={fill}/>);
    }
  }
  return <>{cells}</>;
}

function CDPath({ cx, cy, r, silver }) {
  const px = 2;
  const cells = [];
  const silvers = ['#d8d8e8','#e0d8f0','#f0d8e8','#f0e8d8','#f8f0d8','#d8f0d8','#d8f0f0','#d8d8f0'];
  const darks   = ['#181828','#1c1820','#20181c','#221820','#22181a','#181c18','#18201c','#181820'];
  for (let dy = -r; dy < r; dy += px) {
    for (let dx = -r; dx < r; dx += px) {
      const d = Math.sqrt(dx*dx+dy*dy);
      if (d > r || d < 2) continue;
      const ang = (Math.atan2(dy,dx)+Math.PI)/(Math.PI*2);
      const sec = Math.floor(ang*8);
      let fill;
      if (silver) fill = d > r-2 ? '#b0b0c0' : silvers[sec];
      else        fill = d > r-2 ? '#0c0c14' : darks[sec];
      cells.push(<rect key={`${dx},${dy}`} x={cx+dx} y={cy+dy} width={px} height={px} fill={fill}/>);
    }
  }
  return <>{cells}</>;
}

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1),16);
  const r = Math.min(255,((n>>16)&0xff)+amt);
  const g = Math.min(255,((n>>8) &0xff)+amt);
  const b = Math.min(255,(n      &0xff)+amt);
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

const DISC_COLORS = [
  '#C4A8D4','#8BAF6E','#E8C44A','#6BA89C',
  '#E8B4C4','#C4432A','#E8C4A0','#4a7a72',
];

function fmtMs(ms) {
  if (!ms) return '—';
  const s = Math.floor(ms/1000);
  return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
}

export default function TrackList({ tracks, curIdx, onSelect, getDiscType, discColors }) {
  if (!tracks.length) {
    return (
      <div className={styles.empty}>
        <span>no tracks loaded — pick a playlist ✦</span>
      </div>
    );
  }
  return (
    <div className={styles.list}>
      {tracks.map((t, i) => {
        const dtype = getDiscType(i);
        const color = (discColors || DISC_COLORS)[i % (discColors||DISC_COLORS).length];
        const isActive = i === curIdx;
        return (
          <div key={t.id || i}
            className={`${styles.row} ${isActive ? styles.activeRow : ''}`}
            onClick={() => onSelect(i)}>
            <MiniDisc type={dtype} color={color} size={22} />
            <span className={styles.num}>{String(i+1).padStart(2,'0')}</span>
            <div className={styles.info}>
              <div className={styles.name}>{t.name}</div>
              <div className={styles.artist}>{t.artist}</div>
            </div>
            <span className={styles.dur}>{fmtMs(t.duration)}</span>
            {!t.preview && <span className={styles.noPreviewDot} title="no 30s preview">◇</span>}
          </div>
        );
      })}
    </div>
  );
}
