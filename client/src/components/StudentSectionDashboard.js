import { useState, useEffect } from "react";
import api from "../utils/api";

function StudentSectionDashboard({ user }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showPowerBI, setShowPowerBI] = useState(false);
  const [showDocumentPreview, setShowDocumentPreview] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [documentPreviewUrl, setDocumentPreviewUrl] = useState(null);
  const [documentIntegrity, setDocumentIntegrity] = useState(null);

  useEffect(() => {
    loadDashboardData();
    loadStudents();
    loadDocuments();
    loadAdmissions();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await api.get('/student-section/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await api.get('/student-section/students');
      setStudents(response.data.students || []);
    } catch (error) {
      console.error('Error loading students:', error);
    }
  };

  const loadDocuments = async () => {
    try {
      const response = await api.get('/student-section/documents');
      setDocuments(response.data.documents || []);
      console.log('Documents loaded:', response.data.documents);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const loadAdmissions = async () => {
    try {
      const response = await api.get('/student-section/admissions');
      setAdmissions(response.data.admissions || []);
    } catch (error) {
      console.error('Error loading admissions:', error);
    }
  };

  const handleVerifyDocument = async (documentId) => {
    try {
      await api.post(`/student-section/documents/${documentId}/verify`, { 
        verificationStatus: 'verified',
        action: 'verified'
      });
      alert('Document verified successfully!');
      loadDocuments();
    } catch (error) {
      console.error('Verify error:', error);
      alert('Failed to verify document: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleRejectDocument = async (documentId) => {
    try {
      await api.post(`/student-section/documents/${documentId}/reject`, { 
        notes: 'Document rejected by student section'
      });
      alert('Document rejected successfully!');
      loadDocuments();
    } catch (error) {
      console.error('Reject error:', error);
      alert('Failed to reject document: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleUpdateAdmission = async (admissionId, status) => {
    try {
      await api.put(`/student-section/admissions/${admissionId}`, { status });
      alert('Admission updated successfully!');
      loadAdmissions();
    } catch (error) {
      alert('Failed to update admission');
    }
  };

  const handleViewDocument = async (document) => {
    try {
      setSelectedDocument(document);
      setShowDocumentPreview(true);
      setDocumentIntegrity(null);

      // Fetch document integrity first
      const integrityResponse = await api.get(`/student-documents/verify-integrity/${document._id}`);
      setDocumentIntegrity(integrityResponse.data);

      // Fetch document as blob
      const response = await api.get(`/student-documents/view/${document._id}`, {
        responseType: 'blob'
      });

      // Create object URL from blob
      const blob = new Blob([response.data], { type: document.mimeType });
      const objectUrl = URL.createObjectURL(blob);
      setDocumentPreviewUrl(objectUrl);
    } catch (error) {
      console.error('View document error:', error);
      alert('Failed to view document: ' + (error.response?.data?.message || error.message));
      setShowDocumentPreview(false);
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
        admission: "I can help you with admission management. You can view admission requests, verify documents, and approve/reject applications.",
        document: "I can assist with document verification. You can view pending documents, verify them, and check their blockchain status.",
        student: "I can help with student information. You can view student profiles, check their status, and manage their records.",
        default: "Hello! I'm your student section assistant. I can help you with admissions, document verification, and student management. How can I assist you today?"
      };
      
      const messageLower = userMessage.toLowerCase();
      let response = fallbackResponses.default;
      
      if (messageLower.includes('admission') || messageLower.includes('application') || messageLower.includes('enroll')) {
        response = fallbackResponses.admission;
      } else if (messageLower.includes('document') || messageLower.includes('certificate') || messageLower.includes('verify')) {
        response = fallbackResponses.document;
      } else if (messageLower.includes('student') || messageLower.includes('record') || messageLower.includes('profile')) {
        response = fallbackResponses.student;
      }
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response,
        intent: 'GENERAL'
      }]);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <div className="spinner"></div>
        <p>Loading Student Section Dashboard...</p>
      </div>
    );
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Student Section</p>
          <h2>Student Management Dashboard</h2>
          <p className="muted-text">Manage student records, verify documents, and handle admissions.</p>
        </div>
      </div>

      <div className="mini-grid">
        <article className="stat-card"><span>Total Students</span><strong>{dashboardData?.stats?.totalStudents || 0}</strong></article>
        <article className="stat-card"><span>Active Students</span><strong>{dashboardData?.stats?.activeStudents || 0}</strong></article>
        <article className="stat-card"><span>Total Documents</span><strong>{dashboardData?.stats?.totalDocuments || 0}</strong></article>
        <article className="stat-card"><span>Pending Verification</span><strong>{dashboardData?.stats?.pendingVerification || 0}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Recent Students</h3>
            <span className="pill">Student List</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Roll No</th>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.length > 0 ? (
                  students.slice(0, 5).map((student) => (
                    <tr key={student._id}>
                      <td>{student.name}</td>
                      <td>{student.rollNo}</td>
                      <td>{student.branch}</td>
                      <td>
                        <span 
                          style={{ 
                            backgroundColor: student.status === 'active' ? '#4caf50' : '#ff9800',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}
                        >
                          {student.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="empty-state-cell">No students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Quick Actions</h3>
            <span className="pill warning">Student Section</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>View All Students</strong>
              <p>View and manage all student records in the system.</p>
            </div>
            <div className="algorithm-card">
              <strong>Document Verification</strong>
              <p>Verify pending student documents uploaded for verification.</p>
            </div>
            <div className="algorithm-card">
              <strong>Admission Management</strong>
              <p>Process and manage new student admissions.</p>
            </div>
            <div className="algorithm-card">
              <strong>AI Assistant</strong>
              <p>Get help with admissions, document verification, and student management.</p>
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
              <p>View interactive visualizations of student section metrics.</p>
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

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Pending Document Verification</h3>
            <span className="pill warning">Action Required</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Document Type</th>
                  <th>Document Name</th>
                  <th>Uploaded Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.filter(d => d.verificationStatus === 'pending').length > 0 ? (
                  documents.filter(d => d.verificationStatus === 'pending').slice(0, 5).map((doc) => (
                    <tr key={doc._id}>
                      <td>{doc.studentId?.name || 'Unknown'}</td>
                      <td>{doc.documentType}</td>
                      <td>{doc.documentName}</td>
                      <td>{new Date(doc.timestamp).toLocaleDateString()}</td>
                      <td>
                        <button
                          onClick={() => handleViewDocument(doc)}
                          style={{
                            padding: '4px 8px',
                            border: '1px solid #2196f3',
                            background: 'white',
                            color: '#2196f3',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            marginRight: '5px'
                          }}
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleVerifyDocument(doc._id)}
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
                          Verify
                        </button>
                        <button
                          onClick={() => handleRejectDocument(doc._id)}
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
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state-cell">No pending documents.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>All Uploaded Documents</h3>
            <span className="pill success">Complete List</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Document Type</th>
                  <th>Document Name</th>
                  <th>Status</th>
                  <th>Uploaded Date</th>
                </tr>
              </thead>
              <tbody>
                {documents.length > 0 ? (
                  documents.slice(0, 10).map((doc) => (
                    <tr key={doc._id}>
                      <td>{doc.studentId?.name || 'Unknown'}</td>
                      <td>{doc.documentType}</td>
                      <td>{doc.documentName}</td>
                      <td>
                        <span
                          style={{
                            backgroundColor: doc.verificationStatus === 'verified' ? '#4caf50' :
                                           doc.verificationStatus === 'pending' ? '#ff9800' :
                                           doc.verificationStatus === 'rejected' ? '#f44336' : '#9e9e9e',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}
                        >
                          {doc.verificationStatus}
                        </span>
                      </td>
                      <td>{new Date(doc.timestamp).toLocaleDateString()}</td>
                      <td>
                        <button
                          onClick={() => handleViewDocument(doc)}
                          style={{
                            padding: '4px 8px',
                            border: '1px solid #2196f3',
                            background: 'white',
                            color: '#2196f3',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-state-cell">No documents found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>Recent Admissions</h3>
            <span className="pill success">New Entries</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admissions.length > 0 ? (
                  admissions.slice(0, 5).map((admission) => (
                    <tr key={admission._id}>
                      <td>{admission.studentName}</td>
                      <td>{admission.department}</td>
                      <td>
                        <span 
                          style={{ 
                            backgroundColor: admission.status === 'approved' ? '#4caf50' : 
                                           admission.status === 'pending' ? '#ff9800' : '#f44336',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}
                        >
                          {admission.status}
                        </span>
                      </td>
                      <td>
                        {admission.status === 'pending' && (
                          <>
                            <button 
                              onClick={() => handleUpdateAdmission(admission._id, 'approved')}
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
                              Approve
                            </button>
                            <button 
                              onClick={() => handleUpdateAdmission(admission._id, 'rejected')}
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
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="empty-state-cell">No recent admissions.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </div>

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
            <p style={{ marginBottom: '15px', color: '#666' }}>Ask me anything about admissions, document verification, and student management.</p>
            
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
            <p style={{ marginBottom: '20px', color: '#666' }}>Interactive visualizations of student section metrics.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Students</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#667eea' }}>{dashboardData?.stats?.totalStudents || 0}</div>
                <p style={{ color: '#666' }}>Enrolled</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Active Students</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4caf50' }}>{dashboardData?.stats?.activeStudents || 0}</div>
                <p style={{ color: '#666' }}>Currently Active</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Documents</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#ff9800' }}>{dashboardData?.stats?.totalDocuments || 0}</div>
                <p style={{ color: '#666' }}>Uploaded</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Pending Verification</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#f44336' }}>{dashboardData?.stats?.pendingVerification || 0}</div>
                <p style={{ color: '#666' }}>Need Action</p>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Document Status</h4>
              <div style={{ marginTop: '15px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Verified Documents</span>
                    <span>{documents.filter(d => d.verificationStatus === 'verified').length}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#4caf50', width: `${(documents.filter(d => d.verificationStatus === 'verified').length / (documents.length || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Pending Documents</span>
                    <span>{documents.filter(d => d.verificationStatus === 'pending').length}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#ff9800', width: `${(documents.filter(d => d.verificationStatus === 'pending').length / (documents.length || 1)) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#fff3e0', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Admission Status</h4>
              <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '15px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>{admissions.filter(a => a.status === 'approved').length}</div>
                  <p style={{ color: '#666' }}>Approved</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff9800' }}>{admissions.filter(a => a.status === 'pending').length}</div>
                  <p style={{ color: '#666' }}>Pending</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#f44336' }}>{admissions.filter(a => a.status === 'rejected').length}</div>
                  <p style={{ color: '#666' }}>Rejected</p>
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

      {showDocumentPreview && selectedDocument && (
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
            <h3>Document Preview</h3>
            <div style={{ marginBottom: '20px', color: '#666' }}>
              <p><strong>Student:</strong> {selectedDocument.studentId?.name || 'Unknown'}</p>
              <p><strong>Document Type:</strong> {selectedDocument.documentType}</p>
              <p><strong>Document Name:</strong> {selectedDocument.documentName}</p>
              <p><strong>Uploaded Date:</strong> {new Date(selectedDocument.timestamp).toLocaleString()}</p>
              <p><strong>Status:</strong> {selectedDocument.verificationStatus}</p>

              {documentIntegrity && (
                <div style={{
                  marginTop: '15px',
                  padding: '15px',
                  borderRadius: '8px',
                  background: documentIntegrity.integrity.isTampered ? '#ffebee' : '#e8f5e9',
                  border: `2px solid ${documentIntegrity.integrity.isTampered ? '#f44336' : '#4caf50'}`
                }}>
                  <h4 style={{ margin: '0 0 10px 0', color: documentIntegrity.integrity.isTampered ? '#f44336' : '#4caf50' }}>
                    {documentIntegrity.integrity.isTampered ? '⚠️ TAMPERED DOCUMENT' : '✅ VERIFIED DOCUMENT'}
                  </h4>
                  <div style={{ fontSize: '12px', lineHeight: '1.6' }}>
                    <p style={{ margin: '5px 0' }}><strong>Original Hash:</strong> {documentIntegrity.integrity.originalHash}</p>
                    <p style={{ margin: '5px 0' }}><strong>Current Hash:</strong> {documentIntegrity.integrity.currentHash}</p>
                    <p style={{ margin: '5px 0' }}><strong>Integrity Status:</strong> {documentIntegrity.integrity.verified ? 'Valid' : 'Tampered'}</p>
                  </div>

                  <div style={{ marginTop: '15px', padding: '10px', background: 'rgba(0,0,0,0.05)', borderRadius: '4px' }}>
                    <h5 style={{ margin: '0 0 8px 0' }}>Blockchain Verification</h5>
                    <div style={{ fontSize: '12px', lineHeight: '1.6' }}>
                      <p style={{ margin: '5px 0' }}><strong>Blockchain Hash:</strong> {documentIntegrity.blockchain.blockchainHash}</p>
                      <p style={{ margin: '5px 0' }}><strong>Transaction Hash:</strong> {documentIntegrity.blockchain.transactionHash}</p>
                      <p style={{ margin: '5px 0' }}><strong>Block Number:</strong> {documentIntegrity.blockchain.blockNumber}</p>
                      <p style={{ margin: '5px 0' }}><strong>Blockchain Verified:</strong> {documentIntegrity.blockchain.verified ? 'Yes' : 'No'}</p>
                      {documentIntegrity.blockchain.blockIndex && (
                        <p style={{ margin: '5px 0' }}><strong>Block Index:</strong> {documentIntegrity.blockchain.blockIndex}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{
              border: '1px solid #ddd',
              borderRadius: '4px',
              padding: '20px',
              marginBottom: '20px',
              minHeight: '400px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#f5f5f5'
            }}>
              {selectedDocument.mimeType?.startsWith('image/') ? (
                <img
                  src={documentPreviewUrl}
                  alt={selectedDocument.documentName}
                  style={{ maxWidth: '100%', maxHeight: '500px' }}
                />
              ) : selectedDocument.mimeType === 'application/pdf' ? (
                <iframe
                  src={documentPreviewUrl}
                  style={{ width: '100%', height: '500px', border: 'none' }}
                  title={selectedDocument.documentName}
                />
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <p style={{ marginBottom: '10px' }}>Document preview not available for this file type.</p>
                  <a
                    href={documentPreviewUrl}
                    download={selectedDocument.originalFileName}
                    style={{
                      padding: '10px 20px',
                      background: '#667eea',
                      color: 'white',
                      textDecoration: 'none',
                      borderRadius: '4px',
                      display: 'inline-block'
                    }}
                  >
                    Download Document
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                if (documentPreviewUrl) {
                  URL.revokeObjectURL(documentPreviewUrl);
                }
                setShowDocumentPreview(false);
                setSelectedDocument(null);
                setDocumentPreviewUrl(null);
              }}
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
              Close Preview
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default StudentSectionDashboard;
