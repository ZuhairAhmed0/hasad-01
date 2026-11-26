import { Request, Response, NextFunction } from 'express';
import { getStatesSummary } from '../services/state.service';

export async function getStates(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const states = await getStatesSummary();

        res.status(200).json({
            success: true,
            data: states,
        });
    } catch (error) {
        next(error);
    }
}