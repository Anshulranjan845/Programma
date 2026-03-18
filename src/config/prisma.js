import pkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "./index.js";
const { PrismaClient } = pkg;
const connectionString = config.DATABASE_URL;

const globalForPrisma = global;

if (!globalForPrisma.prisma) {
  const adapter = new PrismaPg({ connectionString });

  globalForPrisma.prisma = new PrismaClient({
    adapter,
    log: ["query", "info", "warn", "error"],
  });
}

const prisma = globalForPrisma.prisma;

export { prisma };
