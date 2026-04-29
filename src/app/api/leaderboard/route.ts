import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const limit = parseInt(searchParams.get('limit') || '10')

  try {
    const data = await prisma.leaderboard.findMany({
      where: category && category !== 'all' ? { category } : undefined,
      orderBy: { score: 'desc' },
      take: limit,
      select: { id: true, name: true, score: true, category: true, createdAt: true },
    })
    return NextResponse.json({ data })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { name, score, category } = body

  if (!name || score === undefined || !category) {
    return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 })
  }

  try {
    const data = await prisma.leaderboard.create({
      data: { name: name.trim(), score, category },
    })
    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}