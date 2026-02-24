import "dotenv/config";

import { PrismaClient } from "./generated/prisma/client/client";
import { PrismaPg } from "@prisma/adapter-pg";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable: ${name}`);
  return v;
}

const adapter = new PrismaPg({
  connectionString: requireEnv("DATABASE_URL")
});

export const prisma = new PrismaClient({ adapter });

