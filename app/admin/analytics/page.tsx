'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  Users, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Eye,
  Calendar,
  Download
} from 'lucide-react';

interface AnalyticsData {
  sales: {
    total: number;
    thisMonth: number;
    lastMonth: number;
    growth: number;
  };
  orders: {
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
  };
  users: {
    total: number;
    active: number;
    new: number;
    growth: number;
  };
  products: {
    total: number;
    mostSold: string;
    views: number;
    lowStock: number;
  };
  topProducts: Array<{
    id: number;
    name: string;
    sales: number;
    revenue: number;
  }>;
  monthlyData: Array<{
    month: string;
    sales: number;
    orders: number;
  }>;
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/analytics', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      } else {
        console.error('Failed to fetch analytics data');
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportData = () => {
    // Export functionality
    alert('ກຳລັງສົ່ງອອກຂໍ້ມູນ...');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>ກຳລັງໂຫຼດຂໍ້ມູນການວິເຄາະ...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p>ບໍ່ສາມາດໂຫຼດຂໍ້ມູນໄດ້</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">📊 ການວິເຄາະ</h1>
          <p className="text-gray-600 mt-1">ຕິດຕາມການປະຕິບັດງານຂອງທຸລະກິດ</p>
        </div>
        <div className="flex gap-3">
          <select 
            value={dateRange} 
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="7d">7 ມື້ຜ່ານມາ</option>
            <option value="30d">30 ມື້ຜ່ານມາ</option>
            <option value="90d">90 ມື້ຜ່ານມາ</option>
            <option value="1y">1 ປີຜ່ານມາ</option>
          </select>
          <Button onClick={exportData} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            ສົ່ງອອກ
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Sales */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ຍອດຂາຍລວມ</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₭{analytics.sales.total.toLocaleString()}</div>
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              {analytics.sales.growth >= 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span className={analytics.sales.growth >= 0 ? 'text-green-500' : 'text-red-500'}>
                {analytics.sales.growth > 0 ? '+' : ''}{analytics.sales.growth}%
              </span>
              <span>ຈາກເດືອນທີ່ຜ່ານມາ</span>
            </div>
          </CardContent>
        </Card>

        {/* Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ຄຳສັ່ງຊື້ທັງໝົດ</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.orders.total.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">
              <span className="text-orange-500">{analytics.orders.pending} ລໍຖ້າ</span> • 
              <span className="text-green-500 ml-1">{analytics.orders.completed} ສຳເລັດ</span>
            </div>
          </CardContent>
        </Card>

        {/* Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ຜູ້ໃຊ້ລົງທະບຽນ</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.users.total.toLocaleString()}</div>
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 text-green-500" />
              <span className="text-green-500">+{analytics.users.growth}%</span>
              <span>• {analytics.users.new} ຄົນໃໝ່</span>
            </div>
          </CardContent>
        </Card>

        {/* Products */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ສິນຄ້າທັງໝົດ</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.products.total}</div>
            <div className="text-xs text-muted-foreground">
              <span className="text-red-500">{analytics.products.lowStock} ສິນຄ້າໃກ້ໝົດ</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Performance */}
        <Card>
          <CardHeader>
            <CardTitle>ການປະຕິບັດລາຍເດືອນ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.monthlyData.map((data, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{data.month}</span>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-600">
                      {data.orders} ຄຳສັ່ງ
                    </span>
                    <span className="text-sm font-bold">
                      ₭{data.sales.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle>ສິນຄ້າຂາຍດີທີ່ສຸດ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.topProducts.map((product, index) => (
                <div key={product.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Badge variant="outline">#{index + 1}</Badge>
                    <span className="font-medium text-sm">{product.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">₭{product.revenue.toLocaleString()}</div>
                    <div className="text-xs text-gray-600">{product.sales} ຊິ້ນ</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">ການເບິ່ງສິນຄ້າ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Eye className="h-4 w-4 text-blue-500" />
              <span className="text-lg font-bold">{analytics.products.views.toLocaleString()}</span>
              <span className="text-sm text-gray-600">ຄັ້ງ</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">ຜູ້ໃຊ້ກຳລັງໃຊ້ງານ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-green-500" />
              <span className="text-lg font-bold">{analytics.users.active.toLocaleString()}</span>
              <span className="text-sm text-gray-600">ຄົນ</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">ສິນຄ້າຂາຍດີທີ່ສຸດ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <span className="text-sm font-medium">{analytics.products.mostSold}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
