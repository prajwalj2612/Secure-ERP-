const crypto = require('crypto');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

// Enhanced Document Verification Service
class DocumentVerificationService {
  constructor() {
    this.useIPFS = false; // Disabled for compatibility
    this.ensureStorageDirectory();
  }

  ensureStorageDirectory() {
    const storageDir = path.join(__dirname, '../storage/documents');
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
  }

  // SHA-256 Document Hashing
  generateDocumentHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  // Upload document to local storage
  async uploadToIPFS(buffer, filename) {
    try {
      const hash = this.generateDocumentHash(buffer);
      const storagePath = path.join(__dirname, '../storage/documents', `${hash}_${filename}`);
      
      // Save file locally
      fs.writeFileSync(storagePath, buffer);
      
      return {
        ipfsHash: `local_${hash}`,
        size: buffer.length,
        filename,
        fallback: true,
        localPath: storagePath
      };
    } catch (error) {
      console.error('Document upload failed:', error);
      throw new Error('Document upload failed');
    }
  }

  // Generate QR Code for document verification
  async generateVerificationQR(documentId, hash) {
    try {
      const verificationUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/verify/${documentId}`;
      const qrCodeData = await QRCode.toDataURL(verificationUrl);
      return qrCodeData;
    } catch (error) {
      console.error('QR Code generation failed:', error);
      throw new Error('QR Code generation failed');
    }
  }

  // Create document verification record
  async createDocumentRecord(documentData, uploadedBy, documentType) {
    const {
      buffer,
      filename,
      mimetype,
      size
    } = documentData;

    // Generate SHA-256 hash
    const documentHash = this.generateDocumentHash(buffer);

    // Upload to IPFS
    const ipfsData = await this.uploadToIPFS(buffer, filename);

    // Generate QR Code
    const qrCode = await this.generateVerificationQR(documentHash, documentHash);

    // Create document record
    const documentRecord = {
      documentId: crypto.randomUUID(),
      filename,
      mimetype,
      size,
      documentHash,
      ipfsHash: ipfsData.ipfsHash,
      uploadedBy,
      documentType,
      uploadedAt: new Date(),
      qrCode,
      verificationStatus: 'pending',
      blockchainTxId: null,
      isFallback: ipfsData.fallback || false
    };

    return documentRecord;
  }

  // Verify document integrity
  async verifyDocument(documentId, providedBuffer) {
    try {
      // Get document record from database
      const Document = mongoose.model('Document');
      const document = await Document.findOne({ documentId });

      if (!document) {
        return {
          valid: false,
          error: 'Document not found'
        };
      }

      // Generate hash of provided document
      const providedHash = this.generateDocumentHash(providedBuffer);

      // Compare with stored hash
      const isValid = providedHash === document.documentHash;

      return {
        valid: isValid,
        documentId,
        filename: document.filename,
        uploadedAt: document.uploadedAt,
        documentType: document.documentType,
        ipfsHash: document.ipfsHash,
        verificationTime: new Date(),
        tampered: !isValid
      };
    } catch (error) {
      console.error('Document verification failed:', error);
      return {
        valid: false,
        error: 'Verification process failed'
      };
    }
  }

  // Batch document verification
  async verifyMultipleDocuments(documentIds) {
    const results = [];
    for (const docId of documentIds) {
      try {
        const result = await this.verifyDocument(docId);
        results.push(result);
      } catch (error) {
        results.push({
          documentId: docId,
          valid: false,
          error: error.message
        });
      }
    }
    return results;
  }

  // Generate audit trail for document
  async generateAuditTrail(documentId) {
    const Document = mongoose.model('Document');
    const document = await Document.findOne({ documentId });

    if (!document) {
      throw new Error('Document not found');
    }

    return {
      documentId,
      filename: document.filename,
      uploadedBy: document.uploadedBy,
      uploadedAt: document.uploadedAt,
      documentHash: document.documentHash,
      ipfsHash: document.ipfsHash,
      verificationHistory: document.verificationHistory || [],
      accessLog: document.accessLog || [],
      lastVerified: document.lastVerified,
      blockchainTxId: document.blockchainTxId
    };
  }

  // Check document tampering
  async checkTampering(documentId) {
    const verification = await this.verifyDocument(documentId);
    
    if (!verification.valid) {
      // Log tampering attempt
      await this.logSecurityEvent({
        type: 'DOCUMENT_TAMPERING',
        documentId,
        timestamp: new Date(),
        severity: 'HIGH'
      });
    }

    return verification;
  }

  // Log security events
  async logSecurityEvent(eventData) {
    const SecurityEvent = mongoose.model('SecurityEvent');
    const event = new SecurityEvent(eventData);
    await event.save();
  }
}

module.exports = new DocumentVerificationService();
