import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Settings } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Disable caching for this route in Next.js App Router
export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function verifyAdminToken(request: NextRequest) {
  try {
    console.log('🔑 Verifying admin token...');
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No authorization header or invalid format');
      return null;
    }

    const token = authHeader.substring(7);
    console.log('🔑 Token extracted, length:', token.length);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    console.log('✅ Token decoded successfully, userId:', decoded.userId);
    
    const users = await productionDb.readData<any[]>('users', []);
    // แก้ไขการเปรียบเทียบ ID - convert ทั้งสองเป็น string 
    const user = users.find(u => String(u.id) === String(decoded.userId));
    
    console.log('👤 User found:', user ? user.email : 'NOT FOUND');
    console.log('👤 User role:', user ? user.role : 'NO ROLE');
    console.log('🔍 DEBUG: Looking for userId:', decoded.userId, 'type:', typeof decoded.userId);
    console.log('🔍 DEBUG: Available user IDs:', users.map(u => ({ id: String(u.id), email: u.email })));
    
    return user && user.role === 'ADMIN' ? user : null;
  } catch (error) {
    console.error('❌ Token verification error:', error);
    return null;
  }
}

// Helper function to get all settings as an object
async function getAllSettings() {
  try {
    // ໃຊ້ readSettings ຈາກ productionDb ແທນ JSON file
    const settings = await productionDb.readSettings();
    console.log('✅ Settings loaded successfully from MySQL database');
    return settings;
  } catch (error) {
    console.error('❌ Error loading settings from database:', error);
    
    // Default settings if database fails
    const defaultSettings = {
      siteName: 'CourseHub',
      siteDescription: 'ຮຽນຮູ້ອອນລາຍທີ່ດີທີ່ສຸດ',
      siteUrl: 'http://localhost:3000',
      contactEmail: 'contact@coursehub.com',
      supportEmail: 'support@coursehub.com',
      phone: '02-123-4567',
      address: 'ນະຄອນຫຼວງວຽງຈັນ',
      allowRegistration: true,
      requireEmailVerification: true,
      enableNotifications: true,
      maintenanceMode: false,
      logoImage: '',
      faviconImage: '',
      theme: { primaryColor: '#2563eb', secondaryColor: '#1e293b', darkMode: false },
      enableStripe: false,
      stripePublishableKey: '',
      stripeSecretKey: '',
      enableQRPayment: true,
      exchangeRate: 2800,
      qrCodeTHB: '',
      qrCodeLAK: '',
      bankNameTHB: '',
      bankNameLAK: '',
      emailProvider: 'smtp',
      smtpHost: '',
      smtpPort: '587',
      smtpUser: '',
      smtpPassword: ''
    };

    return defaultSettings;
  }
}

// Helper function to save settings
async function saveSettings(settingsData: any) {
  try {
    console.log('💾 Starting save settings process...');
    console.log('💾 Settings data keys to save:', Object.keys(settingsData));
    
    // Save settings to MySQL via productionDb
    await productionDb.writeData('settings', settingsData);
    console.log('✅ Settings saved successfully to MySQL database');
  } catch (error) {
    console.error('❌ Error saving settings:', error);
    console.error('❌ Save error details:', error.message);
    throw error;
  }
}

// ອ່ານການຟັ້ງຄ່າລະບົບ
export async function GET(request: NextRequest) {
  try {
    console.log('📋 Admin settings GET request received');
    
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    console.log('✅ Admin access granted for user:', admin.email);

    const settings = await getAllSettings();
    console.log('📋 Current settings loaded successfully');
      
    const res = NextResponse.json(settings);
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.headers.set('Pragma', 'no-cache');
    res.headers.set('Expires', '0');
    return res;
  } catch (error) {
    console.error('❌ GET /api/admin/settings error:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການໂຫລດການຕັ້ງຄ່າ' }, { status: 500 });
  }
}

