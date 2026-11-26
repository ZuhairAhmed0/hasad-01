import { NextFunction, Request, Response } from "express";
import { createOffer, getOffers, updateOffer } from "../services/offer.service";
import { createOfferSchema, updateOfferSchema } from "../middlewares/validate.middleware";

export async function getOffersController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const offers = await getOffers();

        res.status(200).json({
            success: true,
            count: offers.length,
            data: offers,
        });
    } catch (error) {
        next(error);
    }
}

export async function createOfferController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const normalizedBody =
            req.body && typeof req.body === 'object'
                ? {
                      ...req.body,
                      requestedQty:
                          req.body.requestedQty ?? req.body.quantity,
                  }
                : req.body;

        const validation = createOfferSchema.safeParse(normalizedBody);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'بيانات عرض الشراء غير صحيحة',
                errors: validation.error.flatten(),
            });
        }

        const offer = await createOffer(
            req.params.id as string,
            validation.data,
        );

        res.status(201).json({
            success: true,
            message: 'تم إرسال عرض الشراء بنجاح',
            data: offer,
        });
    } catch (error) {
        next(error);
    }
}

export async function updateOfferController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const validation = updateOfferSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: 'حالة العرض غير صحيحة',
                errors: validation.error.flatten(),
            });
        }

        const offer = await updateOffer(
            req.params.id as string,
            validation.data,
        );

        res.json({
            success: true,
            message: 'تم تحديث حالة العرض بنجاح',
            data: offer,
        });
    } catch (error) {
        next(error);
    }
}
