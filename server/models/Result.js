const mongoose = require("mongoose");

const ResultSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true, trim: true },
    rollNo: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    subjectName: { type: String, required: true, trim: true },
    examName: { type: String, required: true, trim: true },
    marksObtained: { type: Number, required: true, min: 0, max: 100 },
    totalMarks: { type: Number, required: true, min: 1 },
    grade: { type: String, required: true, trim: true },
    resultDate: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Result", ResultSchema);
