import { Router } from 'express';
import {
    createListingController,
    getListingsController,
} from '../controllers/listing.controller';
import { createOfferController } from '../controllers/offer.controllers';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', getListingsController);
router.post('/', authenticate, createListingController);
router.post('/:id/offers', authenticate, createOfferController);

export default router;
