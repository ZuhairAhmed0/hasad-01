import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.routes';
import stateRoutes from './routes/state.routes';
import priceRoutes from './routes/price.routes';
import listingRoutes from './routes/listing.routes';
import offerRoutes from './routes/offer.routes';
import guideRoutes from './routes/guide.routes';

import { prisma } from './config/prisma';
import { errorMiddleware } from './middlewares/error.middleware';

const app = express();
app.set('trust proxy', 1);

app.use(cors({ origin: true, credentials: true }));
app.use(
    express.json({
        type: (req) => {
            const contentType = req.headers['content-type']?.toLowerCase() ?? '';
            if (!contentType) {
                return true;
            }
            return (
                contentType.includes('application/json') ||
                contentType.includes('+json') ||
                contentType.startsWith('text/plain')
            );
        },
    }),
);
app.use(express.urlencoded({ extended: true }));
app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
        const keys = Object.keys(req.body);
        if (keys.length === 1 && req.body[keys[0]] === '') {
            const candidate = keys[0].trim();
            if (candidate.startsWith('{') && candidate.endsWith('}')) {
                try {
                    req.body = JSON.parse(candidate);
                } catch {
                    req.body = req.body;
                }
            }
        }
    }
    next();
});
app.use(cookieParser());

app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});

app.get('/health/db', async (req, res, next) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
        next(error);
    }
});

app.use('/api/auth', authRoutes);
app.use('/api/states', stateRoutes);
app.use('/api/prices', priceRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/guides', guideRoutes);

app.use(errorMiddleware);

export default app;
