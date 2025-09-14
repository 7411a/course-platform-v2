import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Order, Product } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Simple admin auth check (supports mock admin tokens in dev)
async function verifyAdmin(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : null;
    if (!token || token === 'null' || token === 'undefined') {
      token = request.cookies.get('token')?.value || null;
    }
    if (!token) return null;

    // Dev: accept mock admin token pattern
    if (token.startsWith('admin-jwt-token-')) {
      return { id: '', email: '', role: 'ADMIN' };
    }

    // Real JWT verify
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;

    // Prefer trusting JWT payload directly
    const role = String(decoded.role || '').toUpperCase();
    if (role === 'ADMIN') {
      return { id: String(decoded.userId), email: decoded.email, role: 'ADMIN' };
    }

    // Fallback: look up in DB and confirm role
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find((u) => String(u.id) === String(decoded.userId));
    if (user && String(user.role).toUpperCase() === 'ADMIN') {
      return { id: user.id, email: user.email, role: 'ADMIN' };
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdmin(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // Read datasets with graceful fallbacks if DB/tables are unavailable
    const safeRead = async <T>(key: string, fallback: T): Promise<T> => {
      try {
        // @ts-ignore
        return await productionDb.readData<T>(key, fallback);
      } catch (e) {
        console.warn(`[analytics] Falling back for ${key}:`, (e as Error)?.message || e);
        return fallback;
      }
    };

    const users = await safeRead<User[]>('users', []);
    const orders = await safeRead<Order[]>('orders', []);
    const products = await safeRead<Product[]>('products', []);

    // Helpers
    const toDate = (d?: string) => (d ? new Date(d) : new Date());
    const ordersThisMonth = orders.filter((o) => toDate(o.createdAt) >= startOfThisMonth);
    const ordersLastMonth = orders.filter(
      (o) => toDate(o.createdAt) >= startOfLastMonth && toDate(o.createdAt) < startOfThisMonth
    );
    const sumAmount = (list: Order[]) => list.reduce((s, o) => s + (o.amount ?? o.totalAmount ?? 0), 0);

    const salesTotal = sumAmount(orders);
    const salesThisMonth = sumAmount(ordersThisMonth);
    const salesLastMonth = sumAmount(ordersLastMonth);
    const growth = salesLastMonth === 0 ? 100 : Math.round(((salesThisMonth - salesLastMonth) / salesLastMonth) * 100);

    const statusCount = (status: string) => orders.filter((o) => (o.status || '').toLowerCase() === status).length;

    const usersThisMonth = users.filter((u) => toDate(u.createdAt) >= startOfThisMonth).length;
    const usersLastMonth = users.filter(
      (u) => toDate(u.createdAt) >= startOfLastMonth && toDate(u.createdAt) < startOfThisMonth
    ).length;
    const usersGrowth = usersLastMonth === 0 ? 100 : Math.round(((usersThisMonth - usersLastMonth) / usersLastMonth) * 100);
    const activeUsers = users.filter((u) => toDate(u.createdAt) >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)).length;

    // Top products: no order items linkage available, so approximate by stock descending (placeholder)
    const topProducts = products
      .slice()
      .sort((a, b) => (b.stock || 0) - (a.stock || 0))
      .slice(0, 5)
      .map((p, i) => ({ id: Number(p.id) || i + 1, name: p.name, sales: 0, revenue: 0 }));

    // Monthly aggregation for last 6 months
    const monthlyData: Array<{ month: string; sales: number; orders: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const monthOrders = orders.filter((o) => {
        const dt = toDate(o.createdAt);
        return dt >= d && dt < next;
      });
      monthlyData.push({
        month: d.toLocaleString('en-US', { month: 'short' }),
        sales: sumAmount(monthOrders),
        orders: monthOrders.length
      });
    }

    // Response shaped for app/admin/analytics/page.tsx
    const payload = {
      sales: {
        total: salesTotal,
        thisMonth: salesThisMonth,
        lastMonth: salesLastMonth,
        growth
      },
      orders: {
        total: orders.length,
        pending: statusCount('pending'),
        completed: statusCount('completed'),
        cancelled: statusCount('cancelled')
      },
      users: {
        total: users.length,
        active: activeUsers,
        new: usersThisMonth,
        growth: usersGrowth
      },
      products: {
        total: products.length,
        mostSold: topProducts[0]?.name || '—',
        views: 0,
        lowStock: products.filter((p) => (p.stock || 0) <= 5).length
      },
      topProducts,
      monthlyData
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error('Admin analytics error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
