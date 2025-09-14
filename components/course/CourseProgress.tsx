'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, PlayCircle } from 'lucide-react';

interface CourseProgressProps {
  courseId: string;
  lessons: Array<{
    id: string;
    title: string;
    duration: number;
    isCompleted?: boolean;
    youtubeId?: string;
  }>;
}

export default function CourseProgress({ courseId, lessons }: CourseProgressProps) {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [totalWatchTime, setTotalWatchTime] = useState(0);

  // ຄໍານວນຄວາມຄືບໜ້າ
  const progressPercentage = (completedLessons.length / lessons.length) * 100;
  const totalDuration = lessons.reduce((acc, lesson) => acc + lesson.duration, 0);

  // ໂຫຼດຄວາມຄືບໜ້າຈາກ localStorage
  useEffect(() => {
    const saved = localStorage.getItem(`course-progress-${courseId}`);
    if (saved) {
      const data = JSON.parse(saved);
      setCompletedLessons(data.completed || []);
      setTotalWatchTime(data.watchTime || 0);
    }
  }, [courseId]);

  // ບັນທຶກຄວາມຄືບໜ້າ
  const saveProgress = (completed: string[], watchTime: number) => {
    localStorage.setItem(`course-progress-${courseId}`, JSON.stringify({
      completed,
      watchTime,
      lastUpdated: new Date().toISOString()
    }));
  };

  // ໝາຍເຖິງບົດຮຽນວ່າສໍາເລັດແລ້ວ
  const markLessonComplete = (lessonId: string, watchTime: number = 0) => {
    const newCompleted = [...completedLessons];
    if (!newCompleted.includes(lessonId)) {
      newCompleted.push(lessonId);
      setCompletedLessons(newCompleted);
    }
    
    const newWatchTime = totalWatchTime + watchTime;
    setTotalWatchTime(newWatchTime);
    saveProgress(newCompleted, newWatchTime);
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')} ຊົ່ວ.`;
    }
    return `${minutes} ນາທີ`;
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* ຫົວຂໍ້ຄວາມຄືບໜ້າ */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">ຄວາມຄືບໜ້າການຮຽນ</h3>
            <Badge variant={progressPercentage === 100 ? "default" : "secondary"}>
              {Math.round(progressPercentage)}%
            </Badge>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress value={progressPercentage} className="h-2" />
            <div className="flex justify-between text-sm text-gray-600">
              <span>{completedLessons.length} / {lessons.length} ບົດຮຽນ</span>
              <span>{formatDuration(totalWatchTime)} / {formatDuration(totalDuration)}</span>
            </div>
          </div>

          {/* ສະຖິຕິ */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t">
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <CheckCircle className="w-4 h-4 text-green-600 mr-1" />
                <span className="text-lg font-bold text-green-600">
                  {completedLessons.length}
                </span>
              </div>
              <p className="text-xs text-gray-600">ສໍາເລັດແລ້ວ</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <PlayCircle className="w-4 h-4 text-blue-600 mr-1" />
                <span className="text-lg font-bold text-blue-600">
                  {lessons.length - completedLessons.length}
                </span>
              </div>
              <p className="text-xs text-gray-600">ຍັງເຫຼືອ</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <Clock className="w-4 h-4 text-gray-600 mr-1" />
                <span className="text-lg font-bold text-gray-900">
                  {formatDuration(totalWatchTime)}
                </span>
              </div>
              <p className="text-xs text-gray-600">ເວລາເບິ່ງ</p>
            </div>
          </div>

      {/* ໃບປະກາດ */}
          {progressPercentage === 100 && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center text-green-800">
                <CheckCircle className="w-5 h-5 mr-2" />
        <span className="font-medium">ຍິນດີດ້ວຍ! ທ່ານຮຽນຈົບຄອສນີ້ແລ້ວ</span>
              </div>
              <p className="text-sm text-green-600 mt-1">
        ທ່ານສາມາດດາວໂຫຼດໃບປະກາດນິຍະບັດໄດ້ແລ້ວ
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
