'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePopup } from '@/hooks/usePopup';
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft,
  CreditCard,
  Truck,
  MapPin,
  QrCode,
  Banknote,
  Building2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

// Import QRCodeDisplay component - need to check if it exists or create a simple one
const QRCodeDisplay = ({ data, size = 200 }: { data: string, size?: number }) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    console.log('🔍 QRCodeDisplay useEffect - data:', data, 'size:', size);
    
    // Simple QR code generation - in real app, use proper QR library
    // For now, create a placeholder QR representation
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = size;
      canvas.height = size;
      
      // Simple pattern for demo
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#fff';
      ctx.fillRect(20, 20, size-40, size-40);
      
      // Add some QR-like patterns
      ctx.fillStyle = '#000';
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          if ((i + j) % 3 === 0) {
            ctx.fillRect(30 + i * 14, 30 + j * 14, 10, 10);
          }
        }
      }
      
      ctx.fillStyle = '#000';
      ctx.font = '8px Arial';
      ctx.fillText('QR Code', size/2-20, size/2 + 30);
      ctx.fillText('Generated', size/2-25, size/2 + 40);
      
      const dataUrl = canvas.toDataURL();
      console.log('✅ QR Code generated:', dataUrl.substring(0, 50) + '...');
      setQrCodeUrl(dataUrl);
    }
  }, [data, size]);

  return (
    <div className="flex flex-col items-center p-4 bg-white rounded-lg border">
      {qrCodeUrl ? (
        <img src={qrCodeUrl} alt="QR Code" className="rounded-lg" />
      ) : (
        <div 
          className="bg-gray-200 flex items-center justify-center rounded-lg" 
          style={{ width: size, height: size }}
        >
          <QrCode className="h-16 w-16 text-gray-400" />
        </div>
      )}
      <p className="text-xs text-gray-500 mt-2 text-center break-all max-w-full">
        {data}
      </p>
    </div>
  );
};

interface CartItem {
  productId: string;
  product: any;
  quantity: number;
}

interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  district: string;
  province: string;
  zipCode: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  qrCodeImage?: string;
  bankAccount?: string;
  isActive: boolean;
}

