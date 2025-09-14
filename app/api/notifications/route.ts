import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { verifyToken } from '@/lib/auth';

interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type?: string;
  data?: any;
  read: boolean;
  createdAt: string;
}

// ດຶງລາຍການ notifications ຂອງຜູ້ໃຊ້
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const userId = payload.userId.toString();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type');
    const read = searchParams.get('read');

    const all = await productionDb.readData<Notification[]>('notifications', []);

    // Filter by user and optional filters
    let filtered = all.filter(n => n.userId === userId);
    if (type) filtered = filtered.filter(n => n.type === type);
    if (read !== null) filtered = filtered.filter(n => n.read === (read === 'true'));

    // Sort desc by createdAt
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Pagination
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const notifications = filtered.slice(start, start + limit).map(n => ({
      id: n.id,
      title: n.title,
      body: n.body,
      type: n.type,
      data: n.data,
      read: n.read,
      createdAt: n.createdAt,
    }));

    const unreadCount = all.filter(n => n.userId === userId && !n.read).length;

    return NextResponse.json({
      success: true,
      notifications,
      pagination: { page, limit, total, totalPages },
      unreadCount
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
