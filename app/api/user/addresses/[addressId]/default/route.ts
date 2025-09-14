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

// ຟັງຊັນກວດສອບ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
    else token = request.cookies.get('token')?.value || '';

    if (!token) return null;

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const user = users.find(u => String(u.id) === String(decoded.userId));
    return user ? { id: user.id, email: user.email, role: user.role } : null;
  } catch {
    return null;
  }
}

export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ addressId: string }> }
) {
  try {
    const user = await verifyToken(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { addressId } = await ctx.params;

    const addresses = await productionDb.readData<Address[]>('addresses', []);
    const idx = addresses.findIndex(a => a.id === addressId && a.userId === user.id);
    if (idx === -1) return NextResponse.json({ error: 'Address not found' }, { status: 404 });

    // Unset all user's defaults, then set this one
    for (const a of addresses) {
      if (a.userId === user.id) a.isDefault = false;
    }
    addresses[idx].isDefault = true;

    await productionDb.writeData('addresses', addresses);

    return NextResponse.json({ success: true, message: 'Default address updated successfully' });
  } catch (error) {
    console.error('Error setting default address:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
