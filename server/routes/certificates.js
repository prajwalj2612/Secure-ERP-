const router = require('express').Router();
const Student = require('../models/Student');
const User = require('../models/User');
const blockchain = require('../services/blockchain');
const enhancedSecurity = require('../services/enhancedSecurity');
const auth = require('../middleware/auth');
const { rbac } = require('../middleware/rbac');

// Issue certificate to student
router.post('/issue', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { studentId, certificateType, details } = req.body;
    
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Issue credential on blockchain
    const credentialResult = blockchain.issueCredential(
      studentId,
      certificateType,
      details,
      req.user._id
    );

    // Update student record with blockchain hash
    student.blockchainHash = credentialResult;
    student.isVerified = true;
    await student.save();

    res.json({
      message: 'Certificate issued successfully',
      credentialHash: credentialResult,
      studentName: student.name,
      certificateType
    });

  } catch (error) {
    console.error('Certificate issuance error:', error);
    res.status(500).json({ message: 'Failed to issue certificate' });
  }
});

// Verify certificate
router.get('/verify/:credentialHash', async (req, res) => {
  try {
    const verification = blockchain.verifyCredential(req.params.credentialHash);
    
    if (verification.valid) {
      res.json({
        valid: true,
        credential: verification.credential,
        blockIndex: verification.blockIndex,
        timestamp: verification.timestamp
      });
    } else {
      res.json({
        valid: false,
        reason: verification.reason
      });
    }

  } catch (error) {
    console.error('Certificate verification error:', error);
    res.status(500).json({ message: 'Verification failed' });
  }
});

// Revoke certificate
router.post('/revoke', auth, rbac.isAdmin, async (req, res) => {
  try {
    const { credentialHash, reason } = req.body;
    
    const revokeResult = blockchain.revokeCredential(
      credentialHash,
      reason,
      req.user._id
    );

    res.json({
      message: 'Certificate revoked successfully',
      transactionHash: revokeResult
    });

  } catch (error) {
    console.error('Certificate revocation error:', error);
    res.status(500).json({ message: 'Failed to revoke certificate' });
  }
});

// Get student certificates
router.get('/student/:studentId', auth, async (req, res) => {
  try {
    const { studentId } = req.params;
    
    // Get audit trail for student credentials
    const auditTrail = blockchain.getAuditTrail(studentId, 'student');
    
    // Filter for certificate transactions
    const certificates = auditTrail.filter(tx => 
      tx.type === 'CREDENTIAL_ISSUED' && !tx.data.credential.revoked
    );

    res.json({
      studentId,
      certificates: certificates.map(cert => ({
        credentialHash: cert.data.credential.credentialHash,
        credentialType: cert.data.credential.credentialType,
        details: cert.data.credential.details,
        issuedAt: cert.data.credential.issuedAt,
        issuerId: cert.data.credential.issuerId,
        blockIndex: cert.blockIndex,
        timestamp: cert.timestamp
      }))
    });

  } catch (error) {
    console.error('Get certificates error:', error);
    res.status(500).json({ message: 'Failed to retrieve certificates' });
  }
});

module.exports = router;
