import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Settings } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

interface JWTPayload {
  role: string;
  userId: string;
  iat?: number;
  exp?: number;
}

function isAdmin(authHeader?: string | null): boolean {
  if (!authHeader) return false;
  try {
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as JWTPayload;
    return decoded.role === 'ADMIN';
  } catch {
    return false;
  }
}

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!isAdmin(authHeader)) {
      return NextResponse.json({ error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') || '';
    let type: 'logo' | 'favicon' | null = null;
    let dataUrl: string | null = null;

    if (contentType.includes('application/json')) {
      const body = await request.json();
      type = body.type;
      dataUrl = body.dataUrl;
    } else if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      type = (form.get('type') as string) as 'logo' | 'favicon';
      const file = form.get('file') as File | null;
      if (file) {
        const buf = Buffer.from(await file.arrayBuffer());
        const mime = file.type || 'image/png';
        const b64 = buf.toString('base64');
        dataUrl = `data:${mime};base64,${b64}`;
      }
    } else {
      return NextResponse.json({ error: 'Unsupported Content-Type' }, { status: 400 });
    }

    if (!type || !['logo', 'favicon'].includes(type)) {
      return NextResponse.json({ error: 'type ຕ້ອງເປັນ logo ຫຼື favicon' }, { status: 400 });
    }
    if (!dataUrl || !dataUrl.startsWith('data:')) {
      return NextResponse.json({ error: 'ຂໍ້ມູນຮູບບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const defaultSettings: Settings = {
      siteName: 'CourseHub',
      siteDescription: '',
      siteUrl: '',
      contactEmail: '',
      supportEmail: '',
      phone: '',
      address: '',
      allowRegistration: true,
      requireEmailVerification: false,
      enableNotifications: true,
      maintenanceMode: false,
      logoImage: '',
      faviconImage: '',
      theme: { primaryColor: '#2563eb', secondaryColor: '#1e293b', darkMode: false },
      enableStripe: false,
      stripePublishableKey: '',
      stripeSecretKey: '',
      enableQRPayment: true,
      qrCodeTHB: '',
      qrCodeLAK: '',
      bankNameTHB: '',
      bankNameLAK: '',
      bankAccountTHB: '',
      bankAccountLAK: '',
      exchangeRate: 2800,
      emailProvider: 'smtp',
      smtpHost: '',
      smtpPort: '587',
      smtpUser: '',
      smtpPassword: '',
    };

    const current = await productionDb.readData<Settings>('settings', defaultSettings);

    const updated: Settings = {
      ...current,
      ...(type === 'logo' ? { logoImage: dataUrl } : { faviconImage: dataUrl }),
    } as Settings;

    try {
      await productionDb.writeData('settings', updated);
      return NextResponse.json({ success: true });
    } catch (writeError) {
      console.error('Failed to save settings:', writeError);
      return NextResponse.json({ error: 'ບັນທຶກລົ້ມເຫລວ' }, { status: 500 });
    }
  } catch (err) {
    return NextResponse.json({ error: 'ອັບໂຫລດລົ້ມເຫລວ', detail: String(err) }, { status: 500 });
  }
}
