import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Settings } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    
    const users = await productionDb.readData<any[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId));
    
    return user && user.role === 'ADMIN' ? user : null;
  } catch (error) {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const qrFile = formData.get('qrCode') as File;
    const currency = formData.get('currency') as string;
    const bankName = formData.get('bankName') as string;
    const bankAccount = formData.get('bankAccount') as string;

    if (!qrFile || !currency || !bankName) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ: ຕ້ອງມີ QR Code, ສະກຸນເງິນ ແລະ ຊື່ທະນາຄານ' },
        { status: 400 }
      );
    }

    if (currency !== 'THB' && currency !== 'LAK') {
      return NextResponse.json(
        { error: 'ສະກຸນເງິນບໍ່ຖືກຕ້ອງ: ຕ້ອງເປັນ THB ຫຼື LAK' },
        { status: 400 }
      );
    }

    // Convert file to base64
    const bytes = await qrFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64QR = `data:${qrFile.type};base64,${buffer.toString('base64')}`;

    // Get current settings
    const defaultSettings: Settings = {
      siteName: '',
      siteDescription: '',
      siteUrl: '',
      contactEmail: '',
      phone: '',
      address: '',
      enableQRPayment: true,
      exchangeRate: 2800, // Default LAK to THB rate
      enableStripe: false
    };

    const settings = await productionDb.readData<Settings>('settings', defaultSettings);

    // Update QR Code settings based on currency
    const updatedSettings: Settings = {
      ...settings,
      enableQRPayment: true,
      ...(currency === 'THB' ? {
        qrCodeTHB: base64QR,
        bankNameTHB: bankName,
        bankAccountTHB: bankAccount
      } : {
        qrCodeLAK: base64QR,
        bankNameLAK: bankName,
        bankAccountLAK: bankAccount
      })
    };

    await productionDb.writeData('settings', updatedSettings);

    return NextResponse.json({
      success: true,
      message: `ອັບໂຫລດ QR Code ສຳລັບ ${currency} ສຳເລັດ`,
      currency,
      bankName
    });

  } catch (error) {
    console.error('Error uploading QR code:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫລດ QR Code' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const defaultSettings: Settings = {
      siteName: '',
      siteDescription: '',
      siteUrl: '',
      contactEmail: '',
      phone: '',
      address: '',
      enableQRPayment: false,
      exchangeRate: 2800,
      enableStripe: false
    };

    const settings = await productionDb.readData<Settings>('settings', defaultSettings);

    return NextResponse.json({
      enableQRPayment: settings.enableQRPayment,
      qrCodeTHB: settings.qrCodeTHB,
      qrCodeLAK: settings.qrCodeLAK,
      bankNameTHB: settings.bankNameTHB,
      bankNameLAK: settings.bankNameLAK,
      bankAccountTHB: settings.bankAccountTHB,
      bankAccountLAK: settings.bankAccountLAK,
      exchangeRate: settings.exchangeRate,
      enableStripe: settings.enableStripe
    });

  } catch (error) {
    console.error('Error fetching payment settings:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນການຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}
