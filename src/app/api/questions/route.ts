import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const limit = parseInt(searchParams.get('limit') || '10')

  try {
    const questions = await prisma.question.findMany({
      where: category && category !== 'all' ? { category } : undefined,
      select: {
        id: true,
        category: true,
        question: true,
        options: true,
        correctAnswer: true,
        difficulty: true,
        points: true,
      },
    })

    if (!questions.length) {
      return NextResponse.json({ success: false, error: 'No questions found' }, { status: 404 })
    }

    const shuffled = [...questions]
      .sort(() => Math.random() - 0.5)
      .slice(0, limit)

    return NextResponse.json({ success: true, data: shuffled })
  } catch (error) {
    console.error('DB error:', error)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}