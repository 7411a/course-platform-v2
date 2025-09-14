import { NextRequest, NextResponse } from 'next/server'
import { productionDb } from '@/lib/productionDb'
import { verifyToken } from '@/lib/auth'

// GET /api/admin/courses/[id] - Get specific course
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: courseId } = await params

    // Check authentication
    let token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) token = request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token) as any
    if (!payload || (payload.role?.toUpperCase() !== 'ADMIN' && payload.role?.toUpperCase() !== 'INSTRUCTOR')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const query = `
      SELECT 
        c.*,
        COUNT(l.id) as lesson_count,
        COUNT(e.id) as enrollment_count
      FROM courses c 
      LEFT JOIN lessons l ON c.id = l.course_id
      LEFT JOIN enrollments e ON c.id = e.course_id
      WHERE c.id = ?
      GROUP BY c.id
    `

    const courses = await productionDb.query(query, [courseId])

    if (!courses || courses.length === 0) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      )
    }

    // Convert BigInt to Number to avoid serialization issues
    const course = courses[0]
    const serializedCourse = {
      ...course,
      lesson_count: Number(course.lesson_count || 0),
      enrollment_count: Number(course.enrollment_count || 0)
    }

    return NextResponse.json(serializedCourse)
  } catch (error) {
    console.error('Error fetching course:', error)
    return NextResponse.json(
      { error: 'Failed to fetch course' },
      { status: 500 }
    )
  }
}

// PUT /api/admin/courses/[id] - Update course
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: courseId } = await params
    const body = await request.json()

    // Check authentication
    let token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) token = request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token) as any
    if (!payload || (payload.role?.toUpperCase() !== 'ADMIN' && payload.role?.toUpperCase() !== 'INSTRUCTOR')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const {
      title,
      description = '',
      short_description = '',
      price = 0,
      original_price = null,
      level = 'BEGINNER',
      duration_hours = 0,
      is_published = false,
      is_featured = false
    } = body

    // Validate required fields
    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    // Check if course exists
    const checkQuery = 'SELECT id FROM courses WHERE id = ?'
    const existing = await productionDb.query(checkQuery, [courseId])
    
    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      )
    }

    // Update course
    const updateQuery = `
      UPDATE courses SET 
        title = ?, 
        description = ?, 
        short_description = ?,
        price = ?, 
        original_price = ?,
        level = ?, 
        duration_hours = ?, 
        is_published = ?,
        is_featured = ?,
        updated_at = NOW()
      WHERE id = ?
    `

    await productionDb.query(updateQuery, [
      title,
      description,
      short_description,
      price,
      original_price,
      level,
      duration_hours,
      is_published ? 1 : 0,
      is_featured ? 1 : 0,
      courseId
    ])

    // Get updated course
    const getQuery = 'SELECT * FROM courses WHERE id = ?'
    const updatedCourse = await productionDb.query(getQuery, [courseId])

    return NextResponse.json(updatedCourse[0])
  } catch (error) {
    console.error('Error updating course:', error)
    return NextResponse.json(
      { error: 'Failed to update course' },
      { status: 500 }
    )
  }
}

// DELETE /api/admin/courses/[id] - Delete course
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: courseId } = await params

    // Check authentication
    let token = request.headers.get('authorization')?.replace('Bearer ', '')
    if (!token) token = request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token) as any
    if (!payload || payload.role?.toUpperCase() !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // Check if course exists
    const checkQuery = 'SELECT id FROM courses WHERE id = ?'
    const existing = await productionDb.query(checkQuery, [courseId])
    
    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      )
    }

    // Delete related lessons first (cascade)
    await productionDb.query('DELETE FROM lessons WHERE course_id = ?', [courseId])
    
    // Delete enrollments
    await productionDb.query('DELETE FROM enrollments WHERE course_id = ?', [courseId])
    
    // Delete course
    await productionDb.query('DELETE FROM courses WHERE id = ?', [courseId])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting course:', error)
    return NextResponse.json(
      { error: 'Failed to delete course' },
      { status: 500 }
    )
  }
}
