'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { QrCode, Lock, Check } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatFromTHB } from '@/lib/currency';

interface PaymentButtonProps {
  courseId: string;
  courseTitle: string;
  price: number;
  isEnrolled?: boolean;
  onSuccess?: () => void;
}

export default function PaymentButton({ 
  courseId, 
  courseTitle, 
  price, 
  isEnrolled = false,
  onSuccess 
}: PaymentButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { currency, exchangeRate } = useCurrency();

  const handleFreeEnrollment = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/courses/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ courseId }),
      });

      if (response.ok) {
        router.push(`/courses/${courseId}/learn`);
        onSuccess?.();
      } else {
        const error = await response.json();
        alert(error.error || 'ເກີດຂໍ້ຜິດພາດ');
      }
    } catch (error) {
      console.error('Error enrolling:', error);
      alert('ເກີດຂໍ້ຜິດພາດ');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayment = async () => {
    if (isEnrolled) {
      router.push(`/courses/${courseId}/learn`);
      onSuccess?.();
      return;
    }

    if (price === 0) {
      handleFreeEnrollment();
      return;
    }

    // Navigate to QR Code payment page
    router.push(`/payment/qr?courseId=${courseId}`);
  };

  const formatPrice = (amountTHB: number) => formatFromTHB(amountTHB, currency, { exchangeRate });

  if (isEnrolled) {
    return (
      <button
        onClick={onSuccess}
        className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
      >
        <Check className="h-5 w-5" />
        ເຂົ້າຮຽນເລີຍ
      </button>
    );
  }

  return (
    <div className="space-y-4">
      {/* Price Display */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">ລາຄາຄອສ</span>
          <span className="text-2xl font-bold text-gray-900">
            {formatPrice(price)}
          </span>
        </div>
      </div>

      {/* Payment Buttons */}
      <div className="space-y-3">
        <button
          onClick={handlePayment}
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ກຳລັງດຳເນີນການ...
            </>
          ) : (
            <>
              <QrCode className="h-5 w-5" />
              ລົງທະບຽນຮຽນຄໍ່າເທົ່ານັ້ນ
            </>
          )}
        </button>

        <button
          onClick={() => router.push(`/payment/qr?type=course&courseId=${courseId}`)}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
        >
          <QrCode className="h-5 w-5" />
          ຊຳລະແບບຮວມ (ຄໍ່າ + ສິນຄ້າ)
        </button>
      </div>

      {/* Security Notice */}
      <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
        <Lock className="h-4 w-4" />
        <span>ການຊຳລະເງິນປອດໄພດ້ວຍ QR Code</span>
      </div>

      {/* Payment Features */}
      <div className="text-sm text-gray-600 space-y-1">
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-500" />
          <span>ເຂົ້າເຖິງໄດ້ຕະຫລອດຊີວິດ</span>
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-500" />
          <span>ວິດີໂອຄຸນນະພາບ HD</span>
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-500" />
          <span>ໃບປະກາດນີຍະບັດເມື່ອຈົບຄອສ</span>
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-500" />
          <span>ສາມາດດາວໂຫລດເນື້ອຫາໄດ້</span>
        </div>
      </div>
    </div>
  );
}
