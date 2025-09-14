import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { verifyToken as verifyAuthToken } from '@/lib/auth';

// Mark all notifications as read
export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const userId = payload.userId.toString();

    type Notification = { id: string; userId: string; read?: boolean; createdAt: string };
    const notifications = await productionDb.readData<Notification[]>('notifications', []);

    let updatedCount = 0;
    const updated = notifications.map(n => {
      if (n.userId === userId && !n.read) {
        updatedCount += 1;
        return { ...n, read: true };
      }
      return n;
    });

    if (updatedCount > 0) {
      await productionDb.writeData('notifications', updated);
    }

    return NextResponse.json({
      success: true,
      message: 'All notifications marked as read',
      updatedCount
    });

  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
