const mongoose = require('mongoose');

const securityEventSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: [
      'LOGIN_SUCCESS',
      'LOGIN_FAILED',
      'MFA_FAILED',
      'UNAUTHORIZED_ACCESS',
      'DATA_BREACH_ATTEMPT',
      'SYSTEM_TAMPERING',
      'SUSPICIOUS_ACTIVITY',
      'PERMISSION_DENIED',
      'DOCUMENT_UPLOAD',
      'DOCUMENT_VERIFIED',
      'DOCUMENT_TAMPERING',
      'DOCUMENT_SIGNED',
      'DASHBOARD_ACCESSED',
      'DATA_EXPORTED',
      'CHAT_INTERACTION',
      'PERFORMANCE_ANALYSIS',
      'BATCH_PERFORMANCE_ANALYSIS',
      'PERFORMANCE_REPORT_GENERATED',
      'MODEL_WEIGHTS_UPDATED',
      'CACHE_REFRESHED',
      'CHAT_CONTEXT_CLEARED',
      'CHAT_FEEDBACK',
      'AUDIT_ACCESSED',
      'BATCH_VERIFICATION'
    ]
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  sessionId: String,
  targetStudentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  },
  documentId: String,
  dashboardType: String,
  targetId: String,
  identifier: String,
  studentCount: Number,
  recordCount: Number,
  clearedCount: Number,
  semester: String,
  academicYear: String,
  riskLevel: String,
  performanceScore: Number,
  message: String,
  feedback: mongoose.Schema.Types.Mixed,
  oldWeights: mongoose.Schema.Types.Mixed,
  newWeights: mongoose.Schema.Types.Mixed,
  filename: String,
  authority: String,
  format: String,
  rating: Number,
  intent: String,
  confidence: Number,
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: String,
  description: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'LOW'
  },
  resolved: {
    type: Boolean,
    default: false
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resolvedAt: Date,
  resolutionNotes: String
}, {
  timestamps: true
});

// Indexes for efficient queries
securityEventSchema.index({ userId: 1, timestamp: -1 });
securityEventSchema.index({ type: 1, timestamp: -1 });
securityEventSchema.index({ severity: 1, timestamp: -1 });
securityEventSchema.index({ ipAddress: 1, timestamp: -1 });
securityEventSchema.index({ createdAt: -1 });

// Static method to get security statistics
securityEventSchema.statics.getSecurityStats = async function (timeRange = '24h') {
  const now = new Date();
  let startDate;
  
  switch (timeRange) {
    case '1h':
      startDate = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case '24h':
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  const stats = await this.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        criticalEvents: {
          $sum: { $cond: [{ $eq: ['$severity', 'CRITICAL'] }, 1, 0] }
        },
        highEvents: {
          $sum: { $cond: [{ $eq: ['$severity', 'HIGH'] }, 1, 0] }
        },
        mediumEvents: {
          $sum: { $cond: [{ $eq: ['$severity', 'MEDIUM'] }, 1, 0] }
        },
        lowEvents: {
          $sum: { $cond: [{ $eq: ['$severity', 'LOW'] }, 1, 0] }
        },
        uniqueUsers: { $addToSet: '$userId' },
        uniqueIPs: { $addToSet: '$ipAddress' }
      }
    },
    {
      $project: {
        totalEvents: 1,
        criticalEvents: 1,
        highEvents: 1,
        mediumEvents: 1,
        lowEvents: 1,
        uniqueUsers: { $size: '$uniqueUsers' },
        uniqueIPs: { $size: '$uniqueIPs' }
      }
    }
  ]);

  return stats[0] || {
    totalEvents: 0,
    criticalEvents: 0,
    highEvents: 0,
    mediumEvents: 0,
    lowEvents: 0,
    uniqueUsers: 0,
    uniqueIPs: 0
  };
};

// Static method to get recent security events
securityEventSchema.statics.getRecentEvents = async function (limit = 50, severity = null) {
  const query = {};
  if (severity) {
    query.severity = severity;
  }

  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('userId', 'name email')
    .populate('resolvedBy', 'name email');
};

// Static method to get events by type
securityEventSchema.statics.getEventsByType = async function (eventType, timeRange = '24h') {
  const now = new Date();
  let startDate;
  
  switch (timeRange) {
    case '1h':
      startDate = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case '24h':
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }

  return this.find({
    type: eventType,
    createdAt: { $gte: startDate }
  })
  .sort({ createdAt: -1 })
  .populate('userId', 'name email');
};

// Instance method to resolve event
securityEventSchema.methods.resolve = function(resolvedBy, resolutionNotes) {
  this.resolved = true;
  this.resolvedBy = resolvedBy;
  this.resolvedAt = new Date();
  this.resolutionNotes = resolutionNotes;
  return this.save();
};

module.exports = mongoose.model('SecurityEvent', securityEventSchema);
