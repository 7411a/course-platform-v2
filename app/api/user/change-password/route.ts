import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Default users (same as in other routes)
const defaultUsers: User[] = [];

// ຟັງຊັນກວດສອບ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    // Try Authorization header first, then cookie
    const authHeader = request.headers.get('authorization');
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      token = request.cookies.get('token')?.value || '';
    }
    
    if (!token) {
      return null;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const user = users.find(u => String(u.id) === String(decoded.userId));

    return user ? { id: user.id, email: user.email, role: user.role } : null;
  } catch (error) {
    return null;
  }
}

export async function PUT(request: NextRequest) {
  try {
  console.log('🔑 Change password request received');
    // Pre-check presence of token for clearer errors
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('token')?.value;
    const user = await verifyToken(request);
    if (!user) {
      const hasHeader = !!(authHeader && authHeader.startsWith('Bearer '));
      const hasCookie = !!cookieToken;
      const msg = !hasHeader && !hasCookie
        ? 'Unauthorized: No auth token found'
        : 'Unauthorized: Invalid or expired token';
      return NextResponse.json({ error: msg }, { status: 401 });
    }

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    // Validate required fields
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required' },
        { status: 400 }
      );
    }

    // Validate new password length
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    // Get current user from database
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const currentUser = users.find(u => u.id === user.id);

    if (!currentUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Verify current password
    const isCurrentPasswordValid = productionDb.verifyPassword(currentPassword, currentUser.password);
    if (!isCurrentPasswordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 400 }
      );
    }

    // Hash new password and update user
    const hashedNewPassword = productionDb.hashPassword(newPassword);
    
    const userIndex = users.findIndex(u => u.id === user.id);
    users[userIndex] = {
      ...users[userIndex],
      password: hashedNewPassword,
      updatedAt: new Date().toISOString()
    };

    await productionDb.writeData('users', users);

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Error changing password:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
