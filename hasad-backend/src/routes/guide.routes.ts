import { Router } from 'express';
import { getGuidesController } from '../controllers/guide.controllers';

const router = Router();

router.get('/', getGuidesController);

export default router;