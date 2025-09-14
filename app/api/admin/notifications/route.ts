import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import { verifyToken } from '@/lib/auth';

interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string; // INFO | WARNING | SUCCESS | ERROR
  read?: boolean;
  createdAt: string;
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດທິເຂົ້າເຖິງ' }, { status: 403 });

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type') || '';

    const [notifications, users] = await Promise.all([
      productionDb.readData<Notification[]>('notifications', []),
      productionDb.readData<User[]>('users', []),
    ]);

    let filtered = notifications.slice();
    if (type && type !== 'all') filtered = filtered.filter(n => n.type === type);
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    const pageItems = filtered.slice(start, start + limit).map(n => ({
      ...n,
      user: users.find(u => u.id === n.userId) ? {
        name: users.find(u => u.id === n.userId)!.name,
        email: users.find(u => u.id === n.userId)!.email,
      } : undefined
    }));

    return NextResponse.json({
      notifications: pageItems,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນການແຈ້ງເຕືອນ' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດທິເຂົ້າເຖິງ' }, { status: 403 });

    const { userIds, title, message, type } = await request.json();
    if (!title || !message || !userIds || !Array.isArray(userIds)) {
      return NextResponse.json({ error: 'ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }

    const notifications = await productionDb.readData<Notification[]>('notifications', []);
    const now = new Date().toISOString();

    const newItems: Notification[] = userIds.map((userId: string) => ({
      id: productionDb.generateId(),
      userId,
      title,
      body: message,
      type: type || 'INFO',
      read: false,
      createdAt: now,
    }));

    await productionDb.writeData('notifications', [...notifications, ...newItems]);

    return NextResponse.json({ message: `ສົ່ງການແຈ້ງເຕືອນໃຫ້ຜູ້ໃຊ້ ${userIds.length} ຄົນຮຽບຮ້ອຍແລ້ວ` });
  } catch (error) {
    console.error('Error creating notifications:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງການແຈ້ງເຕືອນ' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });

    const { title, message, type, role } = await request.json();
    if (!title || !message) return NextResponse.json({ error: 'ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });

    const users = await productionDb.readData<User[]>('users', []);
    const targetUsers = users.filter(u => !role || role === 'all' || u.role === role);

    const notifications = await productionDb.readData<Notification[]>('notifications', []);
    const now = new Date().toISOString();

    const newItems: Notification[] = targetUsers.map((user) => ({
      id: productionDb.generateId(),
      userId: user.id,
      title,
      body: message,
      type: type || 'INFO',
      read: false,
      createdAt: now,
    }));

    await productionDb.writeData('notifications', [...notifications, ...newItems]);

    return NextResponse.json({ message: `ສົ່ງການແຈ້ງເຕືອນໃຫ້ຜູ້ໃຊ້ ${targetUsers.length} ຄົນຮຽບຮ້ອຍແລ້ວ` });
  } catch (error) {
    console.error('Error broadcasting notifications:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງການແຈ້ງເຕືອນ' }, { status: 500 });
  }
}
