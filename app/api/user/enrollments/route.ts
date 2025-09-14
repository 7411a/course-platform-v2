import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { productionDb, User, Course, Enrollment } from '@/lib/productionDb';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບ token' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token ໝົດອາຍຸ ຫຼື ບໍ່ຖືກຕ້ອງ' },
        { status: 401 }
      );
    }

    // Default data for fallback
    const defaultUsers: User[] = [];

    const defaultCourses: Course[] = [];
    const defaultEnrollments: Enrollment[] = [];

    // Get data from MySQL via productionDb
    const [enrollments, courses] = await Promise.all([
      productionDb.readData<Enrollment[]>('enrollments', defaultEnrollments),
      productionDb.readData<Course[]>('courses', defaultCourses)
    ]);

    // Filter enrollments for the current user
    const userEnrollments = enrollments.filter(enrollment => enrollment.userId === String(decoded.userId));

    // Add course details to each enrollment
    const enrollmentsWithCourses = userEnrollments.map(enrollment => {
      const course = courses.find(c => c.id === enrollment.courseId);
      return {
        ...enrollment,
        course: course ? {
          id: course.id,
          title: course.title,
          description: course.description,
          thumbnail: course.thumbnail,
          category: course.category,
          level: course.level,
          duration: course.duration
        } : null
      };
    });

    // Sort by enrollment date (newest first)
    enrollmentsWithCourses.sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime());

    return NextResponse.json({
      success: true,
      enrollments: enrollmentsWithCourses,
      total: enrollmentsWithCourses.length
    });

  } catch (error) {
    console.error('Error fetching user enrollments:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນການລົງທະບຽນ' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບ token' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token ໝົດອາຍຸ ຫຼື ບໍ່ຖືກຕ້ອງ' },
        { status: 401 }
      );
    }

    const { courseId } = await request.json();

    if (!courseId) {
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີ courseId' },
        { status: 400 }
      );
    }

    // Get existing enrollments from MySQL
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', []);

    // Check if user is already enrolled
    const existingEnrollment = enrollments.find(
      e => e.userId === String(decoded.userId) && e.courseId === courseId
    );

    if (existingEnrollment) {
      return NextResponse.json(
        { error: 'ທ່ານໄດ້ລົງທະບຽນຫຼັກສູດນີ້ແລ້ວ' },
        { status: 400 }
      );
    }

    // Create new enrollment
    const newEnrollment: Enrollment = {
      id: `enrollment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: String(decoded.userId),
      courseId,
      enrolledAt: new Date().toISOString(),
      progress: 0
    };

    enrollments.push(newEnrollment);

    // Save to MySQL via productionDb
    await productionDb.writeData('enrollments', enrollments);

    return NextResponse.json({
      success: true,
      enrollment: newEnrollment,
      message: 'ລົງທະບຽນຫຼັກສູດສໍາເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error creating enrollment:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລົງທະບຽນ' },
      { status: 500 }
    );
  }
}

// Update enrollment progress
export async function PATCH(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບ token' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token ໝົດອາຍຸ ຫຼື ບໍ່ຖືກຕ້ອງ' },
        { status: 401 }
      );
    }

    const { courseId, progress } = await request.json();

    if (!courseId) {
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີ courseId' },
        { status: 400 }
      );
    }

    // Get existing enrollments from MySQL
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', []);

    // Find and update enrollment
    const enrollmentIndex = enrollments.findIndex(
      e => e.userId === String(decoded.userId) && e.courseId === courseId
    );

    if (enrollmentIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບການລົງທະບຽນ' },
        { status: 404 }
      );
    }

    // Update enrollment data
    if (progress !== undefined) {
      enrollments[enrollmentIndex].progress = Math.min(100, Math.max(0, progress));
    }

    // Save to MySQL via productionDb
    await productionDb.writeData('enrollments', enrollments);

    return NextResponse.json({
      success: true,
      enrollment: enrollments[enrollmentIndex],
      message: 'ອັບເດດຄວາມຄືບໜ້າສໍາເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error updating enrollment:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດ' },
      { status: 500 }
    );
  }
}
