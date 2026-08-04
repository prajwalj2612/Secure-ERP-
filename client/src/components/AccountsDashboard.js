import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function AccountsDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showFeeDetailsModal, setShowFeeDetailsModal] = useState(false);
  const [showFeeHistoryModal, setShowFeeHistoryModal] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentFeeHistory, setStudentFeeHistory] = useState([]);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [showPowerBI, setShowPowerBI] = useState(false);

  useEffect(() => {
    loadDashboardData();
    loadStudents();
    loadFees();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await api.get('/accounts/dashboard');
      setDashboardData(response.data.stats);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await api.get('/accounts/students');
      setStudents(response.data.students || []);
    } catch (error) {
      console.error('Error loading students:', error);
    }
  };

  const loadFees = async () => {
    try {
      const response = await api.get('/accounts/fees');
      setFees(response.data.fees || []);
    } catch (error) {
      console.error('Error loading fees:', error);
    }
  };

  const handleAssignFee = async (feeData) => {
    try {
      await api.post('/accounts/assign', feeData);
      setShowAssignModal(false);
      loadDashboardData();
      loadFees();
      loadStudents();
    } catch (error) {
      console.error('Error assigning fee:', error);
    }
  };

  const handleProcessPayment = async (paymentData) => {
    try {
      await api.post('/accounts/pay', paymentData);
      setShowPaymentModal(false);
      loadDashboardData();
      loadFees();
      loadStudents();
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  const handleViewFeeDetails = async (feeId) => {
    try {
      const response = await api.get(`/accounts/fees/${feeId}`);
      setSelectedFee(response.data.fee);
      setShowFeeDetailsModal(true);
    } catch (error) {
      console.error('Error loading fee details:', error);
    }
  };

  const handleUpdateFee = async (feeId, updateData) => {
    try {
      await api.put(`/accounts/fees/${feeId}`, updateData);
      alert('Fee updated successfully!');
      setShowFeeDetailsModal(false);
      setSelectedFee(null);
      loadDashboardData();
      loadFees();
    } catch (error) {
      alert('Failed to update fee');
    }
  };

  const handleDeleteFee = async (feeId) => {
    if (!window.confirm('Are you sure you want to delete this fee?')) return;
    try {
      await api.delete(`/accounts/fees/${feeId}`);
      alert('Fee deleted successfully!');
      setShowFeeDetailsModal(false);
      setSelectedFee(null);
      loadDashboardData();
      loadFees();
    } catch (error) {
      alert('Failed to delete fee');
    }
  };

  const handleViewStudentFeeHistory = async (studentId) => {
    try {
      const response = await api.get(`/accounts/students/${studentId}/fees`);
      setSelectedStudent(students.find(s => s._id === studentId));
      setStudentFeeHistory(response.data.fees || []);
      setShowFeeHistoryModal(true);
    } catch (error) {
      alert('Failed to load student fee history');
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
        fee: "I can help you with fee management. You can assign fees, view fee status, process payments, and generate financial reports.",
        payment: "I can assist with payment processing. You can view payment history, process receipts, and check payment status.",
        student: "I can help with student fee information. You can view student fee history, check outstanding amounts, and manage fee records.",
        default: "Hello! I'm your accounts assistant. I can help you with fee management, payments, and financial reports. How can I assist you today?"
      };
      
      const messageLower = userMessage.toLowerCase();
      let response = fallbackResponses.default;
      
      if (messageLower.includes('fee') || messageLower.includes('amount') || messageLower.includes('assign')) {
        response = fallbackResponses.fee;
      } else if (messageLower.includes('payment') || messageLower.includes('receipt') || messageLower.includes('collect')) {
        response = fallbackResponses.payment;
      } else if (messageLower.includes('student') || messageLower.includes('history') || messageLower.includes('outstanding')) {
        response = fallbackResponses.student;
      }
      
      setChatMessages(prev => [...prev, { 
        role: 'bot', 
        text: response,
        intent: 'GENERAL'
      }]);
    }
  };

  const feeTypeDistribution = useMemo(() => {
    return Object.entries(
      fees.reduce((acc, fee) => {
        const key = fee.feeType || 'other';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {})
    ).slice(0, 5);
  }, [fees]);

  const collectionRate = useMemo(() => {
    if (!dashboardData || !dashboardData.totalAmount) return 0;
    return Math.round((dashboardData.collectedAmount / dashboardData.totalAmount) * 100);
  }, [dashboardData]);

  const getFeeTypeIcon = (feeType) => {
    const icons = {
      tuition: '📚',
      library: '📖',
      lab: '🔬',
      exam: '📝',
      hostel: '🏠',
      transport: '🚌',
      other: '📄'
    };
    return icons[feeType] || '📄';
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ff9800',
      paid: '#4caf50',
      partial: '#2196f3',
      overdue: '#f44336',
      cancelled: '#9e9e9e'
    };
    return colors[status] || '#9e9e9e';
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Accounts Dashboard</p>
          <h2>Fee management system</h2>
          <p className="muted-text">Assign fees, process payments, and manage student fee transactions.</p>
        </div>
        <div className="header-summary">
          <span>{collectionRate}% collection rate</span>
          <span>{dashboardData?.pendingFees || 0} pending payments</span>
        </div>
      </div>

      <div className="card-grid student-cards">
        <article className="stat-card"><span>Total Fees</span><strong>{dashboardData?.totalFees || 0}</strong></article>
        <article className="stat-card"><span>Pending</span><strong>{dashboardData?.pendingFees || 0}</strong></article>
        <article className="stat-card"><span>Paid</span><strong>{dashboardData?.paidFees || 0}</strong></article>
        <article className="stat-card"><span>Overdue</span><strong>{dashboardData?.overdueFees || 0}</strong></article>
      </div>

      <div className="panel-grid two-column">
        <article className="panel">
          <div className="panel-heading">
            <h3>Fee type distribution</h3>
            <span className="pill">Live graph</span>
          </div>
          <div className="bar-chart">
            {feeTypeDistribution.length ? (
              feeTypeDistribution.map(([feeType, count]) => (
                <div className="bar-row" key={feeType}>
                  <span>{getFeeTypeIcon(feeType)} {feeType}</span>
                  <div className="bar-track">
                    <div className="bar-fill cool" style={{ width: `${Math.max(15, (count / fees.length) * 100)}%` }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))
            ) : (
              <p className="muted-text">No fee data available.</p>
            )}
          </div>
        </article>

        <article className="panel accent-panel">
          <div className="panel-heading">
            <h3>Financial actions</h3>
            <span className="pill warning">Operations</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Assign fee</strong>
              <p>Create and assign new fees to students with automatic due date tracking.</p>
              <button 
                onClick={() => setShowAssignModal(true)}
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
                Assign New Fee
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Bulk Assign Fees</strong>
              <p>Assign ₹100,000 tuition fee to all students at once.</p>
              <button 
                onClick={async () => {
                  if (!window.confirm('Are you sure you want to assign ₹100,000 fee to all students?')) return;
                  try {
                    const response = await api.post('/accounts/bulk-assign', {
                      feeType: 'tuition',
                      amount: 100000,
                      description: 'Annual tuition fee',
                      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                    });
                    alert(response.data.message || 'Bulk fee assignment completed successfully!');
                    loadDashboardData();
                    loadFees();
                    loadStudents();
                  } catch (error) {
                    console.error('Bulk assign error:', error);
                    alert(`Failed to bulk assign fees: ${error.response?.data?.message || error.message}`);
                  }
                }}
                style={{ 
                  marginTop: '10px',
                  padding: '8px 16px',
                  background: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Bulk Assign (₹1 Lakh)
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Process payment</strong>
              <p>Record student payments and generate automatic receipts with unique numbers.</p>
            </div>
            <div className="algorithm-card">
              <strong>View student fee history</strong>
              <p>View complete fee history for any student.</p>
              <button 
                onClick={() => {
                  const studentId = students[0]?._id;
                  if (studentId) handleViewStudentFeeHistory(studentId);
                  else alert('No students available');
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
                View Fee History
              </button>
            </div>
            <div className="algorithm-card">
              <strong>Collection rate</strong>
              <p>{collectionRate}% of total fees have been collected. Focus on pending payments.</p>
            </div>
            <div className="algorithm-card">
              <strong>AI Assistant</strong>
              <p>Get help with fee management, payments, and financial reports.</p>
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
              <p>View interactive visualizations of financial metrics and analytics.</p>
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
          <h3>Recent fee transactions</h3>
          <span className="pill success">Transaction list</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fee Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {fees.length > 0 ? (
                fees.slice(0, 10).map((fee) => (
                  <tr key={fee._id}>
                    <td>
                      <div>
                        <strong>{fee.studentName}</strong>
                        <br />
                        <small>{fee.studentRollNo || 'N/A'}</small>
                      </div>
                    </td>
                    <td>
                      <span>{getFeeTypeIcon(fee.feeType)} {fee.feeType}</span>
                    </td>
                    <td>₹{fee.amount?.toLocaleString()}</td>
                    <td>
                      <span 
                        style={{ 
                          backgroundColor: getStatusColor(fee.status),
                          color: 'white',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px'
                        }}
                      >
                        {fee.status}
                      </span>
                    </td>
                    <td>{fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'N/A'}</td>
                    <td>
                      <button 
                        onClick={() => handleViewFeeDetails(fee._id)}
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
                        View Details
                      </button>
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
                  <td colSpan="6" className="empty-state-cell">No fee transactions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>

      {showAssignModal && (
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
            <h3>Assign New Fee</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              handleAssignFee({
                studentId: formData.get('studentId'),
                feeType: formData.get('feeType'),
                amount: parseFloat(formData.get('amount')),
                description: formData.get('description'),
                dueDate: formData.get('dueDate')
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Student</label>
                <select 
                  name="studentId" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student._id} value={student._id}>
                      {student.name} ({student.rollNo})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Fee Type</label>
                <select 
                  name="feeType" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="tuition">Tuition Fee</option>
                  <option value="library">Library Fee</option>
                  <option value="lab">Lab Fee</option>
                  <option value="exam">Exam Fee</option>
                  <option value="hostel">Hostel Fee</option>
                  <option value="transport">Transport Fee</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Amount (₹)</label>
                <input 
                  type="number" 
                  name="amount" 
                  required 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Description</label>
                <input 
                  type="text" 
                  name="description" 
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Due Date</label>
                <input 
                  type="date" 
                  name="dueDate" 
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
                  Assign Fee
                </button>
                <button 
                  type="button"
                  onClick={() => setShowAssignModal(false)}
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
            <h3>Process Payment</h3>
            <p><strong>Student:</strong> {selectedFee.studentName}</p>
            <p><strong>Amount Due:</strong> ₹{selectedFee.amount?.toLocaleString()}</p>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              handleProcessPayment({
                feeId: selectedFee._id,
                paymentMethod: formData.get('paymentMethod'),
                paidAmount: parseFloat(formData.get('paidAmount')),
                paymentDetails: {
                  bankName: formData.get('bankName'),
                  transactionDate: new Date()
                }
              });
            }}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Payment Method</label>
                <select 
                  name="paymentMethod" 
                  required
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="online">Online</option>
                  <option value="cheque">Cheque</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Amount Paid (₹)</label>
                <input 
                  type="number" 
                  name="paidAmount" 
                  required
                  defaultValue={selectedFee.amount}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Bank Name (if applicable)</label>
                <input 
                  type="text" 
                  name="bankName" 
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
                  Process Payment
                </button>
                <button 
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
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

      {showFeeDetailsModal && selectedFee && (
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
            <h3>Fee Details</h3>
            <div style={{ marginBottom: '20px' }}>
              <p><strong>Student:</strong> {selectedFee.studentName}</p>
              <p><strong>Roll No:</strong> {selectedFee.studentRollNo}</p>
              <p><strong>Fee Type:</strong> {selectedFee.feeType}</p>
              <p><strong>Amount:</strong> ₹{selectedFee.amount?.toLocaleString()}</p>
              <p><strong>Status:</strong> {selectedFee.status}</p>
              <p><strong>Due Date:</strong> {selectedFee.dueDate ? new Date(selectedFee.dueDate).toLocaleDateString() : 'N/A'}</p>
              <p><strong>Description:</strong> {selectedFee.description || 'N/A'}</p>
              {selectedFee.receiptUrl && (
                <>
                  <p><strong>Uploaded Receipt:</strong></p>
                  <button
                    onClick={() => window.open(`http://localhost:5000${selectedFee.receiptUrl}`, '_blank')}
                    style={{
                      padding: '8px 16px',
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginBottom: '10px'
                    }}
                  >
                    View Uploaded Receipt
                  </button>
                  {selectedFee.status !== 'paid' && (
                    <button
                      onClick={async () => {
                        if (!window.confirm('Verify this receipt and mark fee as paid?')) return;
                        try {
                          await api.post('/accounts/mark-paid', { feeId: selectedFee._id });
                          alert('Fee marked as paid successfully!');
                          setShowFeeDetailsModal(false);
                          setSelectedFee(null);
                          loadDashboardData();
                          loadFees();
                        } catch (error) {
                          alert('Failed to mark as paid');
                        }
                      }}
                      style={{
                        padding: '8px 16px',
                        background: '#4caf50',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        marginLeft: '10px'
                      }}
                    >
                      Verify & Mark Paid
                    </button>
                  )}
                </>
              )}
              {selectedFee.status === 'paid' && (
                <>
                  <p><strong>Receipt Number:</strong> {selectedFee.receiptNumber}</p>
                  <p><strong>Paid Amount:</strong> ₹{selectedFee.paidAmount?.toLocaleString()}</p>
                  <p><strong>Payment Method:</strong> {selectedFee.paymentMethod}</p>
                  <p><strong>Payment Date:</strong> {selectedFee.paymentDate ? new Date(selectedFee.paymentDate).toLocaleDateString() : 'N/A'}</p>
                  <button 
                    onClick={() => {
                      const receiptData = {
                        receiptNumber: selectedFee.receiptNumber,
                        studentName: selectedFee.studentName,
                        studentRollNo: selectedFee.studentRollNo,
                        feeType: selectedFee.feeType,
                        amount: selectedFee.paidAmount,
                        paymentMethod: selectedFee.paymentMethod,
                        paymentDate: selectedFee.paymentDate
                      };
                      const receiptContent = `
RECEIPT
--------
Receipt Number: ${receiptData.receiptNumber}
Student Name: ${receiptData.studentName}
Roll No: ${receiptData.studentRollNo}
Fee Type: ${receiptData.feeType}
Amount Paid: ₹${receiptData.amount}
Payment Method: ${receiptData.paymentMethod}
Payment Date: ${new Date(receiptData.paymentDate).toLocaleDateString()}
--------
Generated on: ${new Date().toLocaleString()}
                      `;
                      const blob = new Blob([receiptContent], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `receipt_${selectedFee.receiptNumber}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    style={{ 
                      width: '100%',
                      padding: '10px',
                      background: '#4caf50',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      marginBottom: '10px'
                    }}
                  >
                    Download Receipt
                  </button>
                </>
              )}
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Update Amount</label>
              <input 
                type="number"
                defaultValue={selectedFee.amount}
                id="updateAmount"
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Update Due Date</label>
              <input 
                type="date"
                defaultValue={selectedFee.dueDate ? selectedFee.dueDate.split('T')[0] : ''}
                id="updateDueDate"
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <button 
                onClick={() => {
                  const updateData = {
                    amount: parseFloat(document.getElementById('updateAmount').value),
                    dueDate: document.getElementById('updateDueDate').value
                  };
                  handleUpdateFee(selectedFee._id, updateData);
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
                Update Fee
              </button>
              <button 
                onClick={() => handleDeleteFee(selectedFee._id)}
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
                Delete Fee
              </button>
            </div>
            <button 
              onClick={() => {
                setShowFeeDetailsModal(false);
                setSelectedFee(null);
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

      {showFeeHistoryModal && selectedStudent && (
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
            <h3>Student Fee History</h3>
            <div style={{ marginBottom: '20px' }}>
              <p><strong>Student:</strong> {selectedStudent.name}</p>
              <p><strong>Roll No:</strong> {selectedStudent.rollNo}</p>
              <p><strong>Department:</strong> {selectedStudent.branch}</p>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Select Student</label>
              <select 
                onChange={(e) => handleViewStudentFeeHistory(e.target.value)}
                defaultValue={selectedStudent._id}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              >
                {students.map(student => (
                  <option key={student._id} value={student._id}>
                    {student.name} ({student.rollNo})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Fee History</h4>
              {studentFeeHistory.length > 0 ? (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #ddd' }}>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Fee Type</th>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Amount</th>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Status</th>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Due Date</th>
                      <th style={{ padding: '8px', textAlign: 'left' }}>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentFeeHistory.map((fee) => (
                      <tr key={fee._id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '8px' }}>{fee.feeType}</td>
                        <td style={{ padding: '8px' }}>₹{fee.amount?.toLocaleString()}</td>
                        <td style={{ padding: '8px' }}>
                          <span 
                            style={{ 
                              backgroundColor: getStatusColor(fee.status),
                              color: 'white',
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontSize: '12px'
                            }}
                          >
                            {fee.status}
                          </span>
                        </td>
                        <td style={{ padding: '8px' }}>{fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'N/A'}</td>
                        <td style={{ padding: '8px' }}>{fee.receiptNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ textAlign: 'center', color: '#999' }}>No fee history found for this student.</p>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
              <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>Total Fees</p>
                <strong style={{ fontSize: '18px' }}>₹{studentFeeHistory.reduce((sum, fee) => sum + (fee.amount || 0), 0).toLocaleString()}</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>Paid Amount</p>
                <strong style={{ fontSize: '18px' }}>₹{studentFeeHistory.filter(f => f.status === 'paid').reduce((sum, fee) => sum + (fee.paidAmount || fee.amount || 0), 0).toLocaleString()}</strong>
              </div>
            </div>
            <button 
              onClick={() => {
                setShowFeeHistoryModal(false);
                setSelectedStudent(null);
                setStudentFeeHistory([]);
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
            <p style={{ marginBottom: '15px', color: '#666' }}>Ask me anything about fee management, payments, and financial reports.</p>
            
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
            <p style={{ marginBottom: '20px', color: '#666' }}>Interactive visualizations of financial metrics.</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Total Fees</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#667eea' }}>{dashboardData?.totalFees || 0}</div>
                <p style={{ color: '#666' }}>Assigned</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Paid Fees</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4caf50' }}>{dashboardData?.paidFees || 0}</div>
                <p style={{ color: '#666' }}>Collected</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Pending Fees</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#ff9800' }}>{dashboardData?.pendingFees || 0}</div>
                <p style={{ color: '#666' }}>Outstanding</p>
              </div>
              <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center' }}>
                <h4>Overdue Fees</h4>
                <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#f44336' }}>{dashboardData?.overdueFees || 0}</div>
                <p style={{ color: '#666' }}>Late Payments</p>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#e3f2fd', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Fee Status Distribution</h4>
              <div style={{ marginTop: '15px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Paid</span>
                    <span>{dashboardData?.paidFees || 0}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#4caf50', width: `${((dashboardData?.paidFees || 0) / (dashboardData?.totalFees || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Pending</span>
                    <span>{dashboardData?.pendingFees || 0}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#ff9800', width: `${((dashboardData?.pendingFees || 0) / (dashboardData?.totalFees || 1)) * 100}%` }}></div>
                  </div>
                </div>
                <div style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Overdue</span>
                    <span>{dashboardData?.overdueFees || 0}</span>
                  </div>
                  <div style={{ height: '8px', background: '#ddd', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', background: '#f44336', width: `${((dashboardData?.overdueFees || 0) / (dashboardData?.totalFees || 1)) * 100}%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '20px', background: '#fff3e0', borderRadius: '8px', marginBottom: '20px' }}>
              <h4>Financial Summary</h4>
              <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: '15px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#667eea' }}>{collectionRate}%</div>
                  <p style={{ color: '#666' }}>Collection Rate</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#4caf50' }}>₹{(dashboardData?.collectedAmount || 0).toLocaleString()}</div>
                  <p style={{ color: '#666' }}>Collected Amount</p>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#ff9800' }}>₹{(dashboardData?.totalAmount || 0).toLocaleString()}</div>
                  <p style={{ color: '#666' }}>Total Amount</p>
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

export default AccountsDashboard;
