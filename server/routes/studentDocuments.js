const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs').promises;
const auth = require('../middleware/auth');
const StudentDocument = require('../models/StudentDocument');
const Student = require('../models/Student');
const blockchainService = require('../services/blockchain');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/documents');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, JPG, PNG, and Word documents are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Upload document with blockchain verification
router.post('/upload', auth, upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { documentType, documentName, description, tags, issuer, issueDate, expiryDate, documentNumber } = req.body;

    // Get student information - use name to link User to Student
    const student = await Student.findOne({ name: req.user.name });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Calculate file hash
    const fileBuffer = await fs.readFile(req.file.path);
    const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Check for duplicate files
    const existingDoc = await StudentDocument.findOne({ fileHash });
    if (existingDoc) {
      await fs.unlink(req.file.path); // Clean up uploaded file
      return res.status(400).json({ message: 'Document already exists' });
    }

    // Upload to IPFS (simulated - in production, use actual IPFS)
    const ipfsHash = await uploadToIPFS(fileBuffer, req.file.originalname);

    // Create blockchain record
    const blockchainData = {
      studentId: student._id.toString(),
      studentName: student.name,
      documentType,
      documentName,
      fileHash,
      ipfsHash,
      timestamp: new Date().toISOString(),
      uploadedBy: req.user._id.toString()
    };

    const blockchainResult = await blockchainService.createDocumentRecord(blockchainData);

    // Save document record
    const document = new StudentDocument({
      studentId: student._id,
      documentType,
      documentName,
      originalFileName: req.file.originalname,
      fileHash,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      ipfsHash,
      blockchainHash: blockchainResult.documentHash,
      transactionHash: blockchainResult.transactionHash,
      blockNumber: blockchainResult.blockNumber,
      uploadedBy: req.user._id,
      metadata: {
        description,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
        issuer,
        issueDate: issueDate ? new Date(issueDate) : undefined,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
        documentNumber
      }
    });

    await document.save();

    // Clean up local file
    await fs.unlink(req.file.path);

    res.status(201).json({
      message: 'Document uploaded successfully',
      document: {
        id: document._id,
        documentName: document.documentName,
        documentType: document.documentType,
        fileHash: document.fileHash,
        blockchainHash: document.blockchainHash,
        transactionHash: document.transactionHash,
        blockNumber: document.blockNumber,
        timestamp: document.timestamp,
        verificationStatus: document.verificationStatus
      }
    });

  } catch (error) {
    console.error('Document upload error:', error);
    
    // Clean up file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json({ 
      message: 'Document upload failed', 
      error: error.message 
    });
  }
});

// Get student documents
router.get('/my-documents', auth, async (req, res) => {
  try {
    const student = await Student.findOne({ name: req.user.name });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const documents = await StudentDocument.getStudentDocuments(student._id, req.user._id);

    res.json({
      documents,
      totalDocuments: documents.length,
      verificationStats: {
        verified: documents.filter(doc => doc.verificationStatus === 'verified').length,
        pending: documents.filter(doc => doc.verificationStatus === 'pending').length,
        tampered: documents.filter(doc => doc.verificationStatus === 'tampered').length
      }
    });

  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ message: 'Failed to retrieve documents' });
  }
});

// Verify document integrity
router.post('/verify/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;

    // Get document
    const document = await StudentDocument.findById(documentId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check access permissions
    const student = await Student.findOne({ name: req.user.name });
    if (!student || document.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get file from IPFS (simulated)
    const fileBuffer = await getFromIPFS(document.ipfsHash);
    
    // Calculate current hash
    const currentHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Verify integrity
    const verificationResult = await StudentDocument.verifyIntegrity(documentId, currentHash);

    // Verify on blockchain
    const blockchainVerification = await blockchainService.verifyDocumentRecord(
      document.blockchainHash,
      document.transactionHash
    );

    res.json({
      verificationResult,
      blockchainVerification,
      isAuthentic: verificationResult.isIntact && blockchainVerification.isValid,
      verificationDetails: {
        documentHash: document.fileHash,
        currentHash,
        blockchainHash: document.blockchainHash,
        transactionHash: document.transactionHash,
        blockNumber: document.blockNumber,
        timestamp: document.timestamp,
        verificationAttempts: document.verificationAttempts
      }
    });

  } catch (error) {
    console.error('Document verification error:', error);
    res.status(500).json({ message: 'Verification failed', error: error.message });
  }
});

