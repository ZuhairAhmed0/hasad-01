import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prisma/client';
import { verifyAccessToken } from '../services/auth.service';

export interface AuthenticatedUser {
    id: string;
    role: UserRole;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser;
        }
    }
}

function extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const bearerToken = authHeader.slice(7).trim();
        if (bearerToken) {
            return bearerToken;
        }
    }

    const cookieToken = req.cookies?.token;
    if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
        return cookieToken.trim();
    }

    return null;
}

export function authenticate(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const token = extractToken(req);
        if (!token) {
            throw new Error('UNAUTHORIZED');
        }

        const payload = verifyAccessToken(token);
        req.user = {
            id: payload.sub,
            role: payload.role,
        };

        next();
    } catch (error) {
        next(error);
    }
}

export function optionalAuthenticate(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const token = extractToken(req);
    if (!token) {
        next();
        return;
    }

    try {
        const payload = verifyAccessToken(token);
        req.user = {
            id: payload.sub,
            role: payload.role,
        };
    } catch {
        req.user = undefined;
    }

    next();
}

export function authorizeRoles(...roles: UserRole[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            next(new Error('UNAUTHORIZED'));
            return;
        }

        if (!roles.includes(req.user.role)) {
            next(new Error('FORBIDDEN'));
            return;
        }

        next();
    };
}
