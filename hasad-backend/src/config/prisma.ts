import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

function normalizeConnectionString(rawUrl: string): string {
    try {
        const parsed = new URL(rawUrl);
        const sslMode = parsed.searchParams.get('sslmode');
        if (
            sslMode &&
            ['prefer', 'require', 'verify-ca'].includes(sslMode) &&
            !parsed.searchParams.has('uselibpqcompat')
        ) {
            parsed.searchParams.set('sslmode', 'verify-full');
        }
        return parsed.toString();
    } catch {
        return rawUrl;
    }
}

function createPrismaClient() {
    const rawConnectionString = process.env.DATABASE_URL;
    if (!rawConnectionString) {
        throw new Error('DATABASE_URL environment variable is not set');
    }

    const connectionString = normalizeConnectionString(rawConnectionString);
    const adapter = new PrismaPg({
        connectionString,
        connectionTimeoutMillis: 15000,
    });

    return new PrismaClient({
        adapter,
        log: ['error', 'warn'],
        transactionOptions: {
            maxWait: 15000,
            timeout: 30000,
        },
    });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}