import './globals.css';

export const metadata = { title: 'Heart Community', description: 'Upload and analyze heart sounds' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI' }}>
        {children}
      </body>
    </html>
  );
}

