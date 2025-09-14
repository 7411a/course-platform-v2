'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

const RegisterSuccessContent = dynamic(() => import('./Client'), { ssr: false });

export default function RegisterSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100">ກຳລັງໂຫລດ...</div>}>
      <RegisterSuccessContent />
    </Suspense>
  );
}
