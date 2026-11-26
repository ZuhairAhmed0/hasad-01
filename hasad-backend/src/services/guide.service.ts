import { prisma } from '../config/prisma';

interface GetGuidesParams {
    state?: string;
    crop?: string;
}

export async function getGuides(params: GetGuidesParams) {
    const { state, crop } = params;

    return prisma.seasonalGuide.findMany({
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
                    farmingSystem: true,
                },
            },
        },

        orderBy: {
            cropName: 'asc',
        },
    });
}