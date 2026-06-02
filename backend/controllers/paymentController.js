const Razorpay = require('razorpay');
const crypto = require('crypto');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

const PLANS = {
  premium: {
    amount: 99900, // ₹999 in paise
    currency: 'INR',
    credits: 1000,
    name: 'MailForge Premium'
  }
};

// @route POST /api/payments/create-order
const createOrder = async (req, res, next) => {
  try {
    const { plan } = req.body;
    const planDetails = PLANS[plan || 'premium'];
    if (!planDetails) {
      return res.status(400).json({ success: false, message: 'Invalid plan.' });
    }

    const key_id = process.env.RAZORPAY_KEY_ID ? process.env.RAZORPAY_KEY_ID.trim() : '';
    const key_secret = process.env.RAZORPAY_KEY_SECRET ? process.env.RAZORPAY_KEY_SECRET.trim() : '';

    if (!key_id || !key_secret) {
      console.error('RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing in environment');
      return res.status(500).json({ success: false, message: 'Payment system configuration error. Keys missing.' });
    }

    console.log('--- RAZORPAY DEPLOYMENT VERSION: 4.0 (Robust Keys) ---');
    console.log(`DEBUG: Key ID Present: ${!!key_id}, Length: ${key_id.length}`);
    if (key_id) console.log(`DEBUG: Key ID Prefix: ${key_id.substring(0, 8)}`);

    const razorpay = new Razorpay({
      key_id,
      key_secret
    });

    const receiptId = `rcpt_${req.user._id.toString().substring(18)}_${Date.now().toString().substring(8)}`;
    console.log(`DEBUG: Receipt ID: ${receiptId} (Length: ${receiptId.length})`);

    const order = await razorpay.orders.create({
      amount: planDetails.amount,
      currency: planDetails.currency,
      receipt: receiptId,
      notes: {
        userId: req.user._id.toString(),
        plan: plan || 'premium',
        userEmail: req.user.email
      }
    });

    console.log(`DEBUG: Razorpay Order created: ${order.id}`);

    res.status(200).json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        key: key_id, // Use the trimmed key
        planName: planDetails.name,
        userEmail: req.user.email,
        userName: req.user.name
      }
    });
  } catch (error) {
    console.error('CRITICAL ERROR: Razorpay Order Creation Failed!');
    console.error('Error Details:', JSON.stringify(error, null, 2));
    next(error);
  }
};

// @route POST /api/payments/verify
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
    
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Missing payment details.' });
    }

    // Verify signature (critical security check)
    const key_secret = process.env.RAZORPAY_KEY_SECRET ? process.env.RAZORPAY_KEY_SECRET.trim() : '';
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', key_secret)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    const planDetails = PLANS[plan || 'premium'];

    // Check for duplicate payment
    const existing = await Transaction.findOne({ paymentId: razorpay_payment_id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Payment already processed.' });
    }

    // Save transaction
    const transaction = await Transaction.create({
      userId: req.user._id,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      signature: razorpay_signature,
      amount: planDetails.amount / 100,
      plan: plan || 'premium',
      status: 'success'
    });

    // Update user plan & credits
    const user = await User.findById(req.user._id);
    user.plan = plan || 'premium';
    user.credits += planDetails.credits;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified! Premium activated.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        credits: user.credits,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/payments/transactions
const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { transactions } });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, verifyPayment, getTransactions };
