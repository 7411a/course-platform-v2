import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { productionDb, Settings } from '@/lib/productionDb';

// Minimal default settings fallback
const defaultSettings: Partial<Settings> = {
  siteName: 'CourseHub',
  siteUrl: '',
  contactEmail: '',
  phone: '',
  address: '',
  enableQRPayment: false,
  exchangeRate: 2800,
};

export async function GET(_request: NextRequest) {
  try {
    const settings = await productionDb.readData<Partial<Settings>>('settings', defaultSettings as Settings);
    const rawRate: any = (settings as any).exchangeRate;
    const parsedRate = typeof rawRate === 'string' ? parseFloat(rawRate) : rawRate;
    const banks = {
      THB: {
        bankName: (settings as any).bankNameTHB || (settings as any).qrCodeTHB?.bankName || '',
        accountNumber: (settings as any).bankAccountTHB || (settings as any).qrCodeTHB?.accountNumber || '',
        qrCode: typeof (settings as any).qrCodeTHB === 'string' ? (settings as any).qrCodeTHB : (settings as any).qrCodeTHB?.code || '',
      },
      LAK: {
        bankName: (settings as any).bankNameLAK || (settings as any).qrCodeLAK?.bankName || '',
        accountNumber: (settings as any).bankAccountLAK || (settings as any).qrCodeLAK?.accountNumber || '',
        qrCode: typeof (settings as any).qrCodeLAK === 'string' ? (settings as any).qrCodeLAK : (settings as any).qrCodeLAK?.code || '',
      },
    };
    const safe = {
      siteName: settings.siteName || defaultSettings.siteName,
      siteUrl: settings.siteUrl || defaultSettings.siteUrl,
      contactEmail: settings.contactEmail || defaultSettings.contactEmail,
      phone: settings.phone || defaultSettings.phone,
      address: settings.address || defaultSettings.address,
      logoImage: (settings as any).logoImage || '',
      faviconImage: (settings as any).faviconImage || '',
      theme: settings.theme || { primaryColor: '#2563eb', secondaryColor: '#1e293b', darkMode: false },
      enableQRPayment: !!(settings as any).enableQRPayment,
      banks,
      exchangeRate: typeof parsedRate === 'number' && !Number.isNaN(parsedRate) && parsedRate > 0 ? parsedRate : 2800,
    };
  const res = NextResponse.json(safe);
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.headers.set('Pragma', 'no-cache');
  res.headers.set('Expires', '0');
  return res;
  } catch (error) {
    return NextResponse.json(defaultSettings, { status: 200 });
  }
}
