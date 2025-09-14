'use client'

import { useParams } from 'next/navigation'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function CourseEditRedirect() {
  const params = useParams()
  const router = useRouter()
  
  useEffect(() => {
    // Redirect from /admin/courses/[id]/edit to /admin/courses/[id]
    if (params.id) {
      router.replace(`/admin/courses/${params.id}`)
    }
  }, [params.id, router])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">ກຳລັງໂອນທ່ານ...</h1>
        <p className="text-gray-600">ກະລຸນາຮອສັກຄູ່</p>
      </div>
    </div>
  )
}
