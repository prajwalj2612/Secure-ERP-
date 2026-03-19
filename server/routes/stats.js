const express = require("express");

const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { buildStudentInsights, normalizeStudentAnalyticsInput } = require("../utils/analytics");

const router = express.Router();

router.get("/dashboard-summary", async (req, res) => {
  try {
    const [students, faculty] = await Promise.all([
      Student.find().lean({ virtuals: true }),
      Teacher.find().lean(),
    ]);
    const normalizedStudents = students.map(normalizeStudentAnalyticsInput);

    const { summary, enrichedStudents } = buildStudentInsights(normalizedStudents);
    const departmentSet = new Set([
      ...normalizedStudents.map((student) => student.department).filter(Boolean),
      ...faculty.map((teacher) => teacher.department).filter(Boolean),
    ]);
    const courses = new Set(faculty.map((teacher) => teacher.subject).filter(Boolean));

    res.json({
      students: students.length,
      faculty: faculty.length,
      courses: courses.size,
      departments: departmentSet.size,
      averageAttendance: summary.averageAttendance,
      averageMarks: summary.averageMarks,
      pendingFeesCount: summary.pendingFeesCount,
      highRiskCount: summary.highRiskCount,
      topPerformer:
        [...enrichedStudents].sort((a, b) => (b.averageMarks || 0) - (a.averageMarks || 0))[0] || null,
      topAtRisk: summary.topAtRisk,
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching stats", error: error.message });
  }
});

module.exports = router;
