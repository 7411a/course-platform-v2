import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const search = searchParams.get('search');
    
    // Default users
    const defaultUsers: User[] = [];

    const users = await productionDb.readData<User[]>('users', defaultUsers);
    
    let filteredUsers = users.filter(user => user.isActive);
    
    // Apply filters
    if (role) {
      filteredUsers = filteredUsers.filter(user => user.role === role);
    }
    
    if (search) {
      filteredUsers = filteredUsers.filter(user =>
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Remove sensitive data
    const safeUsers = filteredUsers.map(user => ({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      address: user.address,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt
    }));

    return NextResponse.json({
      success: true,
      users: safeUsers,
      total: safeUsers.length
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { success: false, error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userData = await request.json();
    
    // Validate required fields
    if (!userData.email || !userData.name || !userData.password) {
      return NextResponse.json(
        { success: false, error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    const users = await productionDb.readData<User[]>('users', []);
    
    // Check if email already exists
    const existingUser = users.find(u => u.email === userData.email);
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'ອີເມວນີ້ມີຜູ້ໃຊ້ແລ້ວ' },
        { status: 400 }
      );
    }

    // Create new user
    const newUser: User = {
      id: `user-${Date.now()}`,
      email: userData.email,
      name: userData.name,
      role: userData.role || 'STUDENT',
      password: productionDb.hashPassword(userData.password),
      phone: userData.phone,
      address: userData.address,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await productionDb.writeData('users', users);

    // Return user without password
    const { password, ...safeUser } = newUser;

    return NextResponse.json({
      success: true,
      user: safeUser,
      message: 'ສ້າງຜູ້ໃຊ້ສໍາເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { success: false, error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}
