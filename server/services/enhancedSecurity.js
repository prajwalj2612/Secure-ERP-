const crypto = require('crypto');
const speakeasy = require('speakeasy');
const bcrypt = require('bcryptjs');

class EnhancedSecurityService {
  constructor() {
    this.aesAlgorithm = 'aes-256-gcm';
    this.keyLength = 32; // 256 bits
    this.ivLength = 16; // 128 bits
    this.tagLength = 16; // 128 bits
    this.saltLength = 32;
    this.encryptionKeys = new Map();
    this.initializeMasterKey();
  }

  // Initialize master encryption key
  async initializeMasterKey() {
    const masterKeyEnv = process.env.MASTER_ENCRYPTION_KEY;
    
    if (masterKeyEnv) {
      this.masterKey = Buffer.from(masterKeyEnv, 'hex');
    } else {
      // Generate new master key (in production, this should be securely stored)
      this.masterKey = crypto.randomBytes(this.keyLength);
      console.warn('Generated new master key. In production, securely store this key!');
    }
  }

  // AES-256 Encryption for sensitive data
  encrypt(plaintext, additionalData = null) {
    try {
      const iv = crypto.randomBytes(this.ivLength);
      const salt = crypto.randomBytes(this.saltLength);
      
      // Derive key using PBKDF2
      const key = crypto.pbkdf2Sync(this.masterKey, salt, 100000, this.keyLength, 'sha256');
      
      const cipher = crypto.createCipher(this.aesAlgorithm, key);
      cipher.setAAD(Buffer.from(additionalData || '', 'utf8'));
      
      let encrypted = cipher.update(plaintext, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const tag = cipher.getAuthTag();
      
      return {
        encrypted,
        iv: iv.toString('hex'),
        salt: salt.toString('hex'),
        tag: tag.toString('hex'),
        additionalData
      };
    } catch (error) {
      console.error('Encryption failed:', error);
      throw new Error('Data encryption failed');
    }
  }

  // AES-256 Decryption
  decrypt(encryptedData) {
    try {
      const { encrypted, iv, salt, tag, additionalData } = encryptedData;
      
      const key = crypto.pbkdf2Sync(
        this.masterKey, 
        Buffer.from(salt, 'hex'), 
        100000, 
        this.keyLength, 
        'sha256'
      );
      
      const decipher = crypto.createDecipher(this.aesAlgorithm, key);
      decipher.setAuthTag(Buffer.from(tag, 'hex'));
      
      if (additionalData) {
        decipher.setAAD(Buffer.from(additionalData, 'utf8'));
      }
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Data decryption failed');
    }
  }

  // Generate MFA secret for user
  generateMFASecret(userId) {
    const secret = speakeasy.generateSecret({
      name: `SecureERP (${userId})`,
      issuer: 'SecureERP',
      length: 32
    });

    return {
      secret: secret.base32,
      qrCodeUrl: secret.otpauth_url,
      backupCodes: this.generateBackupCodes()
    };
  }

  // Generate backup codes for MFA
  generateBackupCodes(count = 10) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // Verify MFA token
  verifyMFAToken(token, secret) {
    return speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 2, // Allow 2 steps before/after for time drift
      time: Math.floor(Date.now() / 1000)
    });
  }

  // Verify backup code
  verifyBackupCode(code, backupCodes) {
    return backupCodes.includes(code.toUpperCase());
  }

  // Enhanced Role-Based Access Control
  checkPermission(userRole, resource, action, context = {}) {
    const permissions = this.getRolePermissions();
    
    // Check if role exists
    if (!permissions[userRole]) {
      return { allowed: false, reason: 'Invalid role' };
    }

    const rolePermissions = permissions[userRole];
    
    // Check resource-level permissions
    if (rolePermissions.resources[resource]) {
      const resourcePerms = rolePermissions.resources[resource];
      
      if (resourcePerms.includes(action) || resourcePerms.includes('*')) {
        return this.performContextualChecks(userRole, resource, action, context);
      }
    }

    // Check global permissions
    if (rolePermissions.global.includes(action) || rolePermissions.global.includes('*')) {
      return this.performContextualChecks(userRole, resource, action, context);
    }

    return { allowed: false, reason: 'Insufficient permissions' };
  }

  // Get role permissions matrix
  getRolePermissions() {
    return {
      super_admin: {
        global: ['*'],
        resources: {
          '*': ['*']
        }
      },
      admin: {
        global: ['read', 'create', 'update', 'delete'],
        resources: {
          users: ['read', 'create', 'update', 'delete'],
          students: ['read', 'create', 'update', 'delete'],
          faculty: ['read', 'create', 'update', 'delete'],
          courses: ['read', 'create', 'update', 'delete'],
          fees: ['read', 'create', 'update', 'delete'],
          exams: ['read', 'create', 'update', 'delete'],
          reports: ['read'],
          settings: ['read', 'update']
        }
      },
      faculty: {
        global: ['read'],
        resources: {
          students: ['read'],
          courses: ['read'],
          exams: ['read', 'create', 'update'],
          attendance: ['read', 'create', 'update'],
          results: ['read', 'create', 'update'],
          assignments: ['read', 'create', 'update', 'delete'],
          reports: ['read']
        }
      },
      student: {
        global: ['read'],
        resources: {
          profile: ['read', 'update'],
          courses: ['read'],
          exams: ['read'],
          results: ['read'],
          fees: ['read', 'create'],
          attendance: ['read'],
          assignments: ['read', 'create'],
          documents: ['read', 'create']
        }
      }
    };
  }

  // Perform contextual security checks
  performContextualChecks(userRole, resource, action, context) {
    // Time-based access control
    if (this.isRestrictedTime(userRole)) {
      return { allowed: false, reason: 'Access restricted during this time' };
    }

    // IP-based restrictions
    if (context.ipAddress && this.isRestrictedIP(context.ipAddress)) {
      return { allowed: false, reason: 'Access from this IP is restricted' };
    }

    // Department-based access for faculty
    if (userRole === 'faculty' && context.userDepartment) {
      if (!this.canAccessDepartment(context.userDepartment, context.targetDepartment)) {
        return { allowed: false, reason: 'Cannot access other department data' };
      }
    }

    // Self-access restrictions for students
    if (userRole === 'student' && context.targetStudentId) {
      if (context.userId !== context.targetStudentId) {
        return { allowed: false, reason: 'Students can only access their own data' };
      }
    }

    return { allowed: true };
  }

  // Check if current time is restricted
  isRestrictedTime(userRole) {
    const hour = new Date().getHours();
    
    // Restrict admin operations during late hours
    if (userRole === 'admin' && (hour < 6 || hour > 22)) {
      return true;
    }
    
    return false;
  }

  // Check if IP is restricted
  isRestrictedIP(ipAddress) {
    // Add logic to check against blacklist or whitelist
    const restrictedIPs = process.env.RESTRICTED_IPS?.split(',') || [];
    return restrictedIPs.includes(ipAddress);
  }

  // Check department access permissions
  canAccessDepartment(userDepartment, targetDepartment) {
    // Faculty can access their own department data
    // Admin can access all departments
    return userDepartment === targetDepartment || userDepartment === 'administration';
  }

  // Generate secure session token
  generateSecureSessionToken(user) {
    const sessionData = {
      userId: user._id,
      role: user.role,
      department: user.department,
      sessionId: crypto.randomUUID(),
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      ipAddress: user.ipAddress,
      userAgent: user.userAgent
    };

    const token = this.encrypt(JSON.stringify(sessionData), 'session');
    
    return {
      token,
      sessionId: sessionData.sessionId,
      expiresAt: sessionData.expiresAt
    };
  }

  // Verify session token
  verifySessionToken(token) {
    try {
      const decrypted = this.decrypt(token);
      const sessionData = JSON.parse(decrypted);
      
      // Check if session has expired
      if (new Date() > new Date(sessionData.expiresAt)) {
        return { valid: false, reason: 'Session expired' };
      }
      
      return { valid: true, sessionData };
    } catch (error) {
      return { valid: false, reason: 'Invalid token' };
    }
  }

  // Log security events
  async logSecurityEvent(eventData) {
    const SecurityEvent = mongoose.model('SecurityEvent');
    
    const event = new SecurityEvent({
      ...eventData,
      timestamp: new Date(),
      severity: this.calculateSeverity(eventData.type)
    });
    
    await event.save();
    
    // Trigger alerts for high-severity events
    if (event.severity === 'HIGH' || event.severity === 'CRITICAL') {
      await this.triggerSecurityAlert(event);
    }
  }

  // Calculate event severity
  calculateSeverity(eventType) {
    const severityMap = {
      'LOGIN_SUCCESS': 'LOW',
      'LOGIN_FAILED': 'MEDIUM',
      'MFA_FAILED': 'HIGH',
      'UNAUTHORIZED_ACCESS': 'HIGH',
      'DATA_BREACH_ATTEMPT': 'CRITICAL',
      'SYSTEM_TAMPERING': 'CRITICAL',
      'SUSPICIOUS_ACTIVITY': 'MEDIUM',
      'PERMISSION_DENIED': 'MEDIUM'
    };
    
    return severityMap[eventType] || 'LOW';
  }

  // Trigger security alerts
  async triggerSecurityAlert(event) {
    // In production, this would send emails, SMS, or push notifications
    console.log(`🚨 SECURITY ALERT [${event.severity}]: ${event.type}`, {
      userId: event.userId,
      ipAddress: event.ipAddress,
      description: event.description,
      timestamp: event.timestamp
    });
    
    // Could integrate with external security monitoring systems
    // await this.sendEmailAlert(event);
    // await this.sendSMSAlert(event);
  }

  // Rate limiting for API endpoints
  createRateLimiter(options = {}) {
    const defaultOptions = {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later.',
      standardHeaders: true,
      legacyHeaders: false
    };
    
    return { ...defaultOptions, ...options };
  }

  // Data sanitization for logging
  sanitizeData(data) {
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'ssn', 'creditCard'];
    
    const sanitized = { ...data };
    
    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '***REDACTED***';
      }
    }
    
    return sanitized;
  }

  // Generate audit trail hash
  generateAuditHash(data) {
    const sortedData = Object.keys(data).sort().reduce((result, key) => {
      result[key] = data[key];
      return result;
    }, {});
    
    return crypto.createHash('sha256')
      .update(JSON.stringify(sortedData))
      .digest('hex');
  }

  // Validate data integrity
  validateDataIntegrity(data, expectedHash) {
    const actualHash = this.generateAuditHash(data);
    return actualHash === expectedHash;
  }
}

module.exports = new EnhancedSecurityService();
