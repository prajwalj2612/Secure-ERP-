const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class DigitalSignatureService {
  constructor() {
    this.keysDirectory = path.join(__dirname, '../keys');
    this.ensureKeysDirectory();
    this.authorityKeys = new Map();
    this.initializeAuthorityKeys();
  }

  ensureKeysDirectory() {
    if (!fs.existsSync(this.keysDirectory)) {
      fs.mkdirSync(this.keysDirectory, { recursive: true });
    }
  }

  // Initialize authority keys for different roles
  async initializeAuthorityKeys() {
    const authorities = ['admin', 'faculty', 'examination', 'admission'];
    
    for (const authority of authorities) {
      const keyPath = path.join(this.keysDirectory, `${authority}_key.pem`);
      const pubKeyPath = path.join(this.keysDirectory, `${authority}_public.pem`);
      
      if (!fs.existsSync(keyPath)) {
        await this.generateKeyPair(authority);
      }
      
      const privateKey = fs.readFileSync(keyPath, 'utf8');
      const publicKey = fs.readFileSync(pubKeyPath, 'utf8');
      
      this.authorityKeys.set(authority, { privateKey, publicKey });
    }
  }

  // Generate RSA key pair for authority
  async generateKeyPair(authority) {
    return new Promise((resolve, reject) => {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: {
          type: 'spki',
          format: 'pem'
        },
        privateKeyEncoding: {
          type: 'pkcs8',
          format: 'pem'
        }
      });

      const keyPath = path.join(this.keysDirectory, `${authority}_key.pem`);
      const pubKeyPath = path.join(this.keysDirectory, `${authority}_public.pem`);
      
      fs.writeFileSync(keyPath, privateKey);
      fs.writeFileSync(pubKeyPath, publicKey);
      
      resolve({ publicKey, privateKey });
    });
  }

  // Sign document with authority's private key
  signDocument(documentHash, authority, signerId) {
    try {
      const authorityKey = this.authorityKeys.get(authority);
      if (!authorityKey) {
        throw new Error(`Authority ${authority} not found`);
      }

      const sign = crypto.createSign('RSA-SHA256');
      sign.update(documentHash);
      
      const signature = sign.sign(authorityKey.privateKey, 'base64');
      
      // Create signature metadata
      const signatureData = {
        documentHash,
        signature,
        authority,
        signerId,
        timestamp: new Date().toISOString(),
        algorithm: 'RSA-SHA256'
      };

      return signatureData;
    } catch (error) {
      console.error('Document signing failed:', error);
      throw new Error('Failed to sign document');
    }
  }

  // Verify document signature
  verifySignature(documentHash, signatureData) {
    try {
      const authorityKey = this.authorityKeys.get(signatureData.authority);
      if (!authorityKey) {
        throw new Error(`Authority ${signatureData.authority} not found`);
      }

      const verify = crypto.createVerify('RSA-SHA256');
      verify.update(documentHash);
      
      const isValid = verify.verify(authorityKey.publicKey, signatureData.signature, 'base64');
      
      return {
        valid: isValid,
        authority: signatureData.authority,
        signerId: signatureData.signerId,
        timestamp: signatureData.timestamp,
        algorithm: signatureData.algorithm
      };
    } catch (error) {
      console.error('Signature verification failed:', error);
      return {
        valid: false,
        error: 'Verification process failed'
      };
    }
  }

  // Create digital certificate
  createCertificate(studentData, authority, issuerId) {
    const certificate = {
      certificateId: crypto.randomUUID(),
      studentId: studentData.studentId,
      studentName: studentData.name,
      course: studentData.course,
      grade: studentData.grade,
      issueDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
      authority,
      issuerId,
      metadata: studentData.metadata || {}
    };

    // Create certificate hash
    const certificateHash = crypto.createHash('sha256')
      .update(JSON.stringify(certificate))
      .digest('hex');

    // Sign the certificate
    const signature = this.signDocument(certificateHash, authority, issuerId);

    return {
      ...certificate,
      certificateHash,
      signature: signature.signature
    };
  }

  // Verify certificate authenticity
  verifyCertificate(certificate) {
    try {
      const { certificateHash, signature, authority, ...certData } = certificate;
      
      // Recreate certificate hash
      const recomputedHash = crypto.createHash('sha256')
        .update(JSON.stringify({
          certificateId: certData.certificateId,
          studentId: certData.studentId,
          studentName: certData.studentName,
          course: certData.course,
          grade: certData.grade,
          issueDate: certData.issueDate,
          expiryDate: certData.expiryDate,
          authority: certData.authority,
          issuerId: certData.issuerId,
          metadata: certData.metadata
        }))
        .digest('hex');

      // Verify hash matches
      if (recomputedHash !== certificateHash) {
        return {
          valid: false,
          error: 'Certificate hash mismatch'
        };
      }

      // Verify signature
      const signatureVerification = this.verifySignature(certificateHash, {
        signature,
        authority,
        signerId: certData.issuerId,
        timestamp: certData.issueDate,
        algorithm: 'RSA-SHA256'
      });

      // Check expiry
      const isExpired = new Date() > new Date(certData.expiryDate);

      return {
        valid: signatureVerification.valid && !isExpired,
        authority: signatureVerification.authority,
        issuerId: signatureVerification.signerId,
        issueDate: certData.issueDate,
        expiryDate: certData.expiryDate,
        isExpired,
        signatureValid: signatureVerification.valid
      };
    } catch (error) {
      console.error('Certificate verification failed:', error);
      return {
        valid: false,
        error: 'Certificate verification failed'
      };
    }
  }

  // Get public key for authority (for external verification)
  getPublicKey(authority) {
    const authorityKey = this.authorityKeys.get(authority);
    if (!authorityKey) {
      throw new Error(`Authority ${authority} not found`);
    }
    return authorityKey.publicKey;
  }

  // Batch sign multiple documents
  batchSignDocuments(documents, authority, signerId) {
    const results = [];
    
    for (const doc of documents) {
      try {
        const signature = this.signDocument(doc.hash, authority, signerId);
        results.push({
          documentId: doc.id,
          success: true,
          signature
        });
      } catch (error) {
        results.push({
          documentId: doc.id,
          success: false,
          error: error.message
        });
      }
    }
    
    return results;
  }

  // Create timestamp for non-repudiation
  createTimestamp() {
    const timestampData = {
      timestamp: new Date().toISOString(),
      nonce: crypto.randomBytes(16).toString('hex'),
      serverId: process.env.SERVER_ID || 'erp-server-1'
    };

    const timestampHash = crypto.createHash('sha256')
      .update(JSON.stringify(timestampData))
      .digest('hex');

    return {
      ...timestampData,
      timestampHash
    };
  }
}

module.exports = new DigitalSignatureService();
