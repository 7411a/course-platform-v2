import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ========================
// User Functions
// ========================
export async function findUserByEmail(email: string) {
  try {
    console.log('🔍 Looking for user with email:', email);
    
    const user = await prisma.user.findUnique({
      where: { email },
    });
    
    if (user) {
      console.log('✅ User found:', user.email);
    } else {
      console.log('❌ User not found for email:', email);
    }
    
    return user;
  } catch (error) {
    console.error('❌ Error finding user by email:', error);
    throw error;
  }
}

export async function createUser(userData: {
  email: string;
  name: string;
  password: string;
  role?: 'admin' | 'instructor' | 'student';
  phone?: string;
}) {
  try {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const user = await prisma.user.create({
      data: {
        ...userData,
        password: hashedPassword,
        role: userData.role || 'student',
      },
    });
    
    console.log('✅ User created:', user.email);
    return user;
  } catch (error) {
    console.error('❌ Error creating user:', error);
    throw error;
  }
}

export async function verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error('❌ Error verifying password:', error);
    return false;
  }
}

// ========================
// Course Functions
// ========================
export async function getAllCourses() {
  try {
    const courses = await prisma.course.findMany({
      where: { is_published: true },
      orderBy: { created_at: 'desc' },
    });
    
    console.log('✅ Found courses:', courses.length);
    return courses;
  } catch (error) {
    console.error('❌ Error getting courses:', error);
    throw error;
  }
}

export async function getCourseById(id: number) {
  try {
    const course = await prisma.course.findUnique({
      where: { id },
    });
    
    return course;
  } catch (error) {
    console.error('❌ Error getting course by id:', error);
    throw error;
  }
}

// ========================
// Settings Functions
// ========================
export async function getSettings() {
  try {
    const settings = await prisma.setting.findMany();
    
    const settingsObject: any = {};
    settings.forEach((setting) => {
      try {
        settingsObject[setting.key] = JSON.parse(setting.value || 'null');
      } catch {
        settingsObject[setting.key] = setting.value;
      }
    });
    
    return settingsObject;
  } catch (error) {
    console.error('❌ Error getting settings:', error);
    throw error;
  }
}

// ========================
// Database Connection Test
// ========================
export async function testDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
}

export { prisma };
