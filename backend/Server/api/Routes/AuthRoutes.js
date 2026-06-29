import express from 'express';
import { loginUser, changePassword, checkAuth, logoutUser, forgotPasswordRequest, verifyOTPAndReset } from '../Controllers/AuthController.js';
import { protectRoute } from '../middleware/authMiddleware.js';

export const router = express.Router();

router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.get('/check', protectRoute, checkAuth);
router.put('/change-password', protectRoute, changePassword);

// ✅ New Recover Validation endpoints
router.post('/forgot-password', forgotPasswordRequest);
router.post('/verify-otp', verifyOTPAndReset);

export default router;