// Share document with others
router.post('/share/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;
    const { userId, accessLevel, expiresAt } = req.body;

    const document = await StudentDocument.findById(documentId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check ownership
    const student = await Student.findOne({ name: req.user.name });
    if (!student || document.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Add sharing record
    document.accessControl.sharedWith.push({
      userId,
      accessLevel,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined
    });

    // Add to audit trail
    document.auditTrail.push({
      action: 'shared',
      performedBy: req.user._id,
      details: {
        sharedWith: userId,
        accessLevel,
        expiresAt
      }
    });

    await document.save();

    res.json({
      message: 'Document shared successfully',
      shareId: document.accessControl.sharedWith[document.accessControl.sharedWith.length - 1]._id
    });

  } catch (error) {
    console.error('Document sharing error:', error);
    res.status(500).json({ message: 'Sharing failed', error: error.message });
  }
});

// Get document audit trail
router.get('/audit/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await StudentDocument.findById(documentId)
      .populate('auditTrail.performedBy', 'name email')
      .populate('studentId', 'name email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check access permissions
    const student = await Student.findOne({ name: req.user.name });
    if (!student || document.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      auditTrail: document.auditTrail,
      documentInfo: {
        documentName: document.documentName,
        documentType: document.documentType,
        uploadDate: document.timestamp,
        verificationStatus: document.verificationStatus,
        verificationAttempts: document.verificationAttempts
      }
    });

  } catch (error) {
    console.error('Get audit trail error:', error);
    res.status(500).json({ message: 'Failed to retrieve audit trail' });
  }
});

// Download document
router.get('/download/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await StudentDocument.findById(documentId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Check access permissions
    const student = await Student.findOne({ name: req.user.name });
    if (!student || document.studentId.toString() !== student._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get file from IPFS
    const fileBuffer = await getFromIPFS(document.ipfsHash);

    // Set headers
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${document.originalFileName}"`);
    res.setHeader('Content-Length', fileBuffer.length);

    // Send file
    res.send(fileBuffer);

    // Add to audit trail
    document.auditTrail.push({
      action: 'downloaded',
      performedBy: req.user._id,
      details: {
        fileName: document.originalFileName,
        fileSize: fileBuffer.length
      }
    });

    await document.save();

  } catch (error) {
    console.error('Document download error:', error);
    res.status(500).json({ message: 'Download failed', error: error.message });
  }
});

