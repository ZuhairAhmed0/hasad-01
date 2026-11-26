import { prisma } from '../config/prisma';

export async function getStatesSummary() {
    const states = await prisma.state.findMany({
        orderBy: {
            nameEn: 'asc',
        },
    });

    const result = await Promise.all(
        states.map(async (state: any) => {
            const [
                activeListings,
                urgentListings,
                pricesCount,
            ] = await Promise.all([
                prisma.cropListing.count({
                    where: {
                        stateCode: state.code,
                        status: 'AVAILABLE',
                    },
                }),

                prisma.cropListing.count({
                    where: {
                        stateCode: state.code,
                        status: 'AVAILABLE',
                        isPerishableUrgent: true,
                    },
                }),

                prisma.marketPrice.count({
                    where: {
                        stateCode: state.code,
                    },
                }),
            ]);

            return {
                ...state,
                statistics: {
                    activeListings,
                    urgentListings,
                    pricesCount,
                },
            };
        }),
    );

    return result;
}