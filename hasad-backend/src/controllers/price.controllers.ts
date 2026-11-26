import { Request, Response, NextFunction } from 'express';
import { getPrices } from '../services/price.service';

export async function getPricesController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const state = req.query.state as string | undefined;
        const crop = req.query.crop as string | undefined;

        const prices = await getPrices({ state, crop });

        res.json({
            success: true,
            count: prices.length,
            data: prices,
        });
    } catch (error) {
        next(error);
    }
}