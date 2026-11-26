import { NextFunction, Request, Response } from "express";
import { createListing, getListings } from "../services/listing.service";
import {
    createListingSchema,
    getListingsQuerySchema,
} from "../middlewares/validate.middleware";

export async function createListingController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        console.log(req.body)
        const validation = createListingSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'بيانات الإدخال غير صحيحة',
                errors: validation.error.flatten(),
            });
        }

        const listing = await createListing(validation.data);

        res.status(201).json({
            success: true,
            message: 'تم إضافة المحصول بنجاح',
            data: listing,
        });
    } catch (error) {
        next(error);
    }
}

export async function getListingsController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const validation = getListingsQuerySchema.safeParse(req.query);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'معاملات البحث غير صحيحة',
                errors: validation.error.flatten(),
            });
        }

        const listings = await getListings(validation.data);

        res.status(200).json({
            success: true,
            message: 'تم جلب بيانات العروض بنجاح',
            data: listings,
        });
    } catch (error) {
        next(error);
    }
}
