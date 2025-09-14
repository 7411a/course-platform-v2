'use client';

import React from 'react';
import { useCurrency } from '@/contexts/CurrencyContext';
import type { CurrencyCode } from '@/lib/currency';

export default function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();

  const handleCurrencyChange = (newCurrency: CurrencyCode) => {
    setCurrency(newCurrency);
  };

  return (
    <div className="flex items-center space-x-1 bg-gray-100 rounded-md p-1">
      <button
        onClick={() => handleCurrencyChange('LAK')}
        className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
          currency === 'LAK' 
            ? 'bg-blue-600 text-white' 
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
        }`}
      >
        LAK
      </button>
      <button
        onClick={() => handleCurrencyChange('THB')}
        className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
          currency === 'THB' 
            ? 'bg-blue-600 text-white' 
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
        }`}
      >
        THB
      </button>
    </div>
  );
}
