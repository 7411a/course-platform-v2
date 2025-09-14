import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function DELETE(request: NextRequest) {
  try {
    // Verify admin token
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ມີສິດລຶບຂໍ້ມູນ' }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    if (decoded.role !== 'admin' && decoded.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດລຶບຂໍ້ມູນ' }, { status: 403 });
    }

    console.log('🗑️ Starting to delete all mock/sample courses...');

    // Delete all lessons first (due to foreign key constraints)
    const deletedLessons = await prisma.lesson.deleteMany({});
    console.log(`🗑️ Deleted ${deletedLessons.count} lessons`);

    // Delete all enrollments
    const deletedEnrollments = await prisma.enrollment.deleteMany({});
    console.log(`🗑️ Deleted ${deletedEnrollments.count} enrollments`);

    // Delete all courses
    const deletedCourses = await prisma.course.deleteMany({});
    console.log(`🗑️ Deleted ${deletedCourses.count} courses`);

    return NextResponse.json({
      success: true,
      message: 'ລຶບຂໍ້ມູນຫຼັກສູດທັງໝົດແລ້ວ',
      deleted: {
        courses: deletedCourses.count,
        lessons: deletedLessons.count,
        enrollments: deletedEnrollments.count
      }
    });

  } catch (error) {
    console.error('Error deleting courses:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບຂໍ້ມູນ' },
      { status: 500 }
    );
  }
}
