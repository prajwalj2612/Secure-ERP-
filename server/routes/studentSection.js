const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const { rbac } = require('../middleware/rbac');
const Student = require('../models/Student');
const StudentDocument = require('../models/StudentDocument');
const blockchainService = require('../services/blockchain');

const router = express.Router();

// Get Student Section dashboard data
router.get('/dashboard', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    // Get all students
    const students = await Student.find({}).sort({ name: 1 });
    const totalStudents = students.length;

    // Get all documents
    const documents = await StudentDocument.find({})
      .populate('studentId', 'name rollNo email')
      .populate('uploadedBy', 'name email')
      .sort({ timestamp: -1 });

    // Calculate statistics
    const stats = {
      totalStudents,
      activeStudents: students.filter(s => s.isActive).length,
      totalDocuments: documents.length,
      pendingVerification: documents.filter(d => d.verificationStatus === 'pending').length,
      verifiedDocuments: documents.filter(d => d.verificationStatus === 'verified').length,
      tamperedDocuments: documents.filter(d => d.verificationStatus === 'tampered').length,
      recentUploads: documents.filter(d => {
        const uploadDate = new Date(d.timestamp);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return uploadDate > weekAgo;
      }).length
    };

    // Department-wise student distribution
    const departmentStats = {};
    students.forEach(student => {
      const dept = student.branch || 'Unknown';
      departmentStats[dept] = (departmentStats[dept] || 0) + 1;
    });

    // Recent activities
    const recentActivities = documents.slice(0, 10).map(doc => ({
      type: 'document_upload',
      studentName: doc.studentId?.name || 'Unknown',
      documentType: doc.documentType,
      documentName: doc.documentName,
      status: doc.verificationStatus,
      timestamp: doc.timestamp,
      action: 'Verify Document'
    }));

    // Admission statistics
    const admissionStats = {
      totalAdmissions: students.length,
      thisMonth: students.filter(s => {
        const admissionDate = new Date(s.admissionDate || s.createdAt);
        const thisMonth = new Date();
        thisMonth.setDate(1);
        return admissionDate >= thisMonth;
      }).length,
      pendingApprovals: students.filter(s => s.admissionStatus === 'pending').length,
      approved: students.filter(s => s.admissionStatus === 'approved').length
    };

    res.json({
      stats,
      departmentStats,
      recentActivities,
      admissionStats,
      documents: documents.slice(0, 20), // Recent 20 documents
      students: students.slice(0, 20) // Recent 20 students
    });

  } catch (error) {
    console.error('Student Section dashboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all students with detailed information
router.get('/students', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, department, admissionStatus, sortBy = 'name', sortOrder = 'asc' } = req.query;

    // Build query
    let query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (department) {
      query.branch = department;
    }

    if (admissionStatus) {
      query.admissionStatus = admissionStatus;
    }

    // Sort options
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get students with pagination
    const students = await Student.find(query)
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Student.countDocuments(query);

    // Get document counts for each student
    const studentIds = students.map(s => s._id);
    const documentCounts = await StudentDocument.aggregate([
      { $match: { studentId: { $in: studentIds } } },
      { $group: { _id: '$studentId', count: { $sum: 1 } } }
    ]);

    const docCountMap = {};
    documentCounts.forEach(item => {
      docCountMap[item._id] = item.count;
    });

    // Add document counts to students
    const studentsWithDocCount = students.map(student => ({
      ...student.toObject(),
      documentCount: docCountMap[student._id] || 0
    }));

    res.json({
      students: studentsWithDocCount,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ message: 'Failed to retrieve students' });
  }
});

// Get detailed student profile
router.get('/students/:studentId', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { studentId } = req.params;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Get student documents
    const documents = await StudentDocument.find({ studentId })
      .populate('uploadedBy', 'name email')
      .sort({ timestamp: -1 });

    // Get document statistics
    const docStats = {
      total: documents.length,
      verified: documents.filter(d => d.verificationStatus === 'verified').length,
      pending: documents.filter(d => d.verificationStatus === 'pending').length,
      tampered: documents.filter(d => d.verificationStatus === 'tampered').length
    };

    // Get admission history (mock data for now)
    const admissionHistory = [
      {
        date: student.admissionDate || student.createdAt,
        status: student.admissionStatus || 'approved',
        action: 'Application Submitted',
        performedBy: 'Student'
      },
      {
        date: student.admissionDate || student.createdAt,
        status: 'approved',
        action: 'Admission Approved',
        performedBy: 'Student Section'
      }
    ];

    res.json({
      student,
      documents,
      docStats,
      admissionHistory
    });

  } catch (error) {
    console.error('Get student profile error:', error);
    res.status(500).json({ message: 'Failed to retrieve student profile' });
  }
});

