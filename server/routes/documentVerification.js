const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const documentVerification = require('../services/documentVerification');
const digitalSignature = require('../services/digitalSignature');
const enhancedSecurity = require('../services/enhancedSecurity');
const Document = require('../models/Document');

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'));
    }
  }
});

// Upload and verify document
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    const { documentType, studentId } = req.body;
    const userId = req.user?.id;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    if (!documentType) {
      return res.status(400).json({ error: 'Document type is required' });
    }

    // Create document record
    const documentData = await documentVerification.createDocumentRecord(
      {
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      },
      userId,
      documentType
    );

    // Add metadata if provided
    if (studentId) {
      documentData.metadata = { studentId };
    }

    // Save to database
    const document = new Document(documentData);
    await document.save();

    // Log security event
    await enhancedSecurity.logSecurityEvent({
      type: 'DOCUMENT_UPLOAD',
      userId,
      documentId: document.documentId,
      filename: document.filename,
      ipAddress: req.ip,
      description: `Document ${document.filename} uploaded`
    });

    res.status(201).json({
      success: true,
      document: {
        documentId: document.documentId,
        filename: document.filename,
        documentType: document.documentType,
        uploadedAt: document.uploadedAt,
        qrCode: document.qrCode,
        verificationStatus: document.verificationStatus
      }
    });

  } catch (error) {
    console.error('Document upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Verify document integrity
router.post('/verify/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user?.id;

    // For API verification, we'll use the stored hash
    const document = await Document.findOne({ documentId });
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Verify document integrity
    const verification = await documentVerification.verifyDocument(documentId, null);
    
    // Log verification attempt
    await document.logAccess(userId, 'verification', req.ip);
    
    await enhancedSecurity.logSecurityEvent({
      type: verification.valid ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_TAMPERING',
      userId,
      documentId,
      ipAddress: req.ip,
      description: `Document verification: ${verification.valid ? 'Valid' : 'Tampered'}`
    });

    res.json({
      success: true,
      verification: {
        documentId: verification.documentId,
        filename: verification.filename,
        valid: verification.valid,
        uploadedAt: verification.uploadedAt,
        documentType: verification.documentType,
        tampered: verification.tampered,
        verificationTime: verification.verificationTime
      }
    });

  } catch (error) {
    console.error('Document verification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sign document with digital signature
router.post('/sign/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    const { authority } = req.body;
    const userId = req.user?.id;

    const document = await Document.findOne({ documentId });
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'documents',
      'sign',
      { userId, targetDepartment: document.metadata?.department }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    // Sign the document
    const signature = digitalSignature.signDocument(
      document.documentHash,
      authority,
      userId
    );

    // Update document with signature
    document.digitalSignature = signature;
    document.verificationStatus = 'verified';
    await document.save();

    // Log signing event
    await enhancedSecurity.logSecurityEvent({
      type: 'DOCUMENT_SIGNED',
      userId,
      documentId,
      authority,
      ipAddress: req.ip,
      description: `Document signed by ${authority}`
    });

    res.json({
      success: true,
      signature: {
        documentId: document.documentId,
        signature: signature.signature,
        authority: signature.authority,
        signerId: signature.signerId,
        timestamp: signature.timestamp,
        algorithm: signature.algorithm
      }
    });

  } catch (error) {
    console.error('Document signing error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get document audit trail
router.get('/audit/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user?.id;

    const auditTrail = await documentVerification.generateAuditTrail(documentId);
    
    // Log audit access
    await enhancedSecurity.logSecurityEvent({
      type: 'AUDIT_ACCESSED',
      userId,
      documentId,
      ipAddress: req.ip,
      description: `Document audit trail accessed`
    });

    res.json({
      success: true,
      auditTrail
    });

  } catch (error) {
    console.error('Audit trail error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Batch document verification
router.post('/verify-batch', async (req, res) => {
  try {
    const { documentIds } = req.body;
    const userId = req.user?.id;

    if (!Array.isArray(documentIds) || documentIds.length === 0) {
      return res.status(400).json({ error: 'Document IDs array is required' });
    }

    const results = await documentVerification.verifyMultipleDocuments(documentIds);
    
    // Log batch verification
    await enhancedSecurity.logSecurityEvent({
      type: 'BATCH_VERIFICATION',
      userId,
      documentCount: documentIds.length,
      ipAddress: req.ip,
      description: `Batch verification of ${documentIds.length} documents`
    });

    res.json({
      success: true,
      results,
      totalProcessed: documentIds.length,
      verifiedCount: results.filter(r => r.valid).length,
      tamperedCount: results.filter(r => !r.valid && !r.error).length
    });

  } catch (error) {
    console.error('Batch verification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get document by QR code
router.get('/qr/:documentHash', async (req, res) => {
  try {
    const { documentHash } = req.params;
    const userId = req.user?.id;

    const document = await Document.findOne({ documentHash });
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Log QR code access
    await document.logAccess(userId, 'qr_scan', req.ip);

    res.json({
      success: true,
      document: {
        documentId: document.documentId,
        filename: document.filename,
        documentType: document.documentType,
        uploadedAt: document.uploadedAt,
        verificationStatus: document.verificationStatus,
        uploadedBy: document.uploadedBy
      }
    });

  } catch (error) {
    console.error('QR code verification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's documents
router.get('/my-documents', async (req, res) => {
  try {
    const userId = req.user?.id;
    const { documentType, status } = req.query;

    const query = { uploadedBy: userId };
    if (documentType) query.documentType = documentType;
    if (status) query.verificationStatus = status;

    const documents = await Document.find(query)
      .sort({ uploadedAt: -1 })
      .select('-ipfsHash -digitalSignature');

    res.json({
      success: true,
      documents,
      total: documents.length
    });

  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get verification statistics
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user?.id;
    
    // Check admin permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'documents',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const stats = await Document.getVerificationStats();
    const totalDocuments = await Document.countDocuments();
    const recentUploads = await Document.countDocuments({
      uploadedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });

    res.json({
      success: true,
      statistics: {
        totalDocuments,
        recentUploads,
        verificationStatus: stats,
        documentTypes: await Document.aggregate([
          { $group: { _id: '$documentType', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ])
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
