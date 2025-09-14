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

// Mark notification as read
export async function PATCH(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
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
    const { id } = await ctx.params;

    const notifications = await productionDb.readData<Notification[]>(
      'notifications',
      []
    );
    const idx = notifications.findIndex(
      n => n.id === id && n.userId === userId
    );

    if (idx === -1) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      );
    }

    notifications[idx] = { ...notifications[idx], read: true };
    await productionDb.writeData('notifications', notifications);

    return NextResponse.json({
      success: true,
      message: 'Notification marked as read',
      notification: notifications[idx]
    });
  } catch (error) {
    console.error('Mark notification as read error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Delete notification
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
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
    const { id } = await ctx.params;

    const notifications = await productionDb.readData<Notification[]>(
      'notifications',
      []
    );
    const exists = notifications.some(
      n => n.id === id && n.userId === userId
    );

    if (!exists) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      );
    }

    const remaining = notifications.filter(
      n => !(n.id === id && n.userId === userId)
    );
    await productionDb.writeData('notifications', remaining);

    return NextResponse.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
