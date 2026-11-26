import { Router } from 'express';
import { getPricesController } from '../controllers/price.controllers';

const router = Router();

router.get('/', getPricesController);

export default router;