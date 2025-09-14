import { NextRequest, NextResponse } from 'next/server'
import { productionDb } from '@/lib/productionDb'
import jwt from 'jsonwebtoken'

// JWT verification helper
function verifyJWT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    
    const token = authHeader.substring(7);
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const decoded = jwt.verify(token, secret) as any;
    
    return decoded;
  } catch (error) {
    console.error('JWT verification error:', error);
    return null;
  }
}

// GET /api/admin/courses/[id]/lessons - Get all lessons for a course
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify JWT token
    const user = verifyJWT(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const resolvedParams = await params;
    const courseId = resolvedParams.id

    const query = `
      SELECT 
        l.*,
        CASE 
          WHEN l.is_published = 1 THEN 'published'
          ELSE 'draft'
        END as status
      FROM lessons l 
      WHERE l.course_id = ?
      ORDER BY l.sort_order ASC, l.created_at ASC
    `

    const lessons = await productionDb.query(query, [courseId])

    return NextResponse.json(lessons)
  } catch (error) {
    console.error('Error fetching lessons:', error)
    return NextResponse.json(
      { error: 'Failed to fetch lessons' },
      { status: 500 }
    )
  }
}

// POST /api/admin/courses/[id]/lessons - Create new lesson
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const courseId = resolvedParams.id
    const body = await request.json()

    const {
      title,
      content = '',
      video_url = '',
      duration = 0,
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

    // Check if course exists
    const courseQuery = 'SELECT id FROM courses WHERE id = ?'
    const courses = await productionDb.query(courseQuery, [courseId])
    
    if (!courses || courses.length === 0) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      )
    }

    // Insert new lesson
    const insertQuery = `
      INSERT INTO lessons (
        course_id, title, content, video_url, 
        duration, sort_order, is_free, is_published,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `

    const result = await productionDb.query(insertQuery, [
      courseId,
      title,
      content,
      video_url,
      duration,
      sort_order,
      is_free ? 1 : 0,
      is_published ? 1 : 0
    ])

    // Get the created lesson - productionDb.query returns result with insertId
    const lessonId = (result as any).insertId || result[0]?.insertId
    const getQuery = 'SELECT * FROM lessons WHERE id = ?'
    const newLesson = await productionDb.query(getQuery, [lessonId])

    // Update course's updated_at
    await productionDb.query(
      'UPDATE courses SET updated_at = NOW() WHERE id = ?',
      [courseId]
    )

    return NextResponse.json(newLesson[0])
  } catch (error) {
    console.error('Error creating lesson:', error)
    return NextResponse.json(
      { error: 'Failed to create lesson' },
      { status: 500 }
    )
  }
}
