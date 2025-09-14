import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

interface Address {
  id: string;
  userId: string;
  name: string;
  phone: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
}

// Default users to match profile
const defaultUsers: User[] = [];

async function verifyToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
    else token = request.cookies.get('token')?.value || '';

    if (!token) return null;

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const found = users.find(u => String(u.id) === String(decoded.userId));
    return found ? { id: found.id, email: found.email, role: found.role } : null;
  } catch {
    return null;
  }
}

export async function PUT(request: NextRequest, ctx: { params: Promise<{ addressId: string }> }) {
  try {
    const user = await verifyToken(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { name, phone, address, district, city, province, postalCode, isDefault } = body;

    if (!name || !phone || !address || !district || !city || !province || !postalCode) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const { addressId } = await ctx.params;

    const addresses = await productionDb.readData<Address[]>('addresses', []);
    const idx = addresses.findIndex(a => a.id === addressId && a.userId === user.id);
    if (idx === -1) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

    // If setting default, unset others for this user
    if (isDefault) {
      for (const a of addresses) {
        if (a.userId === user.id) a.isDefault = false;
      }
    }

    addresses[idx] = {
      ...addresses[idx],
      name,
      phone,
      address,
      district,
      city,
      province,
      postalCode,
      isDefault: !!isDefault,
    };

    await productionDb.writeData('addresses', addresses);

    return NextResponse.json({ success: true, address: addresses[idx], message: 'Address updated successfully' });
  } catch (error) {
    console.error('Error updating address:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ addressId: string }> }) {
  try {
    const user = await verifyToken(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { addressId } = await ctx.params;

    const addresses = await productionDb.readData<Address[]>('addresses', []);
    const exists = addresses.find(a => a.id === addressId && a.userId === user.id);
    if (!exists) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

    const updated = addresses.filter(a => !(a.id === addressId && a.userId === user.id));
    await productionDb.writeData('addresses', updated);

    return NextResponse.json({ success: true, message: 'Address deleted successfully' });
  } catch (error) {
    console.error('Error deleting address:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
