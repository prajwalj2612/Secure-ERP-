const express = require("express");

const Attendance = require("../models/Attendance");
const Student = require("../models/Student");

const router = express.Router();

async function syncStudentAttendanceRate(studentId) {
  const records = await Attendance.find({ studentId });
  const total = records.length;
  const presentCount = records.filter((record) => record.status === "Present").length;
  const attendanceRate = total ? Math.round((presentCount / total) * 100) : 0;

  await Student.findOneAndUpdate({ studentIdNo: studentId }, { attendanceRate });
}

router.get("/", async (req, res) => {
  try {
    const filters = {};

    if (req.query.branch) {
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

router.get("/student-name/:name", async (req, res) => {
  try {
    const records = await Attendance.find({ studentName: req.params.name }).sort({ createdAt: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch student attendance" });
  }
});

router.post("/", async (req, res) => {
  try {
    const payload = {
      ...req.body,
      department: req.body.department || req.body.branch || "",
      yearOfStudy: Number(req.body.yearOfStudy || 1),
    };

    const record = await Attendance.findOneAndUpdate(
      {
        studentId: payload.studentId,
        attendanceDate: payload.attendanceDate,
        lectureName: payload.lectureName,
      },
      payload,
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    await syncStudentAttendanceRate(payload.studentId);

    res.status(201).json(record);
  } catch (error) {
    res.status(400).json({ message: "Failed to save attendance", error: error.message });
  }
});

module.exports = router;
