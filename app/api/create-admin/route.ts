import { createUser, findUserByEmail } from '../../../lib/database';

export async function GET() {
  try {
    console.log('🔧 Creating admin@example.com user...');
    
    // Check if user already exists
    const existingUser = await findUserByEmail('admin@example.com');
    if (existingUser) {
      return Response.json({
        success: true,
        message: 'User already exists',
        user: {
          email: existingUser.email,
          name: existingUser.name,
          role: existingUser.role
        }
      });
    }
    
    // Create new user
    const newUser = await createUser({
      email: 'admin@example.com',
      name: 'Admin User',
      password: '',
      role: 'admin',
      phone: '02-123-4567'
    });
    
    console.log('✅ User created successfully:', newUser.email);
    
    return Response.json({
      success: true,
      message: 'User created successfully',
      user: {
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      }
    });
  } catch (error) {
    console.error('❌ Error creating user:', error);
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}

export async function POST() {
  return GET(); // Redirect POST to GET for convenience
}
