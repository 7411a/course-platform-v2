import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
const recommendedFile = path.join(dataDir, 'recommended_courses.json');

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

    // Load recommended courses
    let courses: any[] = [];

    if (fs.existsSync(recommendedFile)) {
      const data = fs.readFileSync(recommendedFile, 'utf8');
      courses = JSON.parse(data);
    }

    return NextResponse.json({
      success: true,
      courses
    });

  } catch (error) {
    console.error('Error fetching recommended courses:', error);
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

    const { courses } = await request.json();

    if (!Array.isArray(courses)) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນຄອສບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    ensureDataDir();

    // Save recommended courses
    fs.writeFileSync(recommendedFile, JSON.stringify(courses, null, 2));

    return NextResponse.json({
      success: true,
      message: 'ບັນທຶກຄອສແນະນຳສຳເລັດ'
    });

  } catch (error) {
    console.error('Error saving recommended courses:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ' },
      { status: 500 }
    );
  }
}
