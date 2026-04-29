'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

type Question = {
  id: number
  category: string
  question: string
  options: string[]
  correctAnswer: number
  difficulty: 'easy' | 'medium' | 'hard'
  points: number
  createdAt: string
}

type LeaderboardEntry = {
  id: number
  name: string
  score: number
  category: string
  createdAt: string
}

const CATEGORIES = [
  'matematika', 'fisika', 'kimia', 'sejarah',
  'bahasa_indonesia', 'bahasa_inggris', 'astronomi'
]

const EMPTY_FORM = {
  category: 'matematika',
  question: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  difficulty: 'easy' as const,
  points: 10,
}

export default function AdminDashboard() {
  const router = useRouter()
  const [tab, setTab] = useState<'questions' | 'leaderboard' | 'add'>('questions')

  // Questions state
  const [questions, setQuestions] = useState<Question[]>([])
  const [qTotal, setQTotal] = useState(0)
  const [qPage, setQPage] = useState(1)
  const [qCategory, setQCategory] = useState('all')
  const [qSearch, setQSearch] = useState('')
  const [qLoading, setQLoading] = useState(false)

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [lbCategory, setLbCategory] = useState('all')
  const [lbLoading, setLbLoading] = useState(false)

  // Form state
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  // Stats
  const [stats, setStats] = useState({ totalQ: 0, totalPlayers: 0 })

  const fetchQuestions = useCallback(async () => {
    setQLoading(true)
    const params = new URLSearchParams({
      page: qPage.toString(),
      limit: '15',
      ...(qCategory !== 'all' && { category: qCategory }),
      ...(qSearch && { search: qSearch }),
    })
    const res = await fetch(`/api/admin/questions?${params}`)
    const data = await res.json()
    if (res.ok) {
      setQuestions(data.data)
      setQTotal(data.count)
    }
    setQLoading(false)
  }, [qPage, qCategory, qSearch])

  const fetchLeaderboard = useCallback(async () => {
    setLbLoading(true)
    const params = new URLSearchParams({
      limit: '50',
      ...(lbCategory !== 'all' && { category: lbCategory }),
    })
    const res = await fetch(`/api/admin/leaderboard?${params}`)
    const data = await res.json()
    if (res.ok) setLeaderboard(data.data)
    setLbLoading(false)
  }, [lbCategory])

  const fetchStats = useCallback(async () => {
    const [qRes, lbRes] = await Promise.all([
      fetch('/api/admin/questions?limit=1'),
      fetch('/api/admin/leaderboard?limit=1'),
    ])
    const [qData, lbData] = await Promise.all([qRes.json(), lbRes.json()])
    setStats({ totalQ: qData.count || 0, totalPlayers: lbData.count || 0 })
  }, [])

  useEffect(() => { fetchQuestions() }, [fetchQuestions])
  useEffect(() => { fetchLeaderboard() }, [fetchLeaderboard])
  useEffect(() => { fetchStats() }, [fetchStats])

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' })
    router.push('/admin/login')
  }

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    const filledOptions = form.options.filter(o => o.trim())
    if (filledOptions.length < 2) {
      setFormError('Minimal 2 pilihan jawaban harus diisi')
      return
    }
    if (!form.options[form.correctAnswer]?.trim()) {
      setFormError('Pilih jawaban yang benar')
      return
    }

    setFormLoading(true)
    const url = editingId ? `/api/admin/questions/${editingId}` : '/api/admin/questions'
    const method = editingId ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()
    setFormLoading(false)

    if (!res.ok) {
      setFormError(data.error || 'Gagal menyimpan')
      return
    }

    setFormSuccess(editingId ? 'Pertanyaan berhasil diupdate!' : 'Pertanyaan berhasil ditambahkan!')
    setForm(EMPTY_FORM)
    setEditingId(null)
    fetchQuestions()
    fetchStats()
    setTimeout(() => setFormSuccess(''), 3000)
  }

  const handleEdit = (q: Question) => {
    setForm({
      category: q.category,
      question: q.question,
      options: q.options.length === 4 ? q.options : [...q.options, '', '', '', ''].slice(0, 4),
      correctAnswer: q.correctAnswer,
      difficulty: q.difficulty,
      points: q.points,
    })
    setEditingId(q.id)
    setTab('add')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus pertanyaan ini?')) return
    await fetch(`/api/admin/questions/${id}`, { method: 'DELETE' })
    fetchQuestions()
    fetchStats()
  }

  const handleDeleteLb = async (id: number) => {
    if (!confirm('Hapus entry ini?')) return
    await fetch(`/api/admin/leaderboard?id=${id}`, { method: 'DELETE' })
    fetchLeaderboard()
    fetchStats()
  }

  const handleClearLeaderboard = async () => {
    if (!confirm('Hapus SEMUA data leaderboard? Tindakan ini tidak bisa dibatalkan.')) return
    await fetch('/api/admin/leaderboard', { method: 'DELETE' })
    fetchLeaderboard()
    fetchStats()
  }

  const totalPages = Math.ceil(qTotal / 15)

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', fontFamily: '"DM Sans", sans-serif', color: '#e0e0e0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
  
  * { box-sizing: border-box; margin: 0; padding: 0; }

  /* Light Mode Scrollbar */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #f3f4f6; }
  ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: #9ca3af; }

  body {
    background-color: #f9fafb;
    color: #111827;
    font-family: 'DM Sans', sans-serif;
  }

  .topbar {
    position: sticky; top: 0; z-index: 100;
    background: #ffffff;
    border-bottom: 1px solid #e5e7eb;
    padding: 14px 28px;
    display: flex; align-items: center; justify-content: space-between;
  }

  .brand { display: flex; align-items: center; gap: 10px; }
  .brand img {width: 1.5rem;}
  .brand-icon { 
    width: 30px; height: 30px; 
    background: #111827; 
    color: #fff; 
    border-radius: 6px; 
    display: flex; align-items: center; justify-content: center; 
    font-size: 15px; 
  }
  .brand-name { font-size: 14px; font-weight: 600; color: #111827; }
  .brand-tag { font-family: 'DM Mono', monospace; font-size: 10px; color: #6b7280; letter-spacing: 1px; text-transform: uppercase; }

  .topbar-right { display: flex; align-items: center; gap: 12px; }
  .btn-sm {
    padding: 7px 14px; border-radius: 6px; font-size: 13px; cursor: pointer;
    font-family: 'DM Sans', sans-serif; font-weight: 500; transition: all 0.15s;
  }
  .btn-ghost { background: transparent; border: 1px solid #d1d5db; color: #4b5563; }
  .btn-ghost:hover { border-color: #9ca3af; color: #111827; background: #f3f4f6; }

  .layout { display: flex; min-height: calc(100vh - 57px); }

  .sidebar {
    width: 220px; flex-shrink: 0;
    background: #ffffff;
    border-right: 1px solid #e5e7eb;
    padding: 20px 12px;
  }

  .nav-section { margin-bottom: 24px; }
  .nav-label { font-family: 'DM Mono', monospace; font-size: 10px; color: #9ca3af; letter-spacing: 1.5px; text-transform: uppercase; padding: 0 10px; margin-bottom: 8px; }

  .nav-item {
    display: flex; align-items: center; gap: 10px;
    padding: 9px 10px; border-radius: 7px; cursor: pointer;
    font-size: 14px; color: #4b5563; transition: all 0.15s;
    margin-bottom: 2px;
  }
  .nav-item:hover { background: #f3f4f6; color: #111827; }
  .nav-item.active { background: #e5e7eb; color: #111827; font-weight: 500; }
  .nav-item .icon { font-size: 15px; width: 20px; text-align: center; }

  .stat-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px; }
  .stat-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; }
  .stat-val { font-size: 22px; font-weight: 600; color: #111827; }
  .stat-lbl { font-size: 11px; color: #6b7280; margin-top: 2px; }

  .main { flex: 1; padding: 28px; overflow-x: hidden; background-color: white;}

  .page-header { margin-bottom: 24px; }
  .page-title { font-size: 20px; font-weight: 600; color: #111827; }
  .page-sub { font-size: 13px; color: #6b7280; margin-top: 4px; }

  .toolbar {
    display: flex; align-items: center; gap: 10px;
    margin-bottom: 16px; flex-wrap: wrap;
  }

  input[type="text"], input[type="number"], select, textarea {
    background: #ffffff; border: 1px solid #d1d5db;
    border-radius: 7px; padding: 9px 12px;
    color: #111827; font-family: 'DM Sans', sans-serif; font-size: 13px;
    outline: none; transition: border-color 0.15s, box-shadow 0.15s;
  }
  input[type="text"]:focus, input[type="number"]:focus, select:focus, textarea:focus {
    border-color: #111827; box-shadow: 0 0 0 2px rgba(17, 24, 39, 0.1);
  }
  select option { background: #ffffff; color: #111827; }
  textarea { resize: vertical; min-height: 80px; width: 100%; }

  .search-input { flex: 1; min-width: 200px; max-width: 320px; }

  .btn {
    padding: 9px 16px; border-radius: 7px; font-size: 13px;
    cursor: pointer; font-family: 'DM Sans', sans-serif;
    font-weight: 500; transition: all 0.15s; border: none;
  }
  .btn-primary { background: #111827; color: #ffffff; }
  .btn-primary:hover { background: #374151; }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
  
  .btn-danger { background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; }
  .btn-danger:hover { background: #fee2e2; }
  
  .btn-outline { background: transparent; border: 1px solid #d1d5db; color: #4b5563; }
  .btn-outline:hover { border-color: #9ca3af; color: #111827; background: #f9fafb; }

  .table-wrap { overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 8px; background: #ffffff; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  thead th {
    padding: 10px 14px; text-align: left; background: #f9fafb;
    font-family: 'DM Mono', monospace; font-size: 10px;
    letter-spacing: 1px; text-transform: uppercase; color: #6b7280;
    border-bottom: 1px solid #e5e7eb;
  }
  tbody tr { border-bottom: 1px solid #e5e7eb; transition: background 0.1s; }
  tbody tr:last-child { border-bottom: none; }
  tbody tr:hover { background: #f3f4f6; }
  td { padding: 11px 14px; color: #4b5563; vertical-align: middle; }
  td:first-child { color: #111827; font-weight: 500; }

  .badge {
    display: inline-flex; align-items: center;
    padding: 3px 8px; border-radius: 4px; font-size: 11px;
    font-family: 'DM Mono', monospace; letter-spacing: 0.5px;
  }
  .badge-easy { background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0; }
  .badge-medium { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
  .badge-hard { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
  .badge-cat { background: #f3f4f6; color: #4b5563; border: 1px solid #e5e7eb; }

  .icon-btn {
    width: 28px; height: 28px; border-radius: 5px;
    display: inline-flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 13px; transition: all 0.15s;
    background: transparent; border: 1px solid transparent; color: #6b7280;
  }
  .icon-btn:hover { background: #e5e7eb; color: #111827; }
  .icon-btn.del:hover { background: #fee2e2; color: #dc2626; border-color: #fca5a5; }

  .pagination { display: flex; align-items: center; gap: 8px; margin-top: 16px; justify-content: flex-end; }
  .page-btn {
    width: 30px; height: 30px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 13px; transition: all 0.15s;
    background: #ffffff; border: 1px solid #d1d5db; color: #4b5563;
  }
  .page-btn:hover:not(:disabled) { background: #f3f4f6; color: #111827; }
  .page-btn.active { background: #111827; color: #ffffff; border-color: #111827; }
  .page-btn:disabled { opacity: 0.4; cursor: not-allowed; background: #f9fafb; }
  .page-info { font-size: 12px; color: #6b7280; font-family: 'DM Mono', monospace; }

  .form-card {
    background: #ffffff; border: 1px solid #e5e7eb;
    border-radius: 10px; padding: 24px; max-width: 720px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .form-field { display: flex; flex-direction: column; gap: 6px; }
  .form-field.full { grid-column: 1 / -1; }
  .field-label { font-size: 11px; color: #4b5563; letter-spacing: 1px; text-transform: uppercase; font-family: 'DM Mono', monospace; font-weight: 500; }
  .field-label span { color: #9ca3af; font-size: 10px; margin-left: 6px; }
  
  .options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .option-row { display: flex; align-items: center; gap: 8px; }
  .option-radio { display: flex; align-items: center; gap: 6px; cursor: pointer; color: #4b5563; font-size: 13px; }
  .option-radio input[type="radio"] { accent-color: #111827; width: 14px; height: 14px; }
  
  .option-idx {
    width: 20px; height: 20px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 10px; font-weight: 600; flex-shrink: 0;
    background: #f3f4f6; color: #6b7280; border: 1px solid #e5e7eb;
  }
  .option-idx.correct { background: #d1fae5; color: #065f46; border-color: #a7f3d0; }

  .alert-success {
    background: #ecfdf5; border: 1px solid #a7f3d0;
    border-radius: 7px; padding: 10px 14px;
    color: #065f46; font-size: 13px; margin-bottom: 16px;
  }
  .alert-error {
    background: #fef2f2; border: 1px solid #fecaca;
    border-radius: 7px; padding: 10px 14px;
    color: #b91c1c; font-size: 13px; margin-bottom: 16px;
  }

  .empty-state { text-align: center; padding: 48px 20px; color: #6b7280; }
  .empty-icon { font-size: 40px; margin-bottom: 12px; color: #d1d5db; }
  .empty-text { font-size: 14px; }

  .lb-rank {
    width: 28px; height: 28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 600;
    background: #f3f4f6; color: #6b7280;
  }
  .lb-rank.gold { background: #fef3c7; color: #d97706; }
  .lb-rank.silver { background: #e5e7eb; color: #4b5563; }
  .lb-rank.bronze { background: #ffedd5; color: #c2410c; }

  .loading { display: flex; align-items: center; justify-content: center; padding: 40px; }
  .spinner { width: 20px; height: 20px; border: 2px solid #e5e7eb; border-top-color: #111827; border-radius: 50%; animation: spin 0.6s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* =========================================
     RESPONSIVE MEDIA QUERIES (MOBILE)
     ========================================= */
  @media screen and (max-width: 768px) {
    .layout { flex-direction: column; }
    
    /* Bikin sidebar jadi scroll horizontal di mobile */
    .sidebar {
      width: 100%;
      border-right: none;
      border-bottom: 1px solid #e5e7eb;
      padding: 12px 16px;
      display: flex;
      gap: 16px;
      overflow-x: auto;
      white-space: nowrap;
    }
    
    .nav-section { margin-bottom: 0; display: flex; align-items: center; gap: 8px; }
    .nav-label { display: none; } /* Sembunyiin label section biar hemat tempat */
    .nav-item { margin-bottom: 0; padding: 8px 12px; }
    .stat-cards { display: none; } /* Sembunyiin stats card di sidebar mobile */

    .main { padding: 16px; }
    
    .topbar { padding: 12px 16px; }
    .search-input { max-width: 100%; width: 100%; flex: none; }
    
    /* Ubah Grid jadi 1 kolom */
    .form-grid, .options-grid { grid-template-columns: 1fr; }
    
    .toolbar { flex-direction: column; align-items: stretch; }
    .toolbar .btn { width: 100%; }
    
    /* Penyesuaian Pagination */
    .pagination { justify-content: center; flex-wrap: wrap; }
  }
      `}</style>

      {/* Top bar */}
      <div className="topbar">
        <div className="brand">
          <img src="/warga.png" alt="" />
        </div>
        <div className="topbar-right">
          <span style={{ fontSize: 12, color: '#333', fontFamily: 'DM Mono, monospace' }}>admin</span>
          <button className="btn-sm btn-ghost" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div className="layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="stat-cards">
            <div className="stat-card">
              <div className="stat-val">{stats.totalQ}</div>
              <div className="stat-lbl">Pertanyaan</div>
            </div>
            <div className="stat-card">
              <div className="stat-val">{stats.totalPlayers}</div>
              <div className="stat-lbl">Pemain</div>
            </div>
          </div>

          <div className="nav-section" style={{ marginTop: 16 }}>
            <div className="nav-label">Menu</div>
            <div className={`nav-item ${tab === 'questions' ? 'active' : ''}`} onClick={() => setTab('questions')}>
              <span className="icon">❓</span> Pertanyaan
            </div>
            <div className={`nav-item ${tab === 'add' ? 'active' : ''}`} onClick={() => { setTab('add'); setEditingId(null); setForm(EMPTY_FORM); setFormError(''); setFormSuccess('') }}>
              <span className="icon">✚</span> Tambah Soal
            </div>
            <div className={`nav-item ${tab === 'leaderboard' ? 'active' : ''}`} onClick={() => setTab('leaderboard')}>
              <span className="icon">🏆</span> Leaderboard
            </div>
          </div>

          <div className="nav-section">
            <div className="nav-label">Link</div>
            <div className="nav-item" onClick={() => window.open('/', '_blank')}>
              <span className="icon">↗</span> Lihat Quiz
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="main">

          {/* === QUESTIONS TAB === */}
          {tab === 'questions' && (
            <>
              <div className="page-header">
                <div className="page-title">Daftar Pertanyaan</div>
                <div className="page-sub">{qTotal} pertanyaan tersimpan</div>
              </div>

              <div className="toolbar">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Cari pertanyaan..."
                  value={qSearch}
                  onChange={e => { setQSearch(e.target.value); setQPage(1) }}
                />
                <select value={qCategory} onChange={e => { setQCategory(e.target.value); setQPage(1) }}>
                  <option value="all">Semua Kategori</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button className="btn btn-primary" onClick={() => { setTab('add'); setEditingId(null); setForm(EMPTY_FORM) }}>
                  + Tambah Soal
                </button>
              </div>

              {qLoading ? (
                <div className="loading"><div className="spinner" /></div>
              ) : questions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <div className="empty-text">Belum ada pertanyaan</div>
                </div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th style={{ width: 40 }}>#</th>
                          <th>Pertanyaan</th>
                          <th>Kategori</th>
                          <th>Difficulty</th>
                          <th>Poin</th>
                          <th style={{ width: 80 }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {questions.map((q, i) => (
                          <tr key={q.id}>
                            <td style={{ color: '#333', fontSize: 12, fontFamily: 'DM Mono, monospace' }}>
                              {(qPage - 1) * 15 + i + 1}
                            </td>
                            <td style={{ maxWidth: 400 }}>
                              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#bbb' }}>
                                {q.question}
                              </div>
                              <div style={{ fontSize: 11, color: '#333', marginTop: 2 }}>
                                {q.options.map((o, idx) => (
                                  <span key={idx} style={{ marginRight: 8, color: idx === q.correctAnswer ? '#4a9' : '#333' }}>
                                    {idx === q.correctAnswer ? '✓' : '·'} {o.slice(0, 20)}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td><span className="badge badge-cat">{q.category}</span></td>
                            <td>
                              <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                            </td>
                            <td style={{ fontFamily: 'DM Mono, monospace', fontSize: 12 }}>{q.points}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button className="icon-btn" title="Edit" onClick={() => handleEdit(q)}>✎</button>
                                <button className="icon-btn del" title="Hapus" onClick={() => handleDelete(q.id)}>✕</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {totalPages > 1 && (
                    <div className="pagination">
                      <span className="page-info">{qPage} / {totalPages}</span>
                      <button className="page-btn" disabled={qPage === 1} onClick={() => setQPage(p => p - 1)}>‹</button>
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                        const p = i + Math.max(1, qPage - 2)
                        if (p > totalPages) return null
                        return (
                          <button key={p} className={`page-btn ${p === qPage ? 'active' : ''}`} onClick={() => setQPage(p)}>{p}</button>
                        )
                      })}
                      <button className="page-btn" disabled={qPage === totalPages} onClick={() => setQPage(p => p + 1)}>›</button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* === ADD/EDIT TAB === */}
          {tab === 'add' && (
            <>
              <div className="page-header">
                <div className="page-title">{editingId ? 'Edit Pertanyaan' : 'Tambah Pertanyaan'}</div>
                <div className="page-sub">{editingId ? `Mengedit ID #${editingId}` : 'Buat soal baru untuk quiz'}</div>
              </div>

              <div className="form-card">
                {formSuccess && <div className="alert-success">✓ {formSuccess}</div>}
                {formError && <div className="alert-error">⚠ {formError}</div>}

                <form onSubmit={handleSubmitQuestion}>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="field-label">Kategori</label>
                      <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div className="form-field" style={{ display: 'flex', flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <label className="field-label">Difficulty</label>
                        <select value={form.difficulty} onChange={e => setForm(f => ({ ...f, difficulty: e.target.value as any }))}>
                          <option value="easy">easy</option>
                          <option value="medium">medium</option>
                          <option value="hard">hard</option>
                        </select>
                      </div>
                      <div style={{ flex: 1 }}>
                        <label className="field-label">Poin</label>
                        <input
                          type="number"
                          value={form.points}
                          min={1} max={100}
                          onChange={e => setForm(f => ({ ...f, points: parseInt(e.target.value) || 10 }))}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>

                    <div className="form-field full">
                      <label className="field-label">Pertanyaan</label>
                      <textarea
                        value={form.question}
                        onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
                        placeholder="Tulis pertanyaan di sini..."
                        required
                      />
                    </div>

                    <div className="form-field full">
                      <label className="field-label">
                        Pilihan Jawaban
                        <span>(klik radio untuk pilih jawaban benar)</span>
                      </label>
                      <div className="options-grid">
                        {form.options.map((opt, idx) => (
                          <div key={idx} className="option-row">
                            <label className="option-radio">
                              <input
                                type="radio"
                                name="correctAnswer"
                                checked={form.correctAnswer === idx}
                                onChange={() => setForm(f => ({ ...f, correctAnswer: idx }))}
                              />
                              <div className={`option-idx ${form.correctAnswer === idx ? 'correct' : ''}`}>
                                {String.fromCharCode(65 + idx)}
                              </div>
                            </label>
                            <input
                              type="text"
                              value={opt}
                              onChange={e => {
                                const opts = [...form.options]
                                opts[idx] = e.target.value
                                setForm(f => ({ ...f, options: opts }))
                              }}
                              placeholder={`Pilihan ${String.fromCharCode(65 + idx)}`}
                              style={{ flex: 1 }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                    <button type="submit" className="btn btn-primary" disabled={formLoading}>
                      {formLoading ? 'Menyimpan...' : editingId ? '✓ Update' : '+ Tambahkan'}
                    </button>
                    {editingId && (
                      <button type="button" className="btn btn-outline" onClick={() => {
                        setEditingId(null)
                        setForm(EMPTY_FORM)
                        setFormError('')
                        setFormSuccess('')
                      }}>
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </>
          )}

          {/* === LEADERBOARD TAB === */}
          {tab === 'leaderboard' && (
            <>
              <div className="page-header">
                <div className="page-title">Leaderboard</div>
                <div className="page-sub">{leaderboard.length} pemain terdaftar</div>
              </div>

              <div className="toolbar">
                <select value={lbCategory} onChange={e => setLbCategory(e.target.value)}>
                  <option value="all">Semua Kategori</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <button className="btn btn-danger" onClick={handleClearLeaderboard}>
                  🗑 Hapus Semua
                </button>
              </div>

              {lbLoading ? (
                <div className="loading"><div className="spinner" /></div>
              ) : leaderboard.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🏆</div>
                  <div className="empty-text">Belum ada data leaderboard</div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 60 }}>Rank</th>
                        <th>Nama</th>
                        <th>Kategori</th>
                        <th>Skor</th>
                        <th>Waktu</th>
                        <th style={{ width: 60 }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((entry, i) => (
                        <tr key={entry.id}>
                          <td>
                            <div className={`lb-rank ${i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : ''}`}>
                              {i + 1}
                            </div>
                          </td>
                          <td style={{ color: '#ccc', fontWeight: 500 }}>{entry.name}</td>
                          <td><span className="badge badge-cat">{entry.category}</span></td>
                          <td style={{ fontFamily: 'DM Mono, monospace', fontSize: 14, color: '#fff', fontWeight: 600 }}>
                            {entry.score}
                          </td>
                          <td style={{ fontSize: 12, color: '#333', fontFamily: 'DM Mono, monospace' }}>
                            {new Date(entry.createdAt).toLocaleDateString('id-ID', {
                              day: '2-digit', month: 'short', year: 'numeric',
                              hour: '2-digit', minute: '2-digit'
                            })}
                          </td>
                          <td>
                            <button className="icon-btn del" onClick={() => handleDeleteLb(entry.id)}>✕</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

        </main>
      </div>
    </div>
  )
}