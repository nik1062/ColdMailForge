const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { generateEmail, generateFollowUp, getHistory, deleteEmail, getEmailById } = require('../controllers/emailController');
const { protect } = require('../middleware/auth');

const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many generation requests, please slow down.' }
});

router.use(protect);
router.post('/generate', generateLimiter, generateEmail);
router.post('/generate-followup', generateLimiter, generateFollowUp);
router.get('/history', getHistory);
router.get('/history/:id', getEmailById);
router.delete('/history/:id', deleteEmail);

module.exports = router;
