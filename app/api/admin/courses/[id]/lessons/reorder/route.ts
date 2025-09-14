import { NextRequest, NextResponse } from 'next/server'
import { productionDb } from '@/lib/productionDb'

// POST /api/admin/courses/[id]/lessons/reorder - Reorder lessons
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: courseId } = await params
    const body = await request.json()
    const { lessonOrder } = body

    if (!Array.isArray(lessonOrder)) {
      return NextResponse.json(
        { error: 'lessonOrder must be an array' },
        { status: 400 }
      )
    }

    // Validate all lesson IDs belong to the course
    const lessonIds = lessonOrder.map(item => item.id)
    const checkQuery = `
      SELECT id FROM lessons 
      WHERE course_id = ? AND id IN (${lessonIds.map(() => '?').join(',')})
    `
    const existingLessons = await productionDb.query(checkQuery, [courseId, ...lessonIds])

    if (existingLessons.length !== lessonIds.length) {
      return NextResponse.json(
        { error: 'Some lessons do not belong to this course' },
        { status: 400 }
      )
    }

    // Update sort order for each lesson
    for (let i = 0; i < lessonOrder.length; i++) {
      const { id } = lessonOrder[i]
      const newSortOrder = i + 1

      await productionDb.query(
        'UPDATE lessons SET sort_order = ?, updated_at = NOW() WHERE id = ? AND course_id = ?',
        [newSortOrder, id, courseId]
      )
    }

    // Update course's updated_at
    await productionDb.query(
      'UPDATE courses SET updated_at = NOW() WHERE id = ?',
      [courseId]
    )

    // Return updated lessons
    const getQuery = `
      SELECT * FROM lessons 
      WHERE course_id = ? 
      ORDER BY sort_order ASC
    `
    const updatedLessons = await productionDb.query(getQuery, [courseId])

    return NextResponse.json({ 
      success: true, 
      lessons: updatedLessons 
    })
  } catch (error) {
    console.error('Error reordering lessons:', error)
    return NextResponse.json(
      { error: 'Failed to reorder lessons' },
      { status: 500 }
    )
  }
}