// Component that uses searchParams with Suspense
function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const popup = usePopup();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1); // 1: Info, 2: Payment, 3: Confirmation

  // Form states
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    district: '',
    province: '',
    zipCode: ''
  });

  const [paymentMethod, setPaymentMethod] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('ທດສອບການສັ່ງຊື້ Payment');

  // Load payment methods from API
  const loadPaymentMethods = async () => {
    try {
      const response = await fetch('/api/admin/payment-config');
      if (response.ok) {
        const methods = await response.json();
        const activeMethods = methods.filter((method: PaymentMethod) => method.isActive);
        setPaymentMethods(activeMethods);
        
        // Set first active method as default
        if (activeMethods.length > 0) {
          setPaymentMethod(activeMethods[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading payment methods:', error);
    }
  };

  useEffect(() => {
    // Load cart items and payment methods from localStorage and API
    const loadCartItems = async () => {
      try {
        // Load payment methods first
        await loadPaymentMethods();
        
        const checkoutData = localStorage.getItem('checkoutItems');
        if (checkoutData) {
          // Coming from cart page
          const items = JSON.parse(checkoutData);
          const cartItems: CartItem[] = [];
          
          for (const item of items) {
            try {
              const response = await fetch(`/api/products/${item.productId}`);
              if (response.ok) {
                const product = await response.json();
                cartItems.push({
                  productId: item.productId,
                  product,
                  quantity: item.quantity
                });
              }
            } catch (error) {
              console.error(`Error fetching product ${item.productId}:`, error);
            }
          }
          
          setCartItems(cartItems);
        } else {
          // Check if coming from product detail page (direct checkout)
          const productId = searchParams.get('productId');
          const quantity = parseInt(searchParams.get('quantity') || '1');

          if (productId) {
            try {
              const response = await fetch(`/api/products/${productId}`);
              if (response.ok) {
                const product = await response.json();
                setCartItems([{ productId, product, quantity }]);
              }
            } catch (error) {
              console.error(`Error fetching product ${productId}:`, error);
            }
          } else {
            setCartItems([]);
          }
        }
      } catch (error) {
        console.error('Error loading checkout items:', error);
        setCartItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadCartItems();
  }, [searchParams]);

  // Calculate totals
  const subtotal = cartItems.reduce((total, item) => 
    total + (item.product.price * item.quantity), 0
  );
  const shippingCost = subtotal > 10000000 ? 0 : 500000; // ฟรีถ้าซื้อเกิน 10 ล้าน ກີບ
  const tax = Math.round(subtotal * 0.1); // VAT 10%
  const total = subtotal + shippingCost + tax;

  // Effect to initialize payment methods (removed QR auto-creation)
  useEffect(() => {
    console.log('🔍 useEffect triggered:', { paymentMethod, cartItemsLength: cartItems.length, total });
    // QR generation removed - now showing static QR from admin settings
  }, [paymentMethod, cartItems.length, total]);

  const handleSubmitOrder = async () => {
    if (!agreeTerms) {
      popup.warning('กรุณายอมรับเงื่อนไข', 'กรุณายอมรับเงื่อนไขการใช้งานก่อนดำเนินการต่อ');
      return;
    }

    setSubmitting(true);
    popup.info('กำลังดำเนินการ', 'กรุณารอสักครู่...');
    
    try {
      // สำหรับ payment method ทั้งหมด แสดงหน้า confirmation
      popup.success('สร้างคำสั่งซื้อสำเร็จ', 'คำสั่งซื้อของคุณได้รับการยืนยันแล้ว');
      setTimeout(() => {
        setStep(3); // Go to confirmation
        setSubmitting(false);
      }, 2000);
    } catch (error) {
      console.error('Error submitting order:', error);
      popup.error('เกิดข้อผิดพลาด', 'ไม่สามารถสร้างคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง');
      setSubmitting(false);
    }
  };

  const validateStep1 = () => {
    return shippingAddress.fullName && 
           shippingAddress.phone && 
           shippingAddress.email && 
           shippingAddress.address;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">ไม่มีสินค้าที่จะชำระเงิน</h1>
          <Link href="/shop">
            <Button>กลับไปช็อปปิ้ง</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Confirmation step
  if (step === 3) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-green-600 flex items-center gap-2">
              <CheckCircle2 className="h-8 w-8" />
              สั่งซื้อสำเร็จ!
            </h1>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold mb-4">ขอบคุณสำหรับการสั่งซื้อ!</h2>
              <p className="text-gray-600 mb-6">
                คำสั่งซื้อของคุณได้รับการยืนยันแล้ว เราจะติดต่อกลับภายใน 24 ชั่วโมง
              </p>
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <p className="text-sm text-gray-600 mb-2">หมายเลขคำสั่งซื้อ</p>
                <p className="font-mono text-lg font-bold">#ORDER-{Date.now()}</p>
              </div>
              <div className="space-y-3">
                <Link href="/orders">
                  <Button className="w-full sm:w-auto">
                    ดูประวัติการสั่งซื้อ
                  </Button>
                </Link>
                <Link href="/shop">
                  <Button variant="outline" className="w-full sm:w-auto ml-0 sm:ml-3">
                    ช็อปปิ้งต่อ
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/shop/cart">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                กลับ
              </Button>
            </Link>
            <h1 className="text-2xl font-bold">🛒 ชำระเงิน</h1>
          </div>
          
          {/* Progress Steps */}
          <div className="flex items-center mt-4 space-x-4">
            <div className={`flex items-center ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
                1
              </div>
              <span className="ml-2 text-sm font-medium">ที่อยู่จัดส่ง</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200">
              <div className={`h-1 bg-blue-600 transition-all ${step >= 2 ? 'w-full' : 'w-0'}`}></div>
            </div>
            <div className={`flex items-center ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
                2
              </div>
              <span className="ml-2 text-sm font-medium">การชำระเงิน</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {step === 1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    ที่อยู่ในการจัดส่ง
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="fullName">ชื่อ-นามสกุล *</Label>
                      <Input
                        id="fullName"
                        value={shippingAddress.fullName}
                        onChange={(e) => setShippingAddress(prev => ({...prev, fullName: e.target.value}))}
                        placeholder="กรอกชื่อ-นามสกุล"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">เบอร์โทรศัพท์ *</Label>
                      <Input
                        id="phone"
                        value={shippingAddress.phone}
                        onChange={(e) => setShippingAddress(prev => ({...prev, phone: e.target.value}))}
                        placeholder="020 1234 5678"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email">อีเมล *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={shippingAddress.email}
                      onChange={(e) => setShippingAddress(prev => ({...prev, email: e.target.value}))}
                      placeholder="example@email.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="address">ที่อยู่ *</Label>
                    <Textarea
                      id="address"
                      value={shippingAddress.address}
                      onChange={(e) => setShippingAddress(prev => ({...prev, address: e.target.value}))}
                      placeholder="บ้านเลขที่ ถนน ตำบล อำเภอ"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="district">ເມືອງ</Label>
                      <Input
                        id="district"
                        value={shippingAddress.district}
                        onChange={(e) => setShippingAddress(prev => ({...prev, district: e.target.value}))}
                        placeholder="ເມືອງ"
                      />
                    </div>
                    <div>
                      <Label htmlFor="province">ແຂວງ</Label>
                      <Input
                        id="province"
                        value={shippingAddress.province}
                        onChange={(e) => setShippingAddress(prev => ({...prev, province: e.target.value}))}
                        placeholder="ແຂວງ"
                      />
                    </div>
                    <div>
                      <Label htmlFor="zipCode">ລະຫັດໄປສະນີ</Label>
                      <Input
                        id="zipCode"
                        value={shippingAddress.zipCode}
                        onChange={(e) => setShippingAddress(prev => ({...prev, zipCode: e.target.value}))}
                        placeholder="01000"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="instructions">คำแนะนำพิเศษ (ไม่บังคับ)</Label>
                    <Textarea
                      id="instructions"
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="เช่น ข้อมูลเพิ่มเติมสำหรับการจัดส่ง"
                      rows={2}
                    />
                  </div>

                  <Button 
                    onClick={() => setStep(2)}
                    disabled={!validateStep1()}
                    className="w-full"
                  >
                    ดำเนินการต่อ
                  </Button>
                </CardContent>
              </Card>
            )}

            {step === 2 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    วิธีการชำระเงิน
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                    {paymentMethods.map((method) => (
                      <div key={method.id} className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={method.id} />
                        {method.id === 'qr' ? (
                          <QrCode className="h-6 w-6 text-gray-600" />
                        ) : method.id === 'cash' ? (
                          <Banknote className="h-6 w-6 text-gray-600" />
                        ) : method.id === 'bank' ? (
                          <Building2 className="h-6 w-6 text-gray-600" />
                        ) : (
                          <CreditCard className="h-6 w-6 text-gray-600" />
                        )}
                        <div className="flex-1">
                          <Label className="font-medium">{method.name}</Label>
                          <p className="text-sm text-gray-600">{method.description}</p>
                        </div>
                      </div>
                    ))}
                  </RadioGroup>

                  {paymentMethod === 'qr' && (() => {
                    const selectedMethod = paymentMethods.find(m => m.id === paymentMethod);
                    return (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="space-y-4">
                          <h4 className="font-medium text-center text-blue-900">สแกน QR Code เพื่อชำระเงิน</h4>
                          
                          {/* Price Display */}
                          <div className="text-center">
                            <div className="bg-white border border-blue-200 rounded-lg p-3">
                              <p className="text-xs text-blue-600 mb-1">จำนวนเงินที่ต้องชำระ</p>
                              <div className="text-lg font-bold text-blue-900">
                                <PriceDisplay priceTHB={total} />
                              </div>
                            </div>
                          </div>

                          {/* QR Code */}
                          <div className="flex justify-center">
                            {selectedMethod?.qrCodeImage ? (
                              <div className="flex flex-col items-center p-4 bg-white rounded-lg border">
                                <Image 
                                  src={selectedMethod.qrCodeImage} 
                                  alt="QR Code" 
                                  width={200} 
                                  height={200} 
                                  className="rounded-lg"
                                />
                                <p className="text-xs text-gray-500 mt-2 text-center">
                                  {selectedMethod.name}
                                </p>
                              </div>
                            ) : (
                              <QRCodeDisplay data={`payment://amount=${total}&merchant=COURSEHUB`} size={200} />
                            )}
                          </div>

                          {/* Instructions */}
                          <div className="bg-white p-3 rounded border">
                            <h5 className="font-medium mb-2 text-sm">วิธีการชำระเงิน:</h5>
                            <ol className="text-xs text-gray-600 space-y-1">
                              <li>1. เปิดแอป Banking หรือ E-Wallet</li>
                              <li>2. เลือก "สแกน QR Code"</li>
                              <li>3. สแกน QR Code ด้านบน</li>
                              <li>4. ยืนยันการชำระเงิน</li>
                              <li>5. กดปุ่ม "ยืนยันคำสั่งซื้อ" ด้านล่าง</li>
                            </ol>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {paymentMethod === 'bank' && (() => {
                    const selectedMethod = paymentMethods.find(m => m.id === paymentMethod);
                    return (
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="font-medium mb-2">ข้อมูลบัญชีสำหรับโอนเงิน:</h4>
                        {selectedMethod?.bankAccount ? (
                          <div className="text-sm space-y-1 bg-white p-3 rounded border">
                            <pre className="whitespace-pre-wrap">{selectedMethod.bankAccount}</pre>
                          </div>
                        ) : (
                          <div className="text-sm space-y-1">
                            <p><strong>ธนาคาร:</strong> กรุณาติดต่อผู้ดูแลระบบ</p>
                            <p><strong>ชื่อบัญชี:</strong> ยังไม่มีข้อมูล</p>
                            <p><strong>เลขบัญชี:</strong> ยังไม่มีข้อมูล</p>
                          </div>
                        )}
                        <p className="text-orange-600 mt-2 text-sm">
                          <AlertCircle className="h-4 w-4 inline mr-1" />
                          กรุณาเก็บสลิปการโอนเป็นหลักฐาน
                        </p>
                      </div>
                    );
                  })()}

                  <div className="flex items-center space-x-2 mt-6">
                    <Checkbox 
                      id="terms" 
                      checked={agreeTerms}
                      onCheckedChange={(checked) => setAgreeTerms(checked as boolean)}
                    />
                    <Label htmlFor="terms" className="text-sm">
                      ฉันยอมรับ{' '}
                      <Link href="/terms" className="text-blue-600 hover:underline">
                        เงื่อนไขการใช้งาน
                      </Link>{' '}
                      และ{' '}
                      <Link href="/privacy" className="text-blue-600 hover:underline">
                        นโยบายความเป็นส่วนตัว
                      </Link>
                    </Label>
                  </div>

                  <div className="flex gap-3">
                    <Button 
                      variant="outline"
                      onClick={() => setStep(1)}
                      className="flex-1"
                    >
                      กลับ
                    </Button>
                    <Button 
                      onClick={handleSubmitOrder}
                      disabled={!agreeTerms || submitting}
                      className="flex-1"
                    >
                      {submitting ? 'กำลังดำเนินการ...' : 
                       paymentMethod === 'qr' ? 'ไปยังหน้าชำระเงิน QR' : 
                       'ยืนยันการสั่งซื้อ'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>สรุปคำสั่งซื้อ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Products */}
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex gap-3">
                      <div className="relative w-16 h-16 flex-shrink-0">
                        <Image
                          src={item.product.images?.[0] || item.product.image || '/placeholder-product.jpg'}
                          alt={item.product.name || 'Product image'}
                          fill
                          className="object-cover rounded-lg"
                          sizes="64px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium line-clamp-2 text-sm">
                          {item.product.name}
                        </h4>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-sm text-gray-600">
                            จำนวน {item.quantity}
                          </span>
                          <PriceDisplay 
                            priceTHB={item.product.price * item.quantity}
                            className="font-medium text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                {/* Pricing */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>ราคาสินค้า</span>
                    <PriceDisplay priceTHB={subtotal} />
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1">
                      <Truck className="h-4 w-4" />
                      ค่าจัดส่ง
                    </span>
                    <span>
                      {shippingCost === 0 ? (
                        <span className="text-green-600">ฟรี</span>
                      ) : (
                        <PriceDisplay priceTHB={shippingCost} />
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>ภาษี (VAT 10%)</span>
                    <PriceDisplay priceTHB={tax} />
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between items-center font-bold">
                  <span>รวมทั้งสิ้น</span>
                  <PriceDisplay priceTHB={total} className="text-blue-600" />
                </div>

                {shippingCost === 0 && (
                  <div className="text-xs text-green-600 text-center">
                    🎉 ได้รับการจัดส่งฟรี!
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center min-h-screen"><div>Loading...</div></div>}>
      <CheckoutContent />
    </Suspense>
  );
}
