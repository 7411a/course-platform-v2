import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
const settingsFile = path.join(dataDir, 'settings.json'); // Use same file as public API

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

export async function GET(request: NextRequest) {
  try {
    const bearer = request.headers.get('authorization')?.replace('Bearer ', '');
    const token = bearer || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN' && payload.role !== 'admin') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    ensureDataDir();

    // Load site settings
    let settings = {
      siteName: 'Course Platform',
      siteDescription: 'ຮຽນຮູ້ທັກສະໃໝ່ໆ ຜ່ານຄອສອອນລາຍຄຸນນະພາບສູງ',
      logoUrl: '',
      favicon: '',
      contactEmail: '',
      contactPhone: '',
      address: '',
      socialMedia: {
        facebook: '',
        instagram: '',
        youtube: '',
        tiktok: ''
      }
    };

    if (fs.existsSync(settingsFile)) {
      const data = fs.readFileSync(settingsFile, 'utf8');
      settings = { ...settings, ...JSON.parse(data) };
    }

    return NextResponse.json({
      success: true,
      settings
    });

  } catch (error) {
    console.error('Error fetching site settings:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນ' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const bearer = request.headers.get('authorization')?.replace('Bearer ', '');
    const token = bearer || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN' && payload.role !== 'admin') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const settings = await request.json();

    // Validate required fields
    if (!settings.siteName) {
      return NextResponse.json(
        { error: 'ກະລຸນາໃສ່ຊື່ເວັບໄຊທ໌' },
        { status: 400 }
      );
    }

    ensureDataDir();

    // Save settings
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));

    return NextResponse.json({
      success: true,
      message: 'ບັນທຶກການຕັ້ງຄ່າສຳເລັດ'
    });

  } catch (error) {
    console.error('Error saving site settings:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ' },
      { status: 500 }
    );
  }
}
