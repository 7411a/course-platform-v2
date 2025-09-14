"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { CurrencyCode } from '@/lib/currency';

interface CurrencyState {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  exchangeRate: number; // LAK per THB
  setExchangeRate: (r: number) => void;
}

const CurrencyContext = createContext<CurrencyState | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('LAK');
  const [exchangeRate, setExchangeRateState] = useState<number>(2800);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // hydrate from localStorage
    const saved = localStorage.getItem('currency') as CurrencyCode | null;
    if (saved === 'THB' || saved === 'LAK') setCurrencyState(saved);
    // fetch public settings to get exchange rate
    fetch('/api/settings/public').then(r => r.json()).then((d) => {
      if (typeof d.exchangeRate === 'number' && d.exchangeRate > 0) {
        setExchangeRateState(d.exchangeRate);
      }
    }).catch(() => {});
  }, []);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    if (typeof window !== 'undefined') localStorage.setItem('currency', c);
    // emit to listeners
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('currencyChange'));
  };

  const setExchangeRate = (r: number) => {
    setExchangeRateState(r);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, exchangeRate, setExchangeRate }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
