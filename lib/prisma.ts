import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// MySQL-specific Prisma configuration
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    },
    // MySQL-specific error formatting
    errorFormat: 'pretty'
  });

// MySQL connection test
export const testPrismaConnection = async () => {
  try {
    await prisma.$connect();
    console.log('✅ Prisma MySQL connection successful');
    return true;
  } catch (error) {
    console.error('❌ Prisma MySQL connection failed:', error);
    return false;
  }
};

// MySQL database info
export const getDatabaseInfo = async () => {
  try {
    const result = await prisma.$queryRaw`SELECT VERSION() as version, DATABASE() as database_name`;
    return result;
  } catch (error) {
    console.error('Failed to get MySQL database info:', error);
    return null;
  }
};

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
