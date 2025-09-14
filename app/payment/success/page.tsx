'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  CheckCircle2,
  Download,
  Share2,
  Eye,
  ShoppingBag,
  BookOpen,
  Calendar,
  Clock,
  User,
  CreditCard,
  FileText,
  Printer,
  Home,
  Package
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";
import { printerService, OrderPrintData } from '@/lib/printerService';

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
  transactionId: string;
  paymentDate: string;
  status: 'completed';
}

const PaymentSuccessClient = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPaymentData = async () => {
      // Get payment data from URL params
      const orderNumber = searchParams?.get('orderNumber') || `ORD-${Date.now()}`;
      const amount = parseInt(searchParams?.get('amount') || '0');
      
      try {
        if (orderNumber && orderNumber.startsWith('ORD-')) {
          // Fetch actual order data
          const response = await fetch(`/api/orders/${orderNumber}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (response.ok) {
            const orderData = await response.json();
            
            const payment: PaymentDetails = {
              orderNumber,
              amount: orderData.total || amount,
              paymentMethod: orderData.paymentMethod || 'BCEL One Pay QR Code',
              transactionId: searchParams?.get('transactionId') || `TXN-${Date.now()}`,
              paymentDate: new Date().toISOString(),
              status: 'completed'
            };

            setPaymentDetails(payment);
            setOrderItems(orderData.items || []);
          } else {
            // Fallback with minimal data
            const payment: PaymentDetails = {
              orderNumber,
              amount: amount,
              paymentMethod: 'BCEL One Pay QR Code',
              transactionId: searchParams?.get('transactionId') || `TXN-${Date.now()}`,
              paymentDate: new Date().toISOString(),
              status: 'completed'
            };

            setPaymentDetails(payment);
            setOrderItems([]);
          }
        } else {
          // Direct payment without order
          const payment: PaymentDetails = {
            orderNumber,
            amount: amount,
            paymentMethod: 'BCEL One Pay QR Code',
            transactionId: searchParams?.get('transactionId') || `TXN-${Date.now()}`,
            paymentDate: new Date().toISOString(),
            status: 'completed'
          };

          setPaymentDetails(payment);
          setOrderItems([]);
        }
      } catch (error) {
        console.error('Error fetching payment data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentData();
  }, [searchParams]);

  const downloadReceipt = () => {
    // Real download receipt functionality
    if (paymentDetails) {
      window.open(`/api/orders/${paymentDetails.orderNumber}/receipt`, '_blank');
    }
  };

  const printReceipt = async () => {
    try {
      if (paymentDetails && orderItems.length > 0) {
        // เตรียมข้อมูลสำหรับพิมพ์
        const orderPrintData: OrderPrintData = {
          orderId: paymentDetails.orderNumber,
          customerName: 'ลูกค้า', // ใช้ชื่อเริ่มต้น ถ้ามีข้อมูลลูกค้าจริงให้ใช้แทน
          items: orderItems.map(item => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity
          })),
          subtotal: paymentDetails.amount,
          total: paymentDetails.amount,
          paymentMethod: paymentDetails.paymentMethod === 'qr' ? 'QR Code Payment' : 
                         paymentDetails.paymentMethod === 'bank_transfer' ? 'โอนธนาคาร' :
                         paymentDetails.paymentMethod,
          orderDate: paymentDetails.paymentDate,
          notes: `Transaction ID: ${paymentDetails.transactionId}`
        };

        // พิมพ์ใบเสร็จ
        const success = await printerService.printOrder(orderPrintData);
        
        if (!success) {
          // หากพิมพ์ไม่สำเร็จ ให้ใช้การพิมพ์ผ่าน browser
          window.print();
        }
      } else {
        // Fallback ถ้าไม่มีข้อมูล
        window.print();
      }
    } catch (error) {
      console.error('Error printing receipt:', error);
      // Fallback ในกรณีเกิดข้อผิดพลาด
      window.print();
    }
  };

  const shareReceipt = () => {
    if (navigator.share) {
      navigator.share({
        title: 'ໃບຢືນຢັນການຊໍາລະເງິນ',
        text: `ຊໍາລະເງິນສໍາເລັດສໍາລັບຄໍາສັ່ງຊື້ ${paymentDetails?.orderNumber}`,
        url: window.location.href
      });
    } else {
      // Fallback for browsers that don't support Web Share API
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(window.location.href);
          alert('ລີ້ງໄດ້ຖືກຄັດລອກແລ້ວ');
        } else {
          // Fallback method
          const textArea = document.createElement('textarea');
          textArea.value = window.location.href;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          alert('ລີ້ງໄດ້ຖືກຄັດລອກແລ້ວ');
        }
      } catch (err) {
        console.error('Failed to copy:', err);
        alert('ບໍ່ສາມາດຄັດລອກໄດ້');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p>ກໍາລັງໂຫລດຂໍ້ມູນການຊໍາລະເງິນ...</p>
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
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-2">ຊໍາລະເງິນສໍາເລັດ!</h1>
            <p className="text-green-100">ຂໍຂອບໃຈທີ່ໃຊ້ບໍລິການຂອງເຮົາ</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Confirmation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ການຢືນຢັນການຊໍາລະເງິນ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-green-800">ການຊໍາລະເງິນສໍາເລັດ</p>
                      <p className="text-sm text-green-600">
                        ຄໍາສັ່ງຊື້ {paymentDetails.orderNumber} ໄດ້ຮັບການຢືນຢັນແລ້ວ
                      </p>
                    </div>
                    <Badge className="bg-green-600 text-white">
                      ສໍາເລັດ
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">ໝາຍເລກຄໍາສັ່ງຊື້</p>
                    <p className="font-medium">{paymentDetails.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ໝາຍເລກທຣານແຊັກຊັນ</p>
                    <p className="font-medium font-mono">{paymentDetails.transactionId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ວິທີການຊໍາລະເງິນ</p>
                    <p className="font-medium">{paymentDetails.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ວັນເວລາຊໍາລະ</p>
                    <p className="font-medium">
                      {new Date(paymentDetails.paymentDate).toLocaleDateString('lo-LA', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium">ຍອດທີ່ຊໍາລະ</span>
                  <div className="text-2xl font-bold text-green-600">
                    <PriceDisplay priceTHB={paymentDetails.amount} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle>ລາຍການທີ່ສັ່ງຊື້</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 border rounded-lg">
                      <div className="relative w-20 h-20 flex-shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover rounded-lg"
                          sizes="80px"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              {item.type === 'course' ? (
                                <BookOpen className="h-4 w-4 text-blue-600" />
                              ) : (
                                <Package className="h-4 w-4 text-green-600" />
                              )}
                              <Badge variant="secondary" className="text-xs">
                                {item.type === 'course' ? 'ຄອດສ໌' : 'ສິນຄ້າ'}
                              </Badge>
                            </div>
                            <h3 className="font-medium mt-1">{item.name}</h3>
                            <p className="text-sm text-gray-600">ຈໍານວນ: {item.quantity}</p>
                            
                            {item.type === 'course' && (
                              <div className="mt-2">
                                <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                                  <BookOpen className="h-4 w-4 mr-2" />
                                  ເຂົ້າຮຽນທັນທີ
                                </Button>
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <PriceDisplay priceTHB={item.price} className="text-sm text-gray-600" />
                            <PriceDisplay
                              priceTHB={item.price * item.quantity}
                              className="font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Next Steps */}
            <Card>
              <CardHeader>
                <CardTitle>ຂັ້ນຕອນຕໍ່ໄປ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-blue-600">1</span>
                    </div>
                    <div>
                      <p className="font-medium">ຢືນຢັນຄໍາສັ່ງຊື້</p>
                      <p className="text-sm text-gray-600">
                        ເຮົາຈະສົ່ງອີເມວຢືນຢັນໄປໃຫ້ທ່ານພາຍໃນ 5 ນາທີ
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-blue-600">2</span>
                    </div>
                    <div>
                      <p className="font-medium">ການຈັດສົ່ງ / ການເຂົ້າເຮືອນ</p>
                      <p className="text-sm text-gray-600">
                        ສິນຄ້າຈະຖືກຈັດສົ່ງພາຍໃນ 1-3 ວັນເຮັດວຽກ, ຄອດສ໌ສາມາດເຂົ້າຮຽນໄດ້ທັນທີ
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-blue-600">3</span>
                    </div>
                    <div>
                      <p className="font-medium">ການສະໜັບສະໜູນ</p>
                      <p className="text-sm text-gray-600">
                        ທີມງານຂອງເຮົາພ້ອມໃຫ້ການຊ່ວຍເຫຼືອ 24/7
                      </p>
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
                <CardTitle>ການຈັດການ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start" 
                  onClick={downloadReceipt}
                >
                  <Download className="h-4 w-4 mr-2" />
                  ດາວໂຫລດໃບບິນ
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={printReceipt}
                >
                  <Printer className="h-4 w-4 mr-2" />
                  ພິມໃບບິນ
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={shareReceipt}
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  ແບ່ງປັນ
                </Button>

                <Link href="/orders" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Eye className="h-4 w-4 mr-2" />
                    ດູປະຫວັດການສັ່ງຊື້
                  </Button>
                </Link>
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
                    ຊັອບປິ້ງຕໍ່
                  </Button>
                </Link>

                <Link href="/courses" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <BookOpen className="h-4 w-4 mr-2" />
                    ຄອດສ໌ຂອງຂ້ອຍ
                  </Button>
                </Link>

                <Link href="/profile" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <User className="h-4 w-4 mr-2" />
                    ໂປຣໄຟລ໌
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Support */}
            <Card>
              <CardHeader>
                <CardTitle>ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">
                  ຫາກມີຄໍາຖາມກ່ຽວກັບຄໍາສັ່ງຊື້ຂອງທ່ານ
                </p>
                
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
                    <span className="text-gray-600">ເວລາເຮັດວຽກ:</span>
                    <span className="font-medium">24/7</span>
                  </div>
                </div>
                
                <Button variant="outline" className="w-full mt-3">
                  <FileText className="h-4 w-4 mr-2" />
                  ຕິດຕໍ່ສະໜັບສະໜູນ
                </Button>
              </CardContent>
            </Card>

            {/* Thank You Note */}
            <Card className="bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200">
              <CardContent className="p-6 text-center">
                <h3 className="font-bold text-blue-800 mb-2">ຂໍຂອບໃຈ! 🎉</h3>
                <p className="text-sm text-blue-700">
                  ເຮົາຊື່ນຊົມທີ່ທ່ານເລືອກໃຊ້ບໍລິການຂອງເຮົາ ແລະຫວັງວ່າທ່ານຈະພໍໃຈກັບການຊື້ໃນຄັ້ງນີ້
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p>ກໍາລັງໂຫລດ...</p>
        </div>
      </div>
    }>
      <PaymentSuccessClient />
    </Suspense>
  );
}
