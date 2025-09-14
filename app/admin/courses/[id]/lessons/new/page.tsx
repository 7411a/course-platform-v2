'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Save, Upload, Play, Eye } from 'lucide-react'
import Link from 'next/link'

interface Course {
  id: string
  title: string
}

export default function NewLessonPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  
  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(false)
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
    getNextSortOrder()
  }, [courseId])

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

  const getNextSortOrder = async () => {
    try {
      const response = await fetch(`/api/admin/courses/${courseId}/lessons`)
      if (response.ok) {
        const lessons = await response.json()
        const maxOrder = lessons.length > 0 ? Math.max(...lessons.map((l: any) => l.sort_order)) : 0
        setFormData(prev => ({ ...prev, sort_order: (maxOrder + 1).toString() }))
      }
    } catch (error) {
      console.error('Error getting sort order:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const token = localStorage.getItem('token')
      
      const response = await fetch(`/api/lessons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          course_id: courseId,
          duration_minutes: parseInt(formData.duration_minutes) || 0,
          sort_order: parseInt(formData.sort_order) || 1,
        }),
      })

      if (response.ok) {
        const newLesson = await response.json()
        router.push(`/admin/courses/${courseId}`)
      } else {
        throw new Error('Failed to create lesson')
      }
    } catch (error) {
      console.error('Error creating lesson:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການສ້າງບົດຮຽນ')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    })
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
          <div>
            <h1 className="text-3xl font-bold text-gray-900">ເພີ່ມບົດຮຽນໃໝ່</h1>
            {course && (
              <p className="text-gray-600 mt-2">ໃນຫຼັກສູດ: {course.title}</p>
            )}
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
                {loading ? 'ກຳລັງສ້າງ...' : 'ສ້າງບົດຮຽນ'}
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
        {(formData.title || formData.video_url) && (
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
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
