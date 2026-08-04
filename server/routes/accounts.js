const express = require('express');
const router = express.Router();
const Fee = require('../models/Fee');
const Student = require('../models/Student');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { rbac } = require('../middleware/rbac');

// Get dashboard statistics
router.get('/dashboard', auth, rbac.isAccounts, async (req, res) => {
  try {
    const totalFees = await Fee.countDocuments();
    const pendingFees = await Fee.countDocuments({ status: 'pending' });
    const paidFees = await Fee.countDocuments({ status: 'paid' });
    const overdueFees = await Fee.countDocuments({ status: 'overdue' });
    
    const totalAmount = await Fee.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const collectedAmount = await Fee.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$paidAmount' } } }
    ]);
    
    const pendingAmount = await Fee.aggregate([
      { $match: { status: 'pending' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      stats: {
        totalFees,
        pendingFees,
        paidFees,
        overdueFees,
        totalAmount: totalAmount[0]?.total || 0,
        collectedAmount: collectedAmount[0]?.total || 0,
        pendingAmount: pendingAmount[0]?.total || 0
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all students for fee assignment
router.get('/students', auth, rbac.isAccounts, async (req, res) => {
  try {
    const students = await Student.find({})
      .select('studentIdNo name rollNo className branch yearOfStudy feeStatus')
      .sort({ name: 1 });
    
    res.json({ students });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Assign fee to student
router.post('/assign', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { studentId, feeType, amount, description, dueDate } = req.body;
    
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Find the corresponding User to get the login name
    const user = await User.findOne({ role: 'student', name: student.name });
    const studentName = user ? user.name : student.name;
    
    console.log(`Assigning fee to student: ${student.name}, User name: ${studentName}`);
    
    const fee = new Fee({
      studentId: student._id,
      studentName: studentName, // Use User's name for consistency
      studentRollNo: student.rollNo,
      className: student.className,
      branch: student.branch,
      yearOfStudy: student.yearOfStudy,
      feeType,
      amount,
      description,
      dueDate,
      status: 'pending',
      createdBy: req.user._id
    });
    
    await fee.save();
    
    // Update student fee status
    student.feeStatus = 'pending';
    await student.save();
    
    res.json({ message: 'Fee assigned successfully', fee });
  } catch (error) {
    console.error('Assign fee error:', error);
    res.status(500).json({ message: 'Failed to assign fee' });
  }
});

// Bulk assign fee to all students
router.post('/bulk-assign', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { feeType, amount, description, dueDate } = req.body;
    
    console.log('Bulk assign request received:', { feeType, amount, description, dueDate });
    
    const students = await Student.find({});
    console.log(`Found ${students.length} students`);
    
    const fees = [];
    let skippedCount = 0;
    
    for (const student of students) {
      try {
        // Find the corresponding User to get the login name
        const user = await User.findOne({ role: 'student', name: student.name });
        const studentName = user ? user.name : student.name;
        
        console.log(`Processing student: ${student.name}, User name: ${studentName}`);
        
        // Check if fee already exists for this student
        const existingFee = await Fee.findOne({ 
          studentId: student._id, 
          feeType: feeType || 'tuition',
          status: 'pending'
        });
        
        if (!existingFee) {
          const fee = new Fee({
            studentId: student._id,
            studentName: studentName, // Use User's name for consistency
            studentRollNo: student.rollNo,
            className: student.className,
            branch: student.branch,
            yearOfStudy: student.yearOfStudy,
            feeType: feeType || 'tuition',
            amount: amount || 100000,
            description: description || 'Annual tuition fee',
            dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
            status: 'pending',
            createdBy: req.user._id
          });
          
          await fee.save();
          fees.push(fee);
          
          console.log(`Fee assigned to ${studentName}`);
          
          // Update student fee status
          await Student.findByIdAndUpdate(student._id, { feeStatus: 'pending' });
        } else {
          skippedCount++;
          console.log(`Skipped ${studentName} - already has pending fee`);
        }
      } catch (studentError) {
        console.error(`Error assigning fee to student ${student.name}:`, studentError);
      }
    }
    
    console.log(`Bulk assign completed: ${fees.length} fees assigned, ${skippedCount} skipped`);
    
    res.json({ 
      message: `Bulk fee assignment completed. ${fees.length} fees assigned. ${skippedCount} students already had pending fees.`, 
      fees 
    });
  } catch (error) {
    console.error('Bulk assign fee error:', error);
    res.status(500).json({ message: `Failed to bulk assign fees: ${error.message}` });
  }
});

// Get all fees with filters
router.get('/fees', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { status, feeType, page = 1, limit = 20 } = req.query;
    
    let query = {};
    if (status) query.status = status;
    if (feeType) query.feeType = feeType;
    
    const fees = await Fee.find(query)
      .populate('studentId', 'name rollNo')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Fee.countDocuments(query);
    
    res.json({
      fees,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalFees: total
    });
  } catch (error) {
    console.error('Get fees error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Process fee payment
router.post('/pay', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { feeId, paymentMethod, paidAmount, paymentDetails } = req.body;

    const fee = await Fee.findById(feeId);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    if (fee.status === 'paid') {
      return res.status(400).json({ message: 'Fee already paid' });
    }

    // Generate transaction ID
    const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;

    fee.paymentMethod = paymentMethod;
    fee.paidAmount = paidAmount;
    fee.transactionId = transactionId;
    fee.paidAt = new Date();
    fee.paymentDetails = paymentDetails;
    fee.updatedBy = req.user._id;

    if (paidAmount >= fee.amount) {
      fee.status = 'paid';
      fee.paidAmount = fee.amount;
    } else {
      fee.status = 'partial';
    }

    await fee.save();

    // Update student fee status
    const student = await Student.findById(fee.studentId);
    if (student) {
      const allFees = await Fee.find({ studentId: student._id });
      const pendingFees = allFees.filter(f => f.status === 'pending' || f.status === 'partial');
      student.feeStatus = pendingFees.length > 0 ? 'pending' : 'cleared';
      await student.save();
    }

    res.json({ message: 'Payment processed successfully', fee });
  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({ message: 'Payment processing failed' });
  }
});

// Mark fee as paid after verifying receipt
router.post('/mark-paid', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { feeId } = req.body;

    const fee = await Fee.findById(feeId);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }

    if (fee.status === 'paid') {
      return res.status(400).json({ message: 'Fee already paid' });
    }

    if (!fee.receiptUrl) {
      return res.status(400).json({ message: 'No receipt uploaded for this fee' });
    }

    // Generate receipt number
    const receiptNumber = `RCP${Date.now()}${Math.floor(Math.random() * 1000)}`;

    fee.status = 'paid';
    fee.paidAmount = fee.amount;
    fee.receiptNumber = receiptNumber;
    fee.paymentMethod = 'cash';
    fee.paymentDate = new Date();
    fee.verifiedBy = req.user._id;
    fee.verifiedAt = new Date();

    await fee.save();

    // Update student fee status
    const student = await Student.findById(fee.studentId);
    if (student) {
      const allFees = await Fee.find({ studentId: student._id });
      const pendingFees = allFees.filter(f => f.status === 'pending' || f.status === 'partial');
      student.feeStatus = pendingFees.length > 0 ? 'pending' : 'cleared';
      await student.save();
    }

    res.json({ message: 'Fee marked as paid successfully', fee });
  } catch (error) {
    console.error('Mark paid error:', error);
    res.status(500).json({ message: 'Failed to mark fee as paid' });
  }
});

// Get fee details by ID
router.get('/fees/:id', auth, rbac.isAccounts, async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id)
      .populate('studentId', 'name rollNo className branch')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name');
    
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }
    
    res.json({ fee });
  } catch (error) {
    console.error('Get fee error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update fee details
router.put('/fees/:id', auth, rbac.isAccounts, async (req, res) => {
  try {
    const { amount, description, dueDate, status } = req.body;
    
    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }
    
    if (amount) fee.amount = amount;
    if (description) fee.description = description;
    if (dueDate) fee.dueDate = dueDate;
    if (status) fee.status = status;
    fee.updatedBy = req.user._id;
    
    await fee.save();
    
    res.json({ message: 'Fee updated successfully', fee });
  } catch (error) {
    console.error('Update fee error:', error);
    res.status(500).json({ message: 'Failed to update fee' });
  }
});

// Delete fee
router.delete('/fees/:id', auth, rbac.isAccounts, async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ message: 'Fee not found' });
    }
    
    await Fee.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Fee deleted successfully' });
  } catch (error) {
    console.error('Delete fee error:', error);
    res.status(500).json({ message: 'Failed to delete fee' });
  }
});

// Get student fee history
router.get('/students/:studentId/fees', auth, rbac.isAccounts, async (req, res) => {
  try {
    const fees = await Fee.find({ studentId: req.params.studentId })
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .sort({ createdAt: -1 });
    
    res.json({ fees });
  } catch (error) {
    console.error('Get student fees error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
