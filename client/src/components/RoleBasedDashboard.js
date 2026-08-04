import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function RoleBasedDashboard({ user }) {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user.role]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      let endpoint;
      
      switch (user.role) {
        case 'admin':
          endpoint = '/powerbi/admin';
          break;
        case 'faculty':
          endpoint = `/powerbi/faculty/${user.id}`;
          break;
        case 'student':
          endpoint = `/powerbi/student/${user.id}`;
          break;
        default:
          throw new Error('Invalid role');
      }

      const response = await api.get(endpoint);
      setDashboardData(response.data.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStudentDashboard = () => (
    <div className="dashboard-grid">
      <div className="dashboard-card">
        <h3>📚 Academic Performance</h3>
        <div className="metric">
          <span className="metric-label">Current GPA</span>
          <span className="metric-value">8.2</span>
        </div>
        <div className="metric">
          <span className="metric-label">Attendance</span>
          <span className="metric-value">85%</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/performance')}>
          View Details
        </button>
      </div>

      <div className="dashboard-card">
        <h3>💳 Fee Status</h3>
        <div className="metric">
          <span className="metric-label">Total Due</span>
          <span className="metric-value">₹45,000</span>
        </div>
        <div className="metric">
          <span className="metric-label">Paid</span>
          <span className="metric-value">₹30,000</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/fees')}>
          Pay Fees
        </button>
      </div>

      <div className="dashboard-card">
        <h3>📅 Upcoming Events</h3>
        <ul className="event-list">
          <li>Final Exams - Dec 15</li>
          <li>Project Submission - Dec 10</li>
          <li>Seminar on AI - Dec 8</li>
        </ul>
      </div>

      <div className="dashboard-card">
        <h3>🤖 AI Assistant</h3>
        <p>Need help? Ask our AI assistant about admissions, fees, exams, and more.</p>
        <button className="btn-secondary" onClick={() => navigate('/chatbot')}>
          Chat with AI
        </button>
      </div>
    </div>
  );

  const renderFacultyDashboard = () => (
    <div className="dashboard-grid">
      <div className="dashboard-card">
        <h3>👥 Class Overview</h3>
        <div className="metric">
          <span className="metric-label">Total Students</span>
          <span className="metric-value">120</span>
        </div>
        <div className="metric">
          <span className="metric-label">Average Performance</span>
          <span className="metric-value">78%</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/faculty/analytics')}>
          View Analytics
        </button>
      </div>

      <div className="dashboard-card">
        <h3>📊 Subject Performance</h3>
        <div className="metric">
          <span className="metric-label">Data Structures</span>
          <span className="metric-value">82%</span>
        </div>
        <div className="metric">
          <span className="metric-label">Algorithms</span>
          <span className="metric-value">75%</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/faculty/subjects')}>
          Manage Subjects
        </button>
      </div>

      <div className="dashboard-card">
        <h3>📝 Assignments</h3>
        <ul className="assignment-list">
          <li>Lab Assignment 3 - Pending</li>
          <li>Project Review - Today</li>
          <li>Mid-term Papers - Graded</li>
        </ul>
        <button className="btn-secondary" onClick={() => navigate('/faculty/assignments')}>
          Manage Assignments
        </button>
      </div>

      <div className="dashboard-card">
        <h3>🤖 AI Analytics</h3>
        <p>Get AI-powered insights about student performance and risk assessment.</p>
        <button className="btn-secondary" onClick={() => navigate('/performance')}>
          View AI Insights
        </button>
      </div>
    </div>
  );

  const renderAdminDashboard = () => (
    <div className="dashboard-grid">
      <div className="dashboard-card">
        <h3>📈 Institution Overview</h3>
        <div className="metric">
          <span className="metric-label">Total Students</span>
          <span className="metric-value">1,250</span>
        </div>
        <div className="metric">
          <span className="metric-label">Total Faculty</span>
          <span className="metric-value">85</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/admin/analytics')}>
          Full Analytics
        </button>
      </div>

      <div className="dashboard-card">
        <h3>💰 Financial Overview</h3>
        <div className="metric">
          <span className="metric-label">Fee Collection</span>
          <span className="metric-value">92%</span>
        </div>
        <div className="metric">
          <span className="metric-label">Total Revenue</span>
          <span className="metric-value">₹2.5Cr</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/admin/finance')}>
          Financial Details
        </button>
      </div>

      <div className="dashboard-card">
        <h3>🎓 Admissions</h3>
        <div className="metric">
          <span className="metric-label">Applications</span>
          <span className="metric-value">450</span>
        </div>
        <div className="metric">
          <span className="metric-label">Approved</span>
          <span className="metric-value">320</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/admin/admissions')}>
          Manage Admissions
        </button>
      </div>

      <div className="dashboard-card">
        <h3>🔐 Security & Compliance</h3>
        <div className="metric">
          <span className="metric-label">Security Events</span>
          <span className="metric-value">12</span>
        </div>
        <div className="metric">
          <span className="metric-label">Compliance Score</span>
          <span className="metric-value">98%</span>
        </div>
        <button className="btn-primary" onClick={() => navigate('/admin/security')}>
          Security Dashboard
        </button>
      </div>

      <div className="dashboard-card">
        <h3>⛓️ Blockchain Verification</h3>
        <p>Verify document integrity and manage blockchain records.</p>
        <button className="btn-secondary" onClick={() => navigate('/documents')}>
          Document Verification
        </button>
      </div>

      <div className="dashboard-card">
        <h3>🤖 AI & Analytics</h3>
        <p>Advanced AI-powered analytics and insights.</p>
        <button className="btn-secondary" onClick={() => navigate('/ai')}>
          AI Dashboard
        </button>
      </div>
    </div>
  );

  const renderDashboard = () => {
    switch (user.role) {
      case 'student':
        return renderStudentDashboard();
      case 'faculty':
        return renderFacultyDashboard();
      case 'admin':
        return renderAdminDashboard();
      default:
        return <div>Invalid role</div>;
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Welcome, {user.name}!</h1>
        <p className="role-badge">{user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard</p>
      </div>
      
      {renderDashboard()}
      
      <div className="dashboard-footer">
        <div className="quick-actions">
          <button className="btn-secondary" onClick={() => navigate('/profile')}>
            👤 Profile
          </button>
          <button className="btn-secondary" onClick={() => navigate('/chatbot')}>
            🤖 AI Assistant
          </button>
          <button className="btn-secondary" onClick={() => navigate('/documents')}>
            📄 Documents
          </button>
          {user.role === 'admin' && (
            <button className="btn-secondary" onClick={() => navigate('/admin/settings')}>
              ⚙️ Settings
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default RoleBasedDashboard;
