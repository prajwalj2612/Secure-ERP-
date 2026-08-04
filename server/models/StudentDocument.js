const mongoose = require('mongoose');

const studentDocumentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  documentType: {
    type: String,
    required: true,
    enum: ['marksheet', 'certificate', 'id_card', 'transcript', 'degree', 'other']
  },
  documentName: {
    type: String,
    required: true
  },
  originalFileName: {
    type: String,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    unique: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  ipfsHash: {
    type: String,
    required: true
  },
  blockchainHash: {
    type: String,
    required: true,
    unique: true
  },
  transactionHash: {
    type: String,
    required: true
  },
  blockNumber: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  verified: {
    type: Boolean,
    default: false
  },
  verificationAttempts: {
    type: Number,
    default: 0
  },
  lastVerified: {
    type: Date
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'tampered', 'failed'],
    default: 'pending'
  },
  metadata: {
    description: String,
    tags: [String],
    issuer: String,
    issueDate: Date,
    expiryDate: Date,
    documentNumber: String
  },
  accessControl: {
    public: {
      type: Boolean,
      default: false
    },
    sharedWith: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      accessLevel: {
        type: String,
        enum: ['view', 'download', 'verify'],
        default: 'view'
      },
      sharedAt: {
        type: Date,
        default: Date.now
      },
      expiresAt: Date
    }]
  },
  auditTrail: [{
    action: {
      type: String,
      enum: ['uploaded', 'verified', 'shared', 'downloaded', 'viewed', 'tampered', 'deleted'],
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: {
      type: mongoose.Schema.Types.Mixed
    },
    ipAddress: String,
    userAgent: String
  }]
}, {
  timestamps: true
});

// Indexes for efficient queries
studentDocumentSchema.index({ studentId: 1, documentType: 1 });
studentDocumentSchema.index({ fileHash: 1 });
studentDocumentSchema.index({ blockchainHash: 1 });
studentDocumentSchema.index({ transactionHash: 1 });
studentDocumentSchema.index({ timestamp: -1 });

// Pre-save middleware to add audit trail
studentDocumentSchema.pre('save', function(next) {
  if (this.isNew) {
    this.auditTrail.push({
      action: 'uploaded',
      performedBy: this.uploadedBy,
      details: {
        fileName: this.originalFileName,
        fileSize: this.fileSize,
        documentType: this.documentType
      }
    });
  }
  next();
});

// Static method to verify document integrity
studentDocumentSchema.statics.verifyIntegrity = async function(documentId, currentFileHash) {
  const document = await this.findById(documentId);
  if (!document) {
    throw new Error('Document not found');
  }
  
  const isIntact = document.fileHash === currentFileHash;
  
  // Update verification status
  document.verificationAttempts += 1;
  document.lastVerified = new Date();
  document.verificationStatus = isIntact ? 'verified' : 'tampered';
  document.verified = isIntact;
  
  // Add to audit trail
  document.auditTrail.push({
    action: isIntact ? 'verified' : 'tampered',
    performedBy: document.uploadedBy,
    details: {
      originalHash: document.fileHash,
      currentHash: currentFileHash,
      verificationAttempts: document.verificationAttempts
    }
  });
  
  await document.save();
  
  return {
    isIntact,
    document,
    verificationDetails: {
      originalHash: document.fileHash,
      currentHash: currentFileHash,
      blockchainHash: document.blockchainHash,
      transactionHash: document.transactionHash,
      blockNumber: document.blockNumber,
      timestamp: document.timestamp
    }
  };
};

// Static method to get student documents with verification status
studentDocumentSchema.statics.getStudentDocuments = async function(studentId, userId) {
  const documents = await this.find({ studentId })
    .populate('uploadedBy', 'name email')
    .sort({ timestamp: -1 });
  
  // Check access permissions
  return documents.map(doc => {
    const hasAccess = doc.uploadedBy._id.toString() === userId || 
                     doc.accessControl.public ||
                     doc.accessControl.sharedWith.some(share => 
                       share.userId.toString() === userId && 
                       (!share.expiresAt || share.expiresAt > new Date())
                     );
    
    return {
      ...doc.toObject(),
      hasAccess,
      canVerify: hasAccess && doc.verificationStatus !== 'failed',
      canDownload: hasAccess && doc.accessControl.sharedWith.some(share => 
        share.userId.toString() === userId && 
        (share.accessLevel === 'download' || share.accessLevel === 'verify')
      )
    };
  });
};

module.exports = mongoose.model('StudentDocument', studentDocumentSchema);
