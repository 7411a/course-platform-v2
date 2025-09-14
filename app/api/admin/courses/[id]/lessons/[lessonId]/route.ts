import { NextRequest, NextResponse } from 'next/server'
import { productionDb } from '@/lib/productionDb'

// GET /api/admin/courses/[id]/lessons/[lessonId] - Get specific lesson
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; lessonId: string } }
) {
  try {
    const { id: courseId, lessonId } = params

    const query = `
      SELECT 
        l.*,
        c.title as course_title,
        CASE 
          WHEN l.is_published = 1 THEN 'published'
          ELSE 'draft'
        END as status
      FROM lessons l 
      LEFT JOIN courses c ON l.course_id = c.id
      WHERE l.id = ? AND l.course_id = ?
    `

    const lessons = await productionDb.query(query, [lessonId, courseId])

    if (!lessons || lessons.length === 0) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(lessons[0])
  } catch (error) {
    console.error('Error fetching lesson:', error)
    return NextResponse.json(
      { error: 'Failed to fetch lesson' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/courses/[id]/lessons/[lessonId] - Update lesson
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; lessonId: string } }
) {
  try {
    const { id: courseId, lessonId } = params
    const body = await request.json()

    const {
      title,
      content = '',
      video_url = '',
      duration_minutes = 0,
      sort_order = 1,
      is_free = false,
      is_published = false
    } = body

    // Validate required fields
    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    // Check if lesson exists
    const checkQuery = 'SELECT id FROM lessons WHERE id = ? AND course_id = ?'
    const existing = await productionDb.query(checkQuery, [lessonId, courseId])
    
    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      )
    }

    // Update lesson
    const updateQuery = `
      UPDATE lessons SET 
        title = ?, 
        content = ?, 
        video_url = ?, 
        duration = ?, 
        sort_order = ?, 
        is_free = ?, 
        is_published = ?,
        updated_at = NOW()
      WHERE id = ? AND course_id = ?
    `

    await productionDb.query(updateQuery, [
      title,
      content,
      video_url,
      duration_minutes,
      sort_order,
      is_free ? 1 : 0,
      is_published ? 1 : 0,
      lessonId,
      courseId
    ])

    // Get updated lesson
    const getQuery = 'SELECT * FROM lessons WHERE id = ? AND course_id = ?'
    const updatedLesson = await productionDb.query(getQuery, [lessonId, courseId])

    // Update course's updated_at
    await productionDb.query(
      'UPDATE courses SET updated_at = NOW() WHERE id = ?',
      [courseId]
    )

    return NextResponse.json(updatedLesson[0])
  } catch (error) {
    console.error('Error updating lesson:', error)
    return NextResponse.json(
      { error: 'Failed to update lesson' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/courses/[id]/lessons/[lessonId] - Delete lesson
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; lessonId: string } }
) {
  try {
    const { id: courseId, lessonId } = params

    // Check if lesson exists
    const checkQuery = 'SELECT id, sort_order FROM lessons WHERE id = ? AND course_id = ?'
    const existing = await productionDb.query(checkQuery, [lessonId, courseId])
    
    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 }
      )
    }

    const deletedSortOrder = existing[0].sort_order

    // Delete lesson
    const deleteQuery = 'DELETE FROM lessons WHERE id = ? AND course_id = ?'
    await productionDb.query(deleteQuery, [lessonId, courseId])

    // Reorder remaining lessons to fill the gap
    const reorderQuery = `
      UPDATE lessons 
      SET sort_order = sort_order - 1, updated_at = NOW()
      WHERE course_id = ? AND sort_order > ?
    `
    await productionDb.query(reorderQuery, [courseId, deletedSortOrder])

    // Update course's updated_at
    await productionDb.query(
      'UPDATE courses SET updated_at = NOW() WHERE id = ?',
      [courseId]
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting lesson:', error)
    return NextResponse.json(
      { error: 'Failed to delete lesson' },
      { status: 500 }
    )
  }
}
