import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
const statsFile = path.join(dataDir, 'site_stats.json');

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

    // Load site statistics
    let stats = {
      studentsCount: 0,
      coursesCount: 0,
      instructorsCount: 0,
      satisfactionRate: 0,
      completionRate: 0,
      enrollmentGrowth: 0
    };

    if (fs.existsSync(statsFile)) {
      const data = fs.readFileSync(statsFile, 'utf8');
      stats = { ...stats, ...JSON.parse(data) };
    }

    return NextResponse.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Error fetching site stats:', error);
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

    const { stats } = await request.json();

    if (!stats || typeof stats !== 'object') {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນສະຖິຕິບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Validate required fields
    const requiredFields = ['studentsCount', 'coursesCount', 'instructorsCount', 'satisfactionRate', 'completionRate', 'enrollmentGrowth'];
    for (const field of requiredFields) {
      if (typeof stats[field] !== 'number' || stats[field] < 0) {
        return NextResponse.json(
          { error: `ຂໍ້ມູນ ${field} ບໍ່ຖືກຕ້ອງ` },
          { status: 400 }
        );
      }
    }

    // Validate percentage fields (0-100)
    if (stats.satisfactionRate > 100 || stats.completionRate > 100) {
      return NextResponse.json(
        { error: 'ອັດຕາເປີເຊັນຕ້ອງບໍ່ເກີນ 100' },
        { status: 400 }
      );
    }

    ensureDataDir();

    // Save site statistics
    fs.writeFileSync(statsFile, JSON.stringify(stats, null, 2));

    return NextResponse.json({
      success: true,
      message: 'ບັນທຶກສະຖິຕິສຳເລັດ'
    });

  } catch (error) {
    console.error('Error saving site stats:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ' },
      { status: 500 }
    );
  }
}
