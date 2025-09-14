'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, Calendar, Eye, ArrowRight, Printer } from 'lucide-react';

interface Order {
  id: string;
  total: number;
  status: string;
  paymentStatus?: string;
  paymentSlip?: string;
  createdAt: string;
  items: Array<{
    courseId: string;
    courseName: string;
    price: number;
  }>;
}

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.replace('/login');
        return;
      }

      const response = await fetch('/api/user/orders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders || []);
      } else if (response.status === 401) {
        router.replace('/login');
        return;
      } else {
  setError('ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
  setError('ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (mounted) {
      fetchOrders();
    }
  }, [mounted, fetchOrders]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'DELIVERED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
      case 'PENDING_PAYMENT':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      case 'CONFIRMED':
      case 'PROCESSING':
      case 'SHIPPED':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PAID':
  return 'ຈ່າຍເງິນແລ້ວ';
      case 'PENDING':
  return 'ລໍຖ້າດຳເນີນການ';
      case 'PENDING_PAYMENT':
  return 'ລໍຖ້າອະນຸມັດການຈ່າຍເງິນ';
      case 'CONFIRMED':
  return 'ຢືນຢັນແລ້ວ';
      case 'PROCESSING':
  return 'ກຳລັງຈັດການ';
      case 'SHIPPED':
  return 'ຈັດສົ່ງແລ້ວ';
      case 'DELIVERED':
  return 'ສົ່ງແລ້ວ';
      case 'CANCELLED':
  return 'ຍົກເລີກ';
      case 'FAILED':
  return 'ບໍ່ສຳເລັດ';
      default:
        return status;
    }
  };

  const getPaymentStatusColor = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'PAID':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
      case 'PENDING_PAYMENT':
        return 'bg-yellow-100 text-yellow-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusText = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'PAID':
  return 'ຈ່າຍເງິນແລ້ວ';
      case 'PENDING':
  return 'ລໍຖ້າຈ່າຍເງິນ';
      case 'PENDING_PAYMENT':
  return 'ລໍຖ້າອະນຸມັດ';
      case 'FAILED':
  return 'ການຈ່າຍເງິນລົ້ມເຫລວ';
      default:
        return paymentStatus;
    }
  };

  const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('lo-LA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPrice = (price: number) => {
  return new Intl.NumberFormat('lo-LA', {
      style: 'currency',
      currency: 'THB'
    }).format(price);
  };

  if (!mounted || loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ເກີດຂໍ້ຜິດພາດ</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={fetchOrders}>ລອງໃໝ່</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
  <h1 className="text-3xl font-bold text-gray-900">ຄຳສັ່ງຊື້ຂອງຂ້ອຍ</h1>
  <p className="text-gray-600">ເບິ່ງປະຫວັດການສັ່ງຊື້ແລະສະຖານະການຈ່າຍເງິນ</p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ຍັງບໍ່ມີຄຳສັ່ງຊື້</h2>
          <p className="text-gray-600 mb-4">ເລີ່ມຕົ້ນການຮຽນຮູ້ດ້ວຍຄອສແລກຂອງທ່ານ</p>
          <Link href="/courses">
            <Button>
              ເລືອກຄອສ
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders && orders.length > 0 ? orders.map((order) => (
            <Card key={order.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">ຄຳສັ່ງຊື້ #{order.id}</h3>
                    <p className="text-sm text-gray-600">
                      <Calendar className="h-4 w-4 inline mr-1" />
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(order.status)}>
                      {getStatusText(order.status)}
                    </Badge>
                    {order.paymentStatus && (
                      <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                        {getPaymentStatusText(order.paymentStatus)}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {order.items && order.items.length > 0 ? order.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span>{item.courseName}</span>
                      <span>{formatPrice(item.price)}</span>
                    </div>
                  )) : (
                    <div className="text-sm text-gray-500">ບໍ່ມີລາຍການ</div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-semibold">
                      ລວມ {formatPrice(order.total)}
                    </span>
                    {order.paymentSlip && (
                      <span className="text-sm text-green-600">
                        ✓ ອັບໂຫລດສລິບແລ້ວ
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/orders/${order.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-2" />
                        ເບິ່ງລາຍລະອຽດ
                      </Button>
                    </Link>
                    <Link href={`/orders/${order.id}/invoice`} target="_blank">
                      <Button size="sm">
                        <Printer className="h-4 w-4 mr-2" />
                        ພິມໃບເກັບເງິນ
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : (
            <Card>
              <CardContent className="p-6 text-center">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">ບໍ່ມີຄຳສັ່ງຊື້</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
