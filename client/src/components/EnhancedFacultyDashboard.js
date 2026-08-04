import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function EnhancedFacultyDashboard({ user }) {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [studentProgress, setStudentProgress] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [progressFilter, setProgressFilter] = useState('all');

  useEffect(() => {
    loadDashboardData();
    loadStudents();
    loadSubjects();
    loadStudentProgress();
    loadAnalytics();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await api.get('/faculty/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await api.get('/faculty/students');
      setStudents(response.data.students);
    } catch (error) {
      console.error('Error loading students:', error);
    }
  };

  const loadSubjects = async () => {
    try {
      const response = await api.get('/faculty/subjects');
      setSubjects(response.data.subjects);
    } catch (error) {
      console.error('Error loading subjects:', error);
    }
  };

  const loadStudentProgress = async () => {
    try {
      const response = await api.get('/faculty/student-progress');
      setStudentProgress(response.data.studentProgress);
    } catch (error) {
      console.error('Error loading student progress:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const response = await api.get('/faculty/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSelect = async (studentId) => {
    try {
      const response = await api.get(`/faculty/student-progress/${studentId}`);
      setSelectedStudent(response.data);
      setActiveTab('student-detail');
    } catch (error) {
      console.error('Error loading student details:', error);
    }
  };

  const handleProgressUpdate = async (studentId, updateData) => {
    try {
      await api.put(`/faculty/student-progress/${studentId}`, updateData);
      alert('Student progress updated successfully!');
      loadStudentProgress();
      if (selectedStudent) {
        handleStudentSelect(studentId);
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      alert('Error updating progress');
    }
  };

  const getFilteredProgress = () => {
    if (progressFilter === 'all') return studentProgress;
    return studentProgress.filter(progress => progress.riskLevel === progressFilter);
  };

  const getRiskLevelColor = (level) => {
    switch (level) {
      case 'HIGH': return '#ff4757';
      case 'MEDIUM': return '#ffa502';
      case 'LOW': return '#26de81';
      default: return '#747d8c';
    }
  };

  const getPerformanceColor = (performance) => {
    if (performance >= 85) return '#26de81';
    if (performance >= 70) return '#4bcffa';
    if (performance >= 55) return '#ffa502';
    return '#ff4757';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading faculty dashboard...</p>
      </div>
    );
  }

  return (
    <div className="enhanced-faculty-dashboard">
      <div className="dashboard-header">
        <h1>Faculty Dashboard - {user.department}</h1>
        <div className="faculty-info">
          <h2>{user.name}</h2>
          <p>{user.designation}</p>
          <p>Total Students: {dashboardData?.faculty?.totalStudents || 0}</p>
        </div>
      </div>

      <div className="dashboard-tabs">
        <button 
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={activeTab === 'progress' ? 'active' : ''}
          onClick={() => setActiveTab('progress')}
        >
          Student Progress
        </button>
        <button 
          className={activeTab === 'analytics' ? 'active' : ''}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
        <button 
          className={activeTab === 'students' ? 'active' : ''}
          onClick={() => setActiveTab('students')}
        >
          Students
        </button>
        {selectedStudent && (
          <button 
            className={activeTab === 'student-detail' ? 'active' : ''}
            onClick={() => setActiveTab('student-detail')}
          >
            Student Details
          </button>
        )}
      </div>

      {activeTab === 'overview' && dashboardData && (
        <div className="overview-section">
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Students</h3>
              <p className="stat-number">{dashboardData.statistics.totalStudents}</p>
            </div>
            <div className="stat-card">
              <h3>Average Attendance</h3>
              <p className="stat-number">{dashboardData.statistics.averageAttendance}%</p>
            </div>
            <div className="stat-card">
              <h3>Average Marks</h3>
              <p className="stat-number">{dashboardData.statistics.averageMarks}%</p>
            </div>
            <div className="stat-card">
              <h3>Classes Today</h3>
              <p className="stat-number">{dashboardData.statistics.classesToday}</p>
            </div>
          </div>

          <div className="risk-distribution">
            <h3>Risk Level Distribution</h3>
            <div className="risk-cards">
              <div className="risk-card high">
                <h4>High Risk</h4>
                <p>{dashboardData.statistics.riskDistribution?.HIGH || 0}</p>
              </div>
              <div className="risk-card medium">
                <h4>Medium Risk</h4>
                <p>{dashboardData.statistics.riskDistribution?.MEDIUM || 0}</p>
              </div>
              <div className="risk-card low">
                <h4>Low Risk</h4>
                <p>{dashboardData.statistics.riskDistribution?.LOW || 0}</p>
              </div>
            </div>
          </div>

          <div className="recent-activities">
            <div className="recent-attendance">
              <h3>Recent Attendance</h3>
              <div className="activity-list">
                {dashboardData.recentAttendance.map((attendance, index) => (
                  <div key={index} className="activity-item">
                    <span>{attendance.studentId?.name || attendance.studentName}</span>
                    <span className={`status ${attendance.status}`}>{attendance.status}</span>
                    <span>{new Date(attendance.date).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="recent-results">
              <h3>Recent Results</h3>
              <div className="activity-list">
                {dashboardData.recentResults.map((result, index) => (
                  <div key={index} className="activity-item">
                    <span>{result.studentId?.name || result.studentName}</span>
                    <span>{result.subjectName}</span>
                    <span>{result.marksObtained}/{result.totalMarks}</span>
                    <span className="grade">{result.grade}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'progress' && (
        <div className="progress-section">
          <div className="progress-header">
            <h2>Student Progress Tracking</h2>
            <div className="filter-controls">
              <label>Filter by Risk Level:</label>
              <select 
                value={progressFilter} 
                onChange={(e) => setProgressFilter(e.target.value)}
              >
                <option value="all">All Students</option>
                <option value="HIGH">High Risk</option>
                <option value="MEDIUM">Medium Risk</option>
                <option value="LOW">Low Risk</option>
              </select>
            </div>
          </div>

          <div className="progress-grid">
            <div className="grid-header">
              <span>Student Name</span>
              <span>Roll No</span>
              <span>Attendance</span>
              <span>Performance</span>
              <span>Risk Level</span>
              <span>Actions</span>
            </div>
            {getFilteredProgress().map((progress, index) => (
              <div key={index} className="progress-row">
                <span>{progress.studentName}</span>
                <span>{progress.studentRollNo}</span>
                <span style={{ color: getPerformanceColor(progress.overallAttendance) }}>
                  {progress.overallAttendance}%
                </span>
                <span style={{ color: getPerformanceColor(progress.overallPerformance) }}>
                  {progress.overallPerformance}%
                </span>
                <span 
                  className="risk-badge"
                  style={{ backgroundColor: getRiskLevelColor(progress.riskLevel) }}
                >
                  {progress.riskLevel}
                </span>
                <button 
                  className="btn-view"
                  onClick={() => handleStudentSelect(progress.studentId)}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && analytics && (
        <div className="analytics-section">
          <h2>Department Analytics</h2>
          
          <div className="analytics-grid">
            <div className="chart-container">
              <h3>Performance Distribution</h3>
              <div className="distribution-chart">
                <div className="chart-item">
                  <span>Excellent (85%+)</span>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill excellent"
                      style={{ width: `${(analytics.performanceDistribution.excellent / analytics.totalStudents) * 100}%` }}
                    ></div>
                  </div>
                  <span>{analytics.performanceDistribution.excellent}</span>
                </div>
                <div className="chart-item">
                  <span>Good (70-84%)</span>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill good"
                      style={{ width: `${(analytics.performanceDistribution.good / analytics.totalStudents) * 100}%` }}
                    ></div>
                  </div>
                  <span>{analytics.performanceDistribution.good}</span>
                </div>
                <div className="chart-item">
                  <span>Average (55-69%)</span>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill average"
                      style={{ width: `${(analytics.performanceDistribution.average / analytics.totalStudents) * 100}%` }}
                    ></div>
                  </div>
                  <span>{analytics.performanceDistribution.average}</span>
                </div>
                <div className="chart-item">
                  <span>Poor (&lt;55%)</span>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill poor"
                      style={{ width: `${(analytics.performanceDistribution.poor / analytics.totalStudents) * 100}%` }}
                    ></div>
                  </div>
                  <span>{analytics.performanceDistribution.poor}</span>
                </div>
              </div>
            </div>

            <div className="chart-container">
              <h3>Subject Performance</h3>
              <div className="subject-performance">
                {Object.entries(analytics.subjectPerformance).map(([subject, data]) => (
                  <div key={subject} className="subject-item">
                    <span>{subject}</span>
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${data.average}%`, backgroundColor: getPerformanceColor(data.average) }}
                      ></div>
                    </div>
                    <span>{data.average}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="trends-container">
            <h3>Monthly Trends</h3>
            <div className="trends-chart">
              {analytics.monthlyTrends.map((trend, index) => (
                <div key={index} className="trend-item">
                  <span>{trend.month}</span>
                  <div className="trend-bars">
                    <div className="trend-bar">
                      <div 
                        className="trend-fill attendance"
                        style={{ height: `${trend.averageAttendance}%` }}
                      ></div>
                      <span>{trend.averageAttendance}%</span>
                    </div>
                    <div className="trend-bar">
                      <div 
                        className="trend-fill performance"
                        style={{ height: `${trend.averagePerformance}%` }}
                      ></div>
                      <span>{trend.averagePerformance}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="students-section">
          <h2>Department Students</h2>
          <div className="students-grid">
            <div className="grid-header">
              <span>Roll No</span>
              <span>Name</span>
              <span>Class</span>
              <span>Year</span>
              <span>Attendance</span>
              <span>Average Marks</span>
              <span>Fee Status</span>
              <span>Actions</span>
            </div>
            {students.map(student => (
              <div key={student._id} className="student-row">
                <span>{student.rollNo}</span>
                <span>{student.name}</span>
                <span>{student.className}</span>
                <span>{student.yearOfStudy}</span>
                <span className={student.attendanceRate >= 75 ? 'good' : 'poor'}>
                  {student.attendanceRate}%
                </span>
                <span className={student.averageMarks >= 60 ? 'good' : 'poor'}>
                  {student.averageMarks}%
                </span>
                <span className={student.feeStatus === 'cleared' ? 'good' : 'poor'}>
                  {student.feeStatus}
                </span>
                <button 
                  className="btn-view"
                  onClick={() => handleStudentSelect(student._id)}
                >
                  View Progress
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'student-detail' && selectedStudent && (
        <div className="student-detail-section">
          <div className="detail-header">
            <h2>{selectedStudent.studentDetails?.name}</h2>
            <button 
              className="btn-back"
              onClick={() => setActiveTab('progress')}
            >
              ← Back to Progress
            </button>
          </div>

          <div className="detail-content">
            <div className="student-info">
              <h3>Student Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <span>Roll No:</span>
                  <span>{selectedStudent.studentDetails?.rollNo}</span>
                </div>
                <div className="info-item">
                  <span>Class:</span>
                  <span>{selectedStudent.studentDetails?.className}</span>
                </div>
                <div className="info-item">
                  <span>Year:</span>
                  <span>{selectedStudent.studentDetails?.yearOfStudy}</span>
                </div>
                <div className="info-item">
                  <span>Branch:</span>
                  <span>{selectedStudent.studentDetails?.branch}</span>
                </div>
              </div>
            </div>

            <div className="progress-summary">
              <h3>Progress Summary</h3>
              <div className="progress-stats">
                <div className="stat-item">
                  <span>Overall Attendance:</span>
                  <span style={{ color: getPerformanceColor(selectedStudent.studentProgress.overallAttendance) }}>
                    {selectedStudent.studentProgress.overallAttendance}%
                  </span>
                </div>
                <div className="stat-item">
                  <span>Overall Performance:</span>
                  <span style={{ color: getPerformanceColor(selectedStudent.studentProgress.overallPerformance) }}>
                    {selectedStudent.studentProgress.overallPerformance}%
                  </span>
                </div>
                <div className="stat-item">
                  <span>Risk Level:</span>
                  <span 
                    className="risk-badge"
                    style={{ backgroundColor: getRiskLevelColor(selectedStudent.studentProgress.riskLevel) }}
                  >
                    {selectedStudent.studentProgress.riskLevel}
                  </span>
                </div>
                <div className="stat-item">
                  <span>Current Semester:</span>
                  <span>{selectedStudent.studentProgress.currentSemester}</span>
                </div>
              </div>
            </div>

            <div className="subject-progress">
              <h3>Subject-wise Progress</h3>
              <div className="subject-grid">
                {selectedStudent.studentProgress.subjectWiseProgress.map((subject, index) => (
                  <div key={index} className="subject-card">
                    <h4>{subject.subject}</h4>
                    <div className="subject-stats">
                      <div className="stat">
                        <span>Marks:</span>
                        <span>{subject.marks}/{subject.maxMarks}</span>
                      </div>
                      <div className="stat">
                        <span>Grade:</span>
                        <span className="grade">{subject.grade}</span>
                      </div>
                      <div className="stat">
                        <span>Attendance:</span>
                        <span>{subject.attendance}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="recommendations">
              <h3>Recommendations</h3>
              <ul>
                {selectedStudent.studentProgress.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>

            <div className="faculty-notes">
              <h3>Faculty Notes & Actions</h3>
              <textarea 
                placeholder="Add notes about this student's progress..."
                defaultValue={selectedStudent.studentProgress.notes || ''}
              ></textarea>
              <div className="action-buttons">
                <button 
                  className="btn-primary"
                  onClick={() => {
                    const notes = document.querySelector('textarea').value;
                    handleProgressUpdate(selectedStudent.studentDetails._id, { notes });
                  }}
                >
                  Update Notes
                </button>
                <button 
                  className="btn-secondary"
                  onClick={() => {
                    const newRiskLevel = prompt('Update risk level (HIGH/MEDIUM/LOW):', selectedStudent.studentProgress.riskLevel);
                    if (newRiskLevel && ['HIGH', 'MEDIUM', 'LOW'].includes(newRiskLevel.toUpperCase())) {
                      handleProgressUpdate(selectedStudent.studentDetails._id, { riskLevel: newRiskLevel.toUpperCase() });
                    }
                  }}
                >
                  Update Risk Level
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default EnhancedFacultyDashboard;
