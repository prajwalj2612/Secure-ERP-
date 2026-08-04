const mongoose = require("mongoose");

const emailValidator = {
  validator: (value) => /^\S+@\S+\.\S+$/.test(value),
  message: "Please provide a valid email address",
};

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, validate: emailValidator },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin", "faculty", "student", "student_section", "accounts"], required: true },
  department: String,
  createdAt: { type: Date, default: Date.now },
  // Multi-Factor Authentication (MFA) fields
  mfaEnabled: { 
    type: Boolean, 
    default: false,
    description: "Whether MFA is enabled for this user"
  },
  mfaSecret: { 
    type: String,
    description: "MFA secret key for TOTP"
  },
  mfaBackupCodes: [{
    type: String,
    description: "Backup codes for MFA recovery"
  }],
  mfaVerified: {
    type: Boolean,
    default: false,
    description: "Whether MFA setup has been verified"
  },
  // Blockchain identity fields
  blockchainIdentityHash: {
    type: String,
    index: true,
    description: "Decentralized identity hash on blockchain"
  },
  credentialHash: {
    type: String,
    description: "Hash of user credentials for verification"
  },
  // Security fields
  lastLogin: { type: Date },
  lastLoginIP: { type: String },
  failedLoginAttempts: { type: Number, default: 0 },
  accountLocked: { type: Boolean, default: false },
  lockUntil: { type: Date },
  passwordChangedAt: { type: Date },
  requiresPasswordChange: { type: Boolean, default: false },
  // Notification preferences
  notificationPreferences: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: false },
    push: { type: Boolean, default: true },
    inApp: { type: Boolean, default: true }
  },
  // Profile fields
  phone: { type: String },
  address: { type: String },
  profilePicture: { type: String },
  isActive: { type: Boolean, default: true }
});

// Indexes for security and performance
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ department: 1 });
UserSchema.index({ blockchainIdentityHash: 1 });

module.exports = mongoose.model("User", UserSchema);
