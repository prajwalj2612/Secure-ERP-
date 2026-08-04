const mongoose = require('mongoose');
const XLSX = require('xlsx');

class PowerBIIntegrationService {
  constructor() {
    this.dataRefreshInterval = 60 * 60 * 1000; // 1 hour
    this.cache = new Map();
    this.lastRefresh = new Map();
  }

  // Generate Student Dashboard Data
  async getStudentDashboardData(studentId, academicYear = null) {
    try {
      const cacheKey = `student_${studentId}_${academicYear || 'current'}`;
      
      // Check cache
      if (this.isCacheValid(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      const Student = mongoose.model('Student');
      const Attendance = mongoose.model('Attendance');
      const Result = mongoose.model('Result');
      const Fee = mongoose.model('Fee');

      const student = await Student.findById(studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      // Academic Performance Trends
      const performanceTrends = await this.getPerformanceTrends(studentId, academicYear);
      
      // Attendance Analysis
      const attendanceAnalysis = await this.getAttendanceAnalysis(studentId, academicYear);
      
      // Subject-wise Performance
      const subjectPerformance = await this.getSubjectPerformance(studentId, academicYear);
      
      // Fee Status
      const feeStatus = await this.getFeeStatus(studentId);
      
      // Progress Tracking
      const progressTracking = await this.getProgressTracking(studentId);

      const dashboardData = {
        studentInfo: {
          id: student._id,
          name: student.name,
          rollNumber: student.rollNumber,
          course: student.course,
          semester: student.currentSemester,
          academicYear: academicYear || this.getCurrentAcademicYear()
        },
        performanceTrends,
        attendanceAnalysis,
        subjectPerformance,
        feeStatus,
        progressTracking,
        generatedAt: new Date(),
        nextRefresh: new Date(Date.now() + this.dataRefreshInterval)
      };

      // Cache the data
      this.cache.set(cacheKey, dashboardData);
      this.lastRefresh.set(cacheKey, Date.now());

      return dashboardData;
    } catch (error) {
      console.error('Error generating student dashboard data:', error);
      throw error;
    }
  }

  // Generate Admin Dashboard Data
  async getAdminDashboardData(academicYear = null) {
    try {
      const cacheKey = `admin_${academicYear || 'current'}`;
      
      if (this.isCacheValid(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      // Admission Statistics
      const admissionStats = await this.getAdmissionStatistics(academicYear);
      
      // Fee Collection Insights
      const feeInsights = await this.getFeeCollectionInsights(academicYear);
      
      // Department-wise Performance
      const departmentPerformance = await this.getDepartmentPerformance(academicYear);
      
      // Dropout Prediction Trends
      const dropoutTrends = await this.getDropoutPredictionTrends(academicYear);
      
      // Overall Institution Metrics
      const institutionMetrics = await this.getInstitutionMetrics(academicYear);

      const dashboardData = {
        academicYear: academicYear || this.getCurrentAcademicYear(),
        admissionStats,
        feeInsights,
        departmentPerformance,
        dropoutTrends,
        institutionMetrics,
        generatedAt: new Date(),
        nextRefresh: new Date(Date.now() + this.dataRefreshInterval)
      };

      this.cache.set(cacheKey, dashboardData);
      this.lastRefresh.set(cacheKey, Date.now());

      return dashboardData;
    } catch (error) {
      console.error('Error generating admin dashboard data:', error);
      throw error;
    }
  }

  // Generate Faculty Dashboard Data
  async getFacultyDashboardData(facultyId, academicYear = null) {
    try {
      const cacheKey = `faculty_${facultyId}_${academicYear || 'current'}`;
      
      if (this.isCacheValid(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      const Teacher = mongoose.model('Teacher');
      const faculty = await Teacher.findById(facultyId);
      
      if (!faculty) {
        throw new Error('Faculty not found');
      }

      // Class Performance Overview
      const classPerformance = await this.getClassPerformance(facultyId, academicYear);
      
      // Student Comparison Analytics
      const studentComparison = await this.getStudentComparison(facultyId, academicYear);
      
      // Teaching Metrics
      const teachingMetrics = await this.getTeachingMetrics(facultyId, academicYear);

      const dashboardData = {
        facultyInfo: {
          id: faculty._id,
          name: faculty.name,
          department: faculty.department,
          subjects: faculty.subjects
        },
        classPerformance,
        studentComparison,
        teachingMetrics,
        generatedAt: new Date(),
        nextRefresh: new Date(Date.now() + this.dataRefreshInterval)
      };

      this.cache.set(cacheKey, dashboardData);
      this.lastRefresh.set(cacheKey, Date.now());

      return dashboardData;
    } catch (error) {
      console.error('Error generating faculty dashboard data:', error);
      throw error;
    }
  }

  // Get Performance Trends for Student
  async getPerformanceTrends(studentId, academicYear) {
    const Result = mongoose.model('Result');
    
    const matchStage = { studentId };
    if (academicYear) {
      matchStage.academicYear = academicYear;
    }

    const results = await Result.aggregate([
      { $match: matchStage },
      { $sort: { semester: 1, examDate: 1 } },
      {
        $group: {
          _id: '$semester',
          averageMarks: { $avg: '$marks' },
          totalSubjects: { $sum: 1 },
          subjectsPassed: {
            $sum: { $cond: [{ $gte: ['$marks', 40] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return results.map(semester => ({
      semester: semester._id,
      averageMarks: Math.round(semester.averageMarks * 100) / 100,
      passRate: Math.round((semester.subjectsPassed / semester.totalSubjects) * 100),
      totalSubjects: semester.totalSubjects
    }));
  }

  // Get Attendance Analysis
  async getAttendanceAnalysis(studentId, academicYear) {
    const Attendance = mongoose.model('Attendance');
    
    const matchStage = { studentId };
    if (academicYear) {
      matchStage.academicYear = academicYear;
    }

    const attendanceData = await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            year: { $year: '$date' }
          },
          totalClasses: { $sum: 1 },
          presentClasses: {
            $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
          },
          absentClasses: {
            $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    return attendanceData.map(month => ({
      month: `${month._id.year}-${String(month._id.month).padStart(2, '0')}`,
      attendancePercentage: Math.round((month.presentClasses / month.totalClasses) * 100),
      totalClasses: month.totalClasses,
      presentClasses: month.presentClasses,
      absentClasses: month.absentClasses
    }));
  }

  // Get Subject-wise Performance
  async getSubjectPerformance(studentId, academicYear) {
    const Result = mongoose.model('Result');
    
    const matchStage = { studentId };
    if (academicYear) {
      matchStage.academicYear = academicYear;
    }

    const results = await Result.find(matchStage).sort({ subject: 1 });
    
    return results.map(result => ({
      subject: result.subject,
      marks: result.marks,
      maxMarks: result.maxMarks || 100,
      percentage: Math.round((result.marks / (result.maxMarks || 100)) * 100),
      grade: this.calculateGrade(result.marks),
      examDate: result.examDate
    }));
  }

  // Get Admission Statistics
  async getAdmissionStatistics(academicYear) {
    const Student = mongoose.model('Student');
    
    const matchStage = {};
    if (academicYear) {
      matchStage.admissionYear = academicYear;
    }

    const stats = await Student.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$course',
          totalAdmitted: { $sum: 1 },
          maleStudents: {
            $sum: { $cond: [{ $eq: ['$gender', 'male'] }, 1, 0] }
          },
          femaleStudents: {
            $sum: { $cond: [{ $eq: ['$gender', 'female'] }, 1, 0] }
          },
          averageEntranceScore: { $avg: '$entranceScore' }
        }
      }
    ]);

    return stats.map(stat => ({
      course: stat._id,
      totalAdmitted: stat.totalAdmitted,
      maleStudents: stat.maleStudents,
      femaleStudents: stat.femaleStudents,
      averageEntranceScore: Math.round(stat.averageEntranceScore * 100) / 100,
      genderRatio: Math.round((stat.femaleStudents / stat.totalAdmitted) * 100)
    }));
  }

  // Get Fee Collection Insights
  async getFeeCollectionInsights(academicYear) {
    const Fee = mongoose.model('Fee');
    
    const matchStage = {};
    if (academicYear) {
      matchStage.academicYear = academicYear;
    }

    const insights = await Fee.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          paidAmount: { $sum: '$paidAmount' }
        }
      }
    ]);

    const monthlyTrends = await Fee.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            month: { $month: '$dueDate' },
            year: { $year: '$dueDate' }
          },
          totalDue: { $sum: '$amount' },
          totalPaid: { $sum: '$paidAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    return {
      statusBreakdown: insights,
      monthlyTrends: monthlyTrends.map(trend => ({
        month: `${trend._id.year}-${String(trend._id.month).padStart(2, '0')}`,
        totalDue: trend.totalDue,
        totalPaid: trend.totalPaid,
        collectionRate: Math.round((trend.totalPaid / trend.totalDue) * 100)
      }))
    };
  }

  // Export data to Excel for Power BI
  async exportToExcel(dataType, filters = {}) {
    try {
      let data;
      
      switch (dataType) {
        case 'student_performance':
          data = await this.getStudentPerformanceData(filters);
          break;
        case 'admission_stats':
          data = await this.getAdmissionStatisticsData(filters);
          break;
        case 'fee_collection':
          data = await this.getFeeCollectionData(filters);
          break;
        default:
          throw new Error('Invalid data type');
      }

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, dataType);

      const filename = `${dataType}_${Date.now()}.xlsx`;
      const filepath = `./exports/${filename}`;
      
      XLSX.writeFile(workbook, filepath);
      
      return {
        filename,
        filepath,
        records: data.length,
        exportedAt: new Date()
      };
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      throw error;
    }
  }

  // Get API endpoints for Power BI
  getPowerBIApiEndpoints() {
    return {
      studentDashboard: '/api/powerbi/student/:studentId',
      adminDashboard: '/api/powerbi/admin',
      facultyDashboard: '/api/powerbi/faculty/:facultyId',
      exportData: '/api/powerbi/export/:dataType',
      refreshData: '/api/powerbi/refresh/:dashboardType'
    };
  }

  // Utility methods
  calculateGrade(marks) {
    if (marks >= 90) return 'A';
    if (marks >= 80) return 'B';
    if (marks >= 70) return 'C';
    if (marks >= 60) return 'D';
    return 'F';
  }

  getCurrentAcademicYear() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    // Academic year typically starts in June
    if (month >= 5) {
      return `${year}-${year + 1}`;
    } else {
      return `${year - 1}-${year}`;
    }
  }

  isCacheValid(cacheKey) {
    const lastRefreshTime = this.lastRefresh.get(cacheKey);
    if (!lastRefreshTime) return false;
    
    return (Date.now() - lastRefreshTime) < this.dataRefreshInterval;
  }

  // Clear cache for specific dashboard
  clearCache(dashboardType, identifier = null) {
    const keysToDelete = [];
    
    for (const key of this.cache.keys()) {
      if (key.startsWith(dashboardType)) {
        if (!identifier || key.includes(identifier)) {
          keysToDelete.push(key);
        }
      }
    }
    
    keysToDelete.forEach(key => {
      this.cache.delete(key);
      this.lastRefresh.delete(key);
    });
    
    return keysToDelete.length;
  }
}

module.exports = new PowerBIIntegrationService();
