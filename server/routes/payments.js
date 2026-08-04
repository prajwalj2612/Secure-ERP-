const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const Fee = require('../models/Fee');
const Student = require('../models/Student');
const blockchain = require('../services/blockchain');
const enhancedSecurity = require('../services/enhancedSecurity');

// Initialize Razorpay with your credentials
// These should be in environment variables in production
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_your_key_id',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'your_key_secret'
});

// AI Fraud Detection Service
class FraudDetectionService {
  detectAnomalies(paymentData) {
    const anomalies = [];
    const riskScore = 0;
    
    // Check 1: Unusually large amount
    if (paymentData.amount > 500000) {
      anomalies.push({
        type: 'HIGH_AMOUNT',
        severity: 'HIGH',
        message: 'Payment amount exceeds threshold',
        value: paymentData.amount
      });
      riskScore += 30;
    }
    
    // Check 2: Multiple payments in short time
    if (paymentData.recentPaymentCount > 5) {
      anomalies.push({
        type: 'RAPID_PAYMENTS',
        severity: 'MEDIUM',
        message: 'Multiple payments detected in short time',
        value: paymentData.recentPaymentCount
      });
      riskScore += 20;
    }
    
    // Check 3: Unusual payment time (late night)
    const hour = new Date().getHours();
    if (hour < 6 || hour > 23) {
      anomalies.push({
        type: 'UNUSUAL_TIME',
        severity: 'LOW',
        message: 'Payment at unusual time',
        value: hour
      });
      riskScore += 10;
    }
    
    // Check 4: IP address mismatch (if available)
    if (paymentData.ipAddress && paymentData.previousIP && 
        paymentData.ipAddress !== paymentData.previousIP) {
      anomalies.push({
        type: 'IP_MISMATCH',
        severity: 'MEDIUM',
        message: 'Payment from different IP address',
        value: paymentData.ipAddress
      });
      riskScore += 25;
    }
    
    return {
      anomalies,
      riskScore,
      isSuspicious: riskScore > 50,
      recommendation: riskScore > 50 ? 'Manual review required' : 'Payment can proceed'
    };
  }
}

const fraudDetection = new FraudDetectionService();

// Create payment order with blockchain smart contract
router.post('/create-order', async (req, res) => {
  try {
    const { feeId, amount } = req.body;

    // Get fee details
    const fee = await Fee.findById(feeId);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    if (fee.status === 'paid') {
      return res.status(400).json({ message: 'Fee already paid' });
    }

    // Create blockchain smart contract for fee payment
    const student = await Student.findById(fee.studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const contractTx = blockchain.createFeeContract(
      student.studentIdNo,
      amount,
      fee.dueDate,
      fee.installmentPlan || false
    );

    // Create Razorpay order
    const options = {
      amount: amount * 100, // Razorpay expects amount in paise (multiply by 100)
      currency: 'INR',
      receipt: `fee_${feeId}_${Date.now()}`,
      notes: {
        feeId: feeId,
        studentId: fee.student,
        blockchainTxId: contractTx
      }
    };

    const order = await razorpay.orders.create(options);

    // Update fee with blockchain contract
    fee.blockchainTxId = contractTx;
    fee.smartContractStatus = 'active';
    await fee.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_your_key_id',
      blockchainTxId: contractTx,
      smartContractCreated: true
    });
  } catch (error) {
    console.error('Error creating payment order:', error);
    res.status(500).json({ message: 'Failed to create payment order' });
  }
});

// Verify payment with AI fraud detection and blockchain
router.post('/verify-payment', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      feeId
    } = req.body;

    // Verify payment signature
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'your_key_secret')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    // Get fee details for fraud detection
    const fee = await Fee.findById(feeId);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    // AI Fraud Detection
    const paymentData = {
      amount: fee.amount,
      recentPaymentCount: await getRecentPaymentCount(fee.student),
      ipAddress: req.ip,
      previousIP: await getPreviousPaymentIP(fee.student)
    };

    const fraudAnalysis = fraudDetection.detectAnomalies(paymentData);

    // Log fraud detection on blockchain if suspicious
    if (fraudAnalysis.isSuspicious) {
      blockchain.recordAnomaly({
        type: 'PAYMENT_FRAUD_SUSPICION',
        paymentId: razorpay_payment_id,
        feeId,
        studentId: fee.student,
        anomalies: fraudAnalysis.anomalies,
        riskScore: fraudAnalysis.riskScore
      }, 'HIGH', 'AI_FRAUD_DETECTION');

      // Still process payment but flag for review
      console.warn('Suspicious payment detected:', fraudAnalysis);
    }

    // Update fee status
    fee.status = 'paid';
    fee.paymentMethod = 'Online (Razorpay)';
    fee.paidAmount = fee.amount;
    fee.paymentDate = new Date();
    fee.receiptNumber = `RZP_${razorpay_payment_id}`;
    fee.razorpayPaymentId = razorpay_payment_id;
    fee.razorpayOrderId = razorpay_order_id;
    fee.fraudAnalysis = fraudAnalysis;
    fee.requiresReview = fraudAnalysis.isSuspicious;

    // Process blockchain smart contract payment
    if (fee.blockchainTxId) {
      const student = await Student.findById(fee.student);
      blockchain.processFeePayment(
        student.studentIdNo,
        fee.amount,
        'Razorpay'
      );
      fee.smartContractStatus = 'fulfilled';
    }

    await fee.save();

    res.json({ 
      message: 'Payment verified successfully', 
      fee,
      fraudAnalysis,
      requiresManualReview: fraudAnalysis.isSuspicious
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ message: 'Failed to verify payment' });
  }
});

// Helper functions for fraud detection
async function getRecentPaymentCount(studentId) {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const count = await Fee.countDocuments({
      student: studentId,
      paymentDate: { $gte: oneHourAgo }
    });
    return count;
  } catch (error) {
    return 0;
  }
}

async function getPreviousPaymentIP(studentId) {
  try {
    const recentPayment = await Fee.findOne({
      student: studentId,
      paymentDate: { $exists: true }
    }).sort({ paymentDate: -1 });
    return recentPayment?.paymentIP || null;
  } catch (error) {
    return null;
  }
}

// Get payment status
router.get('/status/:feeId', async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.feeId);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    res.json({
      status: fee.status,
      paymentMethod: fee.paymentMethod,
      paidAmount: fee.paidAmount,
      paymentDate: fee.paymentDate,
      receiptNumber: fee.receiptNumber
    });
  } catch (error) {
    console.error('Error getting payment status:', error);
    res.status(500).json({ message: 'Failed to get payment status' });
  }
});

module.exports = router;
