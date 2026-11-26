import { NextFunction, Request, Response } from "express";
import { getGuides } from "../services/guide.service";

export async function getGuidesController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const state = req.query.state as string | undefined;
        const crop = req.query.crop as string | undefined;

        const guides = await getGuides({ state, crop });

        res.json({
            success: true,
            count: guides.length,
            data: guides,
        });
    } catch (error) {
        next(error);
    }
}