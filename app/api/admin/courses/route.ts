import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Course, User } from '@/lib/productionDb';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content?: string;
  videoUrl?: string | null;
  duration: number;
  order: number;
  isPreview?: boolean;
}

export async function GET(request: NextRequest) {
  try {
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Token ບໍ່ຖືກຕ້ອງ' }, { status: 401 });
    }
    
    console.log('🔍 DEBUG: Payload received - userId:', payload.userId, 'role:', payload.role);
    console.log('🔑 DEBUG: Raw role from payload:', payload.role);
    console.log('🔑 DEBUG: Type of role:', typeof payload.role);
    
    const userRole = payload.role?.toUpperCase(); // Normalize role to uppercase
    console.log('🔑 DEBUG: Normalized role:', userRole);
    console.log('🔍 DEBUG: Is ADMIN?', userRole === 'ADMIN');
    console.log('🔍 DEBUG: Is INSTRUCTOR?', userRole === 'INSTRUCTOR');
    
    if (userRole !== 'ADMIN' && userRole !== 'INSTRUCTOR') {
      console.log('❌ Access denied. User role:', payload.role, 'Normalized:', userRole);
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    console.log('✅ Admin access granted for role:', userRole);

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';

    const allCourses = await productionDb.readData<Course[]>('courses', []);
    const users = await productionDb.readData<User[]>('users', []);
    const lessons = await productionDb.readData<Lesson[]>('lessons', []);
    const enrollments = await productionDb.readData<Array<{ id: string; courseId: string; userId: string; createdAt: string }>>('enrollments', []);

    // Filter
    let filtered = allCourses.slice();
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(c => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    }
    if (status && status !== 'all') {
      filtered = filtered.filter((c: Course) => (c.status || 'DRAFT') === status);
    }

    // Sort desc by createdAt
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    const pageItems = filtered.slice(start, start + limit).map(c => {
      const instructor = users.find(u => u.id === c.instructorId);
      const lessonCount = lessons.filter(l => l.courseId === c.id).length;
      const enrollmentCount = enrollments.filter(e => e.courseId === c.id).length;
      return {
        ...c,
        instructorName: instructor?.name || 'Unknown',
        lessonCount,
        enrollmentCount,
      };
    });

    return NextResponse.json({
      courses: pageItems,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Starting course creation...')
    
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) token = request.cookies.get('token')?.value;
    console.log('🔑 Token found:', !!token)
    
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token) as any;
    console.log('👤 Payload - role:', payload.role, 'userId:', payload.userId)
    
    const userRole = payload.role?.toUpperCase();
    if (userRole !== 'ADMIN' && userRole !== 'INSTRUCTOR') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const requestBody = await request.json();
    console.log('📝 Request body - title:', requestBody.title, 'price:', requestBody.price)

    const { 
      title, 
      description = '', 
      short_description = '',
      price = 0, 
      original_price = null,
      thumbnail = '', 
      category_id = null, 
      level = 'beginner', 
      duration_hours = 0,
      requirements = '',
      what_you_learn = '',
      is_published = false,
      is_featured = false
    } = requestBody;

    if (!title) {
      console.log('❌ Missing title')
      return NextResponse.json({ error: 'ຊື່ຫຼັກສູດຕ້ອງໃສ່' }, { status: 400 });
    }

    // Use raw SQL to insert course
    const courseId = `course-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const instructorId = userRole === 'ADMIN' ? payload.userId : payload.userId;
    
    console.log('🆔 Generated course ID:', courseId)
    console.log('👨‍🏫 Instructor ID:', instructorId)

    const insertQuery = `
      INSERT INTO courses (
        id, title, description, short_description, price, original_price,
        thumbnail, category_id, level, duration_hours, requirements, 
        what_you_learn, instructor_id, is_published, is_featured,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    console.log('📊 About to execute insert query...')
    await productionDb.query(insertQuery, [
      courseId,
      title,
      description,
      short_description,
      parseFloat(price) || 0,
      original_price ? parseFloat(original_price) : null,
      thumbnail,
      category_id ? parseInt(category_id) : null,
      level,
      parseInt(duration_hours) || 0,
      requirements,
      what_you_learn,
      instructorId,
      is_published ? 1 : 0,
      is_featured ? 1 : 0
    ]);

    console.log('✅ Course inserted successfully')

    // Get the created course
    const getQuery = 'SELECT * FROM courses WHERE id = ?';
    const newCourses = await productionDb.query(getQuery, [courseId]);
    const newCourse = newCourses[0];
    
    console.log('📖 Retrieved course:', newCourse)

    return NextResponse.json({ 
      success: true,
      message: 'ສ້າງຄອຣສສຳເລັດ',
      id: courseId,
      ...newCourse
    });

  } catch (error) {
    console.error('💥 Error creating course:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ: ' + errorMessage }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token) as any;
    const userRole = payload.role?.toUpperCase();
    if (userRole !== 'ADMIN' && userRole !== 'INSTRUCTOR') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const { 
      courseId,
      title, 
      description, 
      price, 
      thumbnail, 
      category, 
      level, 
      duration, 
      status 
    } = await request.json();

    const courses = await productionDb.readData<Course[]>('courses', []);
    const idx = courses.findIndex(c => c.id === courseId);
    if (idx === -1) {
      return NextResponse.json({ error: 'ບໍ່ພົບຄອຣສ' }, { status: 404 });
    }

    courses[idx] = {
      ...courses[idx],
      title,
      description,
      price: parseFloat(price),
      thumbnail,
      category,
      level,
      duration: parseInt(duration),
      updatedAt: new Date().toISOString(),
      ...(status ? { status } : {})
    } as any;

    await productionDb.writeData('courses', courses);

    return NextResponse.json({ course: courses[idx] });

  } catch (error) {
    console.error('Error updating course:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token) as any;
    const userRole = payload.role?.toUpperCase();
    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const { courseId } = await request.json();

    const courses = await productionDb.readData<Course[]>('courses', []);
    const lessons = await productionDb.readData<Lesson[]>('lessons', []);

    const remainingCourses = courses.filter(c => c.id !== courseId);
    const remainingLessons = lessons.filter(l => l.courseId !== courseId);

    await productionDb.writeData('courses', remainingCourses);
    await productionDb.writeData('lessons', remainingLessons);

    return NextResponse.json({ message: 'ລຶບຄອຣສຮຽບຮ້ອຍແລ້ວ' });

  } catch (error) {
    console.error('Error deleting course:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
