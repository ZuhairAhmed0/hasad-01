import 'dotenv/config';
import app from './app';
import { prisma } from './config/prisma';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
    try {
        await prisma.$connect();

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

startServer();