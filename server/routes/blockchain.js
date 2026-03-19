const express = require("express");
const router = express.Router();
const blockchain = require("../services/blockchain");

// Fee Management Smart Contracts
router.post("/fee-contract", (req, res) => {
  try {
    const { studentId, amount, dueDate, installmentPlan } = req.body;
    const transaction = blockchain.createFeeContract(studentId, amount, dueDate, installmentPlan);
    res.json({ success: true, transaction, message: "Fee contract created" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/fee-payment", (req, res) => {
  try {
    const { studentId, paymentAmount, paymentMethod } = req.body;
    const transaction = blockchain.processFeePayment(studentId, paymentAmount, paymentMethod);
    res.json({ success: true, transaction, message: "Payment processed" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/fee-contract/:studentId", (req, res) => {
  try {
    const contract = blockchain.findFeeContract(req.params.studentId);
    if (!contract) {
      return res.status(404).json({ error: "Fee contract not found" });
    }
    res.json({ contract });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Credential Management
router.post("/issue-credential", (req, res) => {
  try {
    const { studentId, credentialType, details, issuerId } = req.body;
    const transaction = blockchain.issueCredential(studentId, credentialType, details, issuerId);
    res.json({ success: true, transaction, message: "Credential issued" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/verify-credential/:credentialHash", (req, res) => {
  try {
    const verification = blockchain.verifyCredential(req.params.credentialHash);
    res.json(verification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/revoke-credential", (req, res) => {
  try {
    const { credentialHash, reason, revokedBy } = req.body;
    const transaction = blockchain.revokeCredential(credentialHash, reason, revokedBy);
    res.json({ success: true, transaction, message: "Credential revoked" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Grade Change Audit Trail
router.post("/grade-change", (req, res) => {
  try {
    const { studentId, courseId, oldGrade, newGrade, changedBy, reason } = req.body;
    const transaction = blockchain.recordGradeChange(studentId, courseId, oldGrade, newGrade, changedBy, reason);
    res.json({ success: true, transaction, message: "Grade change recorded" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/approve-grade-change", (req, res) => {
  try {
    const { transactionHash, approvedBy } = req.body;
    const transaction = blockchain.approveGradeChange(transactionHash, approvedBy);
    res.json({ success: true, transaction, message: "Grade change approved" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Anomaly Detection
router.post("/record-anomaly", (req, res) => {
  try {
    const { anomalyData, severity, detectedBy } = req.body;
    const transaction = blockchain.recordAnomaly(anomalyData, severity, detectedBy);
    res.json({ success: true, transaction, message: "Anomaly recorded" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Audit Trail
router.get("/audit-trail/:entityId", (req, res) => {
  try {
    const { entityType = 'student' } = req.query;
    const trail = blockchain.getAuditTrail(req.params.entityId, entityType);
    res.json({ trail, totalEntries: trail.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Blockchain Management
router.post("/mine-block", (req, res) => {
  try {
    const newBlock = blockchain.minePendingTransactions();
    res.json({ success: true, block: newBlock, message: "Block mined successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/chain-status", (req, res) => {
  try {
    const status = blockchain.exportChain();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/verify-integrity", (req, res) => {
  try {
    const isValid = blockchain.verifyChainIntegrity();
    res.json({ valid: isValid, message: isValid ? "Chain integrity verified" : "Chain integrity compromised" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
