const express = require("express");

const Student = require("../models/Student");
const { buildStudentInsights, normalizeStudentAnalyticsInput } = require("../utils/analytics");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

const router = express.Router();

function getStudentWriteError(error) {
  if (error?.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || {})[0];

    if (duplicateField === "email") {
      return "Legacy database index blocked the student save. Restart the server and try again.";
    }

    if (duplicateField === "studentIdNo") {
      return "Student ID already exists";
    }

    if (duplicateField === "rollNo") {
      return "Roll number already exists";
    }

    return "Student record already exists";
  }

  if (error?.name === "ValidationError") {
    const validationMessage = Object.values(error.errors || {})[0]?.message;
    return validationMessage || "Please fill in all required student fields";
  }

  return error?.message || "Unable to save student";
}

// GET /students - Admin and Student Section can see all students, Faculty can see their department students
router.get("/", auth, async (req, res) => {
  try {
    let query = {};
    
    // Faculty can only see students from their department
    if (req.user.role === 'faculty') {
      query.branch = req.user.department;
    }
    
    const students = await Student.find(query).sort({ createdAt: -1 }).lean({ virtuals: true });
    const normalizedStudents = students.map(normalizeStudentAnalyticsInput);
    const { enrichedStudents, summary } = buildStudentInsights(normalizedStudents);

    res.json({ students: enrichedStudents, summary });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch students" });
  }
});

// GET /students/name/:name - Students can only see their own data, others based on role
router.get("/name/:name", auth, rbac.canAccessStudentData, async (req, res) => {
  try {
    const student = await Student.findOne({ name: req.params.name }).lean({ virtuals: true });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const normalizedStudent = normalizeStudentAnalyticsInput(student);
    const { enrichedStudents } = buildStudentInsights([normalizedStudent]);
    res.json(enrichedStudents[0]);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student profile" });
  }
});

// POST /students - Only Admin and Student Section can create students
router.post("/", auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json(student);
  } catch (error) {
    res.status(400).json({ message: "Failed to create student", error: getStudentWriteError(error) });
  }
});

// PUT /students/:id - Only Admin and Student Section can update students
router.put("/:id", auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(student);
  } catch (error) {
    res.status(400).json({ message: "Failed to update student", error: getStudentWriteError(error) });
  }
});

// DELETE /students/:id - Only Admin can delete students
router.delete("/:id", auth, rbac.isAdmin, async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json({ message: "Student deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete student" });
  }
});

module.exports = router;
