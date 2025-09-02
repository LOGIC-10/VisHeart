"use client";
import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function AnalyzePage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [token, setToken] = useState<string>("");
  const [mediaId, setMediaId] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

  useEffect(() => {
    const t = localStorage.getItem('token') || "";
    setToken(t);
  }, []);
  const [analysis, setAnalysis] = useState<any>(null);

  function handleFileChange() {
    const file = fileInput.current?.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleUpload() {
    if (!fileInput.current?.files?.[0]) return;
    const file = fileInput.current.files[0];
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/media/upload', { method: 'POST', body: form, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const data = await res.json();
    setMediaId(data.id);
  }

  async function handleAnalyze() {
    if (!fileInput.current?.files?.[0]) return;
    const file = fileInput.current.files[0];
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/analysis/analyze', { method: 'POST', body: form });
    const data = await res.json();
    setAnalysis(data);
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Analyze Heart Sound</h2>
      <input type="file" accept="audio/*" ref={fileInput} onChange={handleFileChange} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button onClick={handleUpload}>Upload (encrypted)</button>
        <button onClick={handleAnalyze}>Analyze</button>
      </div>
      {previewUrl && (
        <audio src={previewUrl} controls style={{ display: 'block', marginTop: 12, width: 600 }} />
      )}
      {mediaId && <p>Uploaded media id: {mediaId}</p>}
      {analysis && (
        <div style={{ marginTop: 16 }}>
          <p>Sample rate: {analysis.sr}</p>
          <p>Duration: {analysis.duration_sec?.toFixed?.(2)} s</p>
          <p>HR proxy: {analysis.heart_rate_bpm_proxy?.toFixed?.(1)} bpm</p>
          <p>SNR proxy: {analysis.snr_proxy_db?.toFixed?.(1)} dB</p>
          <Waveform data={analysis.waveform} />
          <Mel data={analysis.mel} />
        </div>
      )}
    </div>
  );
}

function Waveform({ data }: { data: number[] }) {
  if (!data) return null;
  const width = 800;
  const height = 120;
  const mid = height / 2;
  const max = Math.max(1, ...data.map(Math.abs));
  const points = data.map((v, i) => `${(i / data.length) * width},${mid - (v / max) * (height / 2)}`).join(' ');
  return (
    <svg width={width} height={height} style={{ background: '#0b1220', marginTop: 12 }}>
      <polyline fill="none" stroke="#22c55e" strokeWidth={1} points={points} />
    </svg>
  );
}

function Mel({ data }: { data: number[][] }) {
  if (!data) return null;
  const rows = data.length;
  const cols = data[0]?.length || 0;
  const cell = 4;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: 0, marginTop: 12 }}>
      {data.flat().map((v, idx) => {
        const norm = Math.max(0, Math.min(1, (v + 80) / 80));
        const hue = 200 - norm * 200;
        return <div key={idx} style={{ width: cell, height: cell, backgroundColor: `hsl(${hue} 90% 50%)` }} />
      })}
    </div>
  );
}

