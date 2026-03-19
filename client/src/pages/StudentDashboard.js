import { useEffect, useMemo, useState } from "react";

import api from "../utils/api";

function StudentDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [results, setResults] = useState([]);

  useEffect(() => {
    const loadStudentData = async () => {
      try {
        const [studentResponse, attendanceResponse, resultResponse] = await Promise.all([
          api.get(`/students/name/${encodeURIComponent(user.name)}`),
          api.get(`/attendance/student-name/${encodeURIComponent(user.name)}`),
          api.get(`/results/student-name/${encodeURIComponent(user.name)}`),
        ]);
        setStudent(studentResponse.data);
        setAttendance(attendanceResponse.data || []);
        setResults(resultResponse.data || []);
      } catch (error) {
        setStudent(null);
      }
    };

    if (user?.name) {
      loadStudentData();
    }
  }, [user?.name]);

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

      <div className="panel-grid two-column">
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
            <h3>Personal insights</h3>
            <span className="pill warning">Guidance</span>
          </div>
          <div className="stack-list">
            <div className="algorithm-card">
              <strong>Current risk band</strong>
              <p>{student?.riskLevel ? `${student.riskLevel} risk with score ${student.riskScore}` : "No risk profile available yet."}</p>
            </div>
            <div className="algorithm-card">
              <strong>Main performance factor</strong>
              <p>{student?.lowMarkAnalysis?.summary || "Your academic profile is stable right now."}</p>
            </div>
            <div className="algorithm-card">
              <strong>Expected improvement focus</strong>
              <p>{student?.improvementRecommendation?.focus || "Continue your current momentum."}</p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export default StudentDashboard;
