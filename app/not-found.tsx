'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-indigo-600 mb-4">404</h1>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            ຫາທ້າບໍ່ເຫັນ
          </h2>
          <p className="text-gray-600 text-lg mb-8">
            ຂໍອະໄພ, ຫນ້າທີ່ທ່ານຊອກຫາບໍ່ມີຢູ່ໃນລະບົບ
          </p>
        </div>
        
        <div className="space-y-4">
          <Link href="/">
            <Button size="lg" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
              <Home className="mr-2 h-5 w-5" />
              ກັບໄປໜ້າຫຼັກ
            </Button>
          </Link>
          
          <Button 
            variant="outline" 
            size="lg" 
            className="w-full"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            ກັບໄປໜ້າກ່ອນ
          </Button>
        </div>
        
        <div className="mt-12 text-sm text-gray-500">
          <p>ຫາກທ່ານຄິດວ່າເປັນຂໍ້ຜິດພາດ, ກະລຸນາຕິດຕໍ່ທີມງານ</p>
        </div>
      </div>
    </div>
  )
}