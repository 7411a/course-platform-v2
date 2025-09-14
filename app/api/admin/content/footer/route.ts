import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
const footerFile = path.join(dataDir, 'footer_content.json');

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

    // Load footer content
    let content = {
      companyInfo: {
        description: '',
        address: '',
        phone: '',
        email: ''
      },
      quickLinks: [
        {
          id: '1',
          title: 'ກ່ຽວກັບພວກເຮົາ',
          url: '/about',
          isActive: true
        },
        {
          id: '2',
          title: 'ຄອສຮຽນ',
          url: '/courses',
          isActive: true
        },
        {
          id: '3',
          title: 'ຕິດຕໍ່ພວກເຮົາ',
          url: '/contact',
          isActive: true
        }
      ],
      socialLinks: [
        {
          id: '1',
          platform: 'Facebook',
          url: '',
          isActive: false
        },
        {
          id: '2',
          platform: 'Instagram',
          url: '',
          isActive: false
        }
      ],
      copyright: '© 2024 ແພລດຟອມຮຽນອອນລາຍ. ສະຫງວນລິຂະສິດ.'
    };

    if (fs.existsSync(footerFile)) {
      const data = fs.readFileSync(footerFile, 'utf8');
      content = { ...content, ...JSON.parse(data) };
    }

    return NextResponse.json({
      success: true,
      content
    });

  } catch (error) {
    console.error('Error fetching footer content:', error);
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

    const content = await request.json();

    // Validate required fields
    if (!content.copyright) {
      return NextResponse.json(
        { error: 'ກະລຸນາໃສ່ຂໍ້ມູນ Copyright' },
        { status: 400 }
      );
    }

    ensureDataDir();

    // Save footer content
    fs.writeFileSync(footerFile, JSON.stringify(content, null, 2));

    return NextResponse.json({
      success: true,
      message: 'ບັນທຶກຂໍ້ມູນ Footer ສຳເລັດ'
    });

  } catch (error) {
    console.error('Error saving footer content:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ' },
      { status: 500 }
    );
  }
}