// Get all documents for verification
router.get('/documents', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, documentType, search, sortBy = 'timestamp', sortOrder = 'desc' } = req.query;

    // Build query
    let query = {};
    
    if (status) {
      query.verificationStatus = status;
    }

    if (documentType) {
      query.documentType = documentType;
    }

    if (search) {
      query.$or = [
        { documentName: { $regex: search, $options: 'i' } },
        { 'metadata.description': { $regex: search, $options: 'i' } }
      ];
    }

    // Sort options
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get documents with pagination
    const documents = await StudentDocument.find(query)
      .populate('studentId', 'name rollNo email branch')
      .populate('uploadedBy', 'name email')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await StudentDocument.countDocuments(query);

    res.json({
      documents,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ message: 'Failed to retrieve documents' });
  }
});

// Verify document
router.post('/documents/:documentId/verify', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { documentId } = req.params;
    const { verificationStatus, notes, action } = req.body;

    const document = await StudentDocument.findById(documentId)
      .populate('studentId', 'name rollNo email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update verification status
    document.verificationStatus = verificationStatus;
    document.verified = verificationStatus === 'verified';
    document.lastVerified = new Date();
    document.verificationAttempts += 1;

    // Add to audit trail
    document.auditTrail.push({
      action: action || 'verified',
      performedBy: req.user._id,
      details: {
        verificationStatus,
        notes,
        previousStatus: document.verificationStatus,
        verifiedBy: req.user.name
      }
    });

    await document.save();

    // If document is verified, create blockchain record
    if (verificationStatus === 'verified') {
      try {
        const blockchainData = {
          documentId: document._id.toString(),
          studentId: document.studentId._id.toString(),
          studentName: document.studentId.name,
          documentType: document.documentType,
          documentName: document.documentName,
          fileHash: document.fileHash,
          verifiedBy: req.user._id.toString(),
          verifiedByName: req.user.name,
          verificationDate: new Date().toISOString()
        };

        const blockchainResult = await blockchainService.createVerificationRecord(blockchainData);
        document.blockchainTxId = blockchainResult.verificationHash;
        await document.save();
      } catch (blockchainError) {
        console.error('Blockchain verification error:', blockchainError);
        // Continue even if blockchain fails
      }
    }

    res.json({
      message: `Document ${verificationStatus} successfully`,
      document: {
        id: document._id,
        documentName: document.documentName,
        documentType: document.documentType,
        verificationStatus: document.verificationStatus,
        verified: document.verified,
        lastVerified: document.lastVerified
      }
    });

  } catch (error) {
    console.error('Verify document error:', error);
    res.status(500).json({ message: 'Failed to verify document' });
  }
});

// Reject document
router.post('/documents/:documentId/reject', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { documentId } = req.params;
    const { notes } = req.body;

    const document = await StudentDocument.findById(documentId)
      .populate('studentId', 'name rollNo email');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update verification status
    document.verificationStatus = 'rejected';
    document.verified = false;
    document.lastVerified = new Date();
    document.verificationAttempts += 1;

    // Add to audit trail
    document.auditTrail.push({
      action: 'rejected',
      performedBy: req.user._id,
      details: {
        verificationStatus: 'rejected',
        notes,
        previousStatus: document.verificationStatus,
        rejectedBy: req.user.name
      }
    });

    await document.save();

    res.json({
      message: 'Document rejected successfully',
      document: {
        id: document._id,
        documentName: document.documentName,
        documentType: document.documentType,
        verificationStatus: document.verificationStatus,
        verified: document.verified,
        lastVerified: document.lastVerified
      }
    });

  } catch (error) {
    console.error('Reject document error:', error);
    res.status(500).json({ message: 'Failed to reject document' });
  }
});

