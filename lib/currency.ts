export type CurrencyCode = 'THB' | 'LAK';

export interface CurrencyConfig {
  exchangeRate: number; // LAK per 1 THB
}

export function convertFromTHB(amountTHB: number, currency: CurrencyCode, cfg: CurrencyConfig): number {
  if (currency === 'THB') return amountTHB;
  const rate = cfg.exchangeRate || 2800;
  return Math.round(amountTHB * rate);
}

export function formatAmount(amount: number, currency: CurrencyCode): string {
  if (currency === 'THB') {
    // Use a more consistent format for THB to avoid hydration issues
    return `฿${amount.toLocaleString('en-US')}`;
  }
  // LAK: use consistent formatting to avoid hydration mismatches
  return `${amount.toLocaleString('en-US')} LAK`;
}

export function formatFromTHB(amountTHB: number, currency: CurrencyCode, cfg: CurrencyConfig): string {
  const n = convertFromTHB(amountTHB, currency, cfg);
  return formatAmount(n, currency);
}
