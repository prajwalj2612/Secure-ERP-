const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true },
    attendanceDate: { type: String, required: true },
    lectureName: { type: String, required: true, trim: true },
    className: { type: String, default: "", trim: true },
    branch: { type: String, default: "", trim: true },
    department: { type: String, default: "", trim: true },
    yearOfStudy: { type: Number, min: 1, max: 6 },
    status: { type: String, enum: ["Present", "Absent"], required: true },
    markedBy: { type: String, required: true },
    markedByName: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Attendance", AttendanceSchema);
