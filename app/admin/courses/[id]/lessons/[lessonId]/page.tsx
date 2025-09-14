'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Save, Trash2, Eye, Play } from 'lucide-react'
import Link from 'next/link'

interface Course {
  id: string
  title: string
}

interface Lesson {
  id: string
  title: string
  content: string
  video_url: string
  duration_minutes: number
  sort_order: number
  is_free: boolean
  is_published: boolean
}

export default function EditLessonPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  const lessonId = params.lessonId as string
  
  const [course, setCourse] = useState<Course | null>(null)
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [loading, setLoading] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    video_url: '',
    duration_minutes: '',
    sort_order: '',
    is_free: false,
    is_published: false
  })

  useEffect(() => {
    loadCourse()
    loadLesson()
  }, [courseId, lessonId])

  const loadCourse = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${courseId}`)
      if (response.ok) {
        const courseData = await response.json()
        setCourse(courseData)
      }
    } catch (error) {
      console.error('Error loading course:', error)
    }
  }

  const loadLesson = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${courseId}/lessons/${lessonId}`)
      if (response.ok) {
        const lessonData = await response.json()
        setLesson(lessonData)
        setFormData({
          title: lessonData.title || '',
          content: lessonData.content || '',
          video_url: lessonData.video_url || '',
          duration_minutes: String(lessonData.duration_minutes || ''),
          sort_order: String(lessonData.sort_order || ''),
          is_free: Boolean(lessonData.is_free),
          is_published: Boolean(lessonData.is_published)
        })
      }
    } catch (error) {
      console.error('Error loading lesson:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`/api/admin/courses/${courseId}/lessons/${lessonId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          duration_minutes: parseInt(formData.duration_minutes) || 0,
          sort_order: parseInt(formData.sort_order) || 1,
        }),
      })

      if (response.ok) {
        router.push(`/admin/courses/${courseId}`)
      } else {
        throw new Error('Failed to update lesson')
      }
    } catch (error) {
      console.error('Error updating lesson:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການອັບເດດບົດຮຽນ')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລົບບົດຮຽນນີ້? ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້.')) {
      return
    }

    setDeleteLoading(true)

    try {
      const response = await fetch(`/api/admin/courses/${courseId}/lessons/${lessonId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        router.push(`/admin/courses/${courseId}`)
      } else {
        throw new Error('Failed to delete lesson')
      }
    } catch (error) {
      console.error('Error deleting lesson:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການລົບບົດຮຽນ')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    })
  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">ກຳລັງໂຫຼດ...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href={`/admin/courses/${courseId}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                ກັບໄປຫຼັກສູດ
              </Button>
            </Link>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">ແກ້ໄຂບົດຮຽນ</h1>
              {course && (
                <p className="text-gray-600 mt-2">ໃນຫຼັກສູດ: {course.title}</p>
              )}
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteLoading}
              className="ml-4"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {deleteLoading ? 'ກຳລັງລົບ...' : 'ລົບບົດຮຽນ'}
            </Button>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ຊື່ບົດຮຽນ *
                </label>
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="ເຊັ່ນ: EP1 - ການແນະນຳພື້ນຖານ"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ໄລຍະເວລາ (ນາທີ) *
                </label>
                <Input
                  name="duration_minutes"
                  type="number"
                  value={formData.duration_minutes}
                  onChange={handleChange}
                  placeholder="15"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ລຳດັບ EP *
                </label>
                <Input
                  name="sort_order"
                  type="number"
                  value={formData.sort_order}
                  onChange={handleChange}
                  placeholder="1"
                  required
                />
              </div>
            </div>

            {/* Video URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                URL ວິດີໂອ
              </label>
              <div className="relative">
                <Input
                  name="video_url"
                  value={formData.video_url}
                  onChange={handleChange}
                  placeholder="https://youtube.com/watch?v=... ຫຼື URL ວິດີໂອອື່ນໆ"
                />
                {formData.video_url && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2"
                    onClick={() => window.open(formData.video_url, '_blank')}
                  >
                    <Play className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                ສະໜັບສະໜູນ YouTube, Vimeo, ຫຼື URL ວິດີໂອໂດຍກົງ
              </p>
            </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ເນື້ອຫາບົດຮຽນ
              </label>
              <Textarea
                name="content"
                value={formData.content}
                onChange={handleChange}
                placeholder="ອະທິບາຍເນື້ອຫາບົດຮຽນ, ບັນທຶກສຳຄັນ, ຫຼື ແຫຼ່ງຂໍ້ມູນເພີ່ມເຕີມ..."
                rows={8}
              />
              <p className="text-sm text-gray-500 mt-1">
                ສາມາດໃຊ້ Markdown ສຳລັບການຈັດຮູບແບບ
              </p>
            </div>

            {/* Settings */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">ການຕັ້ງຄ່າບົດຮຽນ</h3>
              <div className="space-y-4">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    name="is_free"
                    checked={formData.is_free}
                    onChange={handleChange}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-medium">ບົດຮຽນຟຣີ</div>
                    <div className="text-sm text-gray-500">
                      ຜູ້ໃຊ້ສາມາດເບິ່ງໄດ້ໂດຍບໍ່ຕ້ອງຊື້ຫຼັກສູດ
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    name="is_published"
                    checked={formData.is_published}
                    onChange={handleChange}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-medium">ເຜີຍແຜ່ບົດຮຽນ</div>
                    <div className="text-sm text-gray-500">
                      ສະແດງບົດຮຽນໃຫ້ນັກຮຽນເຫັນ
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-6">
              <Button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການປ່ຽນແປງ'}
              </Button>
              
              <Link href={`/admin/courses/${courseId}`}>
                <Button type="button" variant="outline">
                  ຍົກເລີກ
                </Button>
              </Link>
            </div>
          </form>
        </div>

        {/* Preview Card */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">ຕົວຢ່າງບົດຮຽນ</h3>
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">
                EP {formData.sort_order || '1'}
              </span>
              <h4 className="font-medium text-gray-900">
                {formData.title || 'ຊື່ບົດຮຽນ'}
              </h4>
              {formData.is_free && (
                <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded">
                  ຟຣີ
                </span>
              )}
              {!formData.is_published && (
                <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded">
                  ຮ່າງ
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span className="flex items-center gap-1">
                <Play className="w-4 h-4" />
                {formData.duration_minutes || '0'} ນາທີ
              </span>
              {formData.video_url && (
                <span className="text-blue-600">ມີວິດີໂອ</span>
              )}
            </div>
            {formData.content && (
              <div className="mt-3 text-sm text-gray-700 border-t pt-3">
                <strong>ເນື້ອຫາ:</strong>
                <p className="mt-1 whitespace-pre-wrap">{formData.content}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
