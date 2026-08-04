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
    // Blockchain integration for tamper-proof record-keeping
    blockchainHash: { 
      type: String, 
      index: true,
      description: "Hash of student record on blockchain for integrity verification"
    },
    transactionHash: { 
      type: String,
      description: "Transaction hash for blockchain record"
    },
    blockNumber: { 
      type: Number,
      description: "Block number where record is stored"
    },
    isVerified: { 
      type: Boolean, 
      default: false,
      description: "Whether record is verified on blockchain"
    },
    admissionStatus: { 
      type: String, 
      enum: ["pending", "approved", "rejected"], 
      default: "pending" 
    },
    admissionDate: { 
      type: Date 
    },
    admissionNotes: { 
      type: String 
    },
    admissionUpdatedBy: { 
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    admissionUpdatedAt: { 
      type: Date 
    },
    isActive: { 
      type: Boolean, 
      default: true 
    }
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

// Index for blockchain verification
StudentSchema.index({ blockchainHash: 1 });
StudentSchema.index({ admissionStatus: 1 });
StudentSchema.index({ branch: 1, yearOfStudy: 1 });

module.exports = mongoose.model("Student", StudentSchema);
