'use client';

import { useCurrency } from '@/contexts/CurrencyContext';
import { formatFromTHB } from '@/lib/currency';

export function usePriceFormatter() {
  const { currency, exchangeRate } = useCurrency();
  
  const formatPrice = (priceTHB: number): string => {
    return formatFromTHB(priceTHB, currency, { exchangeRate });
  };
  
  const calculateDiscount = (priceTHB: number, comparePriceTHB?: number): number => {
    if (!comparePriceTHB || comparePriceTHB <= priceTHB) return 0;
    return Math.round(((comparePriceTHB - priceTHB) / comparePriceTHB) * 100);
  };
  
  const getSavings = (priceTHB: number, comparePriceTHB?: number): number => {
    if (!comparePriceTHB || comparePriceTHB <= priceTHB) return 0;
    const savingsInTHB = comparePriceTHB - priceTHB;
    // Convert savings to current currency
    return currency === 'THB' ? savingsInTHB : Math.round(savingsInTHB * exchangeRate);
  };
  
  return { formatPrice, calculateDiscount, getSavings, currency };
}
