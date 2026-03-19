const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema(
  {
    studentIdNo: { type: String, required: true, trim: true, unique: true },
    name: { type: String, required: true, trim: true },
    rollNo: { type: String, required: true, trim: true, unique: true },
    className: { type: String, required: true, trim: true },
    division: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    yearOfStudy: { type: Number, default: 1, min: 1, max: 6 },
    attendanceRate: { type: Number, default: 0, min: 0, max: 100 },
    averageMarks: { type: Number, default: 0, min: 0, max: 100 },
    feeStatus: { type: String, enum: ["cleared", "pending"], default: "cleared" },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        ret.outstandingAmount = 0;
        return ret;
      },
    },
  }
);

StudentSchema.virtual("outstandingAmount").get(function getOutstandingAmount() {
  return 0;
});

module.exports = mongoose.model("Student", StudentSchema);
