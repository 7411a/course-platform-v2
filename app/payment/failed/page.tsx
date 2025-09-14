'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  XCircle,
  RefreshCw,
  CreditCard,
  AlertTriangle,
  Home,
  ShoppingBag,
  BookOpen,
  MessageCircle,
  Phone,
  Clock,
  ArrowLeft,
  Smartphone
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

interface OrderItem {
  id: string;
  name: string;
  type: 'product' | 'course';
  price: number;
  quantity: number;
  image: string;
}

interface PaymentDetails {
  orderNumber: string;
  amount: number;
  paymentMethod: string;
  failureReason: string;
  failureCode: string;
  attemptedAt: string;
  status: 'failed';
}

const PaymentFailedClient = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFailedPaymentData = async () => {
      // Get payment data from URL params
      const orderNumber = searchParams?.get('orderNumber') || `ORD-${Date.now()}`;
      const amount = parseInt(searchParams?.get('amount') || '0');
      const reason = searchParams?.get('reason') || 'timeout';
      
      try {
        let orderItems: OrderItem[] = [];
        let totalAmount = amount;

        if (orderNumber && orderNumber.startsWith('ORD-')) {
          // Fetch actual order data
          const response = await fetch(`/api/orders/${orderNumber}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (response.ok) {
            const orderData = await response.json();
            orderItems = orderData.items || [];
            totalAmount = orderData.total || amount;
          }
        }

        const failureReasons: Record<string, string> = {
          'timeout': 'ເວລາໝົດອາຍຸ - ຫາກບໍ່ຊໍາລະພາຍໃນ 15 ນາທີ',
          'insufficient_funds': 'ຍອດເງິນບໍ່ພຽງພໍ',
          'invalid_qr': 'QR Code ບໍ່ຖືກຕ້ອງ',
          'network_error': 'ບັນຫາເຄືອຂ່າຍ',
          'bank_declined': 'ທະນາຄານປະຕິເສດການທຳລາຍການ',
          'canceled': 'ຍົກເລີກໂດຍຜູ້ໃຊ້',
          'system_error': 'ຂໍ້ຜິດພາດລະບົບ'
        };

        const payment: PaymentDetails = {
          orderNumber,
          amount: totalAmount,
          paymentMethod: 'BCEL One Pay QR Code',
          failureReason: failureReasons[reason] || 'ຂໍ້ຜິດພາດທີ່ບໍ່ຮູ້ສາເຫດ',
          failureCode: reason.toUpperCase(),
          attemptedAt: new Date().toISOString(),
          status: 'failed'
        };

        setPaymentDetails(payment);
        setOrderItems(orderItems);
      } catch (error) {
        console.error('Error fetching failed payment data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFailedPaymentData();
  }, [searchParams]);

  const retryPayment = () => {
    if (paymentDetails) {
      // Redirect back to QR payment with order data
      const params = new URLSearchParams({
        orderNumber: paymentDetails.orderNumber,
        amount: paymentDetails.amount.toString(),
        retry: 'true'
      });
      router.push(`/payment/qr?${params.toString()}`);
    }
  };

  const goToCheckout = () => {
    router.push('/payment');
  };

  const contactSupport = () => {
    // Mock contact support
    router.push('/contact');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p>ກໍາລັງໂຫລດຂໍ້ມູນ...</p>
        </div>
      </div>
    );
  }

  if (!paymentDetails) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">ບໍ່ພົບຂໍ້ມູນການຊໍາລະເງິນ</h1>
          <Link href="/shop">
            <Button>ໄປທີ່ຮ້ານຄ້າ</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 to-red-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-2">ການຊໍາລະເງິນລົ້ມເຫລວ</h1>
            <p className="text-red-100">ເກີດຂໍ້ຜິດພາດໃນການຊໍາລະເງິນ</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Error Alert */}
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <div className="space-y-2">
                  <p className="font-medium">ການຊໍາລະເງິນບໍ່ສໍາເລັດ</p>
                  <p className="text-sm">
                    ສາເຫດ: {paymentDetails.failureReason}
                  </p>
                  <p className="text-xs font-mono">
                    ລະຫັດຂໍ້ຜິດພາດ: {paymentDetails.failureCode}
                  </p>
                </div>
              </AlertDescription>
            </Alert>

            {/* Payment Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  ລາຍລະອຽດການຊໍາລະເງິນ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-red-800">ການຊໍາລະເງິນລົ້ມເຫລວ</p>
                      <p className="text-sm text-red-600">
                        ຄໍາສັ່ງຊື້ {paymentDetails.orderNumber} ຍັງບໍ່ໄດ້ຮັບການຢືນຢັນ
                      </p>
                    </div>
                    <Badge variant="destructive">
                      ລົ້ມເຫລວ
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">ໝາຍເລກຄໍາສັ່ງຊື້</p>
                    <p className="font-medium">{paymentDetails.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ວິທີການຊໍາລະເງິນ</p>
                    <p className="font-medium">{paymentDetails.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ເວລາທີ່ພະຍາຍາມ</p>
                    <p className="font-medium">
                      {new Date(paymentDetails.attemptedAt).toLocaleDateString('lo-LA', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ຍອດເງິນ</p>
                    <div className="text-lg font-bold text-red-600">
                      <PriceDisplay price={paymentDetails.amount} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Troubleshooting */}
            <Card>
              <CardHeader>
                <CardTitle>ການແກ້ໄຂບັນຫາ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h4 className="font-medium text-blue-800">ກວດສອບການເຊື່ອມຕໍ່ອິນເຕີເນັດ</h4>
                    <p className="text-sm text-blue-600 mt-1">
                      ໃຫ້ແນ່ໃຈວ່າອຸປະກອນຂອງທ່ານມີສັນຍານອິນເຕີເນັດທີ່ແຂງແຮງ
                    </p>
                  </div>

                  <div className="border-l-4 border-green-500 pl-4">
                    <h4 className="font-medium text-green-800">ກວດສອບຍອດເງິນໃນບັນຊີ</h4>
                    <p className="text-sm text-green-600 mt-1">
                      ກວດສອບວ່າບັນຊີຂອງທ່ານມີຍອດເງິນພຽງພໍສໍາລັບການຊື້ນີ້
                    </p>
                  </div>

                  <div className="border-l-4 border-yellow-500 pl-4">
                    <h4 className="font-medium text-yellow-800">ລອງໃໝ່ພາຍຫຼັງ</h4>
                    <p className="text-sm text-yellow-600 mt-1">
                      ລໍຖ້າສັກຄູ່ແລ້ວລອງການຊໍາລະເງິນໃໝ່ອີກຄັ້ງ
                    </p>
                  </div>

                  <div className="border-l-4 border-purple-500 pl-4">
                    <h4 className="font-medium text-purple-800">ໃຊ້ວິທີການຊໍາລະເງິນອື່ນ</h4>
                    <p className="text-sm text-purple-600 mt-1">
                      ລອງໃຊ້ບັດເຄຣດິດ, ເງິນສົດ, ຫຼືວິທີອື່ນໆ
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle>ລາຍການທີ່ພະຍາຍາມສັ່ງຊື້</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 border rounded-lg opacity-75">
                      <div className="relative w-20 h-20 flex-shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover rounded-lg grayscale"
                          sizes="80px"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              {item.type === 'course' ? (
                                <BookOpen className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ShoppingBag className="h-4 w-4 text-gray-400" />
                              )}
                              <Badge variant="secondary" className="text-xs opacity-60">
                                {item.type === 'course' ? 'ຄອດສ໌' : 'ສິນຄ້າ'}
                              </Badge>
                            </div>
                            <h3 className="font-medium mt-1 text-gray-600">{item.name}</h3>
                            <p className="text-sm text-gray-500">ຈໍານວນ: {item.quantity}</p>
                          </div>
                          <div className="text-right">
                            <PriceDisplay price={item.price} className="text-sm text-gray-500" />
                            <PriceDisplay 
                              price={item.price * item.quantity} 
                              className="font-medium text-gray-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-medium">ຍອດລວມ</span>
                    <div className="text-2xl font-bold text-gray-700">
                      <PriceDisplay price={paymentDetails.amount} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Action Buttons */}
            <Card>
              <CardHeader>
                <CardTitle>ການແກ້ໄຂ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start bg-blue-600 hover:bg-blue-700" 
                  onClick={retryPayment}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  ລອງໃໝ່ດ້ວຍ QR Code
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={goToCheckout}
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  ເລືອກວິທີອື່ນ
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={contactSupport}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  ຕິດຕໍ່ຊ່ວຍເຫຼືອ
                </Button>

                <Link href="/shop" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    ກັບໄປຊື້ສິນຄ້າ
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Payment Methods */}
            <Card>
              <CardHeader>
                <CardTitle>ວິທີການຊໍາລະເງິນອື່ນ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                    <Smartphone className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-sm">BCEL One</p>
                      <p className="text-xs text-gray-600">ໂມບາຍແບັງກິ້ງ</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                    <CreditCard className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-sm">ບັດເຄຣດິດ/ເດບິດ</p>
                      <p className="text-xs text-gray-600">Visa, Mastercard</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                    <Phone className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="font-medium text-sm">ຊໍາລະທາງໂທລະສັບ</p>
                      <p className="text-xs text-gray-600">ໂທ 1234</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Support Info */}
            <Card>
              <CardHeader>
                <CardTitle>ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Alert>
                  <Clock className="h-4 w-4" />
                  <AlertDescription>
                    ທີມງານພ້ອມໃຫ້ການຊ່ວຍເຫຼືອ 24/7
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">ໂທລະສັບ:</span>
                    <span className="font-medium">020 1234 5678</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">ອີເມວ:</span>
                    <span className="font-medium">support@coursehub.la</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">WhatsApp:</span>
                    <span className="font-medium">+856 20 1234 5678</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Navigation */}
            <Card>
              <CardHeader>
                <CardTitle>ໄປທີ່</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Home className="h-4 w-4 mr-2" />
                    ຫນ້າຫຼັກ
                  </Button>
                </Link>

                <Link href="/shop" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    ຮ້ານຄ້າ
                  </Button>
                </Link>

                <Link href="/courses" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <BookOpen className="h-4 w-4 mr-2" />
                    ຄອດສ໌
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p>ກໍາລັງໂຫລດ...</p>
        </div>
      </div>
    }>
      <PaymentFailedClient />
    </Suspense>
  );
}
