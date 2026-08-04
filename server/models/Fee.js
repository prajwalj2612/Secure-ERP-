const mongoose = require("mongoose");

const feeSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    studentName: { type: String, required: true },
    studentRollNo: { type: String },
    className: { type: String },
    branch: { type: String },
    yearOfStudy: { type: Number },
    feeType: { 
      type: String, 
      enum: ["tuition", "library", "lab", "exam", "hostel", "transport", "other"],
      default: "tuition"
    },
    amount: { type: Number, required: true },
    description: { type: String },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ["pending", "paid", "partial", "overdue", "cancelled"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "online", "cheque", "bank_transfer"],
    },
    transactionId: { type: String, unique: true },
    receiptNumber: { type: String, unique: true },
    receiptUrl: { type: String },
    paidAmount: { type: Number, default: 0 },
    remainingAmount: { type: Number },
    paidAt: { type: Date },
    paymentDetails: {
      bankName: String,
      accountNumber: String,
      chequeNumber: String,
      transactionDate: Date,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    remarks: { type: String },
  },
  { timestamps: true }
);

// Index for faster queries
feeSchema.index({ studentId: 1, status: 1 });
feeSchema.index({ status: 1, dueDate: 1 });
feeSchema.index({ receiptNumber: 1 });

// Generate receipt number before saving
feeSchema.pre('save', function(next) {
  if (this.isNew && this.status === 'paid') {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.receiptNumber = `REC${year}${month}${random}`;
  }
  if (this.paidAmount && this.amount) {
    this.remainingAmount = this.amount - this.paidAmount;
  }
  next();
});

module.exports = mongoose.model("Fee", feeSchema);