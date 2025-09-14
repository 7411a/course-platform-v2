'use client';

import React from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { formatFromTHB } from '@/lib/currency';
import { useHydrated } from '@/hooks/useHydration';

export default function CoursePrice({ priceTHB, className }: { priceTHB: number; className?: string }) {
  const { currency, exchangeRate } = useCurrency();
  const hydrated = useHydrated();

  if (!priceTHB || Number(priceTHB) === 0) {
    return <span className={className}>ຟຣີ</span>;
  }

  // Show static LAK price during SSR and initial hydration to prevent mismatches
  if (!hydrated) {
    const staticLAKPrice = Math.round(Number(priceTHB) * 2800);
    return (
      <span className={className} suppressHydrationWarning>
        {staticLAKPrice.toLocaleString('en-US')} LAK
      </span>
    );
  }

  // Show dynamic price based on selected currency after hydration
  const label = formatFromTHB(Number(priceTHB), currency, { exchangeRate });
  return (
    <span className={className} suppressHydrationWarning>
      {label}
    </span>
  );
}