// ບັນທຶກການຕັ້ງຄ່າລະບົບ  
export async function POST(request: NextRequest) {
  try {
    console.log('💾 Admin settings POST request received');
    
    const admin = await verifyAdminToken(request);
    if (!admin) {
      console.log('❌ Admin verification failed');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    console.log('✅ Admin access granted for POST operation');

    let settingsData;
    try {
      settingsData = await request.json();
      console.log('📝 Settings data parsed successfully');
    } catch (jsonError) {
      console.error('❌ JSON parsing error:', jsonError);
      return NextResponse.json({ error: 'Invalid JSON data' }, { status: 400 });
    }

    console.log('📝 Settings data to save:', Object.keys(settingsData));
    console.log('📝 Full settings data:', JSON.stringify(settingsData, null, 2));

    // Normalize data: persist both nested objects and flattened top-level keys for compatibility
    const normalized: any = { ...settingsData };
    if (settingsData?.contact) {
      normalized.contactEmail = settingsData.contact.email ?? settingsData.contactEmail;
      normalized.phone = settingsData.contact.phone ?? settingsData.phone;
      normalized.address = settingsData.contact.address ?? settingsData.address;
      normalized.supportEmail = settingsData.contact.supportEmail ?? normalized.supportEmail;
    }
    if (settingsData?.payment) {
      const p = settingsData.payment;
      normalized.enableQRPayment = typeof p.enableQRPayment === 'boolean' ? p.enableQRPayment : normalized.enableQRPayment;
      normalized.exchangeRate = typeof p.exchangeRate !== 'undefined' ? p.exchangeRate : normalized.exchangeRate;
      normalized.bankNameTHB = p.bankNameTHB ?? normalized.bankNameTHB;
      normalized.bankAccountTHB = p.bankAccountTHB ?? normalized.bankAccountTHB;
      normalized.qrCodeTHB = p.qrCodeTHB ?? normalized.qrCodeTHB;
      normalized.bankNameLAK = p.bankNameLAK ?? normalized.bankNameLAK;
      normalized.bankAccountLAK = p.bankAccountLAK ?? normalized.bankAccountLAK;
      normalized.qrCodeLAK = p.qrCodeLAK ?? normalized.qrCodeLAK;
    }
    // Appearance
    if (settingsData?.logoImage) normalized.logoImage = settingsData.logoImage;
    if (settingsData?.faviconImage) normalized.faviconImage = settingsData.faviconImage;
    if (settingsData?.theme && typeof settingsData.theme.darkMode === 'boolean') {
      normalized.theme = { ...settingsData.theme };
    }
    // Email
    if (settingsData?.email) {
      const e = settingsData.email;
      normalized.emailProvider = e.provider ?? normalized.emailProvider;
      normalized.smtpHost = e.smtpHost ?? normalized.smtpHost;
      normalized.smtpPort = e.smtpPort ?? normalized.smtpPort;
      normalized.smtpUser = e.smtpUser ?? normalized.smtpUser;
      normalized.smtpPassword = e.smtpPassword ?? normalized.smtpPassword;
      normalized.fromEmail = e.fromEmail ?? normalized.fromEmail;
      normalized.fromName = e.fromName ?? normalized.fromName;
      normalized.enableEmailNotifications = typeof e.enableNotifications === 'boolean' ? e.enableNotifications : normalized.enableEmailNotifications;
    }
    // Security/Notifications (store raw for now)
    if (settingsData?.security) normalized.security = settingsData.security;
    if (settingsData?.notifications) normalized._notifications = settingsData.notifications;

    console.log('📝 Normalized settings before save:', JSON.stringify(normalized, null, 2));
    
    await saveSettings(normalized);
    
    console.log('✅ Settings saved successfully');

    return NextResponse.json({ 
      success: true, 
      message: 'ບັນທຶກການຕັ້ງຄ່າເຮຍບຮ້ອຍແລ້ວ',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ POST /api/admin/settings error:', error);
    console.error('❌ Error details:', error.message);
    console.error('❌ Error stack:', error.stack);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກການຕັ້ງຄ່າ' }, { status: 500 });
  }
}
