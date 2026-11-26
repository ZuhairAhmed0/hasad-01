import { CookieOptions, NextFunction, Request, Response } from 'express';
import {
    changeUserPassword,
    getCurrentUser,
    loginUser,
    registerUser,
    updateUserProfile,
} from '../services/auth.service';
import {
    ChangePasswordInput,
    LoginInput,
    RegisterInput,
    UpdateProfileInput,
} from '../middlewares/validate.middleware';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieBaseOptions(): CookieOptions {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        path: '/',
    };
}

function getAuthCookieOptions(): CookieOptions {
    return {
        ...getAuthCookieBaseOptions(),
        maxAge: SEVEN_DAYS_MS,
    };
}

export async function registerController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const result = await registerUser(req.body as RegisterInput);

        res.cookie('token', result.token, getAuthCookieOptions());

        res.status(201).json({
            success: true,
            message: 'تم إنشاء الحساب بنجاح',
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function loginController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const result = await loginUser(req.body as LoginInput);

        res.cookie('token', result.token, getAuthCookieOptions());

        res.status(200).json({
            success: true,
            message: 'تم تسجيل الدخول بنجاح',
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function logoutController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        res.clearCookie('token', getAuthCookieBaseOptions());

        res.status(200).json({
            success: true,
            message: 'تم تسجيل الخروج بنجاح',
        });
    } catch (error) {
        next(error);
    }
}

export async function getMeController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        if (!req.user) {
            throw new Error('UNAUTHORIZED');
        }

        const user = await getCurrentUser(req.user.id);

        res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        next(error);
    }
}

export async function updateProfileController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        if (!req.user) {
            throw new Error('UNAUTHORIZED');
        }

        const user = await updateUserProfile(
            req.user.id,
            req.body as UpdateProfileInput,
        );

        res.status(200).json({
            success: true,
            message: 'تم تحديث الملف الشخصي بنجاح',
            data: user,
        });
    } catch (error) {
        next(error);
    }
}

export async function changePasswordController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        if (!req.user) {
            throw new Error('UNAUTHORIZED');
        }

        await changeUserPassword(
            req.user.id,
            req.body as ChangePasswordInput,
        );

        res.status(200).json({
            success: true,
            message: 'تم تغيير كلمة المرور بنجاح',
        });
    } catch (error) {
        next(error);
    }
}
