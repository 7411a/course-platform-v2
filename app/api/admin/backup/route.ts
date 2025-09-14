import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { verifyToken } from '@/lib/auth';
import jwt from 'jsonwebtoken';

function verifyAdminToken(token: string) {
  try {
    // For development - accept mock admin tokens
    if (token.startsWith('admin-jwt-token-')) {
      return {
        userId: '',
        email: '',
        role: 'ADMIN'
      };
    }
    
    // For production - verify real JWT using centralized auth
    const decoded = verifyToken(token);
    if (!decoded) {
      throw new Error('Invalid token');
    }
    
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };
  } catch (error) {
    console.error('Token verification error:', error);
    throw new Error('Invalid token');
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    try {
      const payload = verifyAdminToken(token);
      
      if (payload.role !== 'ADMIN') {
        return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
      }
    } catch (authError) {
      console.error('🚫 Token verification failed:', authError);
      return NextResponse.json({ error: 'Token ບໍ່ຖືກຕ້ອງ' }, { status: 401 });
    }

    // Mock backup list - in real app, read from backup directory
    const backups = [
      {
        id: '1',
        filename: 'backup-2025-08-16-01-00.json',
        size: 2458624,
        createdAt: '2025-08-16T01:00:00Z',
        type: 'auto',
        status: 'completed'
      },
      {
        id: '2',
        filename: 'backup-2025-08-15-manual.json',
        size: 2441536,
        createdAt: '2025-08-15T14:30:00Z',
        type: 'manual',
        status: 'completed'
      },
      {
        id: '3',
        filename: 'backup-2025-08-15-01-00.json',
        size: 2435072,
        createdAt: '2025-08-15T01:00:00Z',
        type: 'auto',
        status: 'completed'
      }
    ];

    return NextResponse.json({
      backups,
      autoBackupEnabled: true
    });
  } catch (error) {
    console.error('Error fetching backups:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນ' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    try {
      const payload = verifyAdminToken(token);
      
      if (payload.role !== 'ADMIN') {
        return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
      }
    } catch (authError) {
      console.error('🚫 Token verification failed:', authError);
      return NextResponse.json({ error: 'Token ບໍ່ຖືກຕ້ອງ' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const backupId = searchParams.get('id');

    if (!backupId) {
      return NextResponse.json({ error: 'ບໍ່ພົບ ID ຂອງໄຟລ໌ສຳຮອງ' }, { status: 400 });
    }

    // In real app, delete the actual backup file
    console.log(`Deleting backup with ID: ${backupId}`);

    return NextResponse.json({ message: 'ລົບໄຟລ໌ສຳຮອງສຳເລັດ' });
  } catch (error) {
    console.error('Error deleting backup:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການລົບໄຟລ໌ສຳຮອງ' }, { status: 500 });
  }
}
