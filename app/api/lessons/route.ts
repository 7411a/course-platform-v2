import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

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

// Default lessons data
const defaultLessons = [
  {
    id: '1',
    title: 'ການແນະນຳພື້ນຖານ',
    description: 'ບົດຮຽນແນະນຳພື້ນຖານສຳລັບຜູ້ເລີ່ມຕົ້ນ',
    courseId: '1',
    duration: 30,
    order: 1,
    videoUrl: 'https://example.com/video1.mp4',
    isPublished: true,
    createdAt: new Date().toISOString()
  },
  {
    id: '2', 
    title: 'ຄວາມຮູ້ຂັ້ນກາງ',
    description: 'ບົດຮຽນສຳລັບຜູ້ທີ່ມີປະສົບການແລ້ວ',
    courseId: '1',
    duration: 45,
    order: 2,
    videoUrl: 'https://example.com/video2.mp4',
    isPublished: true,
    createdAt: new Date().toISOString()
  },
  {
    id: '3',
    title: 'ຄວາມຮູ້ຂັ້ນສູງ',
    description: 'ບົດຮຽນສຳລັບຜູ້ຊ່ຽວຊານ',
    courseId: '2',
    duration: 60,
    order: 1,
    videoUrl: 'https://example.com/video3.mp4',
    isPublished: true,
    createdAt: new Date().toISOString()
  }
];

export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');
    
    // Read lessons data
    const lessons = await productionDb.readData('lessons', defaultLessons);
    
    // Filter by course if specified
    let filteredLessons = lessons;
    if (courseId) {
      filteredLessons = lessons.filter(lesson => lesson.courseId === courseId);
    }
    
    // Apply pagination
    const paginatedLessons = filteredLessons
      .slice(offset, offset + limit)
      .map(lesson => ({
        ...lesson,
        // Add computed fields
        totalProgress: 0,
        isCompleted: false
      }));
    
    return NextResponse.json({
      success: true,
      data: paginatedLessons,
      total: filteredLessons.length,
      page: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(filteredLessons.length / limit)
    });
    
  } catch (error) {
    console.error('Error fetching lessons:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນບົດຮຽນ' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify JWT token
    const user = verifyJWT(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user has admin or instructor role
    if (!user.role || (user.role.toUpperCase() !== 'ADMIN' && user.role.toUpperCase() !== 'INSTRUCTOR')) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { title, description, course_id, duration_minutes, sort_order, video_url, content } = await request.json();
    
    if (!title || !course_id) {
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີຊື່ບົດຮຽນ ແລະ ID ຂອງຄອສ' },
        { status: 400 }
      );
    }
    
    // Read existing lessons
    const lessons = await productionDb.readData('lessons', defaultLessons);
    
    // Create new lesson
    const newLesson = {
      id: `lesson-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title,
      description: description || '',
      courseId: course_id,
      duration: duration_minutes || 30,
      order: sort_order || lessons.filter(l => l.courseId === course_id).length + 1,
      videoUrl: video_url || '',
      isPublished: false,
      createdAt: new Date().toISOString()
    };
    
    // Add to lessons array
    lessons.push(newLesson);
    
    // Save updated data
    await productionDb.writeData('lessons', lessons);
    
    return NextResponse.json({
      success: true,
      data: newLesson,
      message: 'ບົດຮຽນຖືກສ້າງຂຶ້ນແລ້ວ'
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error creating lesson:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງບົດຮຽນ' },
      { status: 500 }
    );
  }
}
