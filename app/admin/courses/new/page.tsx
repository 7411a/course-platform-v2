'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Save, Upload } from 'lucide-react'
import Link from 'next/link'

export default function NewCoursePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    short_description: '',
    price: '',
    original_price: '',
    category_id: '',
    level: 'beginner',
    duration_hours: '',
    requirements: '',
    what_you_learn: '',
    thumbnail: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('📝 Submitting form data - title:', formData.title, 'price:', formData.price)
      
      // Get authentication token
      const token = localStorage.getItem('token')
      
      const response = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price) || 0,
          original_price: formData.original_price ? parseFloat(formData.original_price) : null,
          category_id: formData.category_id ? parseInt(formData.category_id) : null,
          duration_hours: parseInt(formData.duration_hours) || 0,
          is_published: false,
          is_featured: false
        }),
      })

      console.log('📡 Response status:', response.status)
      
      if (response.ok) {
        const newCourse = await response.json()
        console.log('✅ Course created:', newCourse.title, 'ID:', newCourse.id)
        alert('ສ້າງຫຼັກສູດສຳເລັດ!')
        router.push(`/admin/courses/${newCourse.id}`)
      } else {
        const errorData = await response.json()
        console.error('❌ Server error:', errorData)
        throw new Error(errorData.error || 'Failed to create course')
      }
    } catch (error) {
      console.error('💥 Error creating course:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      alert('ເກີດຂໍ້ຜິດພາດໃນການສ້າງຫຼັກສູດ: ' + errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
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
          <h1 className="text-3xl font-bold text-gray-900">ສ້າງຫຼັກສູດໃໝ່</h1>
          <p className="text-gray-600 mt-2">ກໍລະນີຂໍ້ມູນຫຼັກສູດທີ່ທ່ານຕ້ອງການສ້າງ</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ຊື່ຫຼັກສູດ *
                </label>
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="ເຊັ່ນ: ຫຼັກສູດ JavaScript ສຳລັບຜູ້ເລີ່ມຕົ້ນ"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ລາຄາ (THB) *
                </label>
                <Input
                  name="price"
                  type="number"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="0"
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
                  placeholder="0"
                />
              </div>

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
                  placeholder="0"
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ລາຍລະອຽດສັ້ນ *
              </label>
              <Textarea
                name="short_description"
                value={formData.short_description}
                onChange={handleChange}
                placeholder="ອະທິບາຍຫຼັກສູດແບບສັ້ນໆ..."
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
                placeholder="ອະທິບາຍຫຼັກສູດແບບລະອຽດ..."
                rows={6}
                required
              />
            </div>

            {/* Learning Outcomes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ສິ່ງທີ່ຈະໄດ້ຮຽນຮູ້
              </label>
              <Textarea
                name="what_you_learn"
                value={formData.what_you_learn}
                onChange={handleChange}
                placeholder="- ສິ່ງທີ່ 1&#10;- ສິ່ງທີ່ 2&#10;- ສິ່ງທີ່ 3"
                rows={4}
              />
            </div>

            {/* Requirements */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ຂໍ້ກຳນົດເບື້ອງຕົ້ນ
              </label>
              <Textarea
                name="requirements"
                value={formData.requirements}
                onChange={handleChange}
                placeholder="- ຄວາມຮູ້ພື້ນຖານກ່ຽວກັບ...&#10;- ມີຄອມພິວເຕີ້..."
                rows={3}
              />
            </div>

            {/* Thumbnail */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ຮູບປົກຫຼັກສູດ (URL)
              </label>
              <Input
                name="thumbnail"
                value={formData.thumbnail}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            {/* Submit */}
            <div className="flex gap-4 pt-6">
              <Button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'ກຳລັງສ້າງ...' : 'ສ້າງຫຼັກສູດ'}
              </Button>
              
              <Link href="/admin/courses">
                <Button type="button" variant="outline">
                  ຍົກເລີກ
                </Button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
