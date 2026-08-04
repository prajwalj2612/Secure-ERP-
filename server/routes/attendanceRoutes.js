const express = require("express");

const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const auth = require("../middleware/auth");
const { rbac } = require("../middleware/rbac");

const router = express.Router();

async function syncStudentAttendanceRate(studentId) {
  const records = await Attendance.find({ studentId });
  const total = records.length;
  const presentCount = records.filter((record) => record.status === "Present").length;
  const attendanceRate = total ? Math.round((presentCount / total) * 100) : 0;

  await Student.findOneAndUpdate({ studentIdNo: studentId }, { attendanceRate });
}

// GET /attendance - Faculty can see their department, Admin can see all
router.get("/", auth, async (req, res) => {
  try {
    const filters = {};

    // Faculty can only see their department's attendance
    if (req.user.role === 'faculty') {
      filters.branch = req.user.department;
    } else if (req.query.branch) {
      filters.branch = req.query.branch;
    }

    if (req.query.className) {
      filters.className = req.query.className;
    }

    if (req.query.department) {
      filters.department = req.query.department;
    }

    if (req.query.yearOfStudy) {
      filters.yearOfStudy = Number(req.query.yearOfStudy);
    }

    const attendance = await Attendance.find(filters).sort({ createdAt: -1 });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});

// GET /attendance/student-name/:name - Students can only see their own attendance
router.get("/student-name/:name", auth, rbac.canAccessStudentData, async (req, res) => {
  try {
    const records = await Attendance.find({ studentName: req.params.name }).sort({ createdAt: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student attendance" });
  }
});

// POST /attendance - Only Faculty and Admin can mark attendance
router.post("/", auth, rbac.canAccessFacultyOperations, async (req, res) => {
  try {
    const attendance = await Attendance.create(req.body);
    await syncStudentAttendanceRate(attendance.studentId);
    res.status(201).json(attendance);
  } catch (error) {
    res.status(400).json({ message: "Failed to create attendance record" });
  }
});

// PUT /attendance/:id - Only Faculty and Admin can update attendance
router.put("/:id", auth, rbac.canAccessFacultyOperations, async (req, res) => {
  try {
    const attendance = await Attendance.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!attendance) {
      return res.status(404).json({ message: "Attendance record not found" });
    }
    await syncStudentAttendanceRate(attendance.studentId);
    res.json(attendance);
  } catch (error) {
    res.status(400).json({ message: "Failed to update attendance" });
  }
});

// DELETE /attendance/:id - Only Admin can delete attendance
router.delete("/:id", auth, rbac.isAdmin, async (req, res) => {
  try {
    const attendance = await Attendance.findByIdAndDelete(req.params.id);
    if (!attendance) {
      return res.status(404).json({ message: "Attendance record not found" });
    }
    await syncStudentAttendanceRate(attendance.studentId);
    res.json({ message: "Attendance record deleted" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete attendance" });
  }
});

module.exports = router;
