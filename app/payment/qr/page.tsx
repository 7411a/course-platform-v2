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
  ArrowLeft,
  QrCode,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Download,
  RefreshCw,
  Smartphone,
  CreditCard,
  Building2,
  DollarSign,
  Eye,
  Share2,
  X,
  Upload
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

interface PaymentData {
  orderNumber: string;
  amount: number;
  currency: string;
  merchant: {
    name: string;
    id: string;
    account: string;
  };
  qrData: string;
  expiryTime: string;
  status: 'pending' | 'processing' | 'completed' | 'expired' | 'failed';
}

interface CartItem {
  id: string;
  name: string;
  type: 'product' | 'course';
  price: number;
  quantity: number;
  image: string;
}

// QR Code Generator Component
const QRCodeDisplay: React.FC<{ data: string; size?: number }> = ({ data, size = 200 }) => {
  const [qrImage, setQrImage] = useState<string>('');

  useEffect(() => {
    // Generate QR Code using a simple pattern
    const generateQRPattern = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';

      canvas.width = size;
      canvas.height = size;

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);

      // Simple QR pattern simulation
      ctx.fillStyle = '#000000';
      const cellSize = size / 25;
      
      // Create a pattern based on the data
      for (let i = 0; i < 25; i++) {
        for (let j = 0; j < 25; j++) {
          const hash = (data.charCodeAt((i + j) % data.length) + i * j) % 256;
          if (hash > 128) {
            ctx.fillRect(i * cellSize, j * cellSize, cellSize, cellSize);
          }
        }
      }

      // Corner markers
      const drawCornerMarker = (x: number, y: number) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x * cellSize, y * cellSize, 7 * cellSize, 7 * cellSize);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect((x + 1) * cellSize, (y + 1) * cellSize, 5 * cellSize, 5 * cellSize);
        ctx.fillStyle = '#000000';
        ctx.fillRect((x + 2) * cellSize, (y + 2) * cellSize, 3 * cellSize, 3 * cellSize);
      };

      drawCornerMarker(0, 0);
      drawCornerMarker(18, 0);
      drawCornerMarker(0, 18);

      return canvas.toDataURL();
    };

    setQrImage(generateQRPattern());
  }, [data, size]);

  return (
    <div className="flex justify-center">
      {qrImage ? (
        <Image
          src={qrImage}
          alt="QR Code"
          width={size}
          height={size}
          className="border rounded-lg"
          priority
        />
      ) : (
        <div 
          className="bg-gray-200 border rounded-lg flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <QrCode className="h-12 w-12 text-gray-400" />
        </div>
      )}
    </div>
  );
};

