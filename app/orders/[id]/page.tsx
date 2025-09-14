'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Package, Calendar, CreditCard, User, Upload, CheckCircle, Clock, XCircle } from 'lucide-react';

interface OrderDetail {
  id: string;
  userId: string;
  total: number;
  status: string;
  paymentStatus?: string;
  paymentSlip?: string;
  rejectionReason?: string;
  createdAt: string;
  items: Array<{
    courseId: string;
    courseName: string;
    price: number;
  }>;
  user?: {
    name: string;
    email: string;
  };
}

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchOrderDetail = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      console.log('Order Detail - Token:', token);
      
      if (!token) {
        console.log('Order Detail - No token found, redirecting to login');
        router.replace('/login');
        return;
      }

      // Use the new order detail API endpoint
      const response = await fetch(`/api/orders/${params.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const orderData = await response.json();
        setOrder(orderData);
        setLoading(false);
        return;
      }

      if (response.status === 401) {
        router.replace('/login');
        return;
      }

      if (response.status === 404) {
        setError('ບໍ່ພົບຂໍ້ມູນອອເດີຣ');
      } else {
        setError('ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ');
      }
      setLoading(false);

    } catch (error) {
      console.error('Error fetching order:', error);
  setError('ເກີດຂໍ້ຜິດພາດໃນການໂຫຼດຂໍ້ມູນ');
      setLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    if (mounted) {
      fetchOrderDetail();
    }
  }, [mounted, fetchOrderDetail]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
  alert('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບເທົ່ານັ້ນ');
        return;
      }
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
  alert('ຂະໜາດໄຟລ໌ຕ້ອງບໍ່ເກີນ 5 MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const uploadPaymentSlip = async () => {
    if (!selectedFile || !order) return;

    try {
      setUploading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        router.replace('/login');
        return;
      }

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('paymentSlip', selectedFile);

      const response = await fetch(`/api/orders/${order.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const updatedOrder = await response.json();
        setOrder(updatedOrder);
        setSelectedFile(null);
        alert('ອັບໂຫລດສລິບການໂອນເງິນສຳເລັດ ກະລຸນາລໍຖ້າອະນຸມັດຈາກແອດມິນ');
      } else {
        const errorData = await response.json();
  alert(errorData.error || 'ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫລດ');
      }
    } catch (error) {
      console.error('Error uploading payment slip:', error);
  alert('ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫລດ');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'DELIVERED':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
      case 'PENDING_PAYMENT':
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED':
      case 'FAILED':
      case 'cancelled':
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
      case 'completed':
  return 'ສຳເລັດ';
      case 'pending':
  return 'ລໍຖ້າດຳເນີນການ';
      case 'cancelled':
  return 'ຍົກເລີກ';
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
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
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
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ບໍ່ພົບຂໍ້ມູນອອເດີຣ</h2>
          <p className="text-gray-600 mb-4">{error || 'ອອເດີຣທີ່ທ່ານກຳລັງຊອກຫາບໍ່ມີຢູ່'}</p>
          <Button onClick={() => router.back()} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            ກັບ
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button onClick={() => router.back()} variant="outline" className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          ກັບ
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">ລາຍລະອຽດອອເດີຣ</h1>
            <p className="text-gray-600">ໝາຍເລກອອເດີຣ: {order.id}</p>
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Information */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                ລາຍການຄອສຮຽນ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(order.items || []).map((item, index) => (
                  <div key={index} className="flex justify-between items-center p-4 border rounded-lg">
                    <div>
                      <h3 className="font-semibold">{item.courseName}</h3>
                      <p className="text-sm text-gray-600">ລະຫັດຄອສ: {item.courseId}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatPrice(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>ຍອດລວມທັງໝົດ</span>
                  <span className="text-blue-600">{formatPrice(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                ຂໍ້ມູນອອເດີຣ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-600">ວັນທີ່ສັ່ງຊື້</p>
                <p className="font-semibold">{formatDate(order.createdAt)}</p>
              </div>
              
              <div>
                <p className="text-sm text-gray-600">ສະຖານະອອເດີຣ</p>
                <Badge className={getStatusColor(order.status)}>
                  {getStatusText(order.status)}
                </Badge>
              </div>

              {order.paymentStatus && (
                <div>
                  <p className="text-sm text-gray-600">ສະຖານະການຈ່າຍເງິນ</p>
                  <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                    {getPaymentStatusText(order.paymentStatus)}
                  </Badge>
                </div>
              )}

              <div>
                <p className="text-sm text-gray-600">ຍອດລວມ</p>
                <p className="font-semibold text-lg text-blue-600">{formatPrice(order.total)}</p>
              </div>
            </CardContent>
          </Card>

          {order.user && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  ຂໍ້ມູນລູກຄ້າ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">ຊື່</p>
                  <p className="font-semibold">{order.user.name}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">ອີເມວ</p>
                  <p className="font-semibold">{order.user.email}</p>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                ການຈ່າຍເງິນ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">ຍອດລວມ</span>
                    <span>{formatPrice(order.total)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg pt-2 border-t">
                    <span>ຈ່າຍແລ້ວ</span>
                    <span className="text-blue-600">{formatPrice(order.total)}</span>
                  </div>
                </div>

                {/* Payment Status */}
                {order.paymentStatus && (
                  <div className="pt-2 border-t">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">ສະຖານະການຈ່າຍເງິນ</span>
                      <Badge className={getPaymentStatusColor(order.paymentStatus)}>
                        {getPaymentStatusText(order.paymentStatus)}
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Payment Slip Section */}
                <div className="pt-2 border-t">
                  {order.paymentSlip ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">ສລິບການໂອນເງິນ</span>
                      </div>
                      <div className="border rounded-lg p-3 bg-gray-50">
                        <a 
                          href={order.paymentSlip} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 underline text-sm"
                        >
                          ເບິ່ງສລິບການໂອນເງິນ
                        </a>
                      </div>
                      
                      {order.paymentStatus === 'PENDING_PAYMENT' && (
                        <div className="flex items-center gap-2 text-yellow-600">
                          <Clock className="h-4 w-4" />
                          <span className="text-sm">ລໍຖ້າອະນຸມັດຈາກແອດມິນ</span>
                        </div>
                      )}
                      
                      {order.paymentStatus === 'FAILED' && order.rejectionReason && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center gap-2 text-red-600 mb-1">
                            <XCircle className="h-4 w-4" />
                            <span className="text-sm font-medium">ການຈ່າຍເງິນຖືກປະຕິເສດ</span>
                          </div>
                          <p className="text-sm text-red-700">{order.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Upload section for pending orders
                    order.status === 'PENDING' && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Upload className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium">ອັບໂຫລດສລິບການໂອນເງິນ</span>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={handleFileSelect}
                              className="cursor-pointer"
                            />
                            <p className="text-xs text-gray-500 mt-1">ຮອງຮັບໄຟລ໌ຮູບພາບ ຂະໜາດບໍ່ເກີນ 5 MB</p>
                          </div>
                          
                          {selectedFile && (
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <p className="text-sm text-blue-700">ໄຟລ໌ທີ່ເລືອກ: {selectedFile.name}</p>
                            </div>
                          )}
                          
                          <Button 
                            onClick={uploadPaymentSlip}
                            disabled={!selectedFile || uploading}
                            className="w-full"
                          >
                            {uploading ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                ກຳລັງອັບໂຫລດ...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 mr-2" />
                                ອັບໂຫລດສລິບ
                              </>
                            )}
                          </Button>
                        </div>
                        
                        <div className="text-xs text-gray-500 p-3 bg-gray-50 rounded-lg">
                          <p className="font-medium mb-1">ຂໍ້ມູນການໂອນເງິນ:</p>
                          <p>ທະນາຄານ: ກະສິກອນໄທ</p>
                          <p>ເລກທີ່ບັນຊີ: 123-4-56789-0</p>
                          <p>ຊື່ບັນຊີ: ບໍລິສັດ ຄອຣ໌ສອອນລາຍ ຈຳກັດ</p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
