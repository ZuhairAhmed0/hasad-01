import { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

export const stateCodeSchema = z.enum(['gedaref', 'gezira']);

export const qualityGradeSchema = z.enum(['A', 'B', 'C']);

export const offerDecisionSchema = z.enum(['ACCEPTED', 'REJECTED']);

export const userRoleSchema = z.enum(['FARMER', 'BUYER', 'TRADER', 'ADMIN']);

export const publicUserRoleSchema = z.enum(['FARMER', 'BUYER', 'TRADER']);

const booleanQuerySchema = z.union([
    z.boolean(),
    z.enum(['true', 'false']).transform((val) => val === 'true'),
]);

export const idParamSchema = z.object({
    id: z.string().uuid(),
});

export const registerSchema = z.object({
    name: z.string().trim().min(2).max(150),
    phone: z.string().trim().min(9).max(20),
    password: z.string().min(6).max(128),
    role: publicUserRoleSchema.default('FARMER'),
    stateCode: stateCodeSchema.optional(),
    locality: z.string().trim().min(2).max(100).optional(),
});

export const loginSchema = z.object({
    phone: z.string().trim().min(9).max(20),
    password: z.string().min(1).max(128),
});

export const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(150).optional(),
    phone: z.string().trim().min(9).max(20).optional(),
    role: publicUserRoleSchema.optional(),
    stateCode: stateCodeSchema.nullable().optional(),
    locality: z.string().trim().min(2).max(100).nullable().optional(),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(6).max(128),
});

export const createListingSchema = z.object({
    stateCode: stateCodeSchema,
    locality: z.string().trim().min(2).max(100),
    farmerName: z.string().trim().min(3).max(150),
    farmerPhone: z.string().trim().min(9).max(20),
    cropName: z.string().trim().min(2).max(100),
    quantity: z.number().int().positive(),
    unit: z.string().trim().min(1).max(50),
    askingPrice: z.number().int().positive(),
    qualityGrade: qualityGradeSchema.default('A'),
    isPerishableUrgent: z.boolean().default(false),
    harvestDate: z.string().date(),
    notes: z.string().trim().max(1000).optional(),
});

export const getListingsQuerySchema = z.object({
    state: stateCodeSchema.optional(),
    crop: z.string().trim().min(1).max(100).optional(),
    locality: z.string().trim().min(1).max(100).optional(),
    urgent: booleanQuerySchema.optional(),
    status: z.enum(['AVAILABLE', 'SOLD', 'ALL']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const createOfferSchema = z.object({
    buyerName: z.string().trim().min(3).max(150),
    buyerPhone: z.string().trim().min(9).max(20),
    offeredPrice: z.number().int().positive(),
    requestedQty: z.number().int().positive(),
    includesTransport: z.boolean().default(false),
});

export const updateOfferSchema = z.object({
    status: offerDecisionSchema,
});

export const getPricesQuerySchema = z.object({
    state: stateCodeSchema.optional(),
    crop: z.string().trim().min(1).max(100).optional(),
});

export const getGuidesQuerySchema = z.object({
    state: stateCodeSchema.optional(),
    crop: z.string().trim().min(1).max(100).optional(),
});

export type IdParam = z.infer<typeof idParamSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateListingInput = z.infer<typeof createListingSchema>;
export type GetListingsQuery = z.infer<typeof getListingsQuerySchema>;
export type CreateOfferInput = z.infer<typeof createOfferSchema>;
export type UpdateOfferInput = z.infer<typeof updateOfferSchema>;
export type GetPricesQuery = z.infer<typeof getPricesQuerySchema>;
export type GetGuidesQuery = z.infer<typeof getGuidesQuerySchema>;

type RequestTarget = 'body' | 'query' | 'params';

interface RequestSchemas {
    body?: z.ZodType;
    query?: z.ZodType;
    params?: z.ZodType;
}

function isZodSchema(value: z.ZodType | RequestSchemas): value is z.ZodType {
    return typeof (value as z.ZodType).safeParse === 'function';
}

function assignParsedValue(req: Request, target: RequestTarget, data: unknown) {
    if (target === 'query') {
        Object.defineProperty(req, 'query', {
            value: data,
            writable: true,
            enumerable: true,
            configurable: true,
        });
        return;
    }

    if (target === 'params') {
        req.params = data as Request['params'];
        return;
    }

    req.body = data;
}

export function validate(schema: z.ZodType, target?: RequestTarget): RequestHandler;
export function validate(schemas: RequestSchemas): RequestHandler;
export function validate(
    schemaOrSchemas: z.ZodType | RequestSchemas,
    target: RequestTarget = 'body',
): RequestHandler {
    const schemas: RequestSchemas = isZodSchema(schemaOrSchemas)
        ? { [target]: schemaOrSchemas }
        : schemaOrSchemas;

    return (req: Request, res: Response, next: NextFunction) => {
        const validationErrors: Array<{
            target: RequestTarget;
            field: string;
            message: string;
        }> = [];

        const targets: RequestTarget[] = ['params', 'query', 'body'];

        for (const key of targets) {
            const currentSchema = schemas[key];
            if (!currentSchema) {
                continue;
            }

            const result = currentSchema.safeParse(req[key]);
            if (!result.success) {
                for (const issue of result.error.issues) {
                    validationErrors.push({
                        target: key,
                        field: issue.path.join('.'),
                        message: issue.message,
                    });
                }
            } else {
                assignParsedValue(req, key, result.data);
            }
        }

        if (validationErrors.length > 0) {
            res.status(400).json({
                success: false,
                message: 'بيانات الطلب غير صحيحة',
                errors: validationErrors,
            });
            return;
        }

        next();
    };
}

export function validateBody(schema: z.ZodType): RequestHandler {
    return validate(schema, 'body');
}

export function validateQuery(schema: z.ZodType): RequestHandler {
    return validate(schema, 'query');
}

export function validateParams(schema: z.ZodType): RequestHandler {
    return validate(schema, 'params');
}
