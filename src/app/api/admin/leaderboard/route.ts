import { NextRequest, NextResponse } from 'next/server'
import { validateAdminSession } from '@/lib/admin-auth'
import { prisma } from '@/lib/prisma'

function getToken(req: NextRequest) {
  return req.cookies.get('admin_token')?.value
}

export async function GET(request: NextRequest) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const limit = parseInt(searchParams.get('limit') || '50')

  const [data, count] = await Promise.all([
    prisma.leaderboard.findMany({
      where: category && category !== 'all' ? { category } : undefined,
      orderBy: { score: 'desc' },
      take: limit,
    }),
    prisma.leaderboard.count({
      where: category && category !== 'all' ? { category } : undefined,
    }),
  ])

  return NextResponse.json({ data, count })
}

export async function DELETE(request: NextRequest) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  try {
    if (id) {
      await prisma.leaderboard.delete({ where: { id: parseInt(id) } })
    } else {
      await prisma.leaderboard.deleteMany({})
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}