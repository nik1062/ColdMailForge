const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const { getStats, getUsers, getUserDetail, updateUser, getEmailLogs, getTransactions } = require('../controllers/adminController');

router.use(protect, adminOnly);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/users/:id', getUserDetail);
router.put('/users/:id', updateUser);
router.get('/emails', getEmailLogs);
router.get('/transactions', getTransactions);

module.exports = router;
