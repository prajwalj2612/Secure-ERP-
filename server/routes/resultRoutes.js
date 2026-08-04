const express = require("express");

const Result = require("../models/Result");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

const router = express.Router();

// GET /results - Faculty can see their department, Admin can see all
router.get("/", auth, async (req, res) => {
  try {
    let query = {};
    
    // Faculty can only see their department's results
    if (req.user.role === 'faculty') {
      query.branch = req.user.department;
    }
    
    const results = await Result.find(query).sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch results" });
  }
});

// GET /results/student-name/:name - Students can only see their own results
router.get("/student-name/:name", auth, rbac.canAccessStudentData, async (req, res) => {
  try {
    const results = await Result.find({ studentName: req.params.name }).sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student results" });
  }
});

// POST /results - Only Faculty and Admin can create results
router.post("/", auth, rbac.canAccessFacultyOperations, async (req, res) => {
  try {
    const result = await Result.create(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ message: "Failed to save result", error: error.message });
  }
});

// PUT /results/:id - Only Faculty and Admin can update results
router.put("/:id", auth, rbac.canAccessFacultyOperations, async (req, res) => {
  try {
    const result = await Result.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!result) {
      return res.status(404).json({ message: "Result not found" });
    }

    res.json(result);
  } catch (error) {
    res.status(400).json({ message: "Failed to update result", error: error.message });
  }
});

// DELETE /results/:id - Only Admin can delete results
router.delete("/:id", auth, rbac.isAdmin, async (req, res) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id);

    if (!result) {
      return res.status(404).json({ message: "Result not found" });
    }

    res.json({ message: "Result deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete result" });
  }
});

module.exports = router;
