import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import WaveSurfer from 'wavesurfer.js';
import './App.css';

function App() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [file, setFile] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const waveformRef = useRef(null);
  const wavesurfer = useRef(null);

  useEffect(() => {
    if (!file || !waveformRef.current) return;
    if (wavesurfer.current) wavesurfer.current.destroy();

    wavesurfer.current = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: '#334155',
      progressColor: '#6366f1',
      cursorColor: '#818cf8',
      barWidth: 3,
      barGap: 2,
      barRadius: 3,
      height: 72,
      normalize: true,
    });

    const url = URL.createObjectURL(file);
    wavesurfer.current.load(url);
    wavesurfer.current.on('ready', () => setDuration(wavesurfer.current.getDuration()));
    wavesurfer.current.on('audioprocess', () => setCurrentTime(wavesurfer.current.getCurrentTime()));
    wavesurfer.current.on('finish', () => { setIsPlaying(false); setCurrentTime(0); });

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFile = (f) => {
    if (f && f.type.startsWith('audio/')) {
      setFile(f); setResult(null); setIsPlaying(false); setCurrentTime(0);
    }
  };

  const togglePlay = () => {
    if (!wavesurfer.current) return;
    wavesurfer.current.playPause();
    setIsPlaying(p => !p);
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const analyzeAudio = async () => {
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('audio', file);
    try {
      const res = await axios.post('http://localhost:5000/api/detect', fd);
      setResult(res.data);
    } catch {
      alert('Check if backend server is running on port 5000');
    } finally {
      setLoading(false);
    }
  };

  const isDeepfake = result?.label === 'Deepfake';
  const confidence = result ? (result.score * 100).toFixed(1) : 0;

  return (
    <div className="shell">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      {/* ── Left Panel ── */}
      <div className="left-panel">
        <div className="brand-row">
          <div className="logo-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="22"/>
              <line x1="8" y1="22" x2="16" y2="22"/>
            </svg>
          </div>
          <span className="brand-name">VishingDetect</span>
        </div>

        <h1 className="hero-heading">
          Detect AI<br />
          <span className="gradient-text">Voice Fraud</span><br />
          Instantly.
        </h1>

        <p className="hero-sub">
          Upload any audio clip and our hybrid CNN-LSTM ensemble model will analyze it for synthetic voice artifacts in seconds.
        </p>

        <div className="stat-row">
          <div className="stat">
            <span className="stat-num">96%</span>
            <span className="stat-label">Accuracy</span>
          </div>
          <div className="stat">
            <span className="stat-num">{'<10s'}</span>
            <span className="stat-label">Analysis time</span>
          </div>
          <div className="stat">
            <span className="stat-num">2</span>
            <span className="stat-label">Model layers</span>
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="right-panel">
        <div className="card">
          <p className="card-title">Analyze Audio</p>

          {/* Upload */}
          <div
            className={`upload-zone ${dragOver ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            onClick={() => document.getElementById('file-input').click()}
          >
            <input id="file-input" type="file" className="hidden-input" onChange={(e) => handleFile(e.target.files[0])} accept="audio/*" />
            {file ? (
              <div className="file-info">
                <div className="file-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
                  </svg>
                </div>
                <div>
                  <p className="file-name">{file.name}</p>
                  <p className="file-size">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <div className="file-check">✓</div>
              </div>
            ) : (
              <div className="upload-prompt">
                <div className="upload-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <p className="upload-title">Drop audio file here</p>
                <p className="upload-hint">or click to browse — WAV, MP3, M4A</p>
              </div>
            )}
          </div>

          {/* Waveform Player */}
          {file && (
            <div className="player">
              <button className="play-btn" onClick={togglePlay}>
                {isPlaying ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                )}
              </button>
              <div className="waveform-wrap">
                <div ref={waveformRef} className="waveform" />
                <div className="time-row">
                  <span>{fmt(currentTime)}</span>
                  <span>{fmt(duration)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Button */}
          <button
            className={`analyze-btn ${loading ? 'loading' : ''} ${!file ? 'disabled' : ''}`}
            disabled={!file || loading}
            onClick={analyzeAudio}
          >
            {loading ? (
              <><span className="spinner" /> Analyzing patterns...</>
            ) : (
              <>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                Run Detection
              </>
            )}
          </button>
        </div>

        {/* Result */}
        {result && (
          <div className={`result-card ${isDeepfake ? 'result-fake' : 'result-real'}`}>
            <div className="result-header">
              <div className={`result-icon ${isDeepfake ? 'icon-fake' : 'icon-real'}`}>
                {isDeepfake ? (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                ) : (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                )}
              </div>
              <div className="result-text">
                <p className="result-label">{isDeepfake ? 'AI Generated Voice' : 'Authentic Human Voice'}</p>
                <p className="result-desc">
                  {isDeepfake ? 'Synthetic voice artifacts detected in this audio.' : 'No deepfake artifacts detected in this audio.'}
                </p>
              </div>
            </div>

            <div className="confidence-section">
              <div className="confidence-header">
                <span className="confidence-label">Confidence Score</span>
                <span className="confidence-value">{confidence}%</span>
              </div>
              <div className="confidence-track">
                <div className={`confidence-fill ${isDeepfake ? 'fill-fake' : 'fill-real'}`} style={{ width: `${confidence}%` }} />
              </div>
            </div>

            <div className="model-pills">
              <span className="pill"><span className="pill-dot" />CNN Layer</span>
              <span className="pill"><span className="pill-dot" />LSTM Layer</span>
              <span className="pill"><span className="pill-dot" />Ensemble</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
