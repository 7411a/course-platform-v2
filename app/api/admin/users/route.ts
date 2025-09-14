import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

function verifyToken(token: string) {
  try {
    // For production - verify real JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };
  } catch (error) {
    throw new Error('Invalid token');
  }
}

export async function GET(request: NextRequest) {
  try {
    // Try to get token from Authorization header first
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    // If not found, try cookies
    if (!token) {
      token = request.cookies.get('token')?.value;
    }
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    const userRole = payload.role;

    // ກວດສອບສິດ (ສະເພາະ Admin) - Support both admin and ADMIN
    if (userRole !== 'ADMIN' && userRole !== 'admin') {
      console.log('Access denied for role:', userRole);
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    console.log('Admin access granted for role:', userRole);

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';

    const skip = (page - 1) * limit;

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ຈາກ ProductionDatabase
    const users = await productionDb.readData<User[]>('users', []);
    
    // ກອງຂໍ້ມູນຕາມເງື່ອນໄຂການຄົ້ນຫາ
    let filteredUsers = users;
    
    if (search) {
      filteredUsers = filteredUsers.filter(user => 
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
      );
    }
    
    if (role && role !== 'all') {
      filteredUsers = filteredUsers.filter(user => user.role === role);
    }

    const total = filteredUsers.length;
    const totalPages = Math.ceil(total / limit);
    
    // Pagination
    const paginatedUsers = filteredUsers.slice(skip, skip + limit);
    
    // Remove passwords from response
    const safeUsers = paginatedUsers.map(user => {
      const { password, ...safeUser } = user;
      return {
        ...safeUser,
        emailVerified: user.isActive,
        _count: {
          enrollments: 0,
          orders: 0
        }
      };
    });

    return NextResponse.json({
      success: true,
      users: safeUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Try to get token from Authorization header first
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    // If not found, try cookies
    if (!token) {
      token = request.cookies.get('token')?.value;
    }
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, password, role } = body;

    // ກວດສອບຂໍ້ມູນ
    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບຖ້ວນ' }, { status: 400 });
    }

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ປັດຈຸບັນ
    const users = await productionDb.readData<User[]>('users', []);

    // ກວດສອບອີເມວຊ້ຳ
    const existingUser = users.find(user => user.email === email);

    if (existingUser) {
      return NextResponse.json({ error: 'ອີເມວນີ້ມີຜູ້ໃຊ້ແລ້ວ' }, { status: 400 });
    }

    // ສ້າງຜູ້ໃຊ້ໃໝ່
    const newUser: User = {
      id: productionDb.generateId(),
      name,
      email,
      password: productionDb.hashPassword(password),
      role: role as 'ADMIN' | 'STUDENT',
      phone: '',
      address: '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // ເພີ່ມຜູ້ໃຊ້ໃໝ່ເຂົ້າໄປໃນລາຍການ
    const updatedUsers = [...users, newUser];
    await productionDb.writeData('users', updatedUsers);

    // ສົ່ງຄືນຂໍ້ມູນຜູ້ໃຊ້ (ບໍ່ລວມລະຫັດຜ່ານ)
    const { password: _, ...safeUser } = newUser;

    return NextResponse.json({
      message: 'ສ້າງຜູ້ໃຊ້ຮຽບຮ້ອຍແລ້ວ',
      user: {
        ...safeUser,
        emailVerified: true
      }
    });

  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Try to get token from Authorization header first
    let token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    // If not found, try cookies
    if (!token) {
      token = request.cookies.get('token')?.value;
    }
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, name, email, role, emailVerified } = body;

    if (!userId) {
      return NextResponse.json({ error: 'ບໍ່ພົບ User ID' }, { status: 400 });
    }

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ປັດຈຸບັນ
    const users = await productionDb.readData<User[]>('users', []);
    
    // ຫາຜູ້ໃຊ້ທີ່ຕ້ອງການອັບເດດ
    const userIndex = users.findIndex(user => user.id === userId);
    
    if (userIndex === -1) {
      return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້' }, { status: 404 });
    }

    // ອັບເດດຂໍ້ມູນຜູ້ໃຊ້
    const updatedUser = {
      ...users[userIndex],
      name: name || users[userIndex].name,
      email: email || users[userIndex].email,
      role: role || users[userIndex].role,
      isActive: emailVerified !== undefined ? emailVerified : users[userIndex].isActive,
      updatedAt: new Date().toISOString()
    };

    // ແທນທີ່ຜູ້ໃຊ້ໃນລາຍການ
    users[userIndex] = updatedUser;
    await productionDb.writeData('users', users);

    // ສົ່ງຄືນຂໍ້ມູນຜູ້ໃຊ້ (ບໍ່ລວມລະຫັດຜ່ານ)
    const { password: _, ...safeUser } = updatedUser;

    return NextResponse.json({
      message: 'ອັບເດດຂໍ້ມູນຜູ້ໃຊ້ຮຽບຮ້ອຍແລ້ວ',
      user: {
        ...safeUser,
        emailVerified: safeUser.isActive
      }
    });

  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດຂໍ້ມູນຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json({ error: 'ບໍ່ພົບ User ID' }, { status: 400 });
    }

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ປັດຈຸບັນ
    const users = await productionDb.readData<User[]>('users', []);
    
    // ຫາຜູ້ໃຊ້ທີ່ຕ້ອງການລຶບ
    const userIndex = users.findIndex(user => user.id === userId);
    
    if (userIndex === -1) {
      return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້' }, { status: 404 });
    }

    // ລຶບຜູ້ໃຊ້ຈາກລາຍການ
    const updatedUsers = users.filter(user => user.id !== userId);
    await productionDb.writeData('users', updatedUsers);

    return NextResponse.json({
      message: 'ລຶບຜູ້ໃຊ້ຮຽບຮ້ອຍແລ້ວ'
    });

  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບຜູ້ໃຊ້' },
      { status: 500 }
    );
  }
}
