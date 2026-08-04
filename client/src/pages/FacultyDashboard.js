import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function FacultyDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [students, setStudents] = useState([]);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedProgressStudent, setSelectedProgressStudent] = useState(null);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showPowerBI, setShowPowerBI] = useState(false);

  const loadStudents = async () => {
    try {
      const { data } = await api.get("/faculty/students");
      console.log("Students data received:", data);
      setStudents(data.students || []);
      
      if (data.students && data.students.length === 0) {
        console.warn("No students found for faculty department:", data.department);
      }
    } catch (error) {
      console.error("Error loading students:", error);
      console.error("Error response:", error.response?.data);
      setStudents([]);
    }
  };

  const loadSubjects = async () => {
    const { data } = await api.get("/faculty/subjects");
    setSubjects(data.subjects || []);
  };

  useEffect(() => {
    loadStudents().catch(() => setStudents([]));
    loadSubjects().catch(() => setSubjects([]));
  }, []);

  const handleAttendanceMark = async (attendanceData) => {
    try {
      await api.post("/faculty/attendance/mark", attendanceData);
      alert("Attendance marked successfully!");
      setShowAttendanceModal(false);
      loadStudents();
    } catch (error) {
      alert("Failed to mark attendance");
    }
  };

  const handleResultAdd = async (resultData) => {
    try {
      await api.post("/faculty/results/add", resultData);
      alert("Results added successfully!");
      setShowResultModal(false);
      loadStudents();
    } catch (error) {
      alert("Failed to add results");
    }
  };

  const handleViewProgress = async (studentId) => {
    try {
      const { data } = await api.get(`/faculty/student-progress/${studentId}`);
      setSelectedProgressStudent(data);
      setShowProgressModal(true);
    } catch (error) {
      alert("Failed to load student progress");
    }
  };

  const handleUpdateProgress = async (studentId, updateData) => {
    try {
      await api.put(`/faculty/student-progress/${studentId}`, updateData);
      alert("Progress updated successfully!");
      setShowProgressModal(false);
      loadStudents();
    } catch (error) {
      alert("Failed to update progress");
    }
  };

  const handleViewAnalytics = async () => {
    try {
      const { data } = await api.get("/faculty/analytics");
      setAnalyticsData(data);
      setShowAnalyticsModal(true);
    } catch (error) {
      alert("Failed to load analytics data");
    }
  };

  const handleChatMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMessage = chatInput;
    setChatMessages([...chatMessages, { role: 'user', text: userMessage }]);
    setChatInput('');
    
    try {
      const response = await api.post('/chatbot/chat', {
        message: userMessage,
        sessionId: user._id
      });
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response.data.response?.text || response.data.text || 'I received your message.',
        intent: response.data.response?.intent || response.data.intent || 'GENERAL'
      }]);
    } catch (error) {
      console.error('Chatbot error:', error);
      const fallbackResponses = {
        attendance: "I can help you with attendance management. You can mark attendance for your classes, view attendance reports, and identify students with low attendance.",
        result: "I can assist with result management. You can add student results, view class performance, and generate grade reports.",
        student: "I can help you with student information. You can view student profiles, track progress, and identify students needing intervention.",
        course: "I can help with course management. You can view your assigned subjects, check syllabus, and manage course materials.",
        default: "Hello! I'm your faculty assistant. I can help you with attendance, results, student progress, and course management. How can I assist you today?"
      };
      
      const messageLower = userMessage.toLowerCase();
      let response = fallbackResponses.default;
      
      if (messageLower.includes('attendance') || messageLower.includes('present') || messageLower.includes('absent')) {
        response = fallbackResponses.attendance;
      } else if (messageLower.includes('result') || messageLower.includes('grade') || messageLower.includes('mark')) {
        response = fallbackResponses.result;
      } else if (messageLower.includes('student') || messageLower.includes('progress')) {
        response = fallbackResponses.student;
      } else if (messageLower.includes('course') || messageLower.includes('subject') || messageLower.includes('syllabus')) {
        response = fallbackResponses.course;
      }
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response,
        intent: 'GENERAL'
      }]);
    }
  };

  const averages = useMemo(() => {
    if (!students.length) {
      return { attendance: 0, marks: 0 };
    }

    return {
      attendance: Math.round(students.reduce((sum, student) => sum + Number(student.attendanceRate || 0), 0) / students.length),
      marks: Math.round(students.reduce((sum, student) => sum + Number(student.averageMarks || 0), 0) / students.length),
    };
  }, [students]);

  const topDepartments = useMemo(() => {
    return Object.entries(
      students.reduce((acc, student) => {
        const key = student.department || student.branch || "General";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    ).slice(0, 5);
  }, [students]);

  const interventionList = useMemo(() => {
    return [...students]
      .filter((student) => student.riskLevel !== "Low")
      .sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0))
      .slice(0, 4);
  }, [students]);

  const mentorPriorityScore = useMemo(() => {
    if (!students.length) {
      return 0;
    }

    const total = students.reduce((sum, student) => {
      const riskWeight = student.riskLevel === "High" ? 3 : student.riskLevel === "Medium" ? 2 : 1;
      return sum + riskWeight;
    }, 0);

    return Math.round((total / (students.length * 3)) * 100);
  }, [students]);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Faculty Dashboard</p>
          <h2>Class health overview</h2>
          <p className="muted-text">Monitor class performance, identify weak learners, and take action quickly.</p>
        </div>
        <div className="header-summary">
          <span>{mentorPriorityScore}% mentor priority</span>
          <span>{interventionList.length} action cases</span>
        </div>
      </div>

      <div className="card-grid student-cards">
        <article className="stat-card"><span>Total Students</span><strong>{students.length}</strong></article>
        <article className="stat-card"><span>Avg Attendance</span><strong>{averages.attendance}%</strong></article>
        <article className="stat-card"><span>Avg Marks</span><strong>{averages.marks}%</strong></article>
        <article className="stat-card"><span>High Risk</span><strong>{students.filter((student) => student.riskLevel === "High").length}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Department distribution</h3>
            <span className="pill">Live graph</span>
          </div>
          <div className="bar-chart">
            {topDepartments.length ? (
              topDepartments.map(([department, count]) => (
                <div className="bar-row" key={department}>
                  <span>{department}</span>
                  <div className="bar-track">
                    <div className="bar-fill cool" style={{ width: `${Math.max(15, (count / students.length) * 100)}%` }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">No student data available.</p>
            )}
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Teaching actions</h3>
            <span className="pill warning">Faculty focus</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Mark Attendance</strong>
              <p>Record daily attendance for students in your department.</p>
              <button 
                onClick={() => setShowAttendanceModal(true)}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Mark Attendance
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Add Results</strong>
              <p>Enter exam results for students in your department.</p>
              <button 
                onClick={() => setShowResultModal(true)}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Add Results
              </button>
            </div>
            <div className="algorithm-card">
              <strong>View Subjects</strong>
              <p>View all subjects taught in your department.</p>
              <button 
                onClick={() => setShowSubjectModal(true)}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                View Subjects
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Department Analytics</strong>
              <p>View detailed analytics for your department.</p>
              <button 
                onClick={handleViewAnalytics}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                View Analytics
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Mentor focus score</strong>
              <p>{mentorPriorityScore}% of faculty effort should currently focus on at-risk students.</p>
            </div>
            <div className="algorithm-card">
              <strong>AI Assistant</strong>
              <p>Get help with attendance, results, student progress, and course management.</p>
              <button 
                onClick={() => setShowChatbot(true)}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Open Chat
              </button>
            </div>
            <div className="algorithm-card">
              <strong>PowerBI Dashboard</strong>
              <p>View interactive visualizations of class performance and analytics.</p>
              <button 
                onClick={() => setShowPowerBI(true)}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#f7df1e',
                  color: '#000',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Open Dashboard
              </button>
            </div>
          </div>
        </article>
      </div>

        <article className="panel">
          <div className="panel-heading">
            <h3>Priority student list</h3>
            <span className="pill success">Action queue</span>
          </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Risk</th>
                <th>Attendance</th>
                <th>Marks</th>
                <th>Main cause</th>
                <th>Best action</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {interventionList.length ? (
                interventionList.map((student) => (
                  <tr key={student._id}>
                    <td>{student.name}</td>
                    <td>{student.riskScore} ({student.riskLevel})</td>
                    <td>{student.attendanceRate}%</td>
                    <td>{student.averageMarks}%</td>
                    <td>{student.lowMarkAnalysis?.primaryCause || "stable"}</td>
                    <td>{student.improvementRecommendation?.focus || "Monitor progress"}</td>
                    <td>
                      <button 
                        onClick={() => handleViewProgress(student._id)}
                        style={{ 
                          padding: '4px 8px',
                          border: '1px solid #667eea',
                          background: 'white',
                          color: '#667eea',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        View Progress
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="empty-state-cell">No intervention cases are active right now.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      {showAttendanceModal && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '600px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Mark Attendance</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const attendanceRecords = students.map(student => ({
                studentId: student._id,
                status: formData.get(`attendance_${student._id}`)
              }));
              handleAttendanceMark({
                date: formData.get('date'),
                subject: formData.get('subject'),
                attendanceRecords
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Date</label>
                <input 
                  type="date" 
                  name="date" 
                  required
                  defaultValue={new Date().toISOString().split('T')[0]}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Subject</label>
                <select 
                  name="subject" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Student Attendance</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', padding: '10px' }}>
                  {students.map(student => (
                    <div key={student._id} style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{student.name}</span>
                      <select 
                        name={`attendance_${student._id}`}
                        required
                        style={{ padding: '4px', borderRadius: '4px', border: '1px solid #ddd' }}
                      >
                        <option value="Present">Present</option>
                        <option value="Absent">Absent</option>
                        <option value="Late">Late</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="submit"
                  style={{ 
                    flex: 1,
                    padding: '10px',
                    background: '#4caf50',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Submit Attendance
                </button>
                <button 
                  type="button"
                  onClick={() => setShowAttendanceModal(false)}
                  style={{ 
                    flex: 1,
                    padding: '10px',
                    background: '#9e9e9e',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResultModal && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '600px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Add Results</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const results = students.map(student => ({
                studentId: student._id,
                marksObtained: parseFloat(formData.get(`marks_${student._id}`)) || 0
              }));
              handleResultAdd({
                examName: formData.get('examName'),
                subject: formData.get('subject'),
                results,
                examDate: formData.get('examDate'),
                maxMarks: parseFloat(formData.get('maxMarks')) || 100
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Exam Name</label>
                <input 
                  type="text" 
                  name="examName" 
                  required
                  placeholder="Enter exam name"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Subject</label>
                <select 
                  name="subject" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Subject</option>
                  {subjects.map(subject => (
                    <option key={subject} value={subject}>{subject}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Exam Date</label>
                <input 
                  type="date" 
                  name="examDate" 
                  required
                  defaultValue={new Date().toISOString().split('T')[0]}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Maximum Marks</label>
                <input 
                  type="number" 
                  name="maxMarks" 
                  required
                  defaultValue="100"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Student Marks</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px', padding: '10px' }}>
                  {students.map(student => (
                    <div key={student._id} style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{student.name}</span>
                      <input 
                        type="number" 
                        name={`marks_${student._id}`}
                        placeholder="Marks"
                        min="0"
                        style={{ width: '80px', padding: '4px', borderRadius: '4px', border: '1px solid #ddd' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="submit"
                  style={{ 
                    flex: 1,
                    padding: '10px',
                    background: '#4caf50',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Submit Results
                </button>
                <button 
                  type="button"
                  onClick={() => setShowResultModal(false)}
                  style={{ 
                    flex: 1,
                    padding: '10px',
                    background: '#9e9e9e',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSubjectModal && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '100%'
          }}>
            <h3>Department Subjects</h3>
            <div style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '15px' }}>
              {subjects.length > 0 ? (
                subjects.map((subject, index) => (
                  <div key={index} style={{ 
                    padding: '10px', 
                    marginBottom: '8px', 
                    backgroundColor: '#f5f5f5', 
                    borderRadius: '4px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span>{subject}</span>
                    <span style={{ color: '#667eea', fontSize: '12px' }}>Active</span>
                  </div>
                ))
              ) : (
                <p style={{ textAlign: 'center', color: '#999' }}>No subjects found for your department.</p>
              )}
            </div>
            <button 
              onClick={() => setShowSubjectModal(false)}
              style={{ 
                width: '100%',
                padding: '10px',
                background: '#9e9e9e',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showProgressModal && selectedProgressStudent && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '600px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Student Progress Details</h3>
            <div style={{ marginBottom: '20px' }}>
              <p><strong>Student:</strong> {selectedProgressStudent.student?.name}</p>
              <p><strong>Roll No:</strong> {selectedProgressStudent.student?.rollNo}</p>
              <p><strong>Department:</strong> {selectedProgressStudent.student?.branch}</p>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Academic Performance</h4>
              <p><strong>Attendance Rate:</strong> {selectedProgressStudent.student?.attendanceRate}%</p>
              <p><strong>Average Marks:</strong> {selectedProgressStudent.student?.averageMarks}%</p>
              <p><strong>Risk Level:</strong> {selectedProgressStudent.student?.riskLevel}</p>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Progress Tracking</h4>
              <p><strong>Momentum Score:</strong> {selectedProgressStudent.momentumScore}%</p>
              <p><strong>Notes:</strong> {selectedProgressStudent.notes || 'No notes'}</p>
              <p><strong>Recommendations:</strong> {selectedProgressStudent.recommendations || 'No recommendations'}</p>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Add Notes/Recommendations</label>
              <textarea 
                name="progressNotes"
                placeholder="Enter notes or recommendations for this student"
                rows="3"
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => {
                  const notes = document.querySelector('textarea[name="progressNotes"]').value;
                  handleUpdateProgress(selectedProgressStudent.student._id, { notes });
                }}
                style={{ 
                  flex: 1,
                  padding: '10px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Update Progress
              </button>
              <button 
                onClick={() => {
                  setShowProgressModal(false);
                  setSelectedProgressStudent(null);
                }}
                style={{ 
                  flex: 1,
                  padding: '10px',
                  background: '#9e9e9e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showAnalyticsModal && analyticsData && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '700px',
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>Department Analytics</h3>
            <div style={{ marginBottom: '20px' }}>
              <h4>Performance Distribution</h4>
              {analyticsData.performanceDistribution && (
                <div style={{ marginTop: '10px' }}>
                  {Object.entries(analyticsData.performanceDistribution).map(([level, count]) => (
                    <div key={level} style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{level}</span>
                      <div style={{ flex: 1, margin: '0 15px', backgroundColor: '#f5f5f5', borderRadius: '4px', height: '20px' }}>
                        <div style={{ 
                          width: `${(count / students.length) * 100}%`, 
                          backgroundColor: level === 'Excellent' ? '#4caf50' : level === 'Good' ? '#2196f3' : level === 'Average' ? '#ff9800' : '#f44336',
                          height: '100%',
                          borderRadius: '4px'
                        }} />
                      </div>
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Subject-wise Performance</h4>
              {analyticsData.subjectPerformance && (
                <div style={{ marginTop: '10px' }}>
                  {Object.entries(analyticsData.subjectPerformance).map(([subject, avg]) => (
                    <div key={subject} style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{subject}</span>
                      <div style={{ flex: 1, margin: '0 15px', backgroundColor: '#f5f5f5', borderRadius: '4px', height: '20px' }}>
                        <div style={{ 
                          width: `${avg}%`, 
                          backgroundColor: avg >= 75 ? '#4caf50' : avg >= 60 ? '#2196f3' : '#ff9800',
                          height: '100%',
                          borderRadius: '4px'
                        }} />
                      </div>
                      <span>{avg}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Key Metrics</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
                <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                  <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>Average Attendance</p>
                  <strong style={{ fontSize: '18px' }}>{analyticsData.averageAttendance || averages.attendance}%</strong>
                </div>
                <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                  <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>Average Marks</p>
                  <strong style={{ fontSize: '18px' }}>{analyticsData.averageMarks || averages.marks}%</strong>
                </div>
                <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                  <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>High Risk Students</p>
                  <strong style={{ fontSize: '18px' }}>{analyticsData.highRiskCount || students.filter(s => s.riskLevel === 'High').length}</strong>
                </div>
                <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                  <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>Total Students</p>
                  <strong style={{ fontSize: '18px' }}>{students.length}</strong>
                </div>
              </div>
            </div>
            <button 
              onClick={() => {
                setShowAnalyticsModal(false);
                setAnalyticsData(null);
              }}
              style={{ 
                width: '100%',
                padding: '10px',
                background: '#9e9e9e',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showChatbot && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <h3>AI Assistant</h3>
            <p style={{ marginBottom: '15px', color: '#666' }}>Ask me anything about attendance, results, students, and courses.</p>
            
            <div style={{ 
              flex: 1,
              overflowY: 'auto',
              border: '1px solid #ddd',
              borderRadius: '4px',
              padding: '15px',
              marginBottom: '15px',
              minHeight: '300px',
              maxHeight: '400px'
            }}>
              {chatMessages.length === 0 && (
                <p style={{ color: '#999', textAlign: 'center' }}>Start a conversation by typing a message below.</p>
              )}
              {chatMessages.map((msg, index) => (
                <div key={index} style={{ 
                  marginBottom: '10px',
                  padding: '10px',
                  borderRadius: '8px',
                  background: msg.role === 'user' ? '#667eea' : '#f5f5f5',
                  color: msg.role === 'user' ? 'white' : '#333',
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%'
                }}>
                  <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong> {msg.text}
                  {msg.intent && (
                    <div style={{ fontSize: '12px', opacity: 0.7, marginTop: '5px' }}>
                      Intent: {msg.intent}
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleChatMessage()}
                placeholder="Type your message..."
                style={{ 
                  flex: 1,
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid #ddd'
                }}
              />
              <button
                onClick={handleChatMessage}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Send
              </button>
            </div>
            
            <button
              onClick={() => setShowChatbot(false)}
              style={{
                marginTop: '15px',
                padding: '10px',
                background: '#9e9e9e',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showPowerBI && (
        <div style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ 
            background: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '900px',
            width: '95%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3>PowerBI Dashboard</h3>
            <p style={{ marginBottom: '20px', color: '#666' }}>Interactive visualizations of your department performance.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Students</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#667eea' }}>{students.length}</div>
                <p style={{ color: '#666' }}>In Department</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Avg Attendance</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4caf50' }}>{averages.attendance}%</div>
                <p style={{ color: '#666' }}>Class Average</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Avg Marks</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#ff9800' }}>{averages.marks}%</div>
                <p style={{ color: '#666' }}>Performance</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>High Risk</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#f44336' }}>{students.filter(s => s.riskLevel === 'High').length}</div>
                <p style={{ color: '#666' }}>Need Intervention</p>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Risk Distribution</h4>
              <div style={{ marginTop: '15px' }}>
                {['High', 'Medium', 'Low'].map(risk => (
                  <div key={risk} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                      <span>{risk} Risk</span>
                      <span>{students.filter(s => s.riskLevel === risk).length} students</span>
                    </div>
                    <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ 
                        height: '100%', 
                        background: risk === 'High' ? '#f44336' : risk === 'Medium' ? '#ff9800' : '#4caf50',
                        width: `${(students.filter(s => s.riskLevel === risk).length / students.length) * 100}%` 
                      }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: '20px', background: '#fff3e0', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Mentor Priority</h4>
              <div style={{ textAlign: 'center', marginTop: '15px' }}>
                <div style={{ fontSize: '64px', fontWeight: 'bold', color: '#9c27b0' }}>{mentorPriorityScore}%</div>
                <p style={{ color: '#666' }}>Focus on at-risk students</p>
              </div>
            </div>

            <button
              onClick={() => setShowPowerBI(false)}
              style={{
                padding: '10px',
                background: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              Close Dashboard
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default FacultyDashboard;
