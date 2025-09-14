'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QrCode, Upload, DollarSign, Building, ArrowLeft, CheckCircle, Clock, ShoppingCart, BookOpen, Package } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';

interface CartItem {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
  };
  quantity: number;
  lineTotal: number;
}

interface PaymentSession {
  orderId: string;
  orderType: 'COURSE' | 'CART' | 'MIXED';
  currency: 'THB' | 'LAK';
  amount: number;
  qrCode: string;
  bankName: string;
  bankAccount: string;
  items: CartItem[];
  summary: {
    subtotal: number;
    vat: number;
    total: number;
    finalAmount: number;
    exchangeRate: number;
  };
  paymentInstructions: {
    th: string;
    en: string;
  };
}

export default function QRPaymentClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseId = searchParams.get('courseId');
  const { currency } = useCurrency();

  const [step, setStep] = useState<'select' | 'payment' | 'upload' | 'complete'>('select');
  const [selectedCurrency, setSelectedCurrency] = useState<'THB' | 'LAK'>('THB');
  const [selectedType, setSelectedType] = useState<'course' | 'cart' | 'mixed'>('course');
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [paymentSlip, setPaymentSlip] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Initialize selection from global currency on mount
  useEffect(() => {
    if (currency === 'THB' || currency === 'LAK') {
      setSelectedCurrency(currency);
    }
  }, [currency]);

  // Check authentication status
  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
    
    if (!token) {
      setError('ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນສັ່ງຊື້');
      return;
    }
    
    // Auto-detect type based on URL params
    if (courseId) {
      setSelectedType('course');
    } else {
      setSelectedType('cart');
      loadCartItems();
    }
  }, [courseId]);

  const loadCartItems = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/cart', {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setCartItems(data.items || []);
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const createPaymentSession = async () => {
    if (!isLoggedIn) {
      setError('ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນສັ່ງຊື້');
      return;
    }

    if (selectedType === 'course' && !courseId) {
      setError('ກະລຸນາເລືອກຄອສທີ່ຕ້ອງການສັ່ງຊື້');
      return;
    }

    if (selectedType === 'cart' && cartItems.length === 0) {
      setError('ບໍ່ມີສິນຄ້າໃນກະຕ່າ');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/payments/create-unified-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: selectedType,
          courseId: selectedType === 'course' || selectedType === 'mixed' ? courseId : undefined,
          currency: selectedCurrency,
          includeCart: selectedType === 'cart' || selectedType === 'mixed'
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setPaymentSession(data);
        setStep('payment');
      } else {
        setError(data.error || 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງເຊສຊັນການຊຳລະເງິນ');
      }
    } catch (err) {
      setError('ເກີດຂໍ້ຜິດພາດໃນການສ້າງເຊສຊັນການຊຳລະເງິນ');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSlipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setPaymentSlip(base64);
    };
    reader.readAsDataURL(file);
  };

  const submitPaymentSlip = async () => {
    if (!paymentSlip || !paymentSession) {
      setError('ກະລຸນາອັບໂຫຼດຫຼັກຖານການຊຳລະເງິນ');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/payments/upload-slip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: paymentSession.orderId,
          paymentSlip
        })
      });

      if (response.ok) {
        setStep('complete');
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'ບໍ່ສາມາດສົ່ງຫຼັກຖານການຊຳລະເງິນໄດ້');
      }
    } catch (error) {
      console.error('Error uploading payment slip:', error);
      setError('ເກີດຂໍ້ຜິດພາດໃນການສົ່ງຫຼັກຖານການຊຳລະເງິນ');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: 'THB' | 'LAK') => {
    return new Intl.NumberFormat('lo-LA', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ` ${currency}`;
  };

  // Show login required message if not authenticated
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-12">
            <p className="text-red-600 mb-4">ຕ້ອງເຂົ້າສູ່ລະບົບກ່ອນ</p>
            <p className="text-gray-600 mb-6">ກະລຸນາເຂົ້າສູ່ລະບົບເພື່ອສັ່ງຊື້</p>
            <div className="flex gap-3">
              <Button onClick={() => router.push('/login')} className="flex-1">
                ເຂົ້າສູ່ລະບົບ
              </Button>
              <Button onClick={() => router.back()} variant="outline" className="flex-1">
                ກັບ
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            ກັບ
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">ຊຳລະເງິນຜ່ານ QR Code</h1>
          <p className="text-gray-600">ທະນາຄານການຄ້າຕ່າງປະເທດລາວ</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Step 1: Payment Type & Currency Selection */}
        {step === 'select' && (
          <div className="space-y-6">
            {/* Payment Type Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="h-5 w-5 mr-2" />
                  ເລືອກປະເພດການຊື້
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={selectedType} onValueChange={(value) => setSelectedType(value as 'course' | 'cart' | 'mixed')}>
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="course" className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-2" />
                      ຄອສ
                    </TabsTrigger>
                    <TabsTrigger value="cart" className="flex items-center">
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      ສິນຄ້າ
                    </TabsTrigger>
                    <TabsTrigger value="mixed" className="flex items-center">
                      <Package className="h-4 w-4 mr-2" />
                      ທັງໝົດ
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="course" className="mt-4">
                    <div className="text-center py-6">
                      <BookOpen className="h-12 w-12 mx-auto text-blue-500 mb-4" />
                      <h3 className="font-medium mb-2">ຊື້ຄອສຮຽນ</h3>
                      <p className="text-sm text-gray-600">
                        {courseId ? 'ຊື້ຄອສທີ່ເລືອກໄວ້' : 'ກະລຸນາເລືອກຄອສຈາກໜ້າຄອສກ່ອນ'}
                      </p>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="cart" className="mt-4">
                    <div className="text-center py-6">
                      <ShoppingCart className="h-12 w-12 mx-auto text-green-500 mb-4" />
                      <h3 className="font-medium mb-2">ຊື້ສິນຄ້າໃນກະຕ່າ</h3>
                      <p className="text-sm text-gray-600">
                        {cartItems.length > 0 
                          ? `ມີສິນຄ້າ ${cartItems.length} ລາຍການ` 
                          : 'ບໍ່ມີສິນຄ້າໃນກະຕ່າ'
                        }
                      </p>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="mixed" className="mt-4">
                    <div className="text-center py-6">
                      <Package className="h-12 w-12 mx-auto text-purple-500 mb-4" />
                      <h3 className="font-medium mb-2">ຊື້ທັງຄອສແລະສິນຄ້າ</h3>
                      <p className="text-sm text-gray-600">
                        ຊື້ຄອສທີ່ເລືອກ + ສິນຄ້າໃນກະຕ່າ
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Currency Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <DollarSign className="h-5 w-5 mr-2" />
                  ເລືອກສະກຸນເງິນ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <input
                    type="radio"
                    value="THB"
                    id="THB"
                    checked={selectedCurrency === 'THB'}
                    onChange={(e) => setSelectedCurrency(e.target.value as 'THB' | 'LAK')}
                    className="h-4 w-4 text-blue-600"
                  />
                  <label htmlFor="THB" className="flex-1 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">ບາດໄທ (THB)</p>
                        <p className="text-sm text-gray-600">ສຳລັບຜູ້ໃຊ້ໃນປະເທດໄທ</p>
                      </div>
                      <Building className="h-5 w-5 text-gray-400" />
                    </div>
                  </label>
                </div>
                
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <input
                    type="radio"
                    value="LAK"
                    id="LAK"
                    checked={selectedCurrency === 'LAK'}
                    onChange={(e) => setSelectedCurrency(e.target.value as 'THB' | 'LAK')}
                    className="h-4 w-4 text-blue-600"
                  />
                  <label htmlFor="LAK" className="flex-1 cursor-pointer">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">ກີບລາວ (LAK)</p>
                        <p className="text-sm text-gray-600">ສຳລັບຜູ້ໃຊ້ໃນປະເທດລາວ</p>
                      </div>
                      <Building className="h-5 w-5 text-gray-400" />
                    </div>
                  </label>
                </div>

                <Button 
                  onClick={createPaymentSession} 
                  disabled={loading || (selectedType === 'course' && !courseId) || (selectedType === 'cart' && cartItems.length === 0)}
                  className="w-full"
                >
                  {loading ? 'ກຳລັງດຳເນີນການ...' : 'ດຳເນີນການຕໍ່'}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Step 2: QR Code Payment */}
        {step === 'payment' && paymentSession && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <QrCode className="h-5 w-5 mr-2" />
                ຊຳລະເງິນຜ່ານ QR Code
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Order Summary */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-3">
                  <Badge variant="outline" className="mr-2">
                    {paymentSession.orderType === 'COURSE' ? 'ຄອສ' : 
                     paymentSession.orderType === 'CART' ? 'ສິນຄ້າ' : 'ຄອສ + ສິນຄ້າ'}
                  </Badge>
                  ລາຍການສັ່ງຊື້
                </h3>
                
                <div className="space-y-2 mb-4">
                  {paymentSession.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-sm">
                      <span className="text-blue-700">{item.product.name} x{item.quantity}</span>
                      <span className="font-medium text-blue-900">
                        {formatCurrency(item.lineTotal, paymentSession.currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-blue-200 pt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">ລາຄາລວມ:</span>
                    <span className="text-blue-900">
                      {formatCurrency(paymentSession.summary.subtotal, paymentSession.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">VAT (7%):</span>
                    <span className="text-blue-900">
                      {formatCurrency(paymentSession.summary.vat, paymentSession.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-blue-800">ຍອດລວມທັງໝົດ:</span>
                    <span className="text-blue-900">
                      {formatCurrency(paymentSession.amount, paymentSession.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">ທະນາຄານ:</span>
                    <span className="font-medium text-blue-900">{paymentSession.bankName}</span>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <div className="text-center">
                <div className="bg-white border-2 border-gray-200 rounded-lg p-6 inline-block">
                  <Image 
                    src={paymentSession.qrCode} 
                    alt="QR Code for payment" 
                    width={200} 
                    height={200}
                    className="mx-auto"
                  />
                </div>
                <p className="text-sm text-gray-600 mt-4">
                  {paymentSession.paymentInstructions.th}
                </p>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep('select')} className="flex-1">
                  ກັບ
                </Button>
                <Button onClick={() => setStep('upload')} className="flex-1">
                  ຊຳລະແລ້ວ
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Upload Payment Slip */}
        {step === 'upload' && paymentSession && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Upload className="h-5 w-5 mr-2" />
                ອັບໂຫຼດຫຼັກຖານການຊຳລະເງິນ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <p className="text-yellow-800 text-sm">
                    ກະລຸນາອັບໂຫຼດຮູບຖ່າຍຫຼັກຖານການຊຳລະເງິນເພື່ອຢືນຢັນການສັ່ງຊື້
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="payment-slip">ເລືອກຮູບຖ່າຍ</Label>
                    <Input
                      id="payment-slip"
                      type="file"
                      accept="image/*"
                      onChange={handleSlipUpload}
                      className="mt-1"
                    />
                  </div>

                  {paymentSlip && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-600 mb-2">ຕົວຢ່າງຮູບຖ່າຍ:</p>
                      <Image 
                        src={paymentSlip} 
                        alt="Payment slip preview" 
                        width={200} 
                        height={200}
                        className="mx-auto border rounded-lg"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep('payment')} className="flex-1">
                  ກັບ
                </Button>
                <Button 
                  onClick={submitPaymentSlip} 
                  disabled={!paymentSlip || loading}
                  className="flex-1"
                >
                  {loading ? 'ກຳລັງສົ່ງ...' : 'ສົ່ງຫຼັກຖານ'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Complete */}
        {step === 'complete' && paymentSession && (
          <Card>
            <CardContent className="text-center py-12">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">ສົ່ງຫຼັກຖານສຳເລັດ!</h2>
              <p className="text-gray-600 mb-6">
                ເຮົາໄດ້ຮັບຫຼັກຖານການຊຳລະເງິນຂອງທ່ານແລ້ວ<br />
                ຈະມີການຢືນຢັນພາຍໃນ 24 ຊົ່ວໂມງ
              </p>
              
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="h-4 w-4 text-gray-500 mr-2" />
                  <span className="text-sm text-gray-600">ເລກທີ່ການສັ່ງຊື້: {paymentSession.orderId}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <Button onClick={() => router.push('/orders')} className="flex-1">
                  ເບິ່ງການສັ່ງຊື້
                </Button>
                <Button onClick={() => router.push('/')} variant="outline" className="flex-1">
                  ກັບໜ້າຫຼັກ
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
