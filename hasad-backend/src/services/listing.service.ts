import { prisma } from '../config/prisma';

interface GetListingsParams {
    state?: string;
    crop?: string;
    locality?: string;
    urgent?: boolean;
    status?: 'AVAILABLE' | 'SOLD' | 'ALL';
    page?: number;
    limit?: number;
}

export async function getListings(params: GetListingsParams) {
    const {
        state,
        crop,
        locality,
        urgent,
        status = 'AVAILABLE',
        page = 1,
        limit = 10,
    } = params;

    const where = {
        ...(status !== 'ALL' && {
            status,
        }),

        ...(state && {
            stateCode: state,
        }),

        ...(crop && {
            cropName: {
                contains: crop,
                mode: 'insensitive' as const,
            },
        }),

        ...(locality && {
            locality: {
                contains: locality,
                mode: 'insensitive' as const,
            },
        }),

        ...(urgent !== undefined && {
            isPerishableUrgent: urgent,
        }),
    };

    const [listings, total] = await Promise.all([
        prisma.cropListing.findMany({
            where,
            include: {
                state: {
                    select: {
                        nameAr: true,
                        nameEn: true,
                    },
                },
                _count: {
                    select: {
                        offers: true,
                    },
                },
            },
            orderBy: [
                { isPerishableUrgent: 'desc' },
                { createdAt: 'desc' },
            ],
            skip: (page - 1) * limit,
            take: limit,
        }),

        prisma.cropListing.count({ where }),
    ]);

    return {
        listings,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
}

interface CreateListingInput {
    stateCode: string;
    locality: string;
    farmerName: string;
    farmerPhone: string;
    cropName: string;
    quantity: number;
    unit: string;
    askingPrice: number;
    qualityGrade?: 'A' | 'B' | 'C';
    isPerishableUrgent?: boolean;
    harvestDate: string;
    notes?: string;
}

export async function createListing(
    data: CreateListingInput,
) {
    const state = await prisma.state.findUnique({
        where: {
            code: data.stateCode,
        },
    });

    if (!state) {
        throw new Error('STATE_NOT_FOUND');
    }

    const marketPrice = await prisma.marketPrice.findFirst({
        where: {
            stateCode: data.stateCode,
            cropName: data.cropName,
        },
    });

    let priceFeedback = {
        type: 'NO_REFERENCE' as string,
        message: 'مافي سعر مرجعي مسجل للمحصول دا حالياً.',
        differencePercent: null as number | null,
    };

    if (marketPrice) {
        const difference =
            ((data.askingPrice - marketPrice.avgPrice) /
                marketPrice.avgPrice) *
            100;

        const percentage = Math.round(difference);

        if (difference <= -10) {
            priceFeedback = {
                type: 'BELOW_MARKET',
                message: `تنبيه: السعر أقل من متوسط السوق بنسبة ${Math.abs(percentage)}%`,
                differencePercent: percentage,
            };
        } else if (difference >= 10) {
            priceFeedback = {
                type: 'ABOVE_MARKET',
                message: `تنبيه: السعر أعلى من متوسط السوق بنسبة ${percentage}%`,
                differencePercent: percentage,
            };
        } else {
            priceFeedback = {
                type: 'FAIR_PRICE',
                message: 'السعر مناسب ومقارب لمتوسط السوق.',
                differencePercent: percentage,
            };
        }
    }

    const listing = await prisma.cropListing.create({
        data: {
            ...data,
        },
    });

    return {
        ...listing,
        priceFeedback,
        marketReference: marketPrice
            ? {
                averagePrice: marketPrice.avgPrice,
                minPrice: marketPrice.minPrice,
                maxPrice: marketPrice.maxPrice,
                unit: marketPrice.unit,
            }
            : null,
    };
}
