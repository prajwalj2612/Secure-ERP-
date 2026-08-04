import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function Admin() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState("");
  const [showUserModal, setShowUserModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settings] = useState({
    institutionName: '',
    academicYear: '',
    semester: '',
    maxAttendanceRequirement: 75,
    passingMarks: 40
  });
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showPowerBI, setShowPowerBI] = useState(false);

  useEffect(() => {
    const loadStats = async () => {
      try {
        // Load main stats first
        const [statsResponse, studentsResponse, usersResponse] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/student-section/students"),
          api.get("/admin/users")
        ]);
        setStats(statsResponse.data);
        setStudents(studentsResponse.data.students || []);
        setUsers(usersResponse.data.users || []);
        
        // Load teachers separately to handle potential auth issues
        try {
          const teachersResponse = await api.get(`/admin/teachers?t=${Date.now()}`);
          console.log("Teachers API response:", teachersResponse.data);
          setTeachers(teachersResponse.data || []);
        } catch (teacherErr) {
          console.error("Teachers loading error:", teacherErr);
          // Don't fail the entire load if teachers fail
          setTeachers([]);
        }
      } catch (err) {
        console.error("Admin data loading error:", err);
        setError(err.response?.data?.message || "Failed to load admin overview");
      }
    };

    loadStats();
  }, []);

  const handleCreateUser = async (userData) => {
    try {
      await api.post("/admin/users", userData);
      alert("User created successfully!");
      setShowUserModal(false);
      // Reload users
      const usersResponse = await api.get("/admin/users");
      setUsers(usersResponse.data.users || []);
    } catch (err) {
      alert("Failed to create user: " + (err.response?.data?.message || err.message));
    }
  };

  const handleCreateTeacher = async (teacherData) => {
    try {
      await api.post("/admin/teachers", teacherData);
      alert("Teacher created successfully!");
      setShowTeacherModal(false);
      // Reload teachers
      loadTeachers();
    } catch (err) {
      console.error("Create teacher error:", err);
      alert("Failed to create teacher: " + (err.response?.data?.message || err.message));
    }
  };

  const loadTeachers = async () => {
    try {
      const teachersResponse = await api.get(`/admin/teachers?t=${Date.now()}`);
      console.log("LoadTeachers API response:", teachersResponse.data);
      setTeachers(teachersResponse.data || []);
    } catch (err) {
      console.error("Load teachers error:", err);
      setTeachers([]);
    }
  };

  const handleUpdateTeacher = async (id, teacherData) => {
    try {
      await api.put(`/admin/teachers/${id}`, teacherData);
      alert("Teacher updated successfully!");
      setShowTeacherModal(false);
      setSelectedTeacher(null);
      // Reload teachers
      loadTeachers();
    } catch (err) {
      console.error("Update teacher error:", err);
      alert("Failed to update teacher: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteTeacher = async (id) => {
    if (!window.confirm("Are you sure you want to delete this teacher?")) return;
    
    try {
      await api.delete(`/admin/teachers/${id}`);
      alert("Teacher deleted successfully!");
      // Reload teachers
      loadTeachers();
    } catch (err) {
      console.error("Delete teacher error:", err);
      alert("Failed to delete teacher: " + (err.response?.data?.message || err.message));
    }
  };

  const handleUpdateUser = async (userId, userData) => {
    try {
      await api.put(`/admin/users/${userId}`, userData);
      alert("User updated successfully!");
      setShowUserModal(false);
      setSelectedUser(null);
      // Reload users
      const usersResponse = await api.get("/admin/users");
      setUsers(usersResponse.data.users || []);
    } catch (error) {
      alert("Failed to update user");
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      alert("User deleted successfully!");
      // Reload users
      const usersResponse = await api.get("/admin/users");
      setUsers(usersResponse.data.users || []);
    } catch (error) {
      alert("Failed to delete user");
    }
  };

  const handleSaveSettings = async (settingsData) => {
    try {
      // Temporarily disabled - endpoint doesn't exist
      // await api.put("/admin/settings", settingsData);
      alert("Settings functionality temporarily disabled");
      setShowSettingsModal(false);
    } catch (error) {
      alert("Failed to save settings");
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
        user: "I can help you with user management. You can create, update, and delete user accounts for different roles.",
        student: "I can assist with student management. You can view student lists, check their status, and manage their records.",
        fee: "I can help with fee management. You can view fee collection status, outstanding payments, and financial reports.",
        settings: "I can help with system settings. You can configure institution name, academic year, and other system parameters.",
        default: "Hello! I'm your admin assistant. I can help you with user management, student records, fees, and system settings. How can I assist you today?"
      };
      
      const messageLower = userMessage.toLowerCase();
      let response = fallbackResponses.default;
      
      if (messageLower.includes('user') || messageLower.includes('account') || messageLower.includes('role')) {
        response = fallbackResponses.user;
      } else if (messageLower.includes('student') || messageLower.includes('record')) {
        response = fallbackResponses.student;
      } else if (messageLower.includes('fee') || messageLower.includes('payment') || messageLower.includes('finance')) {
        response = fallbackResponses.fee;
      } else if (messageLower.includes('setting') || messageLower.includes('config') || messageLower.includes('system')) {
        response = fallbackResponses.settings;
      }
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response,
        intent: 'GENERAL'
      }]);
    }
  };

  const governanceSignals = useMemo(() => {
    if (!students || !Array.isArray(students)) {
      return { highRisk: 0, pending: 0, ready: 0 };
    }
    
    const highRisk = students.filter((student) => student.riskLevel === "High").length;
    const pending = students.filter((student) => student.feeStatus === "pending").length;
    const ready = students.filter((student) => (student.averageMarks || 0) >= 70 && (student.attendanceRate || 0) >= 80).length;

    return { highRisk, pending, ready };
  }, [students]);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h2>Executive intelligence panel</h2>
          <p className="muted-text">A management view of campus records, risk, and academic progress.</p>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      <div className="mini-grid">
        <article className="stat-card"><span>Students</span><strong>{stats?.students || 0}</strong></article>
        <article className="stat-card"><span>Faculty</span><strong>{stats?.faculty || 0}</strong></article>
        <article className="stat-card"><span>Departments</span><strong>{stats?.departments || 0}</strong></article>
        <article className="stat-card"><span>Ready Cohort</span><strong>{governanceSignals.ready}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Key metrics</h3>
            <span className="pill">Snapshot</span>
          </div>
          <div className="metric-list">
            <div className="metric-row"><span>Courses</span><strong>{stats?.courses || 0}</strong></div>
            <div className="metric-row"><span>Average attendance</span><strong>{stats?.averageAttendance || 0}%</strong></div>
            <div className="metric-row"><span>Average marks</span><strong>{stats?.averageMarks || 0}%</strong></div>
            <div className="metric-row"><span>High-risk students</span><strong>{governanceSignals.highRisk}</strong></div>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Action points</h3>
            <span className="pill warning">Admin focus</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Risk governance</strong>
              <p>{governanceSignals.highRisk} students currently fall into the high-risk band and should be reviewed in performance tracking.</p>
            </div>
            <div className="algorithm-card">
              <strong>Financial continuity</strong>
              <p>{governanceSignals.pending || stats?.pendingFeesCount || 0} students still have fee backlog and may require support.</p>
            </div>
            <div className="algorithm-card">
              <strong>Academic readiness</strong>
              <p>{governanceSignals.ready} students already match strong attendance and marks benchmarks.</p>
            </div>
            <div className="algorithm-card">
              <strong>User Management</strong>
              <p>Manage system users and their roles.</p>
              <button 
                onClick={() => {
                  setSelectedUser(null);
                  setShowUserModal(true);
                }}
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
                Manage Users
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Faculty (Teacher) Management</strong>
              <p>Manage faculty records - Add, Edit, Delete teachers and their information.</p>
              <div style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
                Total Faculty: <strong style={{ color: '#4caf50' }}>{teachers.length}</strong> teachers
              </div>
              <button 
                onClick={() => {
                  setSelectedTeacher(null);
                  setShowTeacherModal(true);
                }}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  width: '100%'
                }}
              >
                Manage Faculty (Teachers)
              </button>
            </div>
            <div className="algorithm-card">
              <strong>System Settings</strong>
              <p>Configure institution-wide settings and preferences.</p>
              <button 
                onClick={() => setShowSettingsModal(true)}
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
                System Settings
              </button>
            </div>
            <div className="algorithm-card">
              <strong>AI Assistant</strong>
              <p>Get help with user management, student records, fees, and system settings.</p>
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
              <p>View interactive visualizations of institution-wide metrics and analytics.</p>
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

      {showUserModal && (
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
            <h3>{selectedUser ? 'Update User' : 'Create User'}</h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const userData = {
                name: formData.get('name'),
                email: formData.get('email'),
                password: formData.get('password'),
                role: formData.get('role'),
                department: formData.get('department')
              };
              if (selectedUser) {
                handleUpdateUser(selectedUser._id, userData);
              } else {
                handleCreateUser(userData);
              }
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Name</label>
                <input 
                  type="text" 
                  name="name" 
                  required
                  defaultValue={selectedUser?.name}
                  placeholder="Enter full name"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Email</label>
                <input 
                  type="email" 
                  name="email" 
                  required
                  defaultValue={selectedUser?.email}
                  placeholder="Enter email address"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Password {!selectedUser && '(Required)'}</label>
                <input 
                  type="password" 
                  name="password" 
                  placeholder={selectedUser ? 'Leave blank to keep current password' : 'Enter password'}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Role</label>
                <select 
                  name="role" 
                  required
                  defaultValue={selectedUser?.role}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Role</option>
                  <option value="admin">Admin</option>
                  <option value="faculty">Faculty</option>
                  <option value="student_section">Student Section</option>
                  <option value="accounts">Accounts</option>
                  <option value="student">Student</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Department (for Faculty)</label>
                <select 
                  name="department" 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Department</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="submit"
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
                  {selectedUser ? 'Update User' : 'Create User'}
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setShowUserModal(false);
                    setSelectedUser(null);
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
                  Cancel
                </button>
              </div>
            </form>

            <div style={{ marginTop: '20px', borderTop: '1px solid #ddd', paddingTop: '20px' }}>
              <h4>Existing Users</h4>
              {users.length > 0 ? (
                <div style={{ maxHeight: '200px', overflowY: 'auto', marginTop: '10px' }}>
                  {users.map((user) => (
                    <div key={user._id} style={{ 
                      padding: '10px', 
                      marginBottom: '8px', 
                      backgroundColor: '#f5f5f5', 
                      borderRadius: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <strong>{user.name}</strong>
                        <br />
                        <small>{user.email} - {user.role}</small>
                      </div>
                      <div>
                        <button 
                          onClick={() => {
                            setSelectedUser(user);
                            setShowUserModal(true);
                          }}
                          style={{ 
                            padding: '4px 8px',
                            border: '1px solid #667eea',
                            background: 'white',
                            color: '#667eea',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            marginRight: '5px'
                          }}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteUser(user._id)}
                          style={{ 
                            padding: '4px 8px',
                            border: '1px solid #f44336',
                            background: 'white',
                            color: '#f44336',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ textAlign: 'center', color: '#999' }}>No users found.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {showTeacherModal && (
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
            <h3>{selectedTeacher ? 'Update Faculty (Teacher)' : 'Create Faculty (Teacher)'}</h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const teacherData = {
                name: formData.get('name'),
                email: formData.get('email'),
                department: formData.get('department'),
                subject: formData.get('subject'),
                experience: parseInt(formData.get('experience')) || 0
              };
              if (selectedTeacher) {
                handleUpdateTeacher(selectedTeacher._id, teacherData);
              } else {
                handleCreateTeacher(teacherData);
              }
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Name</label>
                <input 
                  type="text" 
                  name="name" 
                  required
                  defaultValue={selectedTeacher?.name}
                  placeholder="Enter full name"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Email</label>
                <input 
                  type="email" 
                  name="email" 
                  required
                  defaultValue={selectedTeacher?.email}
                  placeholder="Enter email address"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Department</label>
                <select 
                  name="department" 
                  required
                  defaultValue={selectedTeacher?.department}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Department</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Civil Engineering">Civil Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                  <option value="Chemical Engineering">Chemical Engineering</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Subject</label>
                <input 
                  type="text" 
                  name="subject" 
                  required
                  defaultValue={selectedTeacher?.subject}
                  placeholder="Enter subject specialization"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Experience (years)</label>
                <input 
                  type="number" 
                  name="experience" 
                  min="0"
                  defaultValue={selectedTeacher?.experience || 0}
                  placeholder="Enter years of experience"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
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
                  {selectedTeacher ? 'Update Faculty (Teacher)' : 'Create Faculty (Teacher)'}
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setShowTeacherModal(false);
                    setSelectedTeacher(null);
                  }}
                  style={{ 
                    flex: 1,
                    padding: '10px',
                    background: '#f44336',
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

            <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px' }}>
              <h4>Existing Faculty (Teachers) ({teachers.length})</h4>
              {teachers.length > 0 ? (
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {teachers.map(teacher => (
                    <div key={teacher._id} style={{ 
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      marginBottom: '10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <strong>{teacher.name}</strong>
                        <br />
                        <small>{teacher.email} - {teacher.department} - {teacher.subject}</small>
                        <br />
                        <small>Experience: {teacher.experience} years</small>
                      </div>
                      <div>
                        <button 
                          onClick={() => {
                            setSelectedTeacher(teacher);
                            setShowTeacherModal(true);
                          }}
                          style={{ 
                            padding: '4px 8px',
                            border: '1px solid #4caf50',
                            background: 'white',
                            color: '#4caf50',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            marginRight: '5px'
                          }}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteTeacher(teacher._id)}
                          style={{ 
                            padding: '4px 8px',
                            border: '1px solid #f44336',
                            background: 'white',
                            color: '#f44336',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ textAlign: 'center', color: '#999' }}>No teachers found.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {showSettingsModal && (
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
            width: '100%',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <h3>System Settings</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const settingsData = {
                institutionName: formData.get('institutionName'),
                academicYear: formData.get('academicYear'),
                semester: formData.get('semester'),
                maxAttendanceRequirement: parseFloat(formData.get('maxAttendanceRequirement')),
                passingMarks: parseFloat(formData.get('passingMarks'))
              };
              handleSaveSettings(settingsData);
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Institution Name</label>
                <input 
                  type="text" 
                  name="institutionName" 
                  required
                  defaultValue={settings.institutionName}
                  placeholder="Enter institution name"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Academic Year</label>
                <input 
                  type="text" 
                  name="academicYear" 
                  required
                  defaultValue={settings.academicYear}
                  placeholder="e.g., 2024-2025"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Current Semester</label>
                <select 
                  name="semester" 
                  required
                  defaultValue={settings.semester}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Semester</option>
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                  <option value="5">Semester 5</option>
                  <option value="6">Semester 6</option>
                  <option value="7">Semester 7</option>
                  <option value="8">Semester 8</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Max Attendance Requirement (%)</label>
                <input 
                  type="number" 
                  name="maxAttendanceRequirement" 
                  required
                  defaultValue={settings.maxAttendanceRequirement}
                  min="0"
                  max="100"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Passing Marks (%)</label>
                <input 
                  type="number" 
                  name="passingMarks" 
                  required
                  defaultValue={settings.passingMarks}
                  min="0"
                  max="100"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="submit"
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
                  Save Settings
                </button>
                <button 
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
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
            <p style={{ marginBottom: '15px', color: '#666' }}>Ask me anything about user management, student records, fees, and system settings.</p>
            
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
            <p style={{ marginBottom: '20px', color: '#666' }}>Interactive visualizations of institution-wide metrics.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Students</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#667eea' }}>{stats?.students || 0}</div>
                <p style={{ color: '#666' }}>Enrolled</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Faculty</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4caf50' }}>{stats?.faculty || 0}</div>
                <p style={{ color: '#666' }}>Staff Members</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Departments</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#ff9800' }}>{stats?.departments || 0}</div>
                <p style={{ color: '#666' }}>Academic Units</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Ready Cohort</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#9c27b0' }}>{governanceSignals.ready}</div>
                <p style={{ color: '#666' }}>High Performers</p>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Risk Analysis</h4>
              <div style={{ marginTop: '15px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>High Risk Students</span>
                    <span>{governanceSignals.highRisk}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#f44336', width: `${(governanceSignals.highRisk / (students.length || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Pending Fees</span>
                    <span>{governanceSignals.pending}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#ff9800', width: `${(governanceSignals.pending / (students.length || 1)) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#fff3e0', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Academic Performance</h4>
              <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '15px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>{stats?.averageAttendance || 0}%</div>
                  <p style={{ color: '#666' }}>Avg Attendance</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>{stats?.averageMarks || 0}%</div>
                  <p style={{ color: '#666' }}>Avg Marks</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff9800' }}>{stats?.courses || 0}</div>
                  <p style={{ color: '#666' }}>Total Courses</p>
                </div>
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

export default Admin;
