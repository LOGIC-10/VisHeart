"use client";
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function CommunityPage() {
  const { data } = useSWR('/api/community/posts', fetcher);
  return (
    <div style={{ padding: 20 }}>
      <h2>Community</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px,1fr))', gap: 16 }}>
        {(data || []).map((p: any) => (
          <div key={p.id} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{new Date(p.created_at).toLocaleString()}</div>
            <div style={{ marginTop: 8 }}>{p.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

