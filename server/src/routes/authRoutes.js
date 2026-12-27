import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireLogin } from '../middleware/requireLogin.js';

const router = Router();

router.get('/me', requireLogin, authController.getCurrentUser);
router.post('/guest', authController.logInAsGuest);
router.post('/logout', requireLogin, authController.logOut);
router.get('/:provider(google|github)/login', authController.startLogin);
router.get('/:provider(google|github)/callback', authController.finishLogin);

export default router;