const QRPaymentClient = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes
  const [loading, setLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'processing' | 'completed' | 'expired' | 'failed'>('pending');
  const [selectedCurrency, setSelectedCurrency] = useState<'THB' | 'LAK'>('THB');
  const [uploadedSlip, setUploadedSlip] = useState<File | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  useEffect(() => {
    // Get payment data from URL params or fetch from API
    const orderNumber = searchParams?.get('orderNumber') || `QR-${Date.now()}`;
    const amount = parseInt(searchParams?.get('amount') || '0');
    
    const fetchPaymentData = async () => {
      try {
        if (amount > 0) {
          // Use provided amount and generate payment
          const payment: PaymentData = {
            orderNumber,
            amount: amount,
            currency: 'LAK',
            merchant: {
              name: 'CourseHub Pro',
              id: 'CHB001',
              account: 'bcel.coursehub@gmail.com'
            },
            qrData: `bcel://payment?merchant=CHB001&amount=${amount}&ref=${orderNumber}&currency=LAK&t=${Date.now()}`,
            expiryTime: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            status: 'pending'
          };
          
          setPaymentData(payment);
          setCartItems([]);
        } else {
          // Fetch cart items from API
          const response = await fetch('/api/cart', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            const items = data.items || [];
            const totalAmount = items.reduce((sum: number, item: CartItem) => sum + (item.price * item.quantity), 0);
            
            const payment: PaymentData = {
              orderNumber,
              amount: totalAmount,
              currency: 'LAK',
              merchant: {
                name: 'CourseHub Pro',
                id: 'CHB001',
                account: 'bcel.coursehub@gmail.com'
              },
              qrData: `bcel://payment?merchant=CHB001&amount=${totalAmount}&ref=${orderNumber}&currency=LAK&t=${Date.now()}`,
              expiryTime: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
              status: 'pending'
            };
            
            setPaymentData(payment);
            setCartItems(items);
          }
        }
      } catch (error) {
        console.error('Error fetching payment data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentData();

    // Start real payment status polling
    const pollPaymentStatus = setInterval(async () => {
      try {
        const response = await fetch(`/api/payments/status/${orderNumber}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'completed') {
            setPaymentStatus('completed');
            clearInterval(pollPaymentStatus);
            setTimeout(() => {
              const params = new URLSearchParams({
                orderNumber,
                amount: data.amount?.toString() || '0',
                transactionId: data.transactionId || `TXN-${Date.now()}`,
                paymentMethod: 'BCEL One Pay QR Code'
              });
              router.push(`/payment/success?${params.toString()}`);
            }, 2000);
          } else if (data.status === 'failed') {
            setPaymentStatus('failed');
            clearInterval(pollPaymentStatus);
            setTimeout(() => {
              const params = new URLSearchParams({
                orderNumber,
                amount: data.amount?.toString() || '0',
                reason: data.reason || 'payment_failed',
                paymentMethod: 'BCEL One Pay QR Code'
              });
              router.push(`/payment/failed?${params.toString()}`);
            }, 3000);
          }
        }
      } catch (error) {
        console.error('Error checking payment status:', error);
      }
    }, 3000);

    // Cleanup on timeout (15 minutes)
    const timeoutId = setTimeout(() => {
      clearInterval(pollPaymentStatus);
      setPaymentStatus('expired');
    }, 15 * 60 * 1000);

    return () => {
      clearInterval(pollPaymentStatus);
      clearTimeout(timeoutId);
    };
  }, [searchParams, router]);

  // Countdown timer
  useEffect(() => {
    if (paymentStatus !== 'pending') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) {
          setPaymentStatus('expired');
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [paymentStatus]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const copyQRData = async () => {
    if (paymentData) {
      try {
        // Check if clipboard API is available
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(paymentData.qrData);
          alert('ຄັດລອກຂໍ້ມູນ QR Code ແລ້ວ');
        } else {
          // Fallback for older browsers or non-secure contexts
          const textArea = document.createElement('textarea');
          textArea.value = paymentData.qrData;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          alert('ຄັດລອກຂໍ້ມູນ QR Code ແລ້ວ');
        }
      } catch (err) {
        console.error('Failed to copy:', err);
        // Fallback method
        try {
          const textArea = document.createElement('textarea');
          textArea.value = paymentData.qrData;
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
          alert('คัดลอกข้อมูล QR Code แล้ว');
        } catch (fallbackErr) {
          alert('ບໍ່ສາມາດຄັດລອກໄດ້ ກະລຸນາຄັດລອກດ້ວຍຕົນເອງ');
        }
      }
    }
  };

  const refreshQR = () => {
    setTimeLeft(900);
    setPaymentStatus('pending');
    if (paymentData) {
      setPaymentData({
        ...paymentData,
        qrData: `bcel://payment?merchant=CHB001&amount=${paymentData.amount}&ref=${paymentData.orderNumber}&t=${Date.now()}&currency=LAK`,
        expiryTime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>ກໍາລັງສ້າງ QR Code...</p>
        </div>
      </div>
    );
  }

  if (!paymentData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">ເກີດຂໍ້ຜິດພາດ</h1>
          <p className="text-gray-600 mb-4">ບໍ່ສາມາດສ້າງ QR Code ໄດ້</p>
          <Link href="/checkout">
            <Button>ກັບໄປຫນ້າຊໍາລະເງິນ</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/checkout">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                ກັບ
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <QrCode className="h-6 w-6 text-blue-600" />
              <h1 className="text-2xl font-bold">ຊໍາລະເງິນດ້ວຍ QR Code</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* QR Code Section */}
          <div className="space-y-6">
            {/* Status Card */}
            <Card>
              <CardContent className="p-6 text-center">
                {paymentStatus === 'pending' && (
                  <div>
                    <Clock className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold mb-2">ລໍຖ້າການຊໍາລະເງິນ</h2>
                    <p className="text-gray-600 mb-4">ກະລຸນາສະແກນ QR Code ດ້ວຍແອັບ BCEL One Pay</p>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-yellow-800 font-medium">
                        ເວລາທີ່ເຫຼືອ: {formatTime(timeLeft)}
                      </p>
                    </div>
                  </div>
                )}

                {paymentStatus === 'processing' && (
                  <div>
                    <RefreshCw className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
                    <h2 className="text-xl font-bold mb-2">ກໍາລັງດໍາເນີນການ</h2>
                    <p className="text-gray-600">ກະລຸນາລໍຖ້າຈັກຄູ່...</p>
                  </div>
                )}

                {paymentStatus === 'completed' && (
                  <div>
                    <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold mb-2 text-green-600">ຊໍາລະເງິນສໍາເລັດ!</h2>
                    <p className="text-gray-600">ກໍາລັງນໍາທ່ານໄປຫນ້າຢືນຢັນ...</p>
                  </div>
                )}

                {paymentStatus === 'expired' && (
                  <div>
                    <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold mb-2 text-red-600">QR Code ໝົດອາຍຸ</h2>
                    <p className="text-gray-600 mb-4">ກະລຸນາສ້າງ QR Code ໃໝ່</p>
                    <Button onClick={refreshQR}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      ສ້າງ QR Code ໃໝ່
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* QR Code Display */}
            {(paymentStatus === 'pending' || paymentStatus === 'processing') && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-center">ສະແກນ QR Code ນີ້</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {/* Currency Switcher */}
                  <div className="mb-6">
                    <div className="flex justify-center mb-4">
                      <div className="bg-gray-100 p-1 rounded-lg">
                        <div className="flex">
                          <button
                            onClick={() => setSelectedCurrency('THB')}
                            className={`px-4 py-2 rounded-md font-medium transition-colors ${
                              selectedCurrency === 'THB'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                          >
                            ບາດ (THB)
                          </button>
                          <button
                            onClick={() => setSelectedCurrency('LAK')}
                            className={`px-4 py-2 rounded-md font-medium transition-colors ${
                              selectedCurrency === 'LAK'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                          >
                            ກີບ (LAK)
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Price Display */}
                    <div className="text-center mb-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-600 mb-1">ຈໍານວນເງິນທີ່ຕ້ອງຊໍາລະ</p>
                        <div className="text-2xl font-bold text-blue-900">
                          {selectedCurrency === 'THB' ? (
                            <PriceDisplay priceTHB={paymentData.amount} />
                          ) : (
                            <PriceDisplay priceTHB={paymentData.amount} />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <QRCodeDisplay data={paymentData.qrData} size={280} />
                  
                  <div className="mt-4 space-y-3">
                    <div className="text-center">
                      <p className="text-sm text-gray-600 mb-2">ຂໍ້ມູນ QR Code:</p>
                      <p className="font-mono text-xs bg-gray-100 p-2 rounded break-all">
                        {paymentData.qrData}
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={copyQRData}>
                        <Copy className="h-4 w-4 mr-2" />
                        ຄັດລອກ
                      </Button>
                      <Button variant="outline" className="flex-1">
                        <Download className="h-4 w-4 mr-2" />
                        ດາວໂຫລດ
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={refreshQR}>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        ຣີເຟັຣ
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Slip Upload Section */}
            {(paymentStatus === 'pending' || paymentStatus === 'processing') && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-center">ອັບໂຫຼດຫຼັກຖານການຊໍາລະ</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    {!uploadedSlip ? (
                      <div>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-400 transition-colors">
                          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-600 mb-4">ກັດຮູບພາບສະລິບການຊໍາລະ</p>
                          <Button 
                            onClick={() => setShowUploadModal(true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            ເລືອກໄຟລ໌
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          ຮອງຮັບ: JPG, PNG, PDF (ໄຟລ໌ຂະໜາດສູງສຸດ 5MB)
                        </p>
                      </div>
                    ) : (
                      <div>
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                          <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
                          <p className="text-green-800 font-medium">{uploadedSlip.name}</p>
                          <p className="text-sm text-green-600">ອັບໂຫຼດສໍາເລັດແລ້ວ</p>
                        </div>
                        <div className="flex gap-2 mt-4">
                          <Button 
                            variant="outline" 
                            onClick={() => setUploadedSlip(null)}
                            className="flex-1"
                          >
                            ລຶບໄຟລ໌
                          </Button>
                          <Button 
                            onClick={() => setShowUploadModal(true)}
                            variant="outline"
                            className="flex-1"
                          >
                            ປ່ຽນໄຟລ໌
                          </Button>
                        </div>
                      </div>
                    )}
                    
                    {uploadedSlip && (
                      <Button 
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        onClick={() => {
                          // Handle final order confirmation
                          setPaymentStatus('processing');
                          // Add your order confirmation logic here
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        ຢືນຢັນຄໍາສັ່ງຊື້
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Instructions */}
            <Card>
              <CardHeader>
                <CardTitle>ວິທີການຊໍາລະເງິນ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-blue-600">1</span>
                  </div>
                  <div>
                    <p className="font-medium">ເປີດແອັບ BCEL One Pay</p>
                    <p className="text-sm text-gray-600">ເທິງໂທລະສັບມືຖືຂອງທ່ານ</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-blue-600">2</span>
                  </div>
                  <div>
                    <p className="font-medium">ເລືອກ "ສະແກນ QR Code"</p>
                    <p className="text-sm text-gray-600">ແລ້ວນໍາກ້ອງສ່ອງທີ່ QR Code</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-blue-600">3</span>
                  </div>
                  <div>
                    <p className="font-medium">ຕົວຈສອບຂໍ້ມູນ</p>
                    <p className="text-sm text-gray-600">ຢືນຢັນຈໍານວນເງິນແລະລາຍການ</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-blue-600">4</span>
                  </div>
                  <div>
                    <p className="font-medium">ຢືນຢັນການຊໍາລະເງິນ</p>
                    <p className="text-sm text-gray-600">ໃສ່ PIN ຫຼືໃຊ້ລາຍນີ້ວມື</p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5 text-blue-600" />
                    <p className="font-medium text-blue-800">ສໍາຄັນ!</p>
                  </div>
                  <p className="text-sm text-blue-700 mt-1">
                    ກະລຸນາເກັບສະລິບການໂອນເງິນເປັນຫຼັກຖານ ແລະຢ່າປິດຫນ້ານີ້ຈົນກວ່າຈະໄດ້ຮັບການຢືນຢັນ
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="space-y-6">
            {/* Payment Details */}
            <Card>
              <CardHeader>
                <CardTitle>ລາຍລະອຽດການຊໍາລະເງິນ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">ໝາຍເລກຄໍາສັ່ງຊື້</span>
                  <span className="font-medium">{paymentData.orderNumber}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">ຮ້ານຄ້າ</span>
                  <span className="font-medium">{paymentData.merchant.name}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">ລະຫັດຮ້ານຄ້າ</span>
                  <span className="font-medium font-mono">{paymentData.merchant.id}</span>
                </div>
                
                <Separator />
                
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium">ຍອດທີ່ຕ້ອງຊໍາລະ</span>
                  <div className="text-2xl font-bold text-blue-600">
                    <PriceDisplay priceTHB={paymentData.amount} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle>ລາຍການສິນຄ້າ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="relative w-16 h-16 flex-shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover rounded-lg"
                          sizes="64px"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium line-clamp-2 text-sm">
                          {item.name}
                        </h4>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-sm text-gray-600">
                            ຈໍານວນ {item.quantity}
                          </span>
                          <PriceDisplay 
                            priceTHB={item.price * item.quantity}
                            className="font-medium text-sm"
                          />
                        </div>
                        <Badge variant="secondary" className="text-xs mt-1">
                          {item.type === 'course' ? 'ຄອດສ໌' : 'ສິນຄ້າ'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Alternative Payment Methods */}
            <Card>
              <CardHeader>
                <CardTitle>ວິທີການຊໍາລະເງິນອື່ນ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link href="/payment/bank-transfer" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <Building2 className="h-4 w-4 mr-2" />
                    ໂອນຜ່ານທະນາຄານ
                  </Button>
                </Link>
                
                <Link href="/payment/cash" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <DollarSign className="h-4 w-4 mr-2" />
                    ຊໍາລະເງິນສົດ (COD)
                  </Button>
                </Link>
                
                <Button variant="outline" className="w-full justify-start" disabled>
                  <CreditCard className="h-4 w-4 mr-2" />
                  ບັດເຄຣດິດ (ເລັ໋ວໆ ນີ້)
                </Button>

                <div className="mt-4 pt-4 border-t">
                  <Button 
                    variant="destructive" 
                    className="w-full justify-start"
                    onClick={() => {
                      const params = new URLSearchParams({
                        orderNumber: paymentData.orderNumber,
                        amount: paymentData.amount.toString(),
                        reason: 'canceled',
                        paymentMethod: 'BCEL One Pay QR Code'
                      });
                      router.push(`/payment/failed?${params.toString()}`);
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    ຍົກເລີກການຊໍາລະເງິນ
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Support */}
            <Card>
              <CardHeader>
                <CardTitle>ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">
                  ຫາກມີບັນຫາໃນການຊໍາລະເງິນ ກະລຸນາຕິດຕໍ່ເຮົາ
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
                    <span className="font-medium">9:00 - 18:00 ໂມງ</span>
                  </div>
                </div>
                
                <Button variant="outline" className="w-full mt-3">
                  <Eye className="h-4 w-4 mr-2" />
                  ດູຄໍາຖາມທີ່ພົບບ່ອຍ
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">ອັບໂຫຼດຫຼັກຖານການຊໍາລະ</h3>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowUploadModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  ເລືອກໄຟລ໌ຮູບພາບຫຼືເອກະສານ
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 5 * 1024 * 1024) {
                        alert('ໄຟລ໌ຂະໜາດໃຫຍ່ເກີນ 5MB');
                        return;
                      }
                      setUploadedSlip(file);
                      setShowUploadModal(false);
                    }
                  }}
                  className="w-full p-2 border border-gray-300 rounded-md"
                />
              </div>
              
              <div className="text-xs text-gray-500">
                <p>• ຮອງຮັບ: JPG, PNG, PDF</p>
                <p>• ຂະໜາດສູງສຸດ: 5MB</p>
                <p>• ຮູບພາບຄວນມີຄວາມຊັດເຈນ</p>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setShowUploadModal(false)}
                >
                  ຍົກເລີກ
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function QRPaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>ກໍາລັງໂຫລດ...</p>
        </div>
      </div>
    }>
      <QRPaymentClient />
    </Suspense>
  );
}
