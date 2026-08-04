const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  documentId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  filename: {
    type: String,
    required: true
  },
  mimetype: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  documentHash: {
    type: String,
    required: true,
    index: true
  },
  ipfsHash: {
    type: String,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  documentType: {
    type: String,
    enum: ['admission', 'certificate', 'transcript', 'id_proof', 'fee_receipt', 'assignment', 'other'],
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  qrCode: {
    type: String
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'tampered', 'expired'],
    default: 'pending'
  },
  blockchainTxId: {
    type: String,
    sparse: true
  },
  isFallback: {
    type: Boolean,
    default: false
  },
  verificationHistory: [{
    verifiedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    result: {
      valid: Boolean,
      tampered: Boolean
    },
    ipAddress: String,
    userAgent: String
  }],
  accessLog: [{
    accessedAt: Date,
    accessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    purpose: String,
    ipAddress: String
  }],
  lastVerified: {
    type: Date
  },
  expiresAt: {
    type: Date
  },
  tags: [String],
  metadata: {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    },
    courseId: String,
    semester: String,
    academicYear: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
documentSchema.index({ uploadedBy: 1, uploadedAt: -1 });
documentSchema.index({ documentType: 1, verificationStatus: 1 });
documentSchema.index({ 'metadata.studentId': 1 });

// Method to add verification record
documentSchema.methods.addVerificationRecord = function(verifiedBy, result, ipAddress, userAgent) {
  this.verificationHistory.push({
    verifiedAt: new Date(),
    verifiedBy,
    result,
    ipAddress,
    userAgent
  });
  this.lastVerified = new Date();
  this.verificationStatus = result.valid ? 'verified' : 'tampered';
  return this.save();
};

// Method to log access
documentSchema.methods.logAccess = function(accessedBy, purpose, ipAddress) {
  this.accessLog.push({
    accessedAt: new Date(),
    accessedBy,
    purpose,
    ipAddress
  });
  return this.save();
};

// Static method to find documents by student
documentSchema.statics.findByStudent = function(studentId) {
  return this.find({ 'metadata.studentId': studentId })
    .populate('uploadedBy', 'name email')
    .sort({ uploadedAt: -1 });
};

// Static method to get verification statistics
documentSchema.statics.getVerificationStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$verificationStatus',
        count: { $sum: 1 }
      }
    }
  ]);
  
  return stats.reduce((acc, stat) => {
    acc[stat._id] = stat.count;
    return acc;
  }, {});
};

module.exports = mongoose.model('Document', documentSchema);
