import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      email: 'admin@test.com',
      name: 'Administrator',
      password: adminPassword,
      role: 'admin',
      is_active: true
    }
  });
  console.log('✅ Admin user created:', admin.email);

  // Create test user (johnnckr@gmail.com)
  const userPassword = await bcrypt.hash('password123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'johnnckr@gmail.com' },
    update: {},
    create: {
      email: 'johnnckr@gmail.com',
      name: 'John Test User',
      password: userPassword,
      role: 'student',
      is_active: true
    }
  });
  console.log('✅ Test user created:', user.email);

  // Create some basic settings
  const settings = [
    { key: 'site_name', value: 'Course Platform', type: 'string' },
    { key: 'site_description', value: 'Online Learning Platform', type: 'string' },
    { key: 'currency', value: 'LAK', type: 'string' },
    { key: 'exchange_rate', value: '2800', type: 'number' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting
    });
  }
  console.log('✅ Basic settings created');

  // Create sample products
  const products = [
    {
      name: 'Sample Product 1',
      description: 'This is a sample product for testing',
      price: 50000,
      category: 'Electronics',
      stock_quantity: 10,
      is_active: true
    },
    {
      name: 'Sample Product 2', 
      description: 'Another sample product',
      price: 75000,
      category: 'Books',
      stock_quantity: 5,
      is_active: true
    }
  ];

  for (const product of products) {
    await prisma.product.create({
      data: product
    });
  }
  console.log('✅ Sample products created');

  // Note: Course creation removed - use admin panel to create real courses

  console.log('🎉 Seed completed!');
  console.log('');
  console.log('📧 Login credentials:');
  console.log('Admin: admin@test.com / admin123');
  console.log('User: johnnckr@gmail.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });