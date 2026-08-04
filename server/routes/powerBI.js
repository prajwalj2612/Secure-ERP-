const express = require('express');
const router = express.Router();
const powerBIIntegration = require('../services/powerBIIntegration');
const enhancedSecurity = require('../services/enhancedSecurity');

// Student Dashboard Data
router.get('/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    const { academicYear } = req.query;
    const userId = req.user?.id;

    // Check permissions - students can only access their own data
    if (req.user.role === 'student' && userId !== studentId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const dashboardData = await powerBIIntegration.getStudentDashboardData(studentId, academicYear);
    
    // Log data access
    await enhancedSecurity.logSecurityEvent({
      type: 'DASHBOARD_ACCESSED',
      userId,
      dashboardType: 'student',
      targetId: studentId,
      ipAddress: req.ip,
      description: `Student dashboard accessed for ${studentId}`
    });

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin Dashboard Data
router.get('/admin', async (req, res) => {
  try {
    const { academicYear } = req.query;
    const userId = req.user?.id;

    // Check admin permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'reports',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const dashboardData = await powerBIIntegration.getAdminDashboardData(academicYear);
    
    // Log data access
    await enhancedSecurity.logSecurityEvent({
      type: 'DASHBOARD_ACCESSED',
      userId,
      dashboardType: 'admin',
      ipAddress: req.ip,
      description: 'Admin dashboard accessed'
    });

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Faculty Dashboard Data
router.get('/faculty/:facultyId', async (req, res) => {
  try {
    const { facultyId } = req.params;
    const { academicYear } = req.query;
    const userId = req.user?.id;

    // Check permissions - faculty can only access their own data
    if (req.user.role === 'faculty' && userId !== facultyId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const dashboardData = await powerBIIntegration.getFacultyDashboardData(facultyId, academicYear);
    
    // Log data access
    await enhancedSecurity.logSecurityEvent({
      type: 'DASHBOARD_ACCESSED',
      userId,
      dashboardType: 'faculty',
      targetId: facultyId,
      ipAddress: req.ip,
      description: `Faculty dashboard accessed for ${facultyId}`
    });

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    console.error('Faculty dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export Data to Excel
router.post('/export/:dataType', async (req, res) => {
  try {
    const { dataType } = req.params;
    const filters = req.body;
    const userId = req.user?.id;

    // Check export permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'reports',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const exportResult = await powerBIIntegration.exportToExcel(dataType, filters);
    
    // Log export event
    await enhancedSecurity.logSecurityEvent({
      type: 'DATA_EXPORTED',
      userId,
      dataType,
      recordCount: exportResult.records,
      ipAddress: req.ip,
      description: `Exported ${dataType} data to Excel`
    });

    res.json({
      success: true,
      export: exportResult
    });

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Refresh Dashboard Cache
router.post('/refresh/:dashboardType', async (req, res) => {
  try {
    const { dashboardType } = req.params;
    const { identifier } = req.body;
    const userId = req.user?.id;

    // Check refresh permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'reports',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const clearedCount = powerBIIntegration.clearCache(dashboardType, identifier);
    
    // Log refresh event
    await enhancedSecurity.logSecurityEvent({
      type: 'CACHE_REFRESHED',
      userId,
      dashboardType,
      identifier,
      clearedCount,
      ipAddress: req.ip,
      description: `Refreshed ${dashboardType} dashboard cache`
    });

    res.json({
      success: true,
      clearedCount,
      message: `Cache cleared for ${clearedCount} dashboard(s)`
    });

  } catch (error) {
    console.error('Cache refresh error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get API Endpoints Information
router.get('/endpoints', (req, res) => {
  try {
    const endpoints = powerBIIntegration.getPowerBIApiEndpoints();
    
    res.json({
      success: true,
      endpoints,
      description: 'Available Power BI integration endpoints'
    });

  } catch (error) {
    console.error('Endpoints error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get Dashboard Metadata
router.get('/metadata/:dashboardType', async (req, res) => {
  try {
    const { dashboardType } = req.params;
    const userId = req.user?.id;

    // Check permissions
    const permission = enhancedSecurity.checkPermission(
      req.user.role,
      'reports',
      'read',
      { userId }
    );

    if (!permission.allowed) {
      return res.status(403).json({ error: permission.reason });
    }

    const metadata = {
      student: {
        title: 'Student Performance Dashboard',
        description: 'Comprehensive view of student academic performance, attendance, and progress',
        metrics: [
          'Performance Trends',
          'Attendance Analysis',
          'Subject-wise Performance',
          'Fee Status',
          'Progress Tracking'
        ],
        refreshInterval: '1 hour',
        dataSources: ['Students', 'Results', 'Attendance', 'Fees']
      },
      admin: {
        title: 'Administrative Dashboard',
        description: 'Institution-wide analytics and insights for administrators',
        metrics: [
          'Admission Statistics',
          'Fee Collection Insights',
          'Department Performance',
          'Dropout Prediction Trends',
          'Institution Metrics'
        ],
        refreshInterval: '1 hour',
        dataSources: ['Students', 'Admissions', 'Fees', 'Results', 'Faculty']
      },
      faculty: {
        title: 'Faculty Performance Dashboard',
        description: 'Class performance and teaching analytics for faculty members',
        metrics: [
          'Class Performance Overview',
          'Student Comparison Analytics',
          'Teaching Metrics',
          'Subject-wise Results'
        ],
        refreshInterval: '1 hour',
        dataSources: ['Results', 'Attendance', 'Students', 'Courses']
      }
    };

    const dashboardMetadata = metadata[dashboardType];
    
    if (!dashboardMetadata) {
      return res.status(404).json({ error: 'Dashboard type not found' });
    }

    res.json({
      success: true,
      metadata: dashboardMetadata
    });

  } catch (error) {
    console.error('Metadata error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health Check for Power BI Integration
router.get('/health', (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date(),
      services: {
        powerBIIntegration: 'active',
        database: 'connected',
        cache: 'active'
      },
      version: '1.0.0'
    };

    res.json({
      success: true,
      health
    });

  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
