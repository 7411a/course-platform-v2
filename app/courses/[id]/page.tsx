import { notFound } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, Star, Play, BookOpen, CheckCircle } from "lucide-react";
import PaymentButton from "@/components/payment/PaymentButton";
import CoursePreviewPlayer from "@/components/course/CoursePreviewPlayer";
import PreviewButton from "@/components/course/PreviewButton";
import CoursePrice from "@/components/course/CoursePrice";
import { productionDb, Course, User, Enrollment } from "@/lib/productionDb";

interface CourseDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

// Minimal Lesson interface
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

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { id } = await params;

  // Helper: extract YouTube video ID from either a raw ID or common URL formats
  const extractYouTubeId = (input?: string | null): string | null => {
    if (!input) return null;
    // If already looks like an 11-char YouTube ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
    try {
      const url = new URL(input);
      // youtu.be/<id>
      if (url.hostname.includes('youtu.be')) {
        const id = url.pathname.split('/').filter(Boolean)[0];
        return id && id.length === 11 ? id : null;
      }
      // youtube.com/watch?v=<id>
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      // youtube.com/embed/<id>
      const parts = url.pathname.split('/').filter(Boolean);
      const embedIndex = parts.findIndex(p => p === 'embed');
      if (embedIndex >= 0 && parts[embedIndex + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIndex + 1])) {
        return parts[embedIndex + 1];
      }
      return null;
    } catch {
      return null;
    }
  };

  // Load data from Production DB
  const courses = await productionDb.readData<Course[]>("courses", []);
  const lessons = await productionDb.readData<Lesson[]>("lessons", []);
  const users = await productionDb.readData<User[]>("users", []);
  const enrollments = await productionDb.readData<Enrollment[]>("enrollments", []);

  const course = courses.find(c => c.id === id);
  if (!course) {
    notFound();
  }

  const courseLessons = lessons
    .filter(l => l.courseId === id)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const instructor = users.find(u => u.id === course!.instructorId) || { name: 'Instructor' } as User;
  const courseEnrollments = enrollments.filter(e => e.courseId === id);
  const enrollmentCount = courseEnrollments.length;
  const firstPreviewLesson = courseLessons.find(l => l.isPreview && (l.youtubeId || l.videoUrl));
  const previewVideoId = firstPreviewLesson
    ? extractYouTubeId(firstPreviewLesson.youtubeId || firstPreviewLesson.videoUrl || '')
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Course Header */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <Badge variant="secondary" className="mb-2">
                    {course.category}
                  </Badge>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {course.title}
                  </h1>
                  <p className="text-xl text-gray-600 mb-4">
                    {course.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm text-gray-500 mb-6">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>{courseLessons.reduce((total, lesson) => total + (lesson.duration || 15), 0)} ນາທີ ({courseLessons.length} ບົດຮຽນ)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{enrollmentCount} ນັກຮຽນ</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span>4.8 (ຣີວິວ 234 ລາຍການ)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    {course.level}
                  </Badge>
                </div>
              </div>

              {/* Course Video/Image with Preview */}
      {firstPreviewLesson && previewVideoId ? (
                <div className="w-full mb-6 course-preview-trigger">
                  <CoursePreviewPlayer
        youtubeId={previewVideoId}
                    title={course.title}
                    previewDuration={180}
                  />
                </div>
              ) : (
                <div className="w-full h-64 bg-gradient-to-r from-blue-400 to-blue-600 rounded-lg flex items-center justify-center mb-6">
                  {course.thumbnail ? (
                    <Image 
                      src={course.thumbnail} 
                      alt={course.title}
                      width={500}
                      height={256}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <Play className="w-20 h-20 text-white" />
                  )}
                </div>
              )}
            </div>

            {/* Course Description */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">ກ່ຽວກັບຄອສນີ້</h2>
              <div className="prose max-w-none">
                <p className="text-gray-600 leading-relaxed">
                  {course.description}
                </p>
                <div className="mt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">ສິ່ງທີ່ທ່ານຈະໄດ້ຮຽນຮູ້</h3>
                  <ul className="space-y-2">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ການຈັດຕຽມອຸປະກອນແລະເຄື່ອງມືການຕິດຕັ້ງຢ່າງມືອາຊີບ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ເທັກນິກການຖອດແຜງລົດແລະເຂົ້າເຖິງຈຸດຕິດຕັ້ງຢ່າງປອດໄພ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ວິທີການເດີນສາຍໄຟແລະການເຊື່ອມຕໍ່ທີ່ຖືກຕ້ອງ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ການຕິດຕັ້ງລໍາໂພງແລະ amplifier ສໍາລັບສຽງຄຸນນະພາບສູງ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ການທົດສອບແລະປັບແຕ່ງລະບົບໃຫ້ໄດ້ສຽງທີ່ສົມບູນແບບ</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span>ການແກ້ໄຂບັນຫາເບື້ອງຕົ້ນແລະການບໍາລຸງຮັກສາ</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-l-4 border-blue-500">
                  <h3 className="text-xl font-semibold text-blue-900 mb-3">🎯 ເໝາະສໍາລັບໃຜ</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ຜູ້ທີ່ຕ້ອງການຕິດຕັ້ງເຄື່ອງສຽງລົດຍົນເອງ</span>
                      </li>
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ຊ່າງທີ່ຕ້ອງການເພີ່ມທັກສະການຕິດຕັ້ງ</span>
                      </li>
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ຜູ້ປະກອບການຮ້ານເຄື່ອງສຽງລົດຍົນ</span>
                      </li>
                    </ul>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ນັກຮຽນສາຂາຊ່າງຍົນ</span>
                      </li>
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ຜູ້ທີ່ສົນໃຈເທັກໂນໂລຢີເຄື່ອງສຽງລົດຍົນ</span>
                      </li>
                      <li className="flex items-start gap-2 text-blue-800">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>ເຈົ້າຂອງລົດທີ່ຕ້ອງການປະຫຍັດຄ່າຕິດຕັ້ງ</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Instructor Section */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">ຜູ້ສອນ</h2>
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-xl">
                    {instructor.name?.charAt(0) || 'I'}
                  </span>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900">{instructor.name || 'Instructor'}</h3>
                  <p className="text-blue-600 mb-2">ຜູ້ຊ່ຽວຊານດ້ານເຄື່ອງສຽງລົດຍົນ</p>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    ມີປະສົບການໃນການຕິດຕັ້ງແລະອອກແບບລະບົບເຄື່ອງສຽງລົດຍົນມາຫຼາຍກວ່າ 15 ປີ 
                    ເຄີຍເຮັດວຽກກັບຮ້ານເຄື່ອງສຽງຊັ້ນນໍາແລະມີຜົນງານການຕິດຕັ້ງໃນລົດຈໍານວນຫຼາຍ 
                    ປັດຈຸບັນເປັນທີ່ປຶກສາດ້ານເຕັກນິກໃຫ້ກັບຮ້ານເຄື່ອງສຽງທົ່ວປະເທດ
                  </p>
                  <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      ນັກຮຽນ 1,234+ ຄົນ
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ຄະແນນ 4.9/5
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Lessons List */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">ເນື້ອຫາໃນຄອສ</h2>
              <div className="space-y-3">
                {courseLessons.map((lesson, index) => (
                  <div key={lesson.id} className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold text-sm">{index + 1}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">{lesson.title}</h3>
            {lesson.isPreview && (
                          <Badge variant="secondary" className="text-xs">
              ເບິ່ງຟຣີ
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{lesson.description}</p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      <span>{lesson.duration || 15} ນາທີ</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-4">
              <div className="text-center mb-6">
                <div>
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    <CoursePrice priceTHB={course.priceTHB || Number(course.price) / 2800 || 0} />
                  </div>
                  {(course.priceTHB || Number(course.price)) > 0 && (
                    <div className="text-sm text-gray-500">ຈ່າຍຄັ້ງດຽວ ໃຊ້ໄດ້ຕະຫຼອດຊີວິດ</div>
                  )}
                </div>
              </div>

              <div className="space-y-4 mb-6">
                {firstPreviewLesson && <PreviewButton />}
                <PaymentButton 
                  courseId={course.id}
                  courseTitle={course.title}
                  price={course.priceTHB || Number(course.price) / 2800 || 0}
                />
                <Button variant="outline" className="w-full">
                  ເພີ່ມໃນລາຍການທີ່ມັກ
                </Button>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-900 mb-4">ຄອສນີ້ລວມ</h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-gray-400" />
                    <span>{courseLessons.length} ບົດຮຽນ</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>ຮຽນໄດ້ຕະຫຼອດຊີວິດ</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400" />
                    <span>ເຂົ້າເຖິງຊຸມຊົນນັກຮຽນ</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-gray-400" />
                    <span>ຮອງຮັບການຮຽນໃນມືຖື</span>
                  </li>
                </ul>
              </div>

              {/* Reviews Section */}
              <div className="border-t pt-6 mt-6">
                <h3 className="font-semibold text-gray-900 mb-4">ຣີວິວຈາກນັກຮຽນ</h3>
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm font-medium">ທ່ານສົມຊາຍ</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      "ຮຽນແລ້ວສາມາດຕິດຕັ້ງເຄື່ອງສຽງໃຫ້ລົດຕົນເອງໄດ້ຈິງ ປະຫຍັດຄ່າຕິດຕັ້ງໄດ້ຫຼາຍ"
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex text-yellow-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm font-medium">ທ່ານນິດາ</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      "ອະທິບາຍລະອຽດຫຼາຍ ເຂົ້າໃຈງ່າຍ ເໝາະສໍາລັບມືໃໝ່ຫຼາຍໆ"
                    </p>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  <div className="text-sm text-gray-500">
                    ຣີວິວສະເລ່ຍ <span className="font-semibold">4.8/5</span> ຈາກ <span className="font-semibold">234</span> ຣີວິວ
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
