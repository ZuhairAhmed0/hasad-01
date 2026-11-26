import { prisma } from '../config/prisma';

export async function getOffers() {
    return prisma.offer.findMany({
        include: {
            listing: true,
        },
        orderBy: {
            createdAt: 'desc',
        },
    });
}

interface CreateOfferInput {
    buyerName: string;
    buyerPhone: string;
    offeredPrice: number;
    requestedQty: number;
    includesTransport?: boolean;
}

export async function createOffer(
    listingId: string,
    data: CreateOfferInput,
) {
    const listing = await prisma.cropListing.findUnique({
        where: {
            id: listingId,
        },
    });

    if (!listing) {
        throw new Error('LISTING_NOT_FOUND');
    }

    if (listing.status !== 'AVAILABLE') {
        throw new Error('LISTING_NOT_AVAILABLE');
    }

    if (data.requestedQty <= 0) {
        throw new Error('INVALID_QUANTITY');
    }

    if (data.requestedQty > listing.quantity) {
        throw new Error('QUANTITY_EXCEEDS_AVAILABLE');
    }

    return prisma.offer.create({
        data: {
            listingId,
            ...data,
        },
    });
}

interface UpdateOfferInput {
    status: 'ACCEPTED' | 'REJECTED';
}

export async function updateOffer(
    offerId: string,
    data: UpdateOfferInput,
) {
    return prisma.$transaction(async (tx: any) => {
        const offer = await tx.offer.findUnique({
            where: {
                id: offerId,
            },
            include: {
                listing: true,
            },
        });

        if (!offer) {
            throw new Error('OFFER_NOT_FOUND');
        }

        if (offer.status !== 'PENDING') {
            throw new Error('OFFER_ALREADY_PROCESSED');
        }

        if (data.status === 'REJECTED') {
            return tx.offer.update({
                where: {
                    id: offerId,
                },
                data: {
                    status: 'REJECTED',
                },
            });
        }

        const listingUpdate = await tx.cropListing.updateMany({
            where: {
                id: offer.listingId,
                status: 'AVAILABLE',
            },
            data: {
                status: 'SOLD',
            },
        });

        if (listingUpdate.count === 0) {
            throw new Error('LISTING_NOT_AVAILABLE');
        }

        const acceptedOffer = await tx.offer.updateMany({
            where: {
                id: offerId,
                status: 'PENDING',
            },
            data: {
                status: 'ACCEPTED',
            },
        });

        if (acceptedOffer.count === 0) {
            throw new Error('OFFER_ALREADY_PROCESSED');
        }

        await tx.offer.updateMany({
            where: {
                listingId: offer.listingId,
                id: {
                    not: offerId,
                },
                status: 'PENDING',
            },
            data: {
                status: 'REJECTED',
            },
        });

        return tx.offer.findUnique({
            where: {
                id: offerId,
            },
            include: {
                listing: true,
            },
        });
    });
}
