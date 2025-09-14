import { NextRequest, NextResponse } from 'next/server';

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

    const { autoBackupEnabled } = await request.json();

    // In real app, save this setting to database or config file
    console.log(`Auto backup setting updated: ${autoBackupEnabled}`);

    return NextResponse.json({ 
      message: 'ບັນທຶກການຕັ້ງຄ່າເຮຍບຮ້ອຍ',
      autoBackupEnabled 
    });
  } catch (error) {
    console.error('Error updating backup settings:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກການຕັ້ງຄ່າ' }, { status: 500 });
  }
}
