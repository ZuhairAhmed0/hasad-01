import { Router } from 'express';
import {
    changePasswordController,
    getMeController,
    loginController,
    logoutController,
    registerController,
    updateProfileController,
} from '../controllers/auth.controllers';
import { authenticate } from '../middlewares/auth.middleware';
import {
    changePasswordSchema,
    loginSchema,
    registerSchema,
    updateProfileSchema,
    validateBody,
} from '../middlewares/validate.middleware';

const router = Router();

router.post('/register', validateBody(registerSchema), registerController);
router.post('/login', validateBody(loginSchema), loginController);
router.post('/logout', logoutController);
router.get('/me', authenticate, getMeController);
router.patch(
    '/profile',
    authenticate,
    validateBody(updateProfileSchema),
    updateProfileController,
);
router.patch(
    '/change-password',
    authenticate,
    validateBody(changePasswordSchema),
    changePasswordController,
);

export default router;
