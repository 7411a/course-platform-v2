'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, User, ArrowRight } from 'lucide-react';

export default function RegisterSuccessClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const userName = searchParams.get('name') || 'ສະມາຊິກໃໝ່';

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleGoToLogin = () => {
    router.push('/login');
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="h-8 w-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-green-800">
            ສະໝັກສະມາຊິກສຳເລັດ!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 text-gray-600">
              <User className="h-4 w-4" />
              <span>ຍິນດີຕ້ອນຮັບ, {userName}</span>
            </div>
            <p className="text-sm text-gray-500">
              ບັນຊີຂອງທ່ານໄດ້ຖືກສ້າງຮຽບຮ້ອຍແລ້ວ
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-2">ຂັ້ນຕອນຕໍ່ໄປ:</h3>
              <ul className="text-sm text-blue-700 space-y-1 text-left">
                <li>• ເຂົ້າສູ່ລະບົບດ້ວຍອີເມວແລະລະຫັດຜ່ານຂອງທ່ານ</li>
                <li>• ເລືອກຄອສທີ່ສົນໃຈ</li>
                <li>• ເລີ່ມຕົ້ນການຮຽນຮູ້</li>
              </ul>
            </div>

            <Button onClick={handleGoToLogin} className="w-full" size="lg">
              ເຂົ້າສູ່ລະບົບ
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>

            <div className="text-center">
              <Link 
                href="/courses" 
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                ເບິ່ງຄອສທີ່ເປີດສອນ
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
