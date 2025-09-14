import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';

// Mock admin verification
function isMockAdmin(authHeader?: string | null) {
  if (!authHeader) return false;
  const token = authHeader.replace('Bearer ', '');
  return token.startsWith('admin-jwt-token-');
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!isMockAdmin(authHeader)) {
      return NextResponse.json({ error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' }, { status: 401 });
    }

    // Create backup data
    const backupData = {
      timestamp: new Date().toISOString(),
      version: '1.0',
      data: {
        users: await productionDb.readData('users', []),
        courses: await productionDb.readData('courses', []),
        products: await productionDb.readData('products', []),
        orders: await productionDb.readData('orders', []),
        cart: await productionDb.readData('cart', []),
        enrollments: await productionDb.readData('enrollments', []),
        lessons: await productionDb.readData('lessons', []),
        notifications: await productionDb.readData('notifications', []),
        settings: await productionDb.readData('settings', {}),
        emailTemplates: await productionDb.readData('emailTemplates', [])
      }
    };

    // In real app, save to backup directory
    const filename = `backup-${new Date().toISOString().split('T')[0]}-manual.json`;
    const backupJson = JSON.stringify(backupData, null, 2);
    
    console.log(`Created backup: ${filename} (${backupJson.length} bytes)`);

    // Return backup file for download
    return new NextResponse(backupJson, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });
  } catch (error) {
    console.error('Error creating backup:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສຳຮອງຂໍ້ມູນ' }, { status: 500 });
  }
}
