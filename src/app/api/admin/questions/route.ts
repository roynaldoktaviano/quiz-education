import { NextRequest, NextResponse } from 'next/server'
import { validateAdminSession } from '@/lib/admin-auth'
import { prisma } from '@/lib/prisma'
import { Difficulty } from '@prisma/client'

function getToken(req: NextRequest) {
  return req.cookies.get('admin_token')?.value
}

export async function GET(request: NextRequest) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const search = searchParams.get('search') || ''

  const where = {
    ...(category && category !== 'all' ? { category } : {}),
    ...(search ? { question: { contains: search, mode: 'insensitive' as const } } : {}),
  }

  const [data, count] = await Promise.all([
    prisma.question.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.question.count({ where }),
  ])

  return NextResponse.json({ data, count, page, limit })
}

export async function POST(request: NextRequest) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { category, question, options, correctAnswer, difficulty, points } = body

  if (!category || !question || !options || correctAnswer === undefined)
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })

  if (!Array.isArray(options) || options.length < 2)
    return NextResponse.json({ error: 'Minimal 2 pilihan jawaban' }, { status: 400 })

  if (correctAnswer < 0 || correctAnswer >= options.length)
    return NextResponse.json({ error: 'Index jawaban benar tidak valid' }, { status: 400 })

  try {
    const data = await prisma.question.create({
      data: {
        category,
        question,
        options,
        correctAnswer,
        difficulty: (difficulty as Difficulty) || Difficulty.easy,
        points: points || 10,
      },
    })
    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}