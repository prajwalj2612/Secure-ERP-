const mongoose = require('mongoose');

class StudentPerformanceAnalysisService {
  constructor() {
    this.modelWeights = {
      attendance: 0.284,
      assignmentScores: 0.251,
      quizMarks: 0.167,
      participationRate: 0.112,
      previousGPA: 0.186
    };
    
    this.riskThresholds = {
      high: 0.7,
      medium: 0.4,
      low: 0.0
    };
  }

  // Collect student data from multiple sources
  async collectStudentData(studentId, semester = null) {
    try {
      const Student = mongoose.model('Student');
      const Attendance = mongoose.model('Attendance');
      const Result = mongoose.model('Result');

      const student = await Student.findById(studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      // Get attendance data
      const attendanceQuery = { studentId };
      if (semester) attendanceQuery.semester = semester;
      
      const attendanceRecords = await Attendance.find(attendanceQuery);
      const attendanceData = this.calculateAttendanceMetrics(attendanceRecords);

      // Get academic performance
      const resultQuery = { studentId };
      if (semester) resultQuery.semester = semester;
      
      const results = await Result.find(resultQuery);
      const academicData = this.calculateAcademicMetrics(results);

      // Get behavioral data (participation, assignments, etc.)
      const behavioralData = await this.getBehavioralData(studentId, semester);

      return {
        studentId,
        studentName: student.name,
        semester,
        attendance: attendanceData,
        academic: academicData,
        behavioral: behavioralData,
        collectedAt: new Date()
      };
    } catch (error) {
      console.error('Error collecting student data:', error);
      throw error;
    }
  }

  // Calculate attendance metrics
  calculateAttendanceMetrics(attendanceRecords) {
    if (attendanceRecords.length === 0) {
      return {
        overallPercentage: 0,
        totalClasses: 0,
        presentClasses: 0,
        absentClasses: 0,
        leaveClasses: 0,
        monthlyTrend: []
      };
    }

    const totalClasses = attendanceRecords.length;
    const presentClasses = attendanceRecords.filter(r => r.status === 'present').length;
    const absentClasses = attendanceRecords.filter(r => r.status === 'absent').length;
    const leaveClasses = attendanceRecords.filter(r => r.status === 'leave').length;

    const overallPercentage = totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0;

    // Calculate monthly trend
    const monthlyTrend = this.calculateMonthlyTrend(attendanceRecords);

    return {
      overallPercentage,
      totalClasses,
      presentClasses,
      absentClasses,
      leaveClasses,
      monthlyTrend
    };
  }

  // Calculate monthly attendance trend
  calculateMonthlyTrend(attendanceRecords) {
    const monthlyData = {};
    
    attendanceRecords.forEach(record => {
      const month = new Date(record.date).toISOString().slice(0, 7);
      if (!monthlyData[month]) {
        monthlyData[month] = { total: 0, present: 0 };
      }
      monthlyData[month].total++;
      if (record.status === 'present') {
        monthlyData[month].present++;
      }
    });

    return Object.entries(monthlyData).map(([month, data]) => ({
      month,
      percentage: (data.present / data.total) * 100,
      totalClasses: data.total,
      presentClasses: data.present
    })).sort((a, b) => a.month.localeCompare(b.month));
  }

  // Calculate academic performance metrics
  calculateAcademicMetrics(results) {
    if (results.length === 0) {
      return {
        averageMarks: 0,
        totalSubjects: 0,
        subjectsPassed: 0,
        subjectsFailed: 0,
        gradeDistribution: {},
        subjectPerformance: []
      };
    }

    const totalMarks = results.reduce((sum, r) => sum + r.marks, 0);
    const averageMarks = totalMarks / results.length;
    
    const subjectsPassed = results.filter(r => r.marks >= 40).length;
    const subjectsFailed = results.filter(r => r.marks < 40).length;

    // Grade distribution
    const gradeDistribution = this.calculateGradeDistribution(results);

    // Subject-wise performance
    const subjectPerformance = results.map(r => ({
      subject: r.subject,
      marks: r.marks,
      grade: this.calculateGrade(r.marks),
      maxMarks: r.maxMarks || 100,
      percentage: (r.marks / (r.maxMarks || 100)) * 100
    }));

    return {
      averageMarks,
      totalSubjects: results.length,
      subjectsPassed,
      subjectsFailed,
      gradeDistribution,
      subjectPerformance
    };
  }

  // Calculate grade distribution
  calculateGradeDistribution(results) {
    const distribution = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    
    results.forEach(result => {
      const grade = this.calculateGrade(result.marks);
      distribution[grade]++;
    });

    return distribution;
  }

  // Calculate grade from marks
  calculateGrade(marks) {
    if (marks >= 90) return 'A';
    if (marks >= 80) return 'B';
    if (marks >= 70) return 'C';
    if (marks >= 60) return 'D';
    return 'F';
  }

  // Get behavioral data
  async getBehavioralData(studentId, semester) {
    // This would typically come from various sources
    // For now, we'll simulate some behavioral metrics
    return {
      assignmentSubmissions: {
        total: 20,
        submitted: 18,
        onTime: 15,
        late: 3,
        submissionRate: 90
      },
      participationRate: 75, // percentage
      extracurricularActivities: ['Sports', 'Coding Club'],
      libraryUsage: {
        visitsPerMonth: 8,
        booksIssued: 12
      },
      onlineEngagement: {
        forumPosts: 15,
        resourceDownloads: 45,
        videoWatchTime: 120 // hours
      }
    };
  }

  // Predict student performance using ML model
  async predictPerformance(studentData) {
    try {
      // Normalize features
      const features = this.normalizeFeatures(studentData);
      
      // Apply Random Forest-like ensemble prediction
      const predictions = this.ensemblePrediction(features);
      
      // Calculate risk level
      const riskLevel = this.calculateRiskLevel(predictions.performanceScore);
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(studentData, predictions, riskLevel);
      
      return {
        studentId: studentData.studentId,
        studentName: studentData.studentName,
        performanceScore: predictions.performanceScore,
        confidence: predictions.confidence,
        riskLevel,
        predictions: {
          finalGPA: predictions.predictedGPA,
          graduationProbability: predictions.graduationProbability,
          employabilityScore: predictions.employabilityScore
        },
        recommendations,
        analyzedAt: new Date(),
        featureImportance: this.getFeatureImportance()
      };
    } catch (error) {
      console.error('Error predicting performance:', error);
      throw error;
    }
  }

  // Normalize features for ML model
  normalizeFeatures(studentData) {
    return {
      attendanceRate: studentData.attendance.overallPercentage / 100,
      assignmentScore: studentData.behavioral.assignmentSubmissions.submissionRate / 100,
      quizAverage: studentData.academic.averageMarks / 100,
      participationRate: studentData.behavioral.participationRate / 100,
      previousGPA: studentData.student.previousGPA ? studentData.student.previousGPA / 10 : 0.5
    };
  }

  // Ensemble prediction (simplified Random Forest)
  ensemblePrediction(features) {
    // Simulate multiple decision trees
    const treePredictions = [];
    
    for (let i = 0; i < 10; i++) {
      const prediction = this.singleTreePrediction(features, i);
      treePredictions.push(prediction);
    }
    
    // Average predictions
    const avgPerformanceScore = treePredictions.reduce((sum, pred) => sum + pred.score, 0) / treePredictions.length;
    const confidence = 1 - (Math.max(...treePredictions.map(p => p.score)) - Math.min(...treePredictions.map(p => p.score)));
    
    return {
      performanceScore: avgPerformanceScore,
      confidence: Math.min(confidence, 0.95),
      predictedGPA: avgPerformanceScore * 10,
      graduationProbability: Math.min(avgPerformanceScore * 1.2, 1),
      employabilityScore: avgPerformanceScore * 100
    };
  }

  // Single tree prediction
  singleTreePrediction(features, treeIndex) {
    // Simulate decision tree with different splits for each tree
    const seed = treeIndex * 1000;
    const randomFactor = (Math.sin(seed) + 1) / 2; // Deterministic random
    
    let score = 0;
    score += features.attendanceRate * this.modelWeights.attendance;
    score += features.assignmentScore * this.modelWeights.assignmentScores;
    score += features.quizAverage * this.modelWeights.quizMarks;
    score += features.participationRate * this.modelWeights.participationRate;
    score += features.previousGPA * this.modelWeights.previousGPA;
    
    // Add tree-specific variation
    score += (randomFactor - 0.5) * 0.1;
    
    return {
      score: Math.max(0, Math.min(1, score))
    };
  }

  // Calculate risk level
  calculateRiskLevel(performanceScore) {
    if (performanceScore >= 0.7) return 'Low';
    if (performanceScore >= 0.4) return 'Medium';
    return 'High';
  }

  // Generate personalized recommendations
  generateRecommendations(studentData, predictions, riskLevel) {
    const recommendations = [];
    
    if (studentData.attendance.overallPercentage < 75) {
      recommendations.push({
        type: 'attendance',
        priority: 'high',
        title: 'Improve Class Attendance',
        description: 'Your attendance is below the required 75%. Regular attendance is crucial for academic success.',
        actionItems: [
          'Set daily reminders for classes',
          'Contact faculty for missed topics',
          'Join study groups for motivation'
        ]
      });
    }
    
    if (studentData.behavioral.assignmentSubmissions.submissionRate < 80) {
      recommendations.push({
        type: 'assignments',
        priority: 'medium',
        title: 'Focus on Assignment Submission',
        description: 'Timely assignment submissions significantly impact your grades.',
        actionItems: [
          'Create a assignment schedule',
          'Use calendar reminders',
          'Start assignments early'
        ]
      });
    }
    
    if (studentData.academic.averageMarks < 60) {
      recommendations.push({
        type: 'academic',
        priority: 'high',
        title: 'Academic Improvement Needed',
        description: 'Your average marks need improvement. Consider additional study support.',
        actionItems: [
          'Attend tutoring sessions',
          'Form study groups',
          'Meet with faculty during office hours',
          'Use online learning resources'
        ]
      });
    }
    
    if (riskLevel === 'High') {
      recommendations.push({
        type: 'intervention',
        priority: 'critical',
        title: 'Immediate Academic Support Required',
        description: 'Your performance indicates high risk. Please seek immediate support.',
        actionItems: [
          'Schedule meeting with academic advisor',
          'Consider academic counseling',
          'Explore additional learning resources',
          'Review study habits and time management'
        ]
      });
    }
    
    // Positive reinforcement for good performance
    if (riskLevel === 'Low' && studentData.attendance.overallPercentage > 85) {
      recommendations.push({
        type: 'excellence',
        priority: 'low',
        title: 'Keep Up the Great Work!',
        description: 'Your performance is excellent. Consider advanced opportunities.',
        actionItems: [
          'Explore research opportunities',
          'Participate in competitions',
          'Mentor other students',
          'Consider advanced coursework'
        ]
      });
    }
    
    return recommendations;
  }

  // Get feature importance for explainability
  getFeatureImportance() {
    return Object.entries(this.modelWeights).map(([feature, importance]) => ({
      feature,
      importance,
      description: this.getFeatureDescription(feature)
    }));
  }

  // Get feature descriptions
  getFeatureDescription(feature) {
    const descriptions = {
      attendance: 'Regular class attendance and participation',
      assignmentScores: 'Timely submission and quality of assignments',
      quizMarks: 'Performance in regular assessments and quizzes',
      participationRate: 'Active engagement in class activities',
      previousGPA: 'Past academic performance indicators'
    };
    
    return descriptions[feature] || 'Academic performance metric';
  }

  // Batch analysis for multiple students
  async batchAnalysis(studentIds, semester = null) {
    const results = [];
    
    for (const studentId of studentIds) {
      try {
        const studentData = await this.collectStudentData(studentId, semester);
        const analysis = await this.predictPerformance(studentData);
        results.push(analysis);
      } catch (error) {
        results.push({
          studentId,
          error: error.message
        });
      }
    }
    
    return results;
  }

  // Get class-level analytics
  async getClassAnalytics(courseId, semester = null) {
    // This would aggregate data for all students in a class
    // For now, return a template
    return {
      courseId,
      semester,
      totalStudents: 0,
      averagePerformance: 0,
      riskDistribution: {
        high: 0,
        medium: 0,
        low: 0
      },
      topPerformers: [],
      atRiskStudents: [],
      recommendations: []
    };
  }
}

module.exports = new StudentPerformanceAnalysisService();
