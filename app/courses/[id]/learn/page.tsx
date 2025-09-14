import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { verify } from "jsonwebtoken";
import VideoPlayer from "@/components/video/VideoPlayer";
import YouTubePlayer, { extractYouTubeId } from "@/components/course/YouTubePlayer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, CheckCircle, Clock, FileText, Youtube } from "lucide-react";
import { productionDb, Course, Enrollment } from "@/lib/productionDb";

interface LearnPageProps {
  params: Promise<{ id: string }>;

  searchParams: Promise<{
    lesson?: string;
  }>;
}

// Minimal Lesson and Progress interfaces
interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  duration: number;
  order: number;
  isPreview?: boolean;
  youtubeId?: string;
  content?: string;
  videoUrl?: string;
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

export default async function LearnPage({ params, searchParams }: LearnPageProps) {
  const { id } = await params;
  const { lesson } = await searchParams;

  // Get user from cookie
  let userId: string | null = null;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');
    if (token) {
      const decoded = verify(token.value, process.env.JWT_SECRET!) as { userId: string };
      userId = decoded.userId;
    }
  } catch (error) {
    console.error('Error verifying token:', error);
  }

  if (!userId) {
    notFound();
  }

  // Load data from Production DB
  const courses = await productionDb.readData<Course>('courses', { } as any).then((d: any) => Array.isArray(d) ? d : []);
  const lessons = await productionDb.readData<Lesson[]>('lessons', []);
  const enrollments = await productionDb.readData<Enrollment[]>('enrollments', []);
  const progresses = await productionDb.readData<Progress[]>('progress', []);

  const course = courses.find((c: Course) => c.id === id);
  if (!course) {
    notFound();
  }

  // Ensure the user is enrolled
  const isEnrolled = enrollments.some(e => e.userId === userId && e.courseId === course!.id);
  if (!isEnrolled) {
    notFound();
  }

  // Lessons and current lesson
  const courseLessons = lessons
    .filter(l => l.courseId === course!.id)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const currentLessonId = lesson || courseLessons[0]?.id;
  const currentLesson = courseLessons.find(l => l.id === currentLessonId);
  const currentLessonIndex = courseLessons.findIndex(l => l.id === currentLessonId);

  if (!currentLesson) {
    notFound();
  }

  // User progress
  const userProgress = progresses.filter(p => p.userId === userId && p.courseId === course!.id);
  const completedLessons = userProgress.filter(p => p.completed).map(p => p.lessonId);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar - Lessons List */}
        <div className="w-80 bg-white border-r border-gray-200 h-screen overflow-y-auto">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-lg text-gray-900">{course.title}</h2>
            <p className="text-sm text-gray-600 mt-1">
              {completedLessons.length} / {courseLessons.length} ບົດຮຽນສຳເລັດ
            </p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedLessons.length / (courseLessons.length || 1)) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="p-4">
            <div className="space-y-2">
              {courseLessons.map((lesson, index) => {
                const isCompleted = completedLessons.includes(lesson.id);
                const isCurrent = lesson.id === currentLessonId;
                
                return (
                  <a
                    key={lesson.id}
                    href={`/courses/${course.id}/learn?lesson=${lesson.id}`}
                    className={`block p-3 rounded-lg border transition-colors ${
                      isCurrent 
                        ? 'bg-blue-50 border-blue-200' 
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {isCompleted ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <div className={`w-5 h-5 rounded-full border-2 ${
                            isCurrent ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                          }`}>
                            {isCurrent && <div className="w-1 h-1 bg-white rounded-full m-1"></div>}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 mb-1">
                          {index + 1}. {lesson.title}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Clock className="w-3 h-3" />
                          <span>{lesson.duration || 15} ນາທີ</span>
                        </div>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Top Navigation */}
          <div className="bg-white border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <a href={`/courses/${course.id}`}>
                  <Button variant="outline" size="sm">
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    ກັບໄປຫາຄອສ
                  </Button>
                </a>
                <div>
                  <h1 className="font-semibold text-lg text-gray-900">
                    {currentLesson.title}
                  </h1>
                  <p className="text-sm text-gray-600">
                    ບົດຮຽນທີ່ {currentLessonIndex + 1} ຈາກ {courseLessons.length}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {currentLessonIndex > 0 && (
                  <a href={`/courses/${course.id}/learn?lesson=${courseLessons[currentLessonIndex - 1].id}`}>
                    <Button variant="outline" size="sm">
                      <ChevronLeft className="w-4 h-4" />
                      ກ່ອນໜ້າ
                    </Button>
                  </a>
                )}
                {currentLessonIndex < courseLessons.length - 1 && (
                  <a href={`/courses/${course.id}/learn?lesson=${courseLessons[currentLessonIndex + 1].id}`}>
                    <Button size="sm">
                      ຖັດໄປ
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Video/Content Area */}
          <div className="flex-1 p-6">
            <div className="max-w-4xl mx-auto">
              {/* Video Player */}
              {currentLesson.videoUrl && (
                <div className="mb-6">
                  {/* ตรวจสอบว่าเป็น YouTube URL หรือไม่ */}
                  {(() => {
                    const youtubeId = extractYouTubeId(currentLesson.videoUrl || '');
                    
                    if (youtubeId) {
                      return (
                        <YouTubePlayer
                          youtubeId={youtubeId}
                          title={currentLesson.title}
                          onProgress={(progress) => {
                            console.log(`Progress: ${progress}%`);
                          }}
                          onComplete={() => {
                            console.log('Video completed');
                          }}
                          className="w-full"
                        />
                      );
                    } else {
                      return (
                        <VideoPlayer
                          src={currentLesson.videoUrl}
                          title={currentLesson.title}
                        />
                      );
                    }
                  })()}
                </div>
              )}

              {/* YouTube URL Info */}
              {currentLesson.videoUrl && extractYouTubeId(currentLesson.videoUrl) && (
                <Card className="mb-6 bg-red-50 border-red-200">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 text-red-600">
                      <Youtube className="w-5 h-5" />
                      <span className="font-medium">ວິດີໂອຈາກ YouTube</span>
                    </div>
                    <p className="text-sm text-red-600 mt-1">
                      ວິດີໂອນີ້ເກັບໄວ້ໃນຊ່ອງ YouTube ເພື່ອປະຫຍັດເນື້ອທີ່ ທ່ານສາມາດເບິ່ງແບບເຕັມໜ້າຈໍໄດ້ທີ່ YouTube
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Lesson Content */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    ເນື້ອຫາບົດຮຽນ
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="prose max-w-none">
                    <p className="text-gray-600 leading-relaxed">
                      {currentLesson.description}
                    </p>
                    
                    {currentLesson.content && (
                      <div className="mt-6" dangerouslySetInnerHTML={{ __html: currentLesson.content }} />
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Mark as Complete Button */}
              <div className="mt-6 text-center">
                <form action="/api/progress/complete" method="POST">
                  <input type="hidden" name="lessonId" value={currentLesson.id} />
                  <input type="hidden" name="courseId" value={course.id} />
                  <Button 
                    type="submit" 
                    size="lg"
                    className={completedLessons.includes(currentLesson.id) ? 'bg-green-600' : ''}
                  >
                    {completedLessons.includes(currentLesson.id) ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        ສຳເລັດແລ້ວ
                      </>
                    ) : (
                      'ໝາຍເປັນສຳເລັດ'
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
