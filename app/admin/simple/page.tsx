'use client';

export default function SimpleAdminPage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Admin Dashboard (Simple)</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Users</h3>
            <p className="text-3xl font-bold text-blue-600">--</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Courses</h3>
            <p className="text-3xl font-bold text-green-600">--</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Orders</h3>
            <p className="text-3xl font-bold text-purple-600">--</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Revenue</h3>
            <p className="text-3xl font-bold text-orange-600">--</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <a href="/admin/users" className="bg-blue-500 hover:bg-blue-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">จัดการผู้ใช้</h3>
          </a>
          
          <a href="/admin/courses" className="bg-green-500 hover:bg-green-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">จัดการคอร์ส</h3>
          </a>
          
          <a href="/admin/orders" className="bg-purple-500 hover:bg-purple-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">จัดการออเดอร์</h3>
          </a>
          
          <a href="/admin/products" className="bg-orange-500 hover:bg-orange-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">จัดการสินค้า</h3>
          </a>
          
          <a href="/admin/settings" className="bg-gray-500 hover:bg-gray-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">ตั้งค่าระบบ</h3>
          </a>
          
          <a href="/admin/analytics" className="bg-red-500 hover:bg-red-600 text-white p-6 rounded-lg text-center transition-colors">
            <h3 className="text-xl font-semibold">รายงานสถิติ</h3>
          </a>
        </div>
      </div>
    </div>
  );
}
