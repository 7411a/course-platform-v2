'use client';

import { useCurrency } from '@/contexts/CurrencyContext';
import { formatFromTHB } from '@/lib/currency';
import { useHydrated } from '@/hooks/useHydration';

interface PriceDisplayProps {
  priceTHB?: number;
  price?: number;
  className?: string;
}

export function PriceDisplay({ priceTHB, price, className = "" }: PriceDisplayProps) {
  const { currency, exchangeRate } = useCurrency();
  const hydrated = useHydrated();
  
  // Use either priceTHB or price (fallback)
  const actualPrice = priceTHB || price || 0;
  if (!hydrated) {
    const staticLAKPrice = Math.round(actualPrice * 2800);
    return (
      <span className={className} suppressHydrationWarning>
        {staticLAKPrice.toLocaleString('en-US')} LAK
      </span>
    );
  }

  // Show dynamic price based on selected currency after hydration
  const formattedPrice = formatFromTHB(actualPrice, currency, { exchangeRate });
  
  return (
    <span className={className} suppressHydrationWarning>
      {formattedPrice}
    </span>
  );
}

// Component แบบ static สำหรับ server-side
export function StaticPriceDisplay({ priceTHB, className = "" }: PriceDisplayProps) {
  const staticLAKPrice = Math.round(priceTHB * 2800);
  
  return (
    <span className={className}>
      {staticLAKPrice.toLocaleString('en-US')} LAK
    </span>
  );
}
