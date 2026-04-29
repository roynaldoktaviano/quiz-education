import { NextRequest, NextResponse } from 'next/server'
import { validateAdminSession } from '@/lib/admin-auth'
import { prisma } from '@/lib/prisma'
import { Difficulty } from '@prisma/client'

function getToken(req: NextRequest) {
  return req.cookies.get('admin_token')?.value
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { category, question, options, correctAnswer, difficulty, points } = body

  try {
    const data = await prisma.question.update({
      where: { id: parseInt(params.id) },
      data: {
        category,
        question,
        options,
        correctAnswer,
        difficulty: difficulty as Difficulty,
        points,
      },
    })
    return NextResponse.json({ data })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!validateAdminSession(getToken(request)))
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await prisma.question.delete({ where: { id: parseInt(params.id) } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}