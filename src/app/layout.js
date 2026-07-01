import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "AuraSales | AI Sales Call Recording & Coaching Platform",
  description: "Upload sales call recordings and get instant AI-driven performance coaching, objection tracking, transcripts, and feedback for your sales team.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <header style={{ 
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '1.25rem 2rem',
            background: 'rgba(9, 13, 22, 0.7)',
            backdropFilter: 'blur(12px)',
            position: 'sticky',
            top: 0,
            zIndex: 100
          }}>
            <div style={{ 
              maxWidth: '1300px', 
              margin: '0 auto', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center' 
            }}>
              <a href="/" style={{ 
                textDecoration: 'none', 
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 800,
                fontSize: '1.25rem',
                letterSpacing: '-0.025em'
              }}>
                <span style={{ 
                  background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 900,
                  fontSize: '0.9rem'
                }}>A</span>
                AURA<span style={{ color: 'var(--accent-primary)', fontWeight: 400 }}>SALES</span>
              </a>
              <nav style={{ display: 'flex', gap: '1.5rem' }}>
                <a href="/" style={{ color: 'var(--text-primary)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500 }}>Dashboard</a>
                <span style={{ color: 'var(--border-color)' }}>|</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Sales Manager Portal</span>
              </nav>
            </div>
          </header>
          
          <main style={{ flex: 1 }}>
            {children}
          </main>
          
          <footer style={{ 
            borderTop: '1px solid rgba(255, 255, 255, 0.05)', 
            padding: '1.5rem', 
            textAlign: 'center',
            background: 'rgba(9, 13, 22, 0.9)'
          }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              © {new Date().getFullYear()} AuraSales Platform. Powered by Gemini Pro Multimodal AI. All rights reserved.
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
