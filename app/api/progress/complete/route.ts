import { NextRequest, NextResponse } from "next/server";
import { productionDb, Enrollment } from "@/lib/productionDb";
import { verify } from "jsonwebtoken";

// Interface for lesson progress
interface Progress {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

// Default data arrays
const defaultEnrollments: Enrollment[] = [];
const defaultProgress: Progress[] = [];

export async function POST(request: NextRequest) {
  try {
    // Get user from token
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const decoded = verify(token, process.env.JWT_SECRET!) as { userId: string };
    const userId = decoded.userId;

    // Get form data
    const formData = await request.formData();
    const lessonId = formData.get('lessonId') as string;
    const courseId = formData.get('courseId') as string;

    if (!lessonId || !courseId) {
      return NextResponse.json({ error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ' }, { status: 400 });
    }

    // Check if user is enrolled
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', defaultEnrollments);
    const enrollment = enrollments.find(e => e.userId === userId && e.courseId === courseId);

    if (!enrollment) {
      return NextResponse.json({ error: 'ທ່ານຍັງບໍ່ໄດ້ລົງທະບຽນຄອສນີ້' }, { status: 403 });
    }

    // Update or create progress
    const progressList = await productionDb.readData<Progress[]>('progress', defaultProgress);
    const existingProgressIndex = progressList.findIndex(p => p.userId === userId && p.lessonId === lessonId);
    
    if (existingProgressIndex >= 0) {
      // Update existing progress
      progressList[existingProgressIndex] = {
        ...progressList[existingProgressIndex],
        completed: true,
        completedAt: new Date().toISOString()
      };
    } else {
      // Create new progress
      const newProgress: Progress = {
        id: productionDb.generateId(),
        userId,
        lessonId,
        courseId,
        completed: true,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };
      progressList.push(newProgress);
    }

    await productionDb.writeData('progress', progressList);

    // Redirect back to the lesson
    const redirectUrl = `/courses/${courseId}/learn?lesson=${lessonId}`;
    return NextResponse.redirect(new URL(redirectUrl, request.url));

  } catch (error) {
    console.error('Error completing lesson:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
