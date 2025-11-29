import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';

// Prisma Client Singleton
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// MongoDB Connection
export const connectMongoDB = async () => {
  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI as string);
      console.log('✅ MongoDB Connected');
    }
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error);
    process.exit(1);
  }
};

// Test Database Connections
export const testConnections = async () => {
  try {
    // Test Prisma
    await prisma.$connect();
    console.log('✅ PostgreSQL (Prisma) Connected');

    // Test MongoDB
    await connectMongoDB();

    return true;
  } catch (error) {
    console.error('❌ Database Connection Failed:', error);
    return false;
  }
};

// Graceful Shutdown
export const disconnectDatabases = async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
  console.log('🔌 Databases Disconnected');
};