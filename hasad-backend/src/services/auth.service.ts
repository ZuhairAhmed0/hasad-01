import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import {
    ChangePasswordInput,
    LoginInput,
    RegisterInput,
    UpdateProfileInput,
} from '../middlewares/validate.middleware';

export interface AuthTokenPayload {
    sub: string;
    role: UserRole;
}

const SALT_ROUNDS = 12;

const USER_SAFE_SELECT = {
    id: true,
    name: true,
    phone: true,
    role: true,
    stateCode: true,
    locality: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
    state: {
        select: {
            code: true,
            nameAr: true,
            nameEn: true,
        },
    },
} as const;

function getJwtSecret(): string {
    return process.env.JWT_SECRET || 'mawsimi_dev_jwt_secret_change_in_production_2026';
}

function getJwtExpiresIn(): SignOptions['expiresIn'] {
    const raw = process.env.JWT_EXPIRES_IN?.trim();
    if (!raw) {
        return '7d';
    }
    if (/^\d+$/.test(raw)) {
        return `${raw}d` as SignOptions['expiresIn'];
    }
    return raw as SignOptions['expiresIn'];
}

export function signAccessToken(user: { id: string; role: UserRole }): string {
    const payload: AuthTokenPayload = {
        sub: user.id,
        role: user.role,
    };

    return jwt.sign(payload, getJwtSecret(), {
        expiresIn: getJwtExpiresIn(),
    });
}

export function verifyAccessToken(token: string): AuthTokenPayload {
    try {
        const decoded = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
        if (typeof decoded.sub !== 'string' || typeof decoded.role !== 'string') {
            throw new Error('INVALID_TOKEN');
        }
        return {
            sub: decoded.sub,
            role: decoded.role as UserRole,
        };
    } catch {
        throw new Error('INVALID_TOKEN');
    }
}

export async function registerUser(data: RegisterInput) {
    const phone = data.phone.trim();

    const existingPhone = await prisma.user.findUnique({
        where: { phone },
        select: { id: true },
    });

    if (existingPhone) {
        throw new Error('PHONE_ALREADY_EXISTS');
    }

    if (data.stateCode) {
        const state = await prisma.state.findUnique({
            where: { code: data.stateCode },
            select: { code: true },
        });
        if (!state) {
            throw new Error('STATE_NOT_FOUND');
        }
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    try {
        const user = await prisma.user.create({
            data: {
                name: data.name,
                phone,
                passwordHash,
                role: data.role ?? 'FARMER',
                stateCode: data.stateCode ?? null,
                locality: data.locality ?? null,
            },
            select: USER_SAFE_SELECT,
        });

        const token = signAccessToken(user);

        return { user, token };
    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
        ) {
            throw new Error('PHONE_ALREADY_EXISTS');
        }
        throw error;
    }
}

export async function loginUser(data: LoginInput) {
    const phone = data.phone.trim();

    const userRecord = await prisma.user.findUnique({
        where: { phone },
        select: {
            ...USER_SAFE_SELECT,
            passwordHash: true,
        },
    });

    if (!userRecord) {
        throw new Error('INVALID_CREDENTIALS');
    }

    const isPasswordValid = await bcrypt.compare(
        data.password,
        userRecord.passwordHash,
    );

    if (!isPasswordValid) {
        throw new Error('INVALID_CREDENTIALS');
    }

    if (!userRecord.isActive) {
        throw new Error('ACCOUNT_DISABLED');
    }

    const { passwordHash: _, ...user } = userRecord;
    const token = signAccessToken(user);

    return { user, token };
}

export async function getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: USER_SAFE_SELECT,
    });

    if (!user) {
        throw new Error('USER_NOT_FOUND');
    }

    if (!user.isActive) {
        throw new Error('ACCOUNT_DISABLED');
    }

    return user;
}

export async function updateUserProfile(
    userId: string,
    data: UpdateProfileInput,
) {
    const current = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            phone: true,
            isActive: true,
        },
    });

    if (!current) {
        throw new Error('USER_NOT_FOUND');
    }

    if (!current.isActive) {
        throw new Error('ACCOUNT_DISABLED');
    }

    const nextPhone =
        data.phone !== undefined ? data.phone.trim() : current.phone;

    if (data.phone && nextPhone !== current.phone) {
        const existingPhone = await prisma.user.findUnique({
            where: { phone: nextPhone },
            select: { id: true },
        });
        if (existingPhone && existingPhone.id !== userId) {
            throw new Error('PHONE_ALREADY_EXISTS');
        }
    }

    if (data.stateCode) {
        const state = await prisma.state.findUnique({
            where: { code: data.stateCode },
            select: { code: true },
        });
        if (!state) {
            throw new Error('STATE_NOT_FOUND');
        }
    }

    return prisma.user.update({
        where: { id: userId },
        data: {
            ...(data.name !== undefined && { name: data.name }),
            ...(data.phone !== undefined && { phone: nextPhone }),
            ...(data.role !== undefined && { role: data.role }),
            ...(data.stateCode !== undefined && { stateCode: data.stateCode }),
            ...(data.locality !== undefined && { locality: data.locality }),
        },
        select: USER_SAFE_SELECT,
    });
}

export async function changeUserPassword(
    userId: string,
    data: ChangePasswordInput,
) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            passwordHash: true,
            isActive: true,
        },
    });

    if (!user) {
        throw new Error('USER_NOT_FOUND');
    }

    if (!user.isActive) {
        throw new Error('ACCOUNT_DISABLED');
    }

    const isCurrentValid = await bcrypt.compare(
        data.currentPassword,
        user.passwordHash,
    );

    if (!isCurrentValid) {
        throw new Error('INVALID_CURRENT_PASSWORD');
    }

    const newPasswordHash = await bcrypt.hash(data.newPassword, SALT_ROUNDS);

    await prisma.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
    });
}
