const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");

const Fee  = require("../models/Fee");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

// ─── Role guard built inline (your middleware has no requireRole) ─────────────
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied" });
  }
  next();
};

// ─── Multer — receipt uploads ─────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/receipts/"),
  filename:    (req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /jpeg|jpg|png|pdf/.test(
      path.extname(file.originalname).toLowerCase()
    );
    ok ? cb(null, true) : cb(new Error("Only images and PDFs allowed"));
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /fees  — Only Admin and Accounts can see ALL fees
// ─────────────────────────────────────────────────────────────────────────────
router.get("/", auth, rbac.canAccessFees, async (req, res) => {
  try {
    const fees = await Fee.find().sort({ createdAt: -1 });
    res.json(fees);
  } catch {
    res.status(500).json({ message: "Failed to load fees" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /fees/department/:dept  — Faculty sees only their department's fees
// ─────────────────────────────────────────────────────────────────────────────
router.get("/department/:dept", auth, rbac.isFaculty, async (req, res) => {
  try {
    const dept = decodeURIComponent(req.params.dept);
    if (req.user.department && req.user.department !== dept) {
      return res.status(403).json({ message: "Access denied to other departments" });
    }
    const fees = await Fee.find({ branch: dept }).sort({ createdAt: -1 });
    res.json(fees);
  } catch {
    res.status(500).json({ message: "Failed to load fees" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /fees/student/:name  — Student sees only their own fees
// ─────────────────────────────────────────────────────────────────────────────
router.get("/student/:name", auth, async (req, res) => {
  try {
    const name = decodeURIComponent(req.params.name);
    console.log('Fetching fees for student:', name);
    console.log('User from token:', req.user.name, req.user._id, req.user.role);

    // Students can only access their own fees
    if (req.user.role === 'student' && req.user.name !== name) {
      console.log('Access denied: Student trying to access another student\'s fees');
      return res.status(403).json({ message: 'Access denied: Can only access your own fees' });
    }

    // First try to find the student by name to get their ID
    const Student = require('../models/Student');
    const student = await Student.findOne({ name });

    console.log('Student found by name:', student ? student.name : 'NOT FOUND', student ? student._id : 'N/A');

    let fees = [];

    if (student) {
      // Try to find fees by student ID first (most reliable)
      fees = await Fee.find({ studentId: student._id });
      console.log(`Found ${fees.length} fees by student ID for ${name}`);
    }

    // If no fees found by ID, try by studentName (fallback for old records)
    if (fees.length === 0) {
      fees = await Fee.find({
        studentName: {
          $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        }
      });
      console.log(`Found ${fees.length} fees by student name for ${name}`);
    }

    // Also try to find fees by the User's name directly
    if (fees.length === 0 && req.user.name) {
      fees = await Fee.find({
        studentName: {
          $regex: new RegExp(`^${req.user.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        }
      });
      console.log(`Found ${fees.length} fees by user name for ${req.user.name}`);
    }

    console.log(`Total fees for student ${name}: ${fees.length}`);
    if (fees.length > 0) {
      console.log('Fee details:', fees.map(f => ({ id: f._id, studentName: f.studentName, amount: f.amount, status: f.status })));
    }
    res.json(fees);
  } catch (error) {
    console.error('Error loading fees:', error);
    res.status(500).json({ message: "Failed to load fees" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /fees  — Only Admin and Accounts can assign fees
// ─────────────────────────────────────────────────────────────────────────────
router.post("/", auth, rbac.canAccessFees, async (req, res) => {
  try {
    const {
      studentId, studentName, className, branch,
      yearOfStudy, amount, description, dueDate,
    } = req.body;

    if (!studentId || !amount) {
      return res.status(400).json({ message: "studentId and amount are required" });
    }

    const fee = await Fee.create({
      studentId, studentName, className, branch,
      yearOfStudy, amount, description, dueDate,
      status: "pending",
      createdBy: req.user.id,
    });

    res.status(201).json(fee);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to create fee" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /fees/:id/status  — Only Admin and Accounts can update fee status
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/:id/status", auth, rbac.canAccessFees, async (req, res) => {
  try {
    const { status } = req.body;

    const allowed = ["pending", "paid", "partial", "overdue", "cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }
    const updated = await Fee.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Fee not found" });
    res.json(updated);
  } catch {
    res.status(500).json({ message: "Failed to update status" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /fees/upload-receipt  — Student uploads payment proof
// ─────────────────────────────────────────────────────────────────────────────
router.post("/upload-receipt", auth, rbac.isStudent, upload.single("receipt"), async (req, res) => {
  try {
    const { feeId } = req.body;
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const fee = await Fee.findById(feeId);
    if (!fee) return res.status(404).json({ message: "Fee not found" });

    if (fee.studentName !== req.user.name) {
      return res.status(403).json({ message: "Access denied" });
    }

    const receiptUrl = `/uploads/receipts/${req.file.filename}`;
    const updated = await Fee.findByIdAndUpdate(
      feeId,
      { receiptUrl },
      { new: true }
    );

    res.json({ success: true, receiptUrl, fee: updated });
  } catch (err) {
    res.status(500).json({ message: err.message || "Upload failed" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /fees/mark-paid  — Only Admin and Accounts can mark as paid
// ─────────────────────────────────────────────────────────────────────────────
router.post("/mark-paid", auth, rbac.canAccessFees, async (req, res) => {
  try {
    const { feeId } = req.body;
    if (!feeId) return res.status(400).json({ message: "feeId is required" });

    const updated = await Fee.findByIdAndUpdate(
      feeId,
      { status: "paid", paidAt: new Date() },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Fee not found" });
    res.json({ success: true, fee: updated });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to mark as paid" });
  }
});

module.exports = router;