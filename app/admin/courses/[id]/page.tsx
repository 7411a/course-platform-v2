'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Save, Plus, Edit, Trash2, Move, Play, GripVertical, BookOpen, Clock, Users, Eye } from 'lucide-react'
import Link from 'next/link'

interface Course {
  id: string
  title: string
  description: string
  short_description: string
  price: number
  original_price?: number
  level: string
  duration_hours: number
  is_published: boolean
  is_featured: boolean
  thumbnail?: string
  created_at: string
}

interface Lesson {
  id: string
  course_id: string
  title: string
  content?: string
  video_url?: string
  duration_minutes: number
  sort_order: number
  is_free: boolean
  is_published: boolean
  created_at: string
}

export default function CourseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const courseId = params.id as string
  
  const [course, setCourse] = useState<Course | null>(null)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [draggedItem, setDraggedItem] = useState<number | null>(null)

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    short_description: '',
    price: '',
    original_price: '',
    level: 'beginner',
    duration_hours: '',
    is_published: false,
    is_featured: false,
    thumbnail: ''
  })

  useEffect(() => {
    loadCourse()
    loadLessons()
  }, [courseId])

  const loadCourse = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/courses/${courseId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      if (response.ok) {
        const courseData = await response.json()
        setCourse(courseData)
        setFormData({
          title: courseData.title || '',
          description: courseData.description || '',
          short_description: courseData.short_description || '',
          price: courseData.price?.toString() || '',
          original_price: courseData.original_price?.toString() || '',
          level: courseData.level || 'beginner',
          duration_hours: courseData.duration_hours?.toString() || '',
          is_published: courseData.is_published || false,
          is_featured: courseData.is_featured || false,
          thumbnail: courseData.thumbnail || ''
        })
      }
    } catch (error) {
      console.error('Error loading course:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadLessons = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/courses/${courseId}/lessons`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      if (response.ok) {
        const lessonsData = await response.json()
        setLessons(lessonsData)
      }
    } catch (error) {
      console.error('Error loading lessons:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/admin/courses/${courseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price) || 0,
          original_price: formData.original_price ? parseFloat(formData.original_price) : null,
          duration_hours: parseInt(formData.duration_hours) || 0,
        }),
      })

      if (response.ok) {
        alert('ອັບເດດຫຼັກສູດສຳເລັດແລ້ວ')
        loadCourse()
      } else {
        throw new Error('Failed to update course')
      }
    } catch (error) {
      console.error('Error updating course:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການອັບເດດຫຼັກສູດ')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    })
  }

  const deleteLesson = async (lessonId: string) => {
    if (!confirm('ແນ່ໃຈບໍ່ວ່າຕ້ອງການລົບບົດຮຽນນີ້?')) return

    try {
      const response = await fetch(`/api/admin/lessons/${lessonId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        alert('ລົບບົດຮຽນສຳເລັດແລ້ວ')
        loadLessons()
      } else {
        throw new Error('Failed to delete lesson')
      }
    } catch (error) {
      console.error('Error deleting lesson:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການລົບບົດຮຽນ')
    }
  }

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedItem(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    
    if (draggedItem === null || draggedItem === dropIndex) {
      setDraggedItem(null)
      return
    }

    const newLessons = [...lessons]
    const draggedLesson = newLessons[draggedItem]
    
    // Remove dragged item
    newLessons.splice(draggedItem, 1)
    
    // Insert at new position
    newLessons.splice(dropIndex, 0, draggedLesson)
    
    // Update local state immediately for better UX
    setLessons(newLessons)
    setDraggedItem(null)

    // Update server
    try {
      const lessonOrder = newLessons.map((lesson, index) => ({
        id: lesson.id,
        sort_order: index + 1
      }))

      const response = await fetch(`/api/admin/courses/${courseId}/lessons/reorder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ lessonOrder }),
      })

      if (!response.ok) {
        // Revert on error
        loadLessons()
        throw new Error('Failed to reorder lessons')
      }
    } catch (error) {
      console.error('Error reordering lessons:', error)
      alert('ເກີດຂໍ້ຜິດພາດໃນການຈັດລຳດັບບົດຮຽນ')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">ກຳລັງໂຫຼດ...</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">ບໍ່ພົບຫຼັກສູດ</h1>
          <Link href="/admin/courses">
            <Button>ກັບໄປລາຍການຫຼັກສູດ</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/admin/courses">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                ກັບໄປລາຍການຫຼັກສູດ
              </Button>
            </Link>
          </div>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{course.title}</h1>
              <p className="text-gray-600 mt-2">ຈັດການຫຼັກສູດແລະບົດຮຽນ</p>
            </div>
            <div className="flex gap-2">
              <Button 
                className={`${course.is_published ? 'bg-green-600 hover:bg-green-700' : 'bg-yellow-600 hover:bg-yellow-700'} text-white`}
              >
                {course.is_published ? 'ເຜີຍແຜ່ແລ້ວ' : 'ຮ່າງ'}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Course Info */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
              <h2 className="text-xl font-semibold mb-6">ຂໍ້ມູນຫຼັກສູດ</h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ຊື່ຫຼັກສູດ *
                  </label>
                  <Input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ລາຄາ (THB) *
                    </label>
                    <Input
                      name="price"
                      type="number"
                      value={formData.price}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ລາຄາເດີມ (THB)
                    </label>
                    <Input
                      name="original_price"
                      type="number"
                      value={formData.original_price}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ລະດັບຄວາມຍາກ *
                    </label>
                    <select
                      name="level"
                      value={formData.level}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="beginner">ຜູ້ເລີ່ມຕົ້ນ</option>
                      <option value="intermediate">ລະດັບກາງ</option>
                      <option value="advanced">ລະດັບສູງ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ໄລຍະເວລາ (ຊົ່ວໂມງ) *
                    </label>
                    <Input
                      name="duration_hours"
                      type="number"
                      value={formData.duration_hours}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ລາຍລະອຽດສັ້ນ *
                  </label>
                  <Textarea
                    name="short_description"
                    value={formData.short_description}
                    onChange={handleChange}
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ລາຍລະອຽດເຕັມ *
                  </label>
                  <Textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={6}
                    required
                  />
                </div>

                <div className="flex items-center gap-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="is_published"
                      checked={formData.is_published}
                      onChange={handleChange}
                      className="mr-2"
                    />
                    ເຜີຍແຜ່ຫຼັກສູດ
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="is_featured"
                      checked={formData.is_featured}
                      onChange={handleChange}
                      className="mr-2"
                    />
                    ຫຼັກສູດແນະນຳ
                  </label>
                </div>

                <div className="flex gap-4 pt-6">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການເປຍ້ຍນແປງ'}
                  </Button>
                </div>
              </form>
            </div>

            {/* Lessons Section */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">ບົດຮຽນ ({lessons.length} EP)</h2>
                <Link href={`/admin/courses/${courseId}/lessons/new`}>
                  <Button className="bg-green-600 hover:bg-green-700 text-white">
                    <Plus className="w-4 h-4 mr-2" />
                    ເພີ່ມບົດຮຽນໃໝ່
                  </Button>
                </Link>
              </div>

              {lessons.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>ຍັງບໍ່ມີບົດຮຽນໃນຫຼັກສູດນີ້</p>
                  <Link href={`/admin/courses/${courseId}/lessons/new`}>
                    <Button className="mt-4 bg-green-600 hover:bg-green-700 text-white">
                      ເພີ່ມບົດຮຽນທຳອິດ
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {lessons.map((lesson, index) => (
                    <div 
                      key={lesson.id} 
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      className={`border rounded-lg p-4 transition-all duration-200 ${
                        draggedItem === index 
                          ? 'opacity-50 bg-blue-50 border-blue-300' 
                          : 'hover:bg-gray-50 border-gray-200'
                      } cursor-move`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <GripVertical className="w-5 h-5 text-gray-400" />
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">
                                EP {lesson.sort_order}
                              </span>
                              <h3 className="font-medium text-gray-900">{lesson.title}</h3>
                              {lesson.is_free && (
                                <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded">
                                  ຟຣີ
                                </span>
                              )}
                              {!lesson.is_published && (
                                <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded">
                                  ຮ່າງ
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                {lesson.duration_minutes} ນາທີ
                              </span>
                              {lesson.video_url && (
                                <span className="flex items-center gap-1 text-blue-600">
                                  <Play className="w-4 h-4" />
                                  ວິດີໂອ
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/courses/${courseId}/lessons/${lesson.id}`}>
                            <Button variant="outline" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => deleteLesson(lesson.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Course Stats */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold mb-4">ສະຖິຕິຫຼັກສູດ</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">ບົດຮຽນທັງໝົດ:</span>
                  <span className="font-medium">{lessons.length} EP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ໄລຍະເວລາລວມ:</span>
                  <span className="font-medium">
                    {lessons.reduce((total, lesson) => total + lesson.duration_minutes, 0)} ນາທີ
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ບົດຮຽນເຜີຍແຜ່:</span>
                  <span className="font-medium">
                    {lessons.filter(lesson => lesson.is_published).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ບົດຮຽນຟຣີ:</span>
                  <span className="font-medium">
                    {lessons.filter(lesson => lesson.is_free).length}
                  </span>
                </div>
              </div>
            </div>

            {/* Course Actions */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold mb-4">ການກະທຳ</h3>
              <div className="space-y-3">
                <Link href={`/courses/${courseId}`} target="_blank">
                  <Button variant="outline" className="w-full justify-start">
                    <Play className="w-4 h-4 mr-2" />
                    ເບິ່ງຫຼັກສູດ
                  </Button>
                </Link>
                <Button variant="outline" className="w-full justify-start">
                  <Edit className="w-4 h-4 mr-2" />
                  ແກ້ໄຂຂັ້ນສູງ
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  ລົບຫຼັກສູດ
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
