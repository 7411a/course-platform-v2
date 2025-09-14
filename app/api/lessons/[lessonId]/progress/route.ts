import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Enrollment } from '@/lib/productionDb';

interface Lesson {
  id: string;
  courseId: string;
  title: string;
  duration: number;
}

interface Progress {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  watchTime?: number;
  completed: boolean;
  completedAt?: string | null;
}

// GET - ດຶງຂໍ້ມູນ progress ຂອງ lesson
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ lessonId: string }> }
) {
  try {
    const userId = request.headers.get('x-user-id');
    
    if (!userId) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 401 }
      );
    }

    const { lessonId } = await ctx.params;

    const progresses = await productionDb.readData<Progress[]>('progress', []);
    const lessons = await productionDb.readData<Lesson[]>('lessons', []);

    const progress = progresses.find(p => p.userId === userId && p.lessonId === lessonId);
    const lesson = lessons.find(l => l.id === lessonId);

    return NextResponse.json({
      progress: progress || {
        watchTime: 0,
        completed: false,
        lessonId: lessonId
      },
      lesson: lesson ? { duration: lesson.duration, title: lesson.title } : undefined
    });

  } catch (error) {
    console.error('Get progress error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນ' },
      { status: 500 }
    );
  }
}

// POST - ອັບເດດ progress ຂອງ lesson
export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ lessonId: string }> }
) {
  try {
    const userId = request.headers.get('x-user-id');
    const { watchTime, completed } = await request.json();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 401 }
      );
    }

    const { lessonId } = await ctx.params;

    const lessons = await productionDb.readData<Lesson[]>('lessons', []);
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', []);
    const progresses = await productionDb.readData<Progress[]>('progress', []);

    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບບົດຮຽນນີ້' },
        { status: 404 }
      );
    }

    // ກວດສອບວ່າຜູ້ໃຊ້ລົງທະບຽນຄອສນີ້ຫຼືບໍ່
    const enrolled = enrollments.some(e => e.userId === userId && e.courseId === lesson.courseId);
    if (!enrolled) {
      return NextResponse.json(
        { error: 'ທ່ານຍັງບໍ່ໄດ້ລົງທະບຽນຄອສນີ້' },
        { status: 403 }
      );
    }

    // ອັບເດດຫຼືເພີ່ມ progress
    const idx = progresses.findIndex(p => p.userId === userId && p.lessonId === lessonId);
    const now = new Date().toISOString();
    if (idx >= 0) {
      progresses[idx] = {
        ...progresses[idx],
        watchTime,
        completed,
        completedAt: completed ? now : null
      };
    } else {
      progresses.push({
        id: productionDb.generateId(),
        userId,
        lessonId: lessonId,
        courseId: lesson.courseId,
        watchTime,
        completed,
        completedAt: completed ? now : null
      });
    }

    // ອັບເດດ progress ຂອງຄອສລວມໃນ enrollment
    const courseProgress = progresses.filter(p => p.userId === userId && p.courseId === lesson.courseId);
    const totalLessons = lessons.filter(l => l.courseId === lesson.courseId).length || 1;
    const completedLessons = courseProgress.filter(p => p.completed).length;
    const overallProgress = Math.round((completedLessons / totalLessons) * 100);

    // Update enrollment record
    const enrollmentIdx = enrollments.findIndex(e => e.userId === userId && e.courseId === lesson.courseId);
    if (enrollmentIdx >= 0) {
      enrollments[enrollmentIdx] = {
        ...enrollments[enrollmentIdx],
        progress: overallProgress,
        completedAt: overallProgress === 100 ? now : enrollments[enrollmentIdx].completedAt
      };
    }

    await productionDb.writeData('progress', progresses);
    await productionDb.writeData('enrollments', enrollments);

    return NextResponse.json({
      message: 'ອັບເດດ progress ສຳເລັດ',
      progress: progresses.find(p => p.userId === userId && p.lessonId === lessonId)
    });

  } catch (error) {
    console.error('Update progress error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດ' },
      { status: 500 }
    );
  }
}
