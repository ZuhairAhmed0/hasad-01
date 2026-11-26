import { prisma } from '../config/prisma';

interface GetPricesParams {
    state?: string;
    crop?: string;
}

export async function getPrices(params: GetPricesParams) {
    const { state, crop } = params;

    return prisma.marketPrice.findMany({
        where: {
            ...(state && {
                stateCode: state,
            }),

            ...(crop && {
                cropName: {
                    contains: crop,
                    mode: 'insensitive',
                },
            }),
        },

        include: {
            state: {
                select: {
                    code: true,
                    nameAr: true,
                    nameEn: true,
                },
            },
        },

        orderBy: {
            updatedAt: 'desc',
        },
    });
}