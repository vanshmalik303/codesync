import { PrismaClient } from '@prisma/client';

// Reuse a single PrismaClient instance across node --watch reloads in development
// so we do not open too many PostgreSQL connections.
const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
