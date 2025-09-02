"use client";
import { useEffect, useState } from 'react';

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch('/api/users/me', { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(r => r.json()).then(d => { if (d) { setDisplayName(d.display_name || ""); setBio(d.bio || ""); } });
  }, []);
  async function save() {
    const token = localStorage.getItem('token') || '';
    await fetch('/api/users/me', { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ display_name: displayName, bio }) });
    alert('Saved');
  }
  return (
    <div style={{ padding: 20 }}>
      <h2>Settings</h2>
      <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
        <label>Display name</label>
        <input value={displayName} onChange={e => setDisplayName(e.target.value)} />
        <label>Bio</label>
        <textarea value={bio} onChange={e => setBio(e.target.value)} />
        <button onClick={save}>Save</button>
      </div>
    </div>
  );
}

