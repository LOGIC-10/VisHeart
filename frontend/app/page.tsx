"use client";
import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #0f172a, #020617)', color: 'white' }}>
      <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '100px 20px' }}>
        <h1 style={{ fontSize: 56, fontWeight: 700, letterSpacing: -1 }}>Heart Community</h1>
        <p style={{ opacity: 0.8, maxWidth: 800, textAlign: 'center', marginTop: 16 }}>
          Upload your heart sounds, visualize waveforms and spectrograms, and share insights with a supportive community.
        </p>
        <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
          <Link href="/analyze" style={{ padding: '12px 20px', background: '#22c55e', borderRadius: 12 }}>Analyze Now</Link>
          <Link href="/community" style={{ padding: '12px 20px', background: '#0ea5e9', borderRadius: 12 }}>Explore Community</Link>
        </div>
      </section>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, padding: 20 }}>
        {[
          { title: 'What is a heartbeat?', desc: 'A primer on S1/S2 and cardiac cycle.' },
          { title: 'Why heart sounds matter', desc: 'Detect murmurs, rhythm issues, and more.' },
          { title: 'How we analyze', desc: 'Waveform, spectrum, and mel features explained.' },
          { title: 'Privacy & Security', desc: 'Your data is encrypted and under your control.' },
        ].map((card) => (
          <div key={card.title} style={{ background: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 12 }}>
            <h3 style={{ marginTop: 0 }}>{card.title}</h3>
            <p style={{ opacity: 0.8 }}>{card.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

