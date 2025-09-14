import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Interface for Address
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

// Default users (align with /api/user/profile)
const defaultUsers: User[] = [];

// ຟັງຊັນກວດສອບ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      token = request.cookies.get('token')?.value || '';
    }

    if (!token) return null;

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const user = users.find(u => String(u.id) === String(decoded.userId));
    return user ? { id: user.id, email: user.email, role: user.role } : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user addresses from ProductionDatabase
  const addresses = await productionDb.readData<Address[]>('addresses', []);
    const userAddresses = addresses.filter(addr => addr.userId === user.id);

    return NextResponse.json({
      success: true,
      addresses: userAddresses
    });

  } catch (error) {
    console.error('Error fetching addresses:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, phone, address, district, city, province, postalCode, isDefault } = body;

    // Validate required fields
    if (!name || !phone || !address || !district || !city || !province || !postalCode) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Get existing addresses
  const addresses = await productionDb.readData<Address[]>('addresses', []);

    // If this is set as default, unset other default addresses for this user
    if (isDefault) {
      addresses.forEach(addr => {
        if (addr.userId === user.id) {
          addr.isDefault = false;
        }
      });
    }

    // Create new address
    const newAddress: Address = {
      id: productionDb.generateId(),
      userId: user.id,
      name,
      phone,
      address,
      district,
      city,
      province,
      postalCode,
      isDefault: isDefault || false,
      createdAt: new Date().toISOString()
    };

    // Add new address to array
    addresses.push(newAddress);

    // Save updated addresses
    await productionDb.writeData('addresses', addresses);

    return NextResponse.json({
      success: true,
      address: newAddress,
      message: 'Address added successfully'
    });

  } catch (error) {
    console.error('Error adding address:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
