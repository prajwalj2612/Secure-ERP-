const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");

const Fee  = require("../models/Fee");
const auth = require("../middleware/authMiddleware");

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
// GET /fees  — Admin sees ALL fees
// ─────────────────────────────────────────────────────────────────────────────
router.get("/", auth, requireRole("admin"), async (req, res) => {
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
router.get("/department/:dept", auth, requireRole("faculty"), async (req, res) => {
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
    if (req.user.role === "student" && req.user.name !== name) {
      return res.status(403).json({ message: "Access denied" });
    }
    const fees = await Fee.find({ studentName: name });
    res.json(fees);
  } catch {
    res.status(500).json({ message: "Failed to load fees" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /fees  — Admin assigns a fee to a student
// ─────────────────────────────────────────────────────────────────────────────
router.post("/", auth, requireRole("admin"), async (req, res) => {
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
// PATCH /fees/:id/status  — Admin: any status | Faculty: accepted only
// ─────────────────────────────────────────────────────────────────────────────
router.patch("/:id/status", auth, requireRole("admin", "faculty"), async (req, res) => {
  try {
    const { status } = req.body;

    if (req.user.role === "faculty") {
      if (status !== "accepted") {
        return res.status(403).json({ message: "Faculty can only accept payments" });
      }
      const fee = await Fee.findById(req.params.id);
      if (!fee) return res.status(404).json({ message: "Fee not found" });
      const updated = await Fee.findByIdAndUpdate(
        req.params.id,
        { status: "accepted", acceptedAt: new Date() },
        { new: true }
      );
      return res.json(updated);
    }

    // Admin
    const allowed = ["pending", "cleared", "remaining", "rejected"];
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
router.post("/upload-receipt", auth, upload.single("receipt"), async (req, res) => {
  try {
    const { feeId } = req.body;
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const fee = await Fee.findById(feeId);
    if (!fee) return res.status(404).json({ message: "Fee not found" });

    if (req.user.role === "student" && fee.studentName !== req.user.name) {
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
// POST /fees/mark-paid  — Admin mock payment (no Razorpay needed)
// ─────────────────────────────────────────────────────────────────────────────
router.post("/mark-paid", auth, requireRole("admin"), async (req, res) => {
  try {
    const { feeId } = req.body;
    if (!feeId) return res.status(400).json({ message: "feeId is required" });

    const updated = await Fee.findByIdAndUpdate(
      feeId,
      { status: "cleared", paidAt: new Date() },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Fee not found" });
    res.json({ success: true, fee: updated });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to mark as paid" });
  }
});

module.exports = router;