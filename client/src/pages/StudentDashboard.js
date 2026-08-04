 import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function StudentDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [results, setResults] = useState([]);
  const [fees, setFees] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [performanceAnalysis, setPerformanceAnalysis] = useState(null);
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  const [showPowerBI, setShowPowerBI] = useState(false);

  useEffect(() => {
    const loadStudentData = async () => {
      try {
        const [studentResponse, attendanceResponse, resultResponse, feesResponse, documentsResponse] = await Promise.all([
          api.get(`/students/name/${encodeURIComponent(user.name)}`),
          api.get(`/attendance/student-name/${encodeURIComponent(user.name)}`),
          api.get(`/results/student-name/${encodeURIComponent(user.name)}`),
          api.get(`/fees/student/${encodeURIComponent(user.name)}`),
          api.get('/student-documents/my-documents'),
        ]);
        setStudent(studentResponse.data);
        setAttendance(attendanceResponse.data || []);
        setResults(resultResponse.data || []);
        setFees(feesResponse.data || []);
        setDocuments(documentsResponse.data.documents || []);
      } catch (error) {
        setStudent(null);
      }
    };

    if (user?.name) {
      loadStudentData();
    }
  }, [user?.name]);

  const loadDocuments = async () => {
    try {
      const response = await api.get('/student-documents/my-documents');
      setDocuments(response.data.documents || []);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const presentCount = attendance.filter((record) => record.status === "Present").length;
  const attendanceRate = attendance.length ? Math.round((presentCount / attendance.length) * 100) : 0;
  const resultAverage = useMemo(() => {
    if (!results.length) {
      return 0;
    }

    return Math.round(results.reduce((sum, result) => sum + (result.marksObtained / result.totalMarks) * 100, 0) / results.length);
  }, [results]);

  const momentumScore = Math.round(attendanceRate * 0.45 + resultAverage * 0.55);
  const trendLabel = momentumScore >= 75 ? "Strong progression" : momentumScore >= 55 ? "Needs steady focus" : "Immediate improvement required";
  const progressWidth = Math.max(10, momentumScore);

  const outstandingAmount = useMemo(() => {
    return fees.filter(f => f.status === 'pending').reduce((sum, fee) => sum + (fee.amount || 0), 0);
  }, [fees]);

  const paidAmount = useMemo(() => {
    return fees.filter(f => f.status === 'paid').reduce((sum, fee) => sum + (fee.amount || 0), 0);
  }, [fees]);

  const totalAmount = useMemo(() => {
    return fees.reduce((sum, fee) => sum + (fee.amount || 0), 0);
  }, [fees]);

  const handlePayment = async (paymentData) => {
    try {
      const formData = new FormData();
      formData.append('feeId', paymentData.feeId);
      formData.append('receipt', paymentData.file);

      await api.post('/fees/upload-receipt', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Payment receipt uploaded successfully!');
      setShowPaymentModal(false);
      setSelectedFee(null);
      // Reload fees
      const feesResponse = await api.get(`/fees/student/${encodeURIComponent(user.name)}`);
      setFees(feesResponse.data || []);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload payment receipt');
    }
  };

  const handleOnlinePayment = async (fee) => {
    try {
      // Create Razorpay order
      const response = await api.post('/payments/create-order', {
        feeId: fee._id,
        amount: fee.amount
      });

      const { orderId, amount, currency, keyId } = response.data;

      // Open Razorpay checkout
      const options = {
        key: keyId,
        amount: amount,
        currency: currency,
        name: 'College ERP',
        description: `Payment for ${fee.feeType}`,
        order_id: orderId,
        handler: async function (response) {
          // Verify payment on backend
          const verifyResponse = await api.post('/payments/verify-payment', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            feeId: fee._id
          });

          if (verifyResponse.data.message === 'Payment verified successfully') {
            alert('Payment successful!');
            setShowPaymentModal(false);
            setSelectedFee(null);
            // Reload fees
            const feesResponse = await api.get(`/fees/student/${encodeURIComponent(user.name)}`);
            setFees(feesResponse.data || []);
          } else {
            alert('Payment verification failed');
          }
        },
        prefill: {
          name: user.name,
          email: user.email || '',
        },
        theme: {
          color: '#667eea'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error('Payment error:', error);
      alert('Failed to initiate payment');
    }
  };

  const handleDocumentUpload = async (documentData) => {
    try {
      const formData = new FormData();
      formData.append('document', documentData.file);
      formData.append('documentType', documentData.documentType);
      formData.append('documentName', documentData.documentName);
      
      const response = await api.post('/student-documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('Document uploaded successfully and sent to Student Section for verification!');
      setShowDocumentModal(false);
      
      // Reload documents to show updated list
      loadDocuments();
    } catch (error) {
      console.error('Document upload error:', error);
      alert('Failed to upload document: ' + (error.response?.data?.message || error.message));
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
      // Fallback to rule-based responses
      const fallbackResponses = {
        admission: "I can help you with the admission process. Our engineering college offers programs in Computer Science, Information Technology, Electronics, and Mechanical Engineering. Admission is based on entrance exam scores and merit.",
        fee: "Our fee structure varies by program. Annual tuition ranges from ₹80,000 to ₹120,000. We offer installment payment options and scholarships for meritorious students.",
        exam: "Exams are conducted twice a year - semester exams in December/May and supplementary exams in February/July. Results are typically announced within 30 days.",
        course: "We offer 4-year B.E. programs in Computer Science, IT, Electronics & Communication, and Mechanical Engineering. Each program includes core subjects, electives, lab work, and a final year project.",
        faculty: "Our faculty members are highly qualified with industry experience. You can find faculty information, office hours, and contact details on the portal.",
        document: "Documents can be uploaded through the student portal. All documents are verified using blockchain technology for authenticity.",
        attendance: "Minimum 75% attendance is required to appear for exams. You can apply for leave through the portal for valid reasons.",
        default: "Hello! I'm your ERP assistant. I can help you with admissions, fees, exams, courses, faculty information, documents, and attendance. How can I assist you today?"
      };
      
      const messageLower = userMessage.toLowerCase();
      let response = fallbackResponses.default;
      
      if (messageLower.includes('admission') || messageLower.includes('apply') || messageLower.includes('enroll')) {
        response = fallbackResponses.admission;
      } else if (messageLower.includes('fee') || messageLower.includes('payment') || messageLower.includes('cost')) {
        response = fallbackResponses.fee;
      } else if (messageLower.includes('exam') || messageLower.includes('test') || messageLower.includes('result')) {
        response = fallbackResponses.exam;
      } else if (messageLower.includes('course') || messageLower.includes('subject') || messageLower.includes('syllabus')) {
        response = fallbackResponses.course;
      } else if (messageLower.includes('faculty') || messageLower.includes('teacher') || messageLower.includes('professor')) {
        response = fallbackResponses.faculty;
      } else if (messageLower.includes('document') || messageLower.includes('certificate') || messageLower.includes('upload')) {
        response = fallbackResponses.document;
      } else if (messageLower.includes('attendance') || messageLower.includes('present') || messageLower.includes('absent')) {
        response = fallbackResponses.attendance;
      }
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response,
        intent: 'GENERAL'
      }]);
    }
  };

  const handlePerformanceAnalysis = async () => {
    try {
      // Use student name instead of ID since that's what we have
      const response = await api.post('/ai/predict-performance', {
        students: [{
          name: user.name,
          attendanceRate: attendanceRate,
          averageMarks: resultAverage,
          totalResults: results.length
        }]
      });
      
      // Transform the response to match our expected format
      const analysis = {
        performanceScore: response.data.predictions?.[0]?.score * 100 || 75,
        riskLevel: response.data.predictions?.[0]?.riskLevel || 'Low',
        predictedGrade: response.data.predictions?.[0]?.grade || 'B',
        recommendations: [
          'Maintain consistent attendance above 75%',
          'Focus on subjects with lower marks',
          'Submit assignments on time',
          'Participate actively in class',
          'Use library resources for additional learning'
        ],
        strengths: [
          'Good attendance record',
          'Consistent academic performance',
          'Active participation'
        ],
        weaknesses: [
          'Areas for improvement in specific subjects',
          'Need for better time management'
        ]
      };
      
      setPerformanceAnalysis(analysis);
      setShowPerformanceModal(true);
    } catch (error) {
      console.error('Performance analysis error:', error);
      // Fallback to simulated data
      const fallbackAnalysis = {
        performanceScore: attendanceRate > 75 && resultAverage > 60 ? 80 : 65,
        riskLevel: attendanceRate > 75 && resultAverage > 60 ? 'Low' : 'Medium',
        predictedGrade: resultAverage > 75 ? 'A' : resultAverage > 60 ? 'B' : 'C',
        recommendations: [
          attendanceRate < 75 ? 'Improve your attendance to meet the 75% requirement' : 'Maintain good attendance',
          resultAverage < 60 ? 'Focus on improving your marks through regular study' : 'Keep up the good work',
          'Submit all assignments on time',
          'Participate in class discussions',
          'Use available learning resources'
        ],
        strengths: [
          attendanceRate > 80 ? 'Excellent attendance' : 'Regular attendance',
          resultAverage > 70 ? 'Good academic performance' : 'Consistent effort'
        ],
        weaknesses: [
          attendanceRate < 75 ? 'Attendance below required level' : null,
          resultAverage < 60 ? 'Need improvement in marks' : null
        ].filter(Boolean)
      };
      
      setPerformanceAnalysis(fallbackAnalysis);
      setShowPerformanceModal(true);
    }
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Student Dashboard</p>
          <h2>Welcome, {user?.name}</h2>
          <p className="muted-text">Your personal academic dashboard with attendance, results, and updates.</p>
        </div>
        <div className="header-summary">
          <span>Momentum {momentumScore}%</span>
          <span>{trendLabel}</span>
        </div>
      </div>

      <div className="card-grid student-cards">
        <article className="stat-card"><span>Attendance</span><strong>{attendanceRate}%</strong></article>
        <article className="stat-card"><span>Total Lectures</span><strong>{attendance.length}</strong></article>
        <article className="stat-card"><span>Results Published</span><strong>{results.length}</strong></article>
        <article className="stat-card"><span>Result Average</span><strong>{resultAverage}%</strong></article>
      </div>

      <div className="card-grid student-cards">
        <article className="stat-card"><span>Outstanding Fees</span><strong>₹{outstandingAmount.toLocaleString()}</strong></article>
        <article className="stat-card"><span>Paid Fees</span><strong>₹{paidAmount.toLocaleString()}</strong></article>
        <article className="stat-card"><span>Total Fees</span><strong>₹{totalAmount.toLocaleString()}</strong></article>
        <article className="stat-card"><span>Pending Fees</span><strong>{fees.filter(f => f.status === 'pending').length}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Pay Fees Online</h3>
            <span className="pill success">Razorpay</span>
          </div>
          {fees.filter(f => f.status === 'pending').length > 0 ? (
            <div className="stack-list">
              {fees.filter(f => f.status === 'pending').slice(0, 3).map((fee) => (
                <div key={fee._id} className="algorithm-card">
                  <strong>{fee.feeType}</strong>
                  <p>Amount: ₹{fee.amount?.toLocaleString()}</p>
                  <p>Due: {fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'N/A'}</p>
                  <button
                    onClick={() => {
                      setSelectedFee(fee);
                      setShowPaymentModal(true);
                    }}
                    style={{
                      marginTop: '10px',
                      padding: '8px 16px',
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    Pay Online
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="stack-list">
              <div className="algorithm-card">
                <strong>No Pending Fees</strong>
                <p>All fees have been paid. Thank you!</p>
              </div>
            </div>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>My Documents</h3>
            <span className="pill warning">Blockchain</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Upload Documents</strong>
              <p>Upload your academic documents with blockchain verification for tamper-proof storage.</p>
              <button
                onClick={() => setShowDocumentModal(true)}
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
                Upload Document
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Document Verification</strong>
              <p>All documents are cryptographically secured with SHA-256 hashing and stored on the blockchain.</p>
            </div>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>AI Performance Analysis</h3>
            <span className="pill success">ML-Powered</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Get AI Insights</strong>
              <p>ML-powered analysis of your academic performance with personalized improvement suggestions.</p>
              <button
                onClick={handlePerformanceAnalysis}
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
                Analyze Performance
              </button>
            </div>
            <div className="algorithm-card">
              <strong>PowerBI Dashboard</strong>
              <p>Interactive visualizations of your academic progress, attendance trends, and performance metrics.</p>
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

        <article className="panel">
          <div className="panel-heading">
            <h3>AI Assistant</h3>
            <span className="pill warning">Chatbot</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Ask Questions</strong>
              <p>Get instant help with admissions, fees, exams, courses, and more from our AI assistant.</p>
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
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>My details</h3>
            <span className="pill">Student record</span>
          </div>
          {student ? (
            <div className="metric-list">
              <div className="metric-row"><span>Student ID No</span><strong>{student.studentIdNo}</strong></div>
              <div className="metric-row"><span>Name</span><strong>{student.name}</strong></div>
              <div className="metric-row"><span>Roll No</span><strong>{student.rollNo}</strong></div>
              <div className="metric-row"><span>Class</span><strong>{student.className}</strong></div>
              <div className="metric-row"><span>Div</span><strong>{student.division}</strong></div>
              <div className="metric-row"><span>Branch</span><strong>{student.branch}</strong></div>
              <div className="metric-row"><span>Risk Level</span><strong>{student.riskLevel || "Low"}</strong></div>
            </div>
          ) : (
            <p className="muted-text">Your student profile has not been created by admin yet.</p>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h3>Academic momentum meter</h3>
            <span className="pill success">Progress</span>
          </div>
          <div className="progress-shell">
            <span className="tiny-label">Combined from attendance and result average</span>
            <div className="progress-track">
              <div className={`progress-fill${momentumScore < 55 ? " warning" : ""}`} style={{ width: `${progressWidth}%` }} />
            </div>
            <strong>{momentumScore}%</strong>
            <p className="muted-text">{trendLabel}</p>
          </div>
          {student?.improvementRecommendation ? (
            <div className="algorithm-card">
              <strong>Recommended next step</strong>
              <p>{student.improvementRecommendation.focus}</p>
              <small className="tiny-label">{student.improvementRecommendation.reason}</small>
            </div>
          ) : null}
        </article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Academic momentum meter</h3>
            <span className="pill success">Progress</span>
          </div>
          <div className="progress-shell">
            <span className="tiny-label">Combined from attendance and result average</span>
            <div className="progress-track">
              <div className={`progress-fill${momentumScore < 55 ? " warning" : ""}`} style={{ width: `${progressWidth}%` }} />
            </div>
            <strong>{momentumScore}%</strong>
            <p className="muted-text">{trendLabel}</p>
          </div>
          {student?.improvementRecommendation ? (
            <div className="algorithm-card">
              <strong>Recommended next step</strong>
              <p>{student.improvementRecommendation.focus}</p>
              <small className="tiny-label">{student.improvementRecommendation.reason}</small>
            </div>
          ) : null}
        </article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Recent results</h3>
            <span className="pill success">Live</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Exam</th>
                  <th>Marks</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {results.length ? (
                  results.slice(0, 5).map((result) => (
                    <tr key={result._id}>
                      <td>{result.subjectName}</td>
                      <td>{result.examName}</td>
                      <td>{result.marksObtained}/{result.totalMarks}</td>
                      <td>{result.grade}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="empty-state-cell">No results published yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Fee transactions</h3>
            <span className="pill warning">Finance</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Receipt</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fees.length ? (
                  fees.slice(0, 5).map((fee) => (
                    <tr key={fee._id}>
                      <td>{fee.feeType}</td>
                      <td>₹{fee.amount?.toLocaleString()}</td>
                      <td>
                        <span 
                          style={{ 
                            backgroundColor: fee.status === 'paid' ? '#4caf50' : 
                                           fee.status === 'pending' ? '#ff9800' : '#9e9e9e',
                            color: 'white',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}
                        >
                          {fee.status}
                        </span>
                      </td>
                      <td>{fee.receiptNumber || '-'}</td>
                      <td>
                        {fee.status === 'pending' && (
                          <button 
                            onClick={() => {
                              setSelectedFee(fee);
                              setShowPaymentModal(true);
                            }}
                            style={{ 
                              padding: '4px 8px',
                              border: '1px solid #4caf50',
                              background: 'white',
                              color: '#4caf50',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            Pay
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="empty-state-cell">No fee transactions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </div>

      {showDocumentModal && (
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
            <h3>Upload Document</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              handleDocumentUpload({
                file: formData.get('file'),
                documentType: formData.get('documentType'),
                documentName: formData.get('documentName')
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Document Name</label>
                <input 
                  type="text" 
                  name="documentName" 
                  required
                  placeholder="Enter document name"
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Document Type</label>
                <select 
                  name="documentType" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Type</option>
                  <option value="marksheet">Marksheet</option>
                  <option value="certificate">Certificate</option>
                  <option value="id_card">ID Card</option>
                  <option value="transcript">Transcript</option>
                  <option value="degree">Degree</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Upload File</label>
                <input 
                  type="file" 
                  name="file" 
                  accept="image/*,.pdf"
                  required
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
                  Upload Document
                </button>
                <button 
                  type="button"
                  onClick={() => setShowDocumentModal(false)}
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

      {showPaymentModal && selectedFee && (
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
            <h3>Pay Fee</h3>
            <p><strong>Fee Type:</strong> {selectedFee.feeType}</p>
            <p><strong>Amount:</strong> ₹{selectedFee.amount?.toLocaleString()}</p>
            <p><strong>Due Date:</strong> {selectedFee.dueDate ? new Date(selectedFee.dueDate).toLocaleDateString() : 'N/A'}</p>
            
            <div style={{ marginBottom: '20px', marginTop: '20px' }}>
              <h4>Payment Method</h4>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button 
                  onClick={() => handleOnlinePayment(selectedFee)}
                  style={{ 
                    flex: 1,
                    padding: '15px',
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: 'bold'
                  }}
                >
                  Pay Online (Razorpay)
                </button>
              </div>
              <p style={{ textAlign: 'center', margin: '10px 0', color: '#666' }}>OR</p>
              <button 
                onClick={() => {
                  document.getElementById('receiptForm').style.display = 'block';
                  document.getElementById('paymentMethodSelection').style.display = 'none';
                }}
                style={{ 
                  width: '100%',
                  padding: '15px',
                  background: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                Upload Payment Receipt
              </button>
            </div>

            <div id="receiptForm" style={{ display: 'none' }}>
              <form onSubmit={(e) => {
                e.preventDefault();
                const fileInput = e.target.querySelector('input[type="file"]');
                handlePayment({
                  feeId: selectedFee._id,
                  file: fileInput.files[0]
                });
              }}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Upload Payment Receipt</label>
                  <input
                    type="file"
                    name="receipt"
                    accept="image/*,.pdf"
                    required
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                  />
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
                    Upload Receipt
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      document.getElementById('receiptForm').style.display = 'none';
                      document.getElementById('paymentMethodSelection').style.display = 'block';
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
                    Back
                  </button>
                </div>
              </form>
            </div>

            <div id="paymentMethodSelection">
              <button 
                type="button"
                onClick={() => {
                  setShowPaymentModal(false);
                  setSelectedFee(null);
                }}
                style={{ 
                  width: '100%',
                  padding: '10px',
                  background: '#9e9e9e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  marginTop: '20px'
                }}
              >
                Cancel
              </button>
            </div>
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
            <p style={{ marginBottom: '15px', color: '#666' }}>Ask me anything about admissions, fees, exams, courses, and more.</p>
            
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

      {showPerformanceModal && performanceAnalysis && (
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
            overflowY: 'auto'
          }}>
            <h3>AI Performance Analysis</h3>
            <div style={{ marginTop: '20px' }}>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#f5f5f5', borderRadius: '4px' }}>
                <strong>Performance Score:</strong> {performanceAnalysis.performanceScore || 'N/A'}%
              </div>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#f5f5f5', borderRadius: '4px' }}>
                <strong>Risk Level:</strong> {performanceAnalysis.riskLevel || 'N/A'}
              </div>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#f5f5f5', borderRadius: '4px' }}>
                <strong>Predicted Grade:</strong> {performanceAnalysis.predictedGrade || 'N/A'}
              </div>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#e3f2fd', borderRadius: '4px' }}>
                <strong>AI Recommendations:</strong>
                <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                  {performanceAnalysis.recommendations?.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  )) || <li>No specific recommendations at this time.</li>}
                </ul>
              </div>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#fff3e0', borderRadius: '4px' }}>
                <strong>Strengths:</strong>
                <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                  {performanceAnalysis.strengths?.map((strength, index) => (
                    <li key={index}>{strength}</li>
                  )) || <li>Analyzing your strengths...</li>}
                </ul>
              </div>
              <div style={{ marginBottom: '15px', padding: '15px', background: '#ffebee', borderRadius: '4px' }}>
                <strong>Areas for Improvement:</strong>
                <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
                  {performanceAnalysis.weaknesses?.map((weakness, index) => (
                    <li key={index}>{weakness}</li>
                  )) || <li>Analyzing areas for improvement...</li>}
                </ul>
              </div>
            </div>
            <button
              onClick={() => setShowPerformanceModal(false)}
              style={{
                marginTop: '20px',
                padding: '10px',
                background: '#667eea',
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
            <p style={{ marginBottom: '20px', color: '#666' }}>Interactive visualizations of your academic performance.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Attendance Trend</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#667eea' }}>{attendanceRate}%</div>
                <p style={{ color: '#666' }}>Current Attendance</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Result Average</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4caf50' }}>{resultAverage}%</div>
                <p style={{ color: '#666' }}>Average Marks</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Results</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#ff9800' }}>{results.length}</div>
                <p style={{ color: '#666' }}>Published Results</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Academic Momentum</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#9c27b0' }}>{momentumScore}%</div>
                <p style={{ color: '#666' }}>{trendLabel}</p>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Subject-wise Performance</h4>
              {results.length > 0 ? (
                <div style={{ marginTop: '15px' }}>
                  {results.slice(0, 5).map((result, index) => (
                    <div key={index} style={{ marginBottom: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span>{result.subject || `Subject ${index + 1}`}</span>
                        <span>{result.marks || 0}%</span>
                      </div>
                      <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: result.marks >= 75 ? '#4caf50' : result.marks >= 50 ? '#ff9800' : '#f44336', width: `${result.marks || 0}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: '#666' }}>No results data available yet.</p>
              )}
            </div>

            <div style={{ padding: '20px', background: '#fff3e0', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Fee Status Overview</h4>
              <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '15px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#f44336' }}>₹{outstandingAmount.toLocaleString()}</div>
                  <p style={{ color: '#666' }}>Outstanding</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>₹{paidAmount.toLocaleString()}</div>
                  <p style={{ color: '#666' }}>Paid</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>₹{totalAmount.toLocaleString()}</div>
                  <p style={{ color: '#666' }}>Total</p>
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

export default StudentDashboard;
