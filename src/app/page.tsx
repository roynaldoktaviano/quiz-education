'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Trophy, Clock, Target, Brain, BookOpen, Star, Zap, Award } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Navigation } from '@/components/navigation'
import { HeroSection } from '@/components/hero-section'
import { AboutSection } from '@/components/about-section'

interface Question {
  id: number
  category: string
  question: string
  options: string[]
  correctAnswer: number
  difficulty: 'easy' | 'medium' | 'hard'
  points: number
}

interface GameStats {
  score: number
  correctAnswers: number
  totalQuestions: number
  timeSpent: number
  streak: number
}

interface LeaderboardEntry {
  id: number
  name: string
  score: number
  category: string
  createdAt: string
  rank?: number
}

const categories = [
  { id: 'matematika',      name: 'Matematika',       icon: Target,   color: 'bg-gray-600' },
  { id: 'fisika',          name: 'Fisika',            icon: Brain,    color: 'bg-gray-700' },
  { id: 'kimia',           name: 'Kimia',             icon: Brain,    color: 'bg-gray-600' },
  { id: 'sejarah',         name: 'Sejarah',           icon: BookOpen, color: 'bg-gray-800' },
  { id: 'bahasa_indonesia',name: 'Bahasa Indonesia',  icon: BookOpen, color: 'bg-gray-700' },
  { id: 'bahasa_inggris',  name: 'Bahasa Inggris',    icon: BookOpen, color: 'bg-gray-600' },
  { id: 'astronomi',       name: 'Astronomi',         icon: BookOpen, color: 'bg-gray-600' },
]

// Fallback questions jika DB tidak tersedia
const fallbackQuestions: Question[] = [
  { id: 1, category: 'matematika', question: 'Hasil dari 45 + 38 adalah …', options: ['73', '83', '78', '80'], correctAnswer: 2, difficulty: 'easy', points: 10 },
  { id: 2, category: 'matematika', question: 'Berapakah hasil dari 72 ÷ 8?', options: ['8', '9', '10', '7'], correctAnswer: 1, difficulty: 'easy', points: 10 },
  { id: 3, category: 'fisika', question: 'Satuan SI untuk gaya adalah...', options: ['Joule', 'Watt', 'Newton', 'Pascal'], correctAnswer: 2, difficulty: 'easy', points: 5 },
  { id: 4, category: 'kimia', question: 'Rumus kimia garam dapur adalah...', options: ['NaOH', 'NaCl', 'KCl', 'HCl'], correctAnswer: 1, difficulty: 'easy', points: 5 },
  { id: 5, category: 'sejarah', question: 'Proklamasi kemerdekaan Indonesia dibacakan pada tanggal...', options: ['17 Agustus 1945', '10 November 1945', '1 Juni 1945', '20 Mei 1908'], correctAnswer: 0, difficulty: 'easy', points: 5 },
]

