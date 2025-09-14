import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course, Order, Enrollment } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

function verifyToken(token: string): { role: string; email?: string; userId?: string } {
  try {
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    return jwt.verify(token, secret) as { role: string; userId?: string };
  } catch {
    throw new Error('Invalid token');
  }
}

interface Product { 
  id: string; 
  name: string; 
  description: string; 
  images: string[]; 
  price: number; 
  stock: number; 
  sku?: string; 
  category: string; 
  status: 'ACTIVE' | 'INACTIVE' | 'DRAFT'; 
  createdAt: string; 
  _count?: {
    reviews?: number;
    orders?: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });

    const searchParams = request.nextUrl.searchParams;
    const reportType = searchParams.get('type') || 'users';
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');
    const format = searchParams.get('format') || 'json';

    const startDate = startDateStr ? new Date(startDateStr) : null;
    const endDate = endDateStr ? new Date(endDateStr) : null;

    const inRange = (dateStr: string) => {
      const d = new Date(dateStr);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    };

    let reportData: Record<string, unknown> = {};

    switch (reportType) {
      case 'users': {
        const users = await productionDb.readData<User[]>('users', []);
        const filtered = (startDate || endDate) ? users.filter(u => inRange(u.createdAt)) : users;
        reportData = {
          title: 'ລາຍງານຜູ້ໃຊ້ງານ',
          data: filtered.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, emailVerified: u.isActive, createdAt: u.createdAt, _count: { enrollments: 0, orders: 0 } })),
          summary: {
            totalUsers: filtered.length,
            adminCount: filtered.filter(u => u.role === 'ADMIN').length,
            instructorCount: 0,
            studentCount: filtered.filter(u => u.role === 'STUDENT').length,
            verifiedUsers: filtered.filter(u => u.isActive).length
          }
        };
        break;
      }
      case 'courses': {
        const [courses, enrollments, users] = await Promise.all([
          productionDb.readData<Course[]>('courses', []),
          productionDb.readData<Enrollment[]>('enrollments', []),
          productionDb.readData<User[]>('users', []),
        ]);
        const filtered = (startDate || endDate) ? courses.filter(c => inRange(c.createdAt)) : courses;
        const data = filtered.map(c => ({
          ...c,
          instructor: users.find(u => u.id === c.instructorId) ? { name: users.find(u => u.id === c.instructorId)!.name } : undefined,
          _count: { enrollments: enrollments.filter(e => e.courseId === c.id).length, lessons: 0 },
        }));
        reportData = {
          title: 'ລາຍງານຄອສຮຽນ',
          data,
          summary: {
            totalCourses: data.length,
            publishedCourses: data.filter((c: any) => (c.status || 'DRAFT') === 'PUBLISHED').length,
            draftCourses: data.filter((c: any) => (c.status || 'DRAFT') === 'DRAFT').length,
            totalEnrollments: data.reduce((sum: number, c: any) => sum + c._count.enrollments, 0),
            averagePrice: data.reduce((sum: number, c: any) => sum + Number(c.price || 0), 0) / (data.length || 1)
          }
        };
        break;
      }
      case 'orders': {
        const [orders, users] = await Promise.all([
          productionDb.readData<Order[]>('orders', []),
          productionDb.readData<User[]>('users', []),
        ]);
        const filtered = (startDate || endDate) ? orders.filter(o => inRange(o.createdAt)) : orders;
        const data = filtered.map(o => ({
          ...o,
          user: users.find(u => u.id === o.userId) ? { name: users.find(u => u.id === o.userId)!.name, email: users.find(u => u.id === o.userId)!.email } : undefined,
        }));
        const paid = data.filter((o: any) => o.status === 'COMPLETED');
        const totalRevenue = paid.reduce((sum: number, o: any) => sum + Number(o.amount || 0), 0);
        reportData = {
          title: 'ລາຍງານຄຳສັ່ງຊື້',
          data,
          summary: {
            totalOrders: data.length,
            paidOrders: paid.length,
            pendingOrders: data.filter((o: any) => o.status === 'PENDING').length,
            totalRevenue,
            averageOrderValue: paid.length ? totalRevenue / paid.length : 0
          }
        };
        break;
      }
      case 'products': {
        const products = await productionDb.readData<Product[]>('products', []);
        const filtered = (startDate || endDate) ? products.filter(p => inRange(p.createdAt)) : products;
        reportData = {
          title: 'ລາຍງານສິນຄ້າ',
          data: filtered,
          summary: {
            totalProducts: filtered.length,
            activeProducts: filtered.filter((p: any) => p.status === 'ACTIVE').length,
            outOfStock: filtered.filter((p: any) => p.stock === 0).length,
            totalSales: 0,
            averagePrice: filtered.reduce((sum: number, p: any) => sum + Number(p.price || 0), 0) / (filtered.length || 1)
          }
        };
        break;
      }
      case 'revenue': {
        const orders = await productionDb.readData<Order[]>('orders', []);
        const paid = orders.filter(o => o.status === 'completed');
        const filtered = (startDate || endDate) ? paid.filter(o => inRange(o.createdAt)) : paid;

        // Group by YYYY-MM
        const groups: Record<string, { revenue: number; count: number }> = {};
        for (const o of filtered) {
          const d = new Date(o.createdAt);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          if (!groups[key]) groups[key] = { revenue: 0, count: 0 };
          groups[key].revenue += Number(o.amount || 0);
          groups[key].count += 1;
        }
        const data = Object.entries(groups).map(([month, v]) => ({ month, revenue: v.revenue, orderCount: v.count }));
        reportData = {
          title: 'ລາຍງານລາຍໄດ້',
          data,
          summary: {
            totalRevenue: data.reduce((s, i) => s + i.revenue, 0),
            totalOrders: data.reduce((s, i) => s + i.orderCount, 0),
            avgMonthlyRevenue: data.length ? data.reduce((s, i) => s + i.revenue, 0) / data.length : 0
          }
        };
        break;
      }
      default:
        return NextResponse.json({ error: 'ປະເພດລາຍງານບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    reportData.metadata = {
      generatedAt: new Date().toISOString(),
      generatedBy: payload.email,
      reportType,
      dateRange: { startDate: startDateStr, endDate: endDateStr },
      format,
    };

    if (format === 'csv') {
      return NextResponse.json({ message: 'CSV format ຍັງບໍ່ພ້ອມໃຊ້ງານ ກະລຸນາໃຊ້ JSON format', data: reportData });
    }

    return NextResponse.json(reportData);
  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງລາຍງານ' }, { status: 500 });
  }
}
