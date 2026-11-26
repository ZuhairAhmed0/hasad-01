import {
    Request,
    Response,
    NextFunction,
} from 'express';

export function errorMiddleware(
    error: Error,
    req: Request,
    res: Response,
    next: NextFunction,
) {
    console.error(error);

    if (error instanceof SyntaxError && 'body' in error) {
        res.status(400).json({
            success: false,
            message: 'صيغة JSON المرسلة غير صحيحة',
        });
        return;
    }

    const errors: Record<string, { status: number; message: string }> = {
        STATE_NOT_FOUND: {
            status: 404,
            message: 'الولاية غير موجودة',
        },
        LISTING_NOT_FOUND: {
            status: 404,
            message: 'المحصول غير موجود',
        },
        LISTING_NOT_AVAILABLE: {
            status: 409,
            message: 'هذا المحصول لم يعد متاحاً',
        },
        OFFER_NOT_FOUND: {
            status: 404,
            message: 'عرض الشراء غير موجود',
        },
        OFFER_ALREADY_PROCESSED: {
            status: 409,
            message: 'تمت معالجة هذا العرض مسبقاً',
        },
        INVALID_QUANTITY: {
            status: 400,
            message: 'الكمية المطلوبة غير صحيحة',
        },
        QUANTITY_EXCEEDS_AVAILABLE: {
            status: 400,
            message: 'الكمية المطلوبة أكبر من الكمية المتاحة',
        },
        PHONE_ALREADY_EXISTS: {
            status: 409,
            message: 'رقم الهاتف مسجل مسبقاً',
        },
        INVALID_CREDENTIALS: {
            status: 401,
            message: 'بيانات الدخول غير صحيحة',
        },
        ACCOUNT_DISABLED: {
            status: 403,
            message: 'تم تعطيل هذا الحساب',
        },
        UNAUTHORIZED: {
            status: 401,
            message: 'يرجى تسجيل الدخول للمتابعة',
        },
        INVALID_TOKEN: {
            status: 401,
            message: 'جلسة الدخول غير صالحة أو منتهية',
        },
        FORBIDDEN: {
            status: 403,
            message: 'ليس لديك صلاحية للوصول إلى هذا المورد',
        },
        USER_NOT_FOUND: {
            status: 404,
            message: 'المستخدم غير موجود',
        },
        INVALID_CURRENT_PASSWORD: {
            status: 400,
            message: 'كلمة المرور الحالية غير صحيحة',
        },
    };

    const knownError = errors[error.message];

    res.status(knownError?.status ?? 500).json({
        success: false,
        message: knownError?.message ?? 'حدث خطأ داخلي في السيرفر',
    });
}