// Manage student admission
router.put('/students/:studentId/admission', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { studentId } = req.params;
    const { admissionStatus, notes, action } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Update admission status
    student.admissionStatus = admissionStatus;
    student.admissionNotes = notes;
    student.admissionUpdatedBy = req.user._id;
    student.admissionUpdatedAt = new Date();

    await student.save();

    res.json({
      message: 'Student admission status updated',
      student: {
        id: student._id,
        name: student.name,
        rollNo: student.rollNo,
        admissionStatus: student.admissionStatus,
        admissionUpdatedAt: student.admissionUpdatedAt
      }
    });

  } catch (error) {
    console.error('Admission update error:', error);
    res.status(500).json({ message: 'Failed to update admission status' });
  }
});

// Get admission applications
router.get('/admissions', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = {};
    if (status) {
      query.admissionStatus = status;
    }

    const students = await Student.find(query)
      .sort({ admissionDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Student.countDocuments(query);

    res.json({
      students,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get admissions error:', error);
    res.status(500).json({ message: 'Failed to retrieve admissions' });
  }
});

// Generate reports
router.get('/reports', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { reportType, startDate, endDate } = req.query;

    let reportData = {};

    switch (reportType) {
      case 'student_summary':
        const students = await Student.find({});
        const departments = {};
        students.forEach(student => {
          const dept = student.branch || 'Unknown';
          departments[dept] = (departments[dept] || 0) + 1;
        });

        reportData = {
          totalStudents: students.length,
          activeStudents: students.filter(s => s.isActive).length,
          departments,
          admissionStatus: {
            approved: students.filter(s => s.admissionStatus === 'approved').length,
            pending: students.filter(s => s.admissionStatus === 'pending').length,
            rejected: students.filter(s => s.admissionStatus === 'rejected').length
          }
        };
        break;

      case 'document_summary':
        const documents = await StudentDocument.find({});
        reportData = {
          totalDocuments: documents.length,
          verificationStatus: {
            verified: documents.filter(d => d.verificationStatus === 'verified').length,
            pending: documents.filter(d => d.verificationStatus === 'pending').length,
            tampered: documents.filter(d => d.verificationStatus === 'tampered').length
          },
          documentTypes: {}
        };

        documents.forEach(doc => {
          reportData.documentTypes[doc.documentType] = (reportData.documentTypes[doc.documentType] || 0) + 1;
        });
        break;

      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    res.json({
      reportType,
      generatedAt: new Date(),
      data: reportData
    });

  } catch (error) {
    console.error('Generate reports error:', error);
    res.status(500).json({ message: 'Failed to generate report' });
  }
});

// Bulk document verification
router.post('/documents/bulk-verify', auth, rbac.canAccessStudentSection, async (req, res) => {
  try {
    const { documentIds, verificationStatus, notes } = req.body;

    if (!Array.isArray(documentIds) || documentIds.length === 0) {
      return res.status(400).json({ message: 'Invalid document IDs' });
    }

    const results = [];
    
    for (const documentId of documentIds) {
      try {
        const document = await StudentDocument.findById(documentId);
        if (document) {
          document.verificationStatus = verificationStatus;
          document.verified = verificationStatus === 'verified';
          document.lastVerified = new Date();
          document.verificationAttempts += 1;

          document.auditTrail.push({
            action: 'verified',
            performedBy: req.user._id,
            details: {
              verificationStatus,
              notes,
              bulkVerification: true,
              verifiedBy: req.user.name
            }
          });

          await document.save();
          results.push({ documentId, success: true });
        } else {
          results.push({ documentId, success: false, error: 'Document not found' });
        }
      } catch (error) {
        results.push({ documentId, success: false, error: error.message });
      }
    }

    res.json({
      message: 'Bulk verification completed',
      results,
      successCount: results.filter(r => r.success).length,
      failureCount: results.filter(r => !r.success).length
    });

  } catch (error) {
    console.error('Bulk verification error:', error);
    res.status(500).json({ message: 'Bulk verification failed' });
  }
});

module.exports = router;
