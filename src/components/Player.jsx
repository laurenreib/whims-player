import React, { useState, useEffect, useRef, useCallback } from 'react';
import RecordPlayerScene from './RecordPlayerScene.jsx';
import TrackList from './TrackList.jsx';
import PlaylistPicker from './PlaylistPicker.jsx';
import styles from './Player.module.css';

const DISC_COLORS = ['#C4A8D4','#8BAF6E','#E8C44A','#6BA89C','#E8B4C4','#C4432A','#E8C4A0','#4a7a72'];
function getDiscType(i) { return i % 2 === 0 ? 'vinyl' : 'cd-silver'; }
function fmtMs(ms) {
  if (!ms || ms < 0) return '0:00';
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
}

export default function Player({ user }) {
  const [playlists,  setPlaylists]  = useState([]);
  const [playlist,   setPlaylist]   = useState(null);
  const [tracks,     setTracks]     = useState([]);
  const [cur,        setCur]        = useState(-1);
  const [playing,    setPlaying]    = useState(false);
  const [shuffle,    setShuffle]    = useState(false);
  const [position,   setPosition]   = useState(0);
  const [duration,   setDuration]   = useState(0);
  const [spinAngle,  setSpinAngle]  = useState(0);
  const [loadingPl,  setLoadingPl]  = useState(false);
  const [view,       setView]       = useState('player');
  const [volume,     setVolume]     = useState(80);
  const [error,      setError]      = useState(null);
  const [transferring, setTransferring] = useState(false);
  // Real track info from Spotify polling
  const [liveTrack,  setLiveTrack]  = useState(null);

  const posRef      = useRef(0);
  const playingRef  = useRef(false);
  const barRef      = useRef(null);
  const spinRef     = useRef(null);
  const tracksRef   = useRef([]);
  const deviceRef   = useRef(null);
  const curRef      = useRef(-1);
  const pollRef     = useRef(null);

  useEffect(() => { tracksRef.current = tracks; }, [tracks]);
  useEffect(() => { curRef.current = cur; }, [cur]);

  // ── SPIN LOOP ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (playing) {
      const tick = () => {
        setSpinAngle(a => (a + 0.6) % 360);
        posRef.current = Math.min(posRef.current + 50, duration || posRef.current + 50);
        setPosition(posRef.current);
        spinRef.current = setTimeout(tick, 50);
      };
      spinRef.current = setTimeout(tick, 50);
    } else {
      clearTimeout(spinRef.current);
    }
    return () => clearTimeout(spinRef.current);
  }, [playing, duration]);

  // ── POLL SPOTIFY every 2s ─────────────────────────────────────────────
  const poll = useCallback(async () => {
    const data = await window.electronAPI.spotifyAPI('GET', '/v1/me/player');
    if (!data || data.error || !data.item) return;

    const isPlaying = data.is_playing;
    const pos       = data.progress_ms || 0;
    const dur       = data.item.duration_ms || 0;
    const item      = data.item;

    // Update device silently
    if (data.device?.id) deviceRef.current = data.device.id;

    // Sync position (only jump if drifted > 1.5s)
    if (Math.abs(posRef.current - pos) > 1500) {
      posRef.current = pos;
      setPosition(pos);
    }
    setDuration(dur);

    if (isPlaying !== playingRef.current) {
      setPlaying(isPlaying);
      playingRef.current = isPlaying;
    }

    // Always update live track from Spotify (album art, name, artist)
    setLiveTrack({
      id:       item.id,
      name:     item.name,
      artist:   item.artists?.map(a => a.name).join(', ') || '',
      duration: item.duration_ms,
      image:    item.album?.images?.[1]?.url || item.album?.images?.[0]?.url,
      album:    item.album?.name || '',
    });

    // Sync cur index to what Spotify is actually playing
    if (item.id && tracksRef.current.length > 0) {
      const idx = tracksRef.current.findIndex(t => t.id === item.id);
      if (idx >= 0) setCur(idx);
    }
  }, []);

  useEffect(() => {
    poll();
    pollRef.current = setInterval(poll, 2000);
    return () => clearInterval(pollRef.current);
  }, [poll]);

  // ── FETCH PLAYLISTS ───────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const data = await window.electronAPI.spotifyAPI('GET', '/v1/me/playlists?limit=20');
      if (data?.items) setPlaylists(data.items);
    })();
  }, []);

  // ── GET/TRANSFER TO BEST DEVICE ───────────────────────────────────────
  const getDevice = useCallback(async () => {
    const data = await window.electronAPI.spotifyAPI('GET', '/v1/me/player/devices');
    const devs = data?.devices || [];
    if (!devs.length) return null;
    // Prefer: already active → Mac computer → any
    const active  = devs.find(d => d.is_active);
    const mac     = devs.find(d => d.type === 'Computer');
    const target  = active || mac || devs[0];
    deviceRef.current = target.id;
    // Silently transfer if not active
    if (!active || active.id !== target.id) {
      await window.electronAPI.spotifyAPI('PUT', '/v1/me/player', {
        device_ids: [target.id], play: false,
      });
      await new Promise(r => setTimeout(r, 600));
    }
    return target;
  }, []);

  // ── LOAD PLAYLIST ─────────────────────────────────────────────────────
  const loadPlaylist = useCallback(async (pl) => {
    setLoadingPl(true);
    setPlaylist(pl);
    setError(null);
    setView('player');

    const data = await window.electronAPI.spotifyAPI(
      'GET', `/v1/playlists/${pl.id}/tracks?limit=50`
    );

    if (data?.items) {
      const t = data.items
        .filter(it => it?.track?.id && it.track.type === 'track')
        .map(it => ({
          id:       it.track.id,
          uri:      it.track.uri,
          name:     it.track.name,
          artist:   it.track.artists?.map(a => a.name).join(', ') || '',
          duration: it.track.duration_ms,
          image:    it.track.album?.images?.[1]?.url || it.track.album?.images?.[0]?.url,
          album:    it.track.album?.name || '',
        }));
      setTracks(t);
      tracksRef.current = t;
      setCur(0);
      setLoadingPl(false);
      if (t.length > 0) await doPlay(t, 0);
      return;
    }
    setLoadingPl(false);
  }, []);

  // ── PLAY ──────────────────────────────────────────────────────────────
  const doPlay = useCallback(async (list, idx) => {
    if (!list?.length || idx < 0) return;
    setError(null);
    setTransferring(true);
    setCur(idx);
    setSpinAngle(0);
    setPosition(0);
    posRef.current = 0;

    const device = await getDevice();
    if (!device) {
      setError('Open the Spotify app on your Mac first, then try again');
      setTransferring(false);
      return;
    }

    const uris   = list.map(t => t.uri);
    const result = await window.electronAPI.spotifyAPI(
      'PUT',
      `/v1/me/player/play?device_id=${device.id}`,
      { uris, offset: { position: idx }, position_ms: 0 }
    );

    setTransferring(false);

    if (result?.error) {
      setError(result.error.status === 403
        ? 'Spotify Premium required'
        : `Error: ${result.error.message}`);
      return;
    }

    setPlaying(true);
    playingRef.current = true;
    setDuration(list[idx]?.duration || 0);
    // Poll immediately to get album art
    setTimeout(poll, 800);
  }, [getDevice, poll]);

  const playTrack = useCallback((idx) => { curRef.current = idx; doPlay(tracksRef.current, idx); }, [doPlay]);

  const togglePlay = useCallback(async () => {
    if (curRef.current < 0 && tracksRef.current.length > 0) {
      doPlay(tracksRef.current, 0); return;
    }
    setError(null);
    if (playingRef.current) {
      await window.electronAPI.spotifyAPI('PUT', '/v1/me/player/pause');
      setPlaying(false); playingRef.current = false;
    } else {
      await window.electronAPI.spotifyAPI('PUT', '/v1/me/player/play');
      setPlaying(true); playingRef.current = true;
    }
  }, [doPlay]);

  const prev = useCallback(async () => {
    const list = tracksRef.current;
    if (!list.length) return;
    if (position > 3000) {
      await window.electronAPI.spotifyAPI('PUT', '/v1/me/player/seek?position_ms=0');
      setPosition(0); posRef.current = 0;
    } else {
      const idx = curRef.current <= 0 ? list.length - 1 : curRef.current - 1;
      doPlay(list, idx);
    }
  }, [position, doPlay]);

  const next = useCallback(() => {
    const list = tracksRef.current;
    if (!list.length) return;
    const idx = shuffle
      ? Math.floor(Math.random() * list.length)
      : (curRef.current + 1) % list.length;
    doPlay(list, idx);
  }, [shuffle, doPlay]);

  const seek = useCallback(async (e) => {
    if (!duration || !barRef.current) return;
    const rect = barRef.current.getBoundingClientRect();
    const ms   = Math.floor(Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)) * duration);
    setPosition(ms); posRef.current = ms;
    await window.electronAPI.spotifyAPI('PUT', `/v1/me/player/seek?position_ms=${ms}`);
  }, [duration]);

  const changeVolume = useCallback(async (v) => {
    setVolume(v);
    await window.electronAPI.spotifyAPI('PUT', `/v1/me/player/volume?volume_percent=${v}`);
  }, []);

  // Show live Spotify track if available, else fall back to playlist track
  const displayTrack = liveTrack || tracks[cur] || null;
  const discType     = cur >= 0 ? getDiscType(cur) : 'vinyl';
  const trackColor   = DISC_COLORS[Math.abs(cur) % DISC_COLORS.length];
  const pct          = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <div className={styles.wrap}>
      <div className={styles.scene}>
        <RecordPlayerScene playing={playing} discType={discType}
          trackColor={trackColor} spinAngle={spinAngle} />
      </div>

      <div className={styles.panel}>
        {/* TABS */}
        <div className={styles.tabs}>
          {['player','tracklist','playlist'].map(t => (
            <button key={t}
              className={`${styles.tab} ${view===t?styles.activeTab:''}`}
              onClick={() => setView(t)}>
              {t==='player'?'♪ now playing':t==='tracklist'?'≡ tracks':'✦ playlists'}
            </button>
          ))}
        </div>

        {view === 'player' && (
          <div className={styles.nowPlaying}>

            {error && <div className={styles.sdkError}>{error}</div>}

            {/* No playlist picked yet */}
            {!playlist && !displayTrack && !loadingPl && (
              <div className={styles.emptyState}>
                pick a playlist to start ✦
                <button className={`pxbtn lav ${styles.pickBtn}`}
                  onClick={() => setView('playlist')}>
                  ✦ open playlists
                </button>
              </div>
            )}

            {(loadingPl || transferring) && (
              <div className={styles.emptyState}>
                {loadingPl ? '♻ loading playlist...' : '♻ starting playback...'}
              </div>
            )}

            {displayTrack && !loadingPl && !transferring && (
              <>
                {/* ALBUM ART + TRACK INFO */}
                <div className={styles.trackMeta}>
                  {displayTrack.image
                    ? <img src={displayTrack.image} alt="" className={styles.albumArt} />
                    : <div className={styles.albumPlaceholder}>♪</div>
                  }
                  <div className={styles.trackText}>
                    <div className={styles.nowLabel}>now playing—</div>
                    <div className={styles.trackName}>{displayTrack.name}</div>
                    <div className={styles.trackArtist}>by {displayTrack.artist}</div>
                    {displayTrack.album && (
                      <div className={styles.albumName}>{displayTrack.album}</div>
                    )}
                    <div className={styles.discBadge}>
                      {discType === 'vinyl' ? '♪ vinyl' : '◉ cd'} · {fmtMs(displayTrack.duration)}
                    </div>
                  </div>
                </div>

                {/* PROGRESS BAR */}
                <div className={styles.progressRow}>
                  <span className={styles.timeLbl}>{fmtMs(position)}</span>
                  <div className={styles.progressBar} ref={barRef} onClick={seek}>
                    <div className={styles.progressFill} style={{ width:`${pct}%` }} />
                    <div className={styles.playhead}    style={{ left:`${pct}%` }} />
                  </div>
                  <span className={styles.timeLbl}>{fmtMs(duration||displayTrack.duration)}</span>
                </div>

                {/* PLAY / PAUSE / SKIP BUTTONS */}
                <div className={styles.controls}>
                  <button className={`pxbtn pb2 ${styles.ctrlBtn}`} onClick={prev}
                    title="previous">◀◀</button>
                  <button className={`pxbtn primary pb2 ${styles.playBtn}`}
                    onClick={togglePlay}>
                    {playing ? '⏸ pause' : '▶ play'}
                  </button>
                  <button className={`pxbtn pb2 ${styles.ctrlBtn}`} onClick={next}
                    title="next">▶▶</button>
                  <button
                    className={`pxbtn pb2 ${styles.ctrlBtn} ${shuffle?styles.activeCtrl:''}`}
                    onClick={() => setShuffle(s=>!s)} title="shuffle">⇄</button>
                </div>

                {/* VOLUME */}
                <div className={styles.volumeRow}>
                  <span className={styles.volIcon}>♪</span>
                  <input type="range" min="0" max="100" value={volume}
                    className={styles.volumeSlider}
                    onChange={e => changeVolume(Number(e.target.value))} />
                  <span className={styles.volVal}>{volume}</span>
                </div>
              </>
            )}
          </div>
        )}

        {view === 'tracklist' && (
          <TrackList tracks={tracks} curIdx={cur} onSelect={playTrack}
            getDiscType={getDiscType} discColors={DISC_COLORS} />
        )}
        {view === 'playlist' && (
          <PlaylistPicker playlists={playlists} current={playlist}
            onSelect={loadPlaylist} loading={loadingPl} />
        )}
      </div>
    </div>
  );
}
