import { Router } from 'express';
import {
    createOfferController,
    getOffersController,
    updateOfferController,
} from '../controllers/offer.controllers';

const router = Router();

router.get('/', getOffersController);
router.post('/:id/offers', createOfferController);
router.patch('/:id', updateOfferController);

export default router;