export default function Home() {
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'results' | 'leaderboard'>('menu')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [gameStats, setGameStats] = useState<GameStats>({
    score: 0, correctAnswers: 0, totalQuestions: 0, timeSpent: 0, streak: 0
  })
  const [timeLeft, setTimeLeft] = useState(30)
  const [showResult, setShowResult] = useState(false)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(true)
  const [playerName, setPlayerName] = useState('')
  const [questions, setQuestions] = useState<Question[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [savingScore, setSavingScore] = useState(false)

  // ─── Fetch leaderboard dari DB ──────────────────────────────────────────────
  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true)
    try {
      const res = await fetch('/api/leaderboard?limit=10')
      const data = await res.json()
      if (res.ok && data.data) {
        const ranked = data.data.map((entry: LeaderboardEntry, i: number) => ({
          ...entry,
          rank: i + 1
        }))
        setLeaderboard(ranked)
      }
    } catch (err) {
      console.error('Gagal fetch leaderboard:', err)
    } finally {
      setLeaderboardLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLeaderboard()
  }, [fetchLeaderboard])

  // ─── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0 && !showResult) {
      const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeLeft === 0 && !showResult && gameState === 'playing') {
      handleAnswer(selectedAnswer ?? -1)
    }
  }, [timeLeft, gameState, showResult])

  // ─── Fetch questions dari DB ─────────────────────────────────────────────────
  const fetchQuestions = async (categoryId: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/questions?category=${categoryId}&limit=10`)
      const data = await res.json()

      if (res.ok && data.success && data.data?.length > 0) {
        const shuffled = [...data.data].sort(() => Math.random() - 0.5)
        setQuestions(shuffled.slice(0, 10))
      } else {
        // Fallback ke data lokal
        const local = fallbackQuestions.filter(q => q.category === categoryId)
        const fallback = local.length >= 5 ? local : fallbackQuestions
        setQuestions([...fallback].sort(() => Math.random() - 0.5).slice(0, 10))
      }
    } catch {
      const local = fallbackQuestions.filter(q => q.category === categoryId)
      setQuestions([...(local.length ? local : fallbackQuestions)].sort(() => Math.random() - 0.5).slice(0, 10))
    } finally {
      setIsLoading(false)
    }
  }

  // ─── Start game ──────────────────────────────────────────────────────────────
  const startGame = async (categoryId: string) => {
    setSelectedCategory(categoryId)
    setGameState('playing')
    setCurrentQuestionIndex(0)
    setGameStats({ score: 0, correctAnswers: 0, totalQuestions: 0, timeSpent: 0, streak: 0 })
    setTimeLeft(30)
    setSelectedAnswer(null)
    setShowResult(false)
    await fetchQuestions(categoryId)
  }

  // ─── Handle jawaban ──────────────────────────────────────────────────────────
  const handleAnswer = (answerIndex: number) => {
    if (showResult) return
    setSelectedAnswer(answerIndex)
    setShowResult(true)

    const currentQuestion = questions[currentQuestionIndex]
    const isCorrect = answerIndex === currentQuestion.correctAnswer

    setGameStats(prev => ({
      ...prev,
      score: isCorrect ? prev.score + currentQuestion.points : prev.score,
      correctAnswers: isCorrect ? prev.correctAnswers + 1 : prev.correctAnswers,
      totalQuestions: prev.totalQuestions + 1,
      streak: isCorrect ? prev.streak + 1 : 0
    }))

    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1)
        setSelectedAnswer(null)
        setShowResult(false)
        setTimeLeft(30)
      } else {
        setGameState('results')
      }
    }, 2000)
  }

  // ─── Save skor ke DB ─────────────────────────────────────────────────────────
  const saveToLeaderboard = async () => {
    if (!playerName.trim() || savingScore) return
    setSavingScore(true)

    const categoryName = categories.find(c => c.id === selectedCategory)?.name || 'Mixed'

    try {
      await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: playerName.trim(),
          score: gameStats.score,
          category: categoryName
        })
      })
    } catch (err) {
      console.error('Error saving score:', err)
    } finally {
      setSavingScore(false)
    }

    // Reset state lalu balik ke home
    setPlayerName('')
    setSelectedCategory(null)
    setCurrentQuestionIndex(0)
    setSelectedAnswer(null)
    setGameStats({ score: 0, correctAnswers: 0, totalQuestions: 0, timeSpent: 0, streak: 0 })
    setTimeLeft(30)
    setShowResult(false)
    await fetchLeaderboard()
    setGameState('menu')

    // Scroll ke section leaderboard setelah render
    setTimeout(() => {
      document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth' })
    }, 150)
  }

  // ─── Reset ───────────────────────────────────────────────────────────────────
  const resetGame = async () => {
    setGameState('menu')
    setSelectedCategory(null)
    setCurrentQuestionIndex(0)
    setSelectedAnswer(null)
    setGameStats({ score: 0, correctAnswers: 0, totalQuestions: 0, timeSpent: 0, streak: 0 })
    setTimeLeft(30)
    setShowResult(false)
    setPlayerName('')
    await fetchLeaderboard()
  }

  const currentQuestion = questions[currentQuestionIndex]

  // ════════════════════════════════════════════════════════════════════════════
  // MENU
  // ════════════════════════════════════════════════════════════════════════════
  if (gameState === 'menu') {
    return (
      <div className="min-h-screen">
        <Navigation />
        <HeroSection />

        {/* Play Section */}
        <section id="play" className="py-20 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-4 px-4 py-2 bg-gray-100 text-gray-700">
                Pilih Mata Pelajaran
              </Badge>
              <h2 className="text-4xl md:text-5xl font-bold mb-4 text-gray-800">
                Pilih Kategori Quiz
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Pilih Mata Pelajaran Favoritmu
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {categories.map((category) => {
                const Icon = category.icon
                return (
                  <Card key={category.id} className="group hover:shadow-xl transition-all duration-300 border-0 bg-white/80 backdrop-blur-sm">
                    <CardHeader className="text-center pb-3">
                      <div className={`w-16 h-16 ${category.color} rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <CardTitle className="text-xl font-semibold text-gray-800">{category.name}</CardTitle>
                      <CardDescription>Uji Pengetahuanmu tentang {category.name.toLowerCase()}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        onClick={() => startGame(category.id)}
                        className="w-full cursor-pointer bg-gray-800 hover:bg-gray-900 text-white font-semibold py-3 rounded-xl transition-all duration-300"
                      >
                        Mulai Quiz
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        <AboutSection />

        {/* Leaderboard Section */}
        <section id="leaderboard" className="py-20 bg-gray-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <Badge className="mb-4 px-4 py-2 bg-gray-100 text-gray-700">Rankings</Badge>
              <h2 className="text-4xl md:text-5xl font-bold mb-4 text-gray-800">Papan Skor</h2>
              <p className="text-xl text-gray-600">Urutan Nilai Terbaik dari Hasil Quiz</p>
            </div>

            <div className="grid gap-4 mb-8">
              {leaderboardLoading ? (
                <Card className="bg-white/90 border-0 shadow-lg">
                  <CardContent className="p-8 text-center">
                    <div className="w-10 h-10 border-4 border-gray-200 border-t-gray-800 rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-gray-500">Memuat leaderboard...</p>
                  </CardContent>
                </Card>
              ) : leaderboard.length === 0 ? (
                <Card className="bg-white/90 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-8 text-center">
                    <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-lg text-gray-500">Belum ada yang submit skor, Ayo Mulai!</p>
                    <Button
                      onClick={() => document.getElementById('play')?.scrollIntoView({ behavior: 'smooth' })}
                      className="mt-4 bg-gray-800 hover:bg-gray-900"
                    >
                      Mulai Bermain
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                leaderboard.map((entry) => (
                  <Card key={entry.id} className={cn(
                    "bg-white/90 backdrop-blur-sm border-0 transition-all duration-300 hover:shadow-lg",
                    entry.rank === 1 && "ring-2 ring-yellow-400 bg-yellow-50",
                    entry.rank === 2 && "ring-2 ring-gray-400 bg-gray-50",
                    entry.rank === 3 && "ring-2 ring-orange-300 bg-orange-50",
                  )}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm",
                            entry.rank === 1 && "bg-yellow-500",
                            entry.rank === 2 && "bg-gray-500",
                            entry.rank === 3 && "bg-orange-400",
                            (entry.rank ?? 0) > 3 && "bg-gray-400"
                          )}>
                            {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">{entry.name}</p>
                            <p className="text-sm text-gray-500">{entry.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-800">{entry.score}</p>
                          <p className="text-xs text-gray-500">points</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════════
  // LOADING QUESTIONS
  // ════════════════════════════════════════════════════════════════════════════
  if (gameState === 'playing' && isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="bg-white/90 backdrop-blur-sm shadow-xl border-0">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 border-4 border-gray-200 border-t-gray-800 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-lg font-semibold text-gray-700">Memuat soal...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════════
  // PLAYING
  // ════════════════════════════════════════════════════════════════════════════
  if (gameState === 'playing' && currentQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Navigation />
        <div className="max-w-4xl mx-auto pt-24">
          {/* HUD */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="text-sm px-3 py-1">
                  {categories.find(c => c.id === currentQuestion.category)?.name}
                </Badge>
                <Badge variant="outline" className="text-sm px-3 py-1">
                  {currentQuestion.difficulty}
                </Badge>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  <span className="font-semibold text-gray-700">{gameStats.score}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className={cn("w-5 h-5", timeLeft <= 10 ? "text-red-500" : "text-gray-500")} />
                  <span className={cn("font-bold text-lg", timeLeft <= 10 ? "text-red-500" : "text-gray-700")}>
                    {timeLeft}s
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-orange-500" />
                  <span className="font-semibold text-gray-700">{gameStats.streak}</span>
                </div>
              </div>
            </div>
            <Progress value={((currentQuestionIndex + 1) / questions.length) * 100} className="h-2" />
            <p className="text-sm text-gray-500 mt-2">
              Soal {currentQuestionIndex + 1} dari {questions.length}
            </p>
          </div>

          {/* Question card */}
          <Card className="bg-white/90 backdrop-blur-sm shadow-xl border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-gray-800 mb-2">
                {currentQuestion.question}
              </CardTitle>
              <p className="text-sm text-gray-500">{currentQuestion.points} poin</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentQuestion.options.map((option, index) => {
                const isCorrect = index === currentQuestion.correctAnswer
                const isSelected = index === selectedAnswer
                return (
                  <Button
                    key={index}
                    onClick={() => handleAnswer(index)}
                    disabled={showResult}
                    className={cn(
                      "w-full p-4 text-left justify-start h-auto py-4 px-6 rounded-xl transition-all duration-300 font-medium",
                      showResult && isCorrect && "bg-green-600 hover:bg-green-600 text-white",
                      showResult && isSelected && !isCorrect && "bg-red-400 hover:bg-red-400 text-white",
                      !showResult && "bg-gray-50 hover:bg-gray-100 border-2 border-gray-200 hover:border-gray-300 text-gray-700"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{option}</span>
                      {showResult && isCorrect && <Award className="w-5 h-5" />}
                      {showResult && isSelected && !isCorrect && <span className="text-sm font-bold">✗</span>}
                    </div>
                  </Button>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════════
  // RESULTS
  // ════════════════════════════════════════════════════════════════════════════
  if (gameState === 'results') {
    const accuracy = gameStats.totalQuestions > 0
      ? Math.round((gameStats.correctAnswers / gameStats.totalQuestions) * 100)
      : 0

    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navigation />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-lg">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-black rounded-full mb-4">
                <Trophy className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-black mb-2">Quiz Selesai!</h1>
              <p className="text-gray-600">Berikut hasil yang kamu capai</p>
            </div>

            <div className="bg-white border-2 border-black rounded-lg p-8 shadow-xl">
              {/* Score */}
              <div className="text-center mb-8">
                <div className="text-6xl font-bold text-black mb-1">{gameStats.score}</div>
                <div className="text-lg text-gray-500">Total Poin</div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="text-center p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="text-2xl font-bold text-black">{accuracy}%</div>
                  <div className="text-xs text-gray-500 mt-1">Akurasi</div>
                </div>
                <div className="text-center p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="text-2xl font-bold text-black">{gameStats.correctAnswers}/{gameStats.totalQuestions}</div>
                  <div className="text-xs text-gray-500 mt-1">Benar</div>
                </div>
                <div className="text-center p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="text-2xl font-bold text-black">{gameStats.streak}</div>
                  <div className="text-xs text-gray-500 mt-1">Streak</div>
                </div>
              </div>

              <div className="border-t border-gray-200 mb-6" />

              {/* Name input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-black mb-2">
                  Nama kamu
                </label>
                <input
                  type="text"
                  placeholder="Masukkan nama untuk leaderboard"
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && playerName.trim() && saveToLeaderboard()}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black text-black"
                  maxLength={20}
                  disabled={savingScore}
                />
              </div>

              <div className="space-y-3">
                <Button
                  onClick={saveToLeaderboard}
                  disabled={!playerName.trim() || savingScore}
                  className="w-full bg-black text-white py-3 rounded-lg hover:bg-gray-800 transition-colors font-medium disabled:opacity-50"
                >
                  {savingScore ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Menyimpan...
                    </span>
                  ) : 'Simpan ke Leaderboard'}
                </Button>
                <Button
                  onClick={resetGame}
                  variant="outline"
                  className="w-full border border-gray-300 text-black py-3 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={savingScore}
                >
                  Main Lagi
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════════
  // LEADERBOARD (after submit)
  // ════════════════════════════════════════════════════════════════════════════
  if (gameState === 'leaderboard') {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Navigation />
        <div className="max-w-4xl mx-auto pt-24">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Trophy className="w-10 h-10 text-yellow-500" />
              <h1 className="text-4xl font-bold text-gray-800">Leaderboard</h1>
            </div>
            <p className="text-gray-500">Top scorer dari semua kategori</p>
          </div>

          {leaderboardLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-gray-800 rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid gap-4 mb-8">
              {leaderboard.map((entry) => (
                <Card key={entry.id} className={cn(
                  "bg-white/90 backdrop-blur-sm border-0 transition-all duration-300 hover:shadow-lg",
                  entry.rank === 1 && "ring-2 ring-yellow-400 bg-yellow-50",
                  entry.rank === 2 && "ring-2 ring-gray-400 bg-gray-50",
                  entry.rank === 3 && "ring-2 ring-orange-300 bg-orange-50",
                )}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm",
                          entry.rank === 1 && "bg-yellow-500",
                          entry.rank === 2 && "bg-gray-500",
                          entry.rank === 3 && "bg-orange-400",
                          (entry.rank ?? 0) > 3 && "bg-gray-400"
                        )}>
                          {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{entry.name}</p>
                          <p className="text-sm text-gray-500">{entry.category}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-800">{entry.score}</p>
                        <p className="text-xs text-gray-500">poin</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="text-center">
            <Button
              onClick={resetGame}
              size="lg"
              className="bg-gray-800 hover:bg-gray-900 text-white font-semibold px-8 py-3 rounded-xl"
            >
              Main Lagi
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return null
}