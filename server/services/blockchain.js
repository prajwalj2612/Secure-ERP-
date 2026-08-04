const crypto = require('crypto');

class BlockchainSecurity {
  constructor() {
    this.chain = [];
    this.difficulty = 4;
    this.pendingTransactions = [];
    this.createGenesisBlock();
  }

  createGenesisBlock() {
    const genesisBlock = {
      index: 0,
      timestamp: Date.now(),
      transactions: [],
      previousHash: '0',
      nonce: 0,
      hash: this.calculateHash({ index: 0, previousHash: '0', nonce: 0 })
    };
    this.chain.push(genesisBlock);
  }

  calculateHash(block) {
    return crypto.createHash('sha256')
      .update(JSON.stringify(block))
      .digest('hex');
  }

  createTransaction(transaction) {
    // Add digital signature
    transaction.timestamp = Date.now();
    transaction.transactionHash = this.calculateHash(transaction);
    
    this.pendingTransactions.push(transaction);
    return transaction.transactionHash;
  }

  minePendingTransactions() {
    const newBlock = {
      index: this.chain.length,
      timestamp: Date.now(),
      transactions: [...this.pendingTransactions],
      previousHash: this.chain[this.chain.length - 1].hash,
      nonce: 0
    };

    // Proof of Work
    newBlock.hash = this.proofOfWork(newBlock);
    
    this.chain.push(newBlock);
    this.pendingTransactions = [];
    
    return newBlock;
  }

  proofOfWork(block) {
    while (true) {
      block.hash = this.calculateHash(block);
      if (block.hash.substring(0, this.difficulty) === Array(this.difficulty + 1).join('0')) {
        return block.hash;
      }
      block.nonce++;
    }
  }

  verifyChainIntegrity() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // Verify current block hash
      if (currentBlock.hash !== this.calculateHash(currentBlock)) {
        return false;
      }

      // Verify chain linkage
      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }
    return true;
  }

  // Smart Contract for Fee Management
  createFeeContract(studentId, amount, dueDate, installmentPlan = false) {
    const contract = {
      studentId,
      amount,
      dueDate,
      installmentPlan,
      paidAmount: 0,
      status: 'pending',
      penalties: 0,
      createdAt: Date.now()
    };

    return this.createTransaction({
      type: 'FEE_CONTRACT',
      contract,
      action: 'CREATE'
    });
  }

  processFeePayment(studentId, paymentAmount, paymentMethod) {
    const contract = this.findFeeContract(studentId);
    if (!contract) {
      throw new Error('Fee contract not found');
    }

    contract.paidAmount += paymentAmount;
    
    if (contract.paidAmount >= contract.amount) {
      contract.status = 'paid';
    } else if (Date.now() > contract.dueDate) {
      contract.penalties += (contract.amount - contract.paidAmount) * 0.1; // 10% penalty
      contract.status = 'overdue';
    }

    return this.createTransaction({
      type: 'FEE_PAYMENT',
      studentId,
      paymentAmount,
      paymentMethod,
      contract,
      action: 'PAYMENT'
    });
  }

  findFeeContract(studentId) {
    // Search through all blocks for the fee contract
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.type === 'FEE_CONTRACT' && tx.contract.studentId === studentId) {
          return tx.contract;
        }
      }
    }
    return null;
  }

  // Credential Verification
  issueCredential(studentId, credentialType, details, issuerId) {
    const credential = {
      studentId,
      credentialType, // 'degree', 'certificate', 'transcript'
      details,
      issuerId,
      issuedAt: Date.now(),
      revoked: false,
      credentialHash: crypto.createHash('sha256')
        .update(JSON.stringify({ studentId, credentialType, details }))
        .digest('hex')
    };

    return this.createTransaction({
      type: 'CREDENTIAL_ISSUED',
      credential,
      action: 'ISSUE'
    });
  }

  verifyCredential(credentialHash) {
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.type === 'CREDENTIAL_ISSUED' && 
            tx.credential.credentialHash === credentialHash && 
            !tx.credential.revoked) {
          return {
            valid: true,
            credential: tx.credential,
            blockIndex: block.index,
            timestamp: block.timestamp
          };
        }
      }
    }
    return { valid: false, reason: 'Credential not found or revoked' };
  }

  revokeCredential(credentialHash, reason, revokedBy) {
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.type === 'CREDENTIAL_ISSUED' &&
            tx.credential.credentialHash === credentialHash) {
          tx.credential.revoked = true;
          tx.credential.revokedAt = Date.now();
          tx.credential.revocationReason = reason;
          tx.credential.revokedBy = revokedBy;

          return this.createTransaction({
            type: 'CREDENTIAL_REVOKED',
            credentialHash,
            reason,
            revokedBy,
            action: 'REVOKE'
          });
        }
      }
    }
    return null;
  }

  // Document Record for Student Documents
  createDocumentRecord(documentData) {
    const document = {
      documentId: documentData.documentId,
      studentId: documentData.studentId,
      studentName: documentData.studentName,
      documentType: documentData.documentType,
      documentName: documentData.documentName,
      fileHash: documentData.fileHash,
      ipfsHash: documentData.ipfsHash,
      timestamp: documentData.timestamp,
      uploadedBy: documentData.uploadedBy,
      documentHash: crypto.createHash('sha256')
        .update(JSON.stringify({
          documentId: documentData.documentId,
          studentId: documentData.studentId,
          fileHash: documentData.fileHash,
          timestamp: documentData.timestamp
        }))
        .digest('hex')
    };

    const transaction = this.createTransaction({
      type: 'DOCUMENT_UPLOADED',
      document,
      action: 'UPLOAD'
    });

    return {
      documentHash: document.documentHash,
      transactionHash: transaction,
      blockNumber: this.chain.length
    };
  }

  // Verification Record for Document Verification
  createVerificationRecord(verificationData) {
    const verification = {
      documentId: verificationData.documentId,
      studentId: verificationData.studentId,
      studentName: verificationData.studentName,
      documentType: verificationData.documentType,
      documentName: verificationData.documentName,
      fileHash: verificationData.fileHash,
      verifiedBy: verificationData.verifiedBy,
      verifiedByName: verificationData.verifiedByName,
      verificationDate: verificationData.verificationDate,
      verificationHash: crypto.createHash('sha256')
        .update(JSON.stringify({
          documentId: verificationData.documentId,
          verifiedBy: verificationData.verifiedBy,
          verificationDate: verificationData.verificationDate
        }))
        .digest('hex')
    };

    const transaction = this.createTransaction({
      type: 'DOCUMENT_VERIFIED',
      verification,
      action: 'VERIFY'
    });

    return {
      verificationHash: verification.verificationHash,
      transactionHash: transaction,
      blockNumber: this.chain.length
    };
  }

  // Verify Document Record on Blockchain
  verifyDocumentRecord(documentHash, transactionHash) {
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.type === 'DOCUMENT_UPLOADED' &&
            tx.document.documentHash === documentHash &&
            tx.transactionHash === transactionHash) {
          return {
            isValid: true,
            document: tx.document,
            blockIndex: block.index,
            timestamp: block.timestamp
          };
        }
      }
    }
    return { isValid: false, reason: 'Document record not found on blockchain' };
  }

  // Grade Change Audit Trail
  recordGradeChange(studentId, courseId, oldGrade, newGrade, changedBy, reason) {
    const gradeChange = {
      studentId,
      courseId,
      oldGrade,
      newGrade,
      changedBy,
      reason,
      timestamp: Date.now(),
      approved: false
    };

    return this.createTransaction({
      type: 'GRADE_CHANGE',
      gradeChange,
      action: 'CHANGE'
    });
  }

  approveGradeChange(transactionHash, approvedBy) {
    // Find and approve the grade change
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if (tx.transactionHash === transactionHash && tx.type === 'GRADE_CHANGE') {
          tx.gradeChange.approved = true;
          tx.gradeChange.approvedBy = approvedBy;
          tx.gradeChange.approvedAt = Date.now();

          return this.createTransaction({
            type: 'GRADE_CHANGE_APPROVED',
            originalTransaction: transactionHash,
            approvedBy,
            action: 'APPROVE'
          });
        }
      }
    }
    throw new Error('Grade change transaction not found');
  }

  // Anomaly Detection Integration
  recordAnomaly(anomalyData, severity, detectedBy) {
    const anomaly = {
      ...anomalyData,
      severity,
      detectedBy,
      timestamp: Date.now(),
      investigated: false,
      resolved: false
    };

    return this.createTransaction({
      type: 'ANOMALY_DETECTED',
      anomaly,
      action: 'DETECT'
    });
  }

  // Get audit trail for specific entity
  getAuditTrail(entityId, entityType = 'student') {
    const trail = [];
    
    for (const block of this.chain) {
      for (const tx of block.transactions) {
        if ((entityType === 'student' && 
             (tx.studentId === entityId || 
              tx.contract?.studentId === entityId || 
              tx.credential?.studentId === entityId ||
              tx.gradeChange?.studentId === entityId)) ||
            (entityType === 'credential' && 
             tx.credential?.credentialHash === entityId)) {
          trail.push({
            transactionHash: tx.transactionHash,
            type: tx.type,
            blockIndex: block.index,
            timestamp: block.timestamp,
            data: tx
          });
        }
      }
    }

    return trail.sort((a, b) => a.timestamp - b.timestamp);
  }

  // Export chain for backup/verification
  exportChain() {
    return {
      chain: this.chain,
      integrity: this.verifyChainIntegrity(),
      totalBlocks: this.chain.length,
      totalTransactions: this.chain.reduce((sum, block) => sum + block.transactions.length, 0)
    };
  }
}

// Singleton instance for the application
const blockchainInstance = new BlockchainSecurity();

module.exports = blockchainInstance;