// View document (for student section/admin)
router.get('/view/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;

    console.log('View document request:', documentId, 'User:', req.user.role);

    const document = await StudentDocument.findById(documentId)
      .populate('studentId', 'name rollNo email');

    if (!document) {
      console.log('Document not found:', documentId);
      return res.status(404).json({ message: 'Document not found' });
    }

    console.log('Document found:', document.documentName, 'IPFS hash:', document.ipfsHash);

    // Student section and admin can view any document
    if (req.user.role !== 'student_section' && req.user.role !== 'admin') {
      // For students, check ownership
      const student = await Student.findOne({ name: req.user.name });
      if (!student || document.studentId.toString() !== student._id.toString()) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    // Get file from IPFS
    const fileBuffer = await getFromIPFS(document.ipfsHash);

    console.log('File buffer size:', fileBuffer.length);

    // Verify document integrity (tamper-proof check)
    const currentHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const isTampered = currentHash !== document.fileHash;

    console.log('Hash verification:', {
      originalHash: document.fileHash,
      currentHash: currentHash,
      isTampered: isTampered
    });

    // Update verification status if tampered
    if (isTampered && document.verificationStatus !== 'tampered') {
      document.verificationStatus = 'tampered';
      document.verified = false;
      document.auditTrail.push({
        action: 'tampered',
        performedBy: req.user._id,
        details: {
          originalHash: document.fileHash,
          currentHash: currentHash,
          detectedAt: new Date().toISOString()
        }
      });
    }

    // Add to audit trail
    document.auditTrail.push({
      action: 'viewed',
      performedBy: req.user._id,
      details: {
        fileName: document.originalFileName,
        fileSize: fileBuffer.length,
        hashVerified: !isTampered
      }
    });

    // Save document before sending response
    await document.save();

    // Set headers for inline viewing
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${document.originalFileName}"`);
    res.setHeader('Content-Length', fileBuffer.length);
    res.setHeader('X-Document-Hash', document.fileHash);
    res.setHeader('X-Current-Hash', currentHash);
    res.setHeader('X-Is-Tampered', isTampered.toString());
    res.setHeader('X-Blockchain-Hash', document.blockchainHash);
    res.setHeader('X-Transaction-Hash', document.transactionHash);
    res.setHeader('X-Block-Number', document.blockNumber.toString());

    // Send file
    res.send(fileBuffer);

  } catch (error) {
    console.error('Document view error:', error);
    // Only send error response if headers haven't been sent yet
    if (!res.headersSent) {
      res.status(500).json({ message: 'View failed', error: error.message });
    }
  }
});

// Verify document integrity (tamper-proof check)
router.get('/verify-integrity/:documentId', auth, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await StudentDocument.findById(documentId)
      .populate('studentId', 'name rollNo email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Get file from IPFS
    const fileBuffer = await getFromIPFS(document.ipfsHash);

    // Calculate current hash
    const currentHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const isTampered = currentHash !== document.fileHash;

    // Verify against blockchain
    const blockchainVerified = await blockchainService.verifyDocumentRecord(
      document.blockchainHash,
      document.transactionHash
    );

    res.json({
      documentId: document._id,
      documentName: document.documentName,
      documentType: document.documentType,
      studentName: document.studentId?.name,
      integrity: {
        originalHash: document.fileHash,
        currentHash: currentHash,
        isTampered: isTampered,
        verified: !isTampered
      },
      blockchain: {
        blockchainHash: document.blockchainHash,
        transactionHash: document.transactionHash,
        blockNumber: document.blockNumber,
        verified: blockchainVerified.isValid,
        blockIndex: blockchainVerified.blockIndex,
        timestamp: blockchainVerified.timestamp
      },
      uploadedAt: document.timestamp,
      lastVerified: document.lastVerified
    });

  } catch (error) {
    console.error('Verify integrity error:', error);
    res.status(500).json({ message: 'Verification failed', error: error.message });
  }
});

// Helper function to upload to IPFS (simulated - using disk storage)
async function uploadToIPFS(fileBuffer, fileName) {
  // In production, use actual IPFS
  // For now, store on disk and return a simulated hash
  const hash = crypto.createHash('sha256').update(fileBuffer + fileName + Date.now()).digest('hex');
  const ipfsHash = `Qm${hash.substring(0, 44)}`;

  // Store file on disk
  const uploadDir = path.join(__dirname, '../uploads/documents');
  await fs.mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, `${ipfsHash}.bin`);
  await fs.writeFile(filePath, fileBuffer);

  return ipfsHash;
}

// Helper function to get from IPFS (simulated - using disk storage)
async function getFromIPFS(ipfsHash) {
  // In production, retrieve from actual IPFS
  // For now, retrieve from disk storage
  const filePath = path.join(__dirname, '../uploads/documents', `${ipfsHash}.bin`);
  const fileBuffer = await fs.readFile(filePath);
  return fileBuffer;
}

module.exports = router;
