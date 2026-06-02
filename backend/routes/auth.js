const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { signup, verifyOTP, resendOTP, login, getMe, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Increased from 10 to 30 for better UX
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' }
});

router.post('/signup', authLimiter, signup);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/resend-otp', authLimiter, resendOTP);
router.post('/login', authLimiter, login);
router.get('/login', (req, res) => res.status(200).json({ message: 'Login GET route is working. Use POST to actually login.' }));
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
