'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Login gagal')
        return
      }

      router.push('/admin/dashboard')
    } catch (err) {
      setError('Terjadi kesalahan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
  minHeight: '100vh',
  /* Kombinasi linear-gradient untuk overlay dan url() untuk gambar */
  background: 'linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.7)), url("https://smawarga.sch.id/wp-content/uploads/2023/12/016845ed-c702-4438-8297-ac273e2b13aa.jpg") center/cover no-repeat',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: '"DM Mono", "JetBrains Mono", monospace',
  padding: '20px'
}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
        
        * { box-sizing: border-box; }
        
        .login-card {
          width: 100%;
          max-width: 400px;
          background: #fff;
          border: 1px solid #222;
          border-radius: 12px;
          padding: 40px;
          position: relative;
          overflow: hidden;
        }
        
        .login-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, #444, transparent);
        }
        
        .brand {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
        }

        .brand img {
        width: 3rem;
        }
        
        .brand-icon {
          width: 36px; height: 36px;
          background: #fff;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
        }
        
        .brand-text {
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          font-weight: 500;
          letter-spacing: 0.5px;
        }
        
        .brand-sub {
          color: #555;
          font-size: 11px;
          font-family: 'DM Mono', monospace;
          letter-spacing: 1px;
          text-transform: uppercase;
        }
        
        h1 {
          font-family: 'DM Sans', sans-serif;
          font-size: 24px;
          font-weight: 600;
          color: #000;
          margin: 0 0 6px;
        }
        
        .subtitle {
          color: #555;
          font-size: 13px;
          margin: 0 0 28px;
          font-family: 'DM Sans', sans-serif;
        }
        
        .field {
          margin-bottom: 16px;
        }
        
        label {
          display: block;
          color: #666;
          font-size: 11px;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-bottom: 8px;
          font-family: 'DM Mono', monospace;
        }
        
        input[type="text"],
        input[type="password"] {
          width: 100%;
          background: #0a0a0a;
          border: 1px solid #222;
          border-radius: 8px;
          padding: 12px 14px;
          color: #fff;
          font-family: 'DM Mono', monospace;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
          appearance: none;
        }
        
        input[type="text"]:focus,
        input[type="password"]:focus {
          border-color: #444;
          background: #0d0d0d;
        }
        
        input::placeholder { color: #333; }
        
        .error-box {
          background: #1a0a0a;
          border: 1px solid #3d1515;
          border-radius: 8px;
          padding: 10px 14px;
          color: #e05555;
          font-size: 13px;
          margin-bottom: 16px;
          font-family: 'DM Sans', sans-serif;
        }
        
        .btn-login {
          width: 100%;
          background: bisque;
          color: #000;
          border: none;
          border-radius: 8px;
          padding: 13px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          margin-top: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        
        .btn-login:hover:not(:disabled) {
          background: #e8e8e8;
        }
        
        .btn-login:active:not(:disabled) {
          transform: scale(0.99);
        }
        
        .btn-login:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        
        .spinner {
          width: 16px; height: 16px;
          border: 2px solid #00000030;
          border-top-color: #000;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        
        @keyframes spin { to { transform: rotate(360deg); } }
        
        .footer-note {
          margin-top: 24px;
          text-align: center;
          color: #333;
          font-size: 12px;
          font-family: 'DM Mono', monospace;
        }
        
        .footer-note a {
          color: #555;
          text-decoration: none;
        }
        
        .footer-note a:hover { color: #888; }
        
        .dots {
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background-image: radial-gradient(circle, #ffffff06 1px, transparent 1px);
          background-size: 28px 28px;
          pointer-events: none;
          border-radius: 12px;
        }
      `}</style>

      <div className="login-card">
        <div className="dots" />
        
        <div className="brand">
          <img src="/warga.png" alt="" />
        </div>

        <h1>Sign in</h1>
        <p className="subtitle">Masuk ke dashboard admin untuk mengelola quiz</p>

        <form onSubmit={handleLogin}>
          {error && <div className="error-box">⚠ {error}</div>}
          
          <div className="field">
            <label>Username</label>
            <input
              type="text"
              placeholder="admin"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>
          
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? <div className="spinner" /> : null}
            {loading ? 'Masuk...' : 'Masuk ke Dashboard'}
          </button>
        </form>

        <div className="footer-note">
          <a href="/">← Kembali ke Quiz</a>
        </div>
      </div>
    </div>
  )
}