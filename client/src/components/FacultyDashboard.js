import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function FacultyDashboard({ user }) {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [attendanceForm, setAttendanceForm] = useState({
    date: new Date().toISOString().split('T')[0],
    subject: '',
    records: []
  });
  const [resultForm, setResultForm] = useState({
    examName: '',
    subject: '',
    examDate: new Date().toISOString().split('T')[0],
    maxMarks: 100,
    records: []
  });

  useEffect(() => {
    loadDashboardData();
    loadStudents();
    loadSubjects();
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
    } finally {
      setLoading(false);
    }
  };

  const handleAttendanceMark = async () => {
    try {
      await api.post('/faculty/attendance/mark', attendanceForm);
      alert('Attendance marked successfully!');
      setAttendanceForm({
        date: new Date().toISOString().split('T')[0],
        subject: '',
        records: []
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error marking attendance:', error);
      alert('Error marking attendance');
    }
  };

  const handleResultSubmit = async () => {
    try {
      await api.post('/faculty/results/add', resultForm);
      alert('Results added successfully!');
      setResultForm({
        examName: '',
        subject: '',
        examDate: new Date().toISOString().split('T')[0],
        maxMarks: 100,
        records: []
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error adding results:', error);
      alert('Error adding results');
    }
  };

  const updateAttendanceRecord = (studentId, status) => {
    const updatedRecords = attendanceForm.records.filter(r => r.studentId !== studentId);
    if (status !== 'not-marked') {
      const student = students.find(s => s._id === studentId);
      updatedRecords.push({
        studentId,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        status
      });
    }
    setAttendanceForm({ ...attendanceForm, records: updatedRecords });
  };

  const updateResultRecord = (studentId, marks) => {
    const updatedRecords = resultForm.records.filter(r => r.studentId !== studentId);
    if (marks !== '') {
      const student = students.find(s => s._id === studentId);
      updatedRecords.push({
        studentId,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        marksObtained: parseInt(marks)
      });
    }
    setResultForm({ ...resultForm, records: updatedRecords });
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
    <div className="faculty-dashboard">
      <div className="dashboard-header">
        <h1>Faculty Dashboard</h1>
        <div className="faculty-info">
          <h2>{user.name}</h2>
          <p>{user.designation} - {user.department}</p>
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
          className={activeTab === 'attendance' ? 'active' : ''}
          onClick={() => setActiveTab('attendance')}
        >
          Mark Attendance
        </button>
        <button 
          className={activeTab === 'results' ? 'active' : ''}
          onClick={() => setActiveTab('results')}
        >
          Add Results
        </button>
        <button 
          className={activeTab === 'students' ? 'active' : ''}
          onClick={() => setActiveTab('students')}
        >
          Students
        </button>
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

      {activeTab === 'attendance' && (
        <div className="attendance-section">
          <h2>Mark Attendance</h2>
          <div className="attendance-form">
            <div className="form-row">
              <div className="form-group">
                <label>Date:</label>
                <input
                  type="date"
                  value={attendanceForm.date}
                  onChange={(e) => setAttendanceForm({...attendanceForm, date: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Subject:</label>
                <select
                  value={attendanceForm.subject}
                  onChange={(e) => setAttendanceForm({...attendanceForm, subject: e.target.value})}
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
            </div>

            <button 
              className="btn-primary mark-all-btn"
              onClick={() => {
                const allPresent = students.map(student => ({
                  studentId: student._id,
                  studentName: student.name,
                  rollNo: student.rollNo,
                  className: student.className,
                  status: 'present'
                }));
                setAttendanceForm({...attendanceForm, records: allPresent});
              }}
            >
              Mark All Present
            </button>

            <div className="attendance-grid">
              <h3>Student Attendance</h3>
              <div className="grid-header">
                <span>Roll No</span>
                <span>Name</span>
                <span>Present</span>
                <span>Absent</span>
                <span>Leave</span>
              </div>
              {students.map(student => {
                const record = attendanceForm.records.find(r => r.studentId === student._id);
                const status = record?.status || 'not-marked';
                
                return (
                  <div key={student._id} className="attendance-row">
                    <span>{student.rollNo}</span>
                    <span>{student.name}</span>
                    <input
                      type="radio"
                      name={`attendance-${student._id}`}
                      checked={status === 'present'}
                      onChange={() => updateAttendanceRecord(student._id, 'present')}
                    />
                    <input
                      type="radio"
                      name={`attendance-${student._id}`}
                      checked={status === 'absent'}
                      onChange={() => updateAttendanceRecord(student._id, 'absent')}
                    />
                    <input
                      type="radio"
                      name={`attendance-${student._id}`}
                      checked={status === 'leave'}
                      onChange={() => updateAttendanceRecord(student._id, 'leave')}
                    />
                  </div>
                );
              })}
            </div>

            <button 
              className="btn-primary submit-btn"
              onClick={handleAttendanceMark}
              disabled={!attendanceForm.subject || attendanceForm.records.length === 0}
            >
              Submit Attendance
            </button>
          </div>
        </div>
      )}

      {activeTab === 'results' && (
        <div className="results-section">
          <h2>Add Student Results</h2>
          <div className="result-form">
            <div className="form-row">
              <div className="form-group">
                <label>Exam Name:</label>
                <input
                  type="text"
                  value={resultForm.examName}
                  onChange={(e) => setResultForm({...resultForm, examName: e.target.value})}
                  placeholder="e.g., Mid-term Exam"
                />
              </div>
              <div className="form-group">
                <label>Subject:</label>
                <select
                  value={resultForm.subject}
                  onChange={(e) => setResultForm({...resultForm, subject: e.target.value})}
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Exam Date:</label>
                <input
                  type="date"
                  value={resultForm.examDate}
                  onChange={(e) => setResultForm({...resultForm, examDate: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Max Marks:</label>
                <input
                  type="number"
                  value={resultForm.maxMarks}
                  onChange={(e) => setResultForm({...resultForm, maxMarks: parseInt(e.target.value)})}
                />
              </div>
            </div>

            <div className="results-grid">
              <h3>Student Marks</h3>
              <div className="grid-header">
                <span>Roll No</span>
                <span>Name</span>
                <span>Marks Obtained</span>
                <span>Grade</span>
              </div>
              {students.map(student => {
                const record = resultForm.records.find(r => r.studentId === student._id);
                const marks = record?.marksObtained || '';
                const grade = marks ? calculateGrade(marks, resultForm.maxMarks) : '';
                
                return (
                  <div key={student._id} className="result-row">
                    <span>{student.rollNo}</span>
                    <span>{student.name}</span>
                    <input
                      type="number"
                      min="0"
                      max={resultForm.maxMarks}
                      value={marks}
                      onChange={(e) => updateResultRecord(student._id, e.target.value)}
                      placeholder="0"
                    />
                    <span className="grade">{grade}</span>
                  </div>
                );
              })}
            </div>

            <button 
              className="btn-primary submit-btn"
              onClick={handleResultSubmit}
              disabled={!resultForm.examName || !resultForm.subject || resultForm.records.length === 0}
            >
              Submit Results
            </button>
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
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function calculateGrade(marks, totalMarks) {
  const percentage = (marks / totalMarks) * 100;
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

export default FacultyDashboard;
