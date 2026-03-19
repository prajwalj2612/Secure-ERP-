const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema(
  {
    studentId:   { type: String, required: true },
    studentName: { type: String, required: true },
    className:   { type: String },
    branch:      { type: String },
    yearOfStudy: { type: Number },
    amount:      { type: Number, required: true },
    description: { type: String },
    dueDate:     { type: String },
    status: {
      type: String,
      enum: ["pending", "cleared", "remaining", "rejected", "accepted"],
      default: "pending",
    },
    receiptUrl:  { type: String },
    paymentId:   { type: String },
    paidAt:      { type: Date },
    acceptedBy:  { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    acceptedAt:  { type: Date },
    createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedAt:   { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Fee", feeSchema